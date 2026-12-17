const RNNOISE_SAMPLE_RATE = 48000;
const PCM_SCALE = 32768;

// The pinned Emscripten build provides the RNNoise C API. Its fixed heap
// already has room for one denoiser state and one in-place PCM frame.
class MicDenoiser {
  constructor(wasmBinary) {
    const { exports: api } = new WebAssembly.Instance(new WebAssembly.Module(wasmBinary), {
      env: {
        emscripten_memcpy_big: (dest, src, count) => {
          new Uint8Array(api.memory.buffer).copyWithin(dest, src, src + count);
          return dest;
        },
        emscripten_resize_heap: () => 0,
        __assert_fail: () => { throw new Error("RNNoise assertion failed"); },
      },
    });
    api.emscripten_stack_init();
    api.__wasm_call_ctors();
    const frameSize = api.rnnoise_get_frame_size();
    this.state = api.rnnoise_create(0);
    this.pointer = api.malloc(frameSize * Float32Array.BYTES_PER_ELEMENT);
    if (!this.state || !this.pointer) throw new Error("RNNoise could not allocate its buffers");

    this.api = api;
    this.frame = new Float32Array(api.memory.buffer, this.pointer, frameSize);
    this.used = 0;
    // RNNoise's overlap-add produces one frame of algorithmic delay.
    this.outputLength = 0;
    this.lastVad = 0;
  }

  // emit(pcm, vad): vad is RNNoise's 0..1 chance the frame is speech.
  write(samples, emit) {
    let offset = 0;
    while (offset < samples.length) {
      const count = Math.min(samples.length - offset, this.frame.length - this.used);
      for (let i = 0; i < count; i += 1) {
        this.frame[this.used + i] = samples[offset + i] * PCM_SCALE;
      }
      this.used += count;
      offset += count;
      if (this.used === this.frame.length) this.processFrame(emit);
    }
  }

  processFrame(emit) {
    const length = this.outputLength;
    this.frame.fill(0, this.used);
    const vad = this.api.rnnoise_process_frame(this.state, this.pointer, this.pointer);
    if (length) {
      const pcm = new Float32Array(length);
      for (let i = 0; i < length; i += 1) pcm[i] = this.frame[i] / PCM_SCALE;
      // The output lags the input by a frame, so either frame's speech counts.
      emit(pcm, Math.max(vad, this.lastVad));
    }
    this.lastVad = vad;
    this.outputLength = this.used;
    this.used = 0;
  }

  finish(emit) {
    if (this.used) this.processFrame(emit);
    if (this.outputLength) this.processFrame(emit);
    this.api.rnnoise_destroy(this.state);
    this.api.free(this.pointer);
  }
}

// Cuts PCM into 10 ms frames when RNNoise is not running, so the gate below
// always sees the same frame length. There is no speech chance (vad) then.
class MicFramer {
  constructor(frameSize) {
    this.frame = new Float32Array(frameSize);
    this.used = 0;
  }

  write(samples, emit) {
    let offset = 0;
    while (offset < samples.length) {
      const count = Math.min(samples.length - offset, this.frame.length - this.used);
      this.frame.set(samples.subarray(offset, offset + count), this.used);
      this.used += count;
      offset += count;
      if (this.used === this.frame.length) {
        emit(this.frame.slice(), null);
        this.used = 0;
      }
    }
  }

  finish(emit) {
    if (this.used) emit(this.frame.slice(0, this.used), null);
    this.used = 0;
  }
}

const GATE_RANGE_DB = 15; // speech this far below the speaker's own level is someone else
const GATE_FLOOR = 0.1; // a closed gate keeps -20 dB, so cut words still sound natural
const GATE_HOLD_FRAMES = 25; // 250 ms, so the end of a word is not chopped
const SPEAKER_START_DB = -50; // open until the speaker has been heard
const SPEAKER_DECAY_DB = 0.015; // per frame: 1.5 dB a second, follows a speaker moving away
const SPEAKER_ATTACK = 0.3;
const VAD_OPEN = 0.3;
const VAD_SPEECH = 0.6;
const TRIM_MIN_FRAMES = 10; // trim only after 100 ms of clear speech
const TRIM_BEFORE_SECONDS = 0.3;
const TRIM_AFTER_SECONDS = 0.5;

function frameDb(pcm) {
  let sum = 0;
  for (let i = 0; i < pcm.length; i += 1) sum += pcm[i] * pcm[i];
  return 10 * Math.log10(sum / Math.max(1, pcm.length) + 1e-10);
}

// The person recording holds the phone close, so their voice is much louder
// than people further away. The gate learns that level and turns quieter
// speech down. It also notes where clear speech starts and ends, so the
// recording can be trimmed to the answer.
class SpeakerGate {
  constructor(enabled) {
    this.enabled = enabled;
    this.speakerDb = SPEAKER_START_DB;
    this.gain = 1;
    this.hold = 0;
    this.samples = 0;
    this.speechFrames = 0;
    this.speechStart = -1;
    this.speechEnd = -1;
  }

  process(pcm, vad) {
    const db = frameDb(pcm);
    const speechLike = vad === null ? true : vad >= VAD_OPEN;
    if (speechLike && db > this.speakerDb) this.speakerDb += SPEAKER_ATTACK * (db - this.speakerDb);
    else this.speakerDb = Math.max(SPEAKER_START_DB, this.speakerDb - SPEAKER_DECAY_DB);

    const near = db >= this.speakerDb - GATE_RANGE_DB;
    const open = speechLike && near;
    if (open) this.hold = GATE_HOLD_FRAMES;
    else if (this.hold > 0) this.hold -= 1;

    const clearSpeech = near && (vad === null ? db >= this.speakerDb - GATE_RANGE_DB / 2 : vad >= VAD_SPEECH);
    if (clearSpeech) {
      this.speechFrames += 1;
      if (this.speechStart < 0) this.speechStart = this.samples;
      this.speechEnd = this.samples + pcm.length;
    }
    this.samples += pcm.length;

    if (!this.enabled) return pcm;
    // Opens at once; closes over about 100 ms.
    const target = open || this.hold > 0 ? 1 : GATE_FLOOR;
    const next = target > this.gain ? target : Math.max(target, this.gain * 0.8);
    if (next === 1 && this.gain === 1) return pcm;
    const step = (next - this.gain) / pcm.length;
    for (let i = 0; i < pcm.length; i += 1) pcm[i] *= this.gain + step * (i + 1);
    this.gain = next;
    return pcm;
  }

  // Sample range to keep, or null when no clear speech was heard.
  trim() {
    if (this.speechFrames < TRIM_MIN_FRAMES) return null;
    return {
      start: Math.max(0, this.speechStart - Math.round(TRIM_BEFORE_SECONDS * sampleRate)),
      end: Math.min(this.samples, this.speechEnd + Math.round(TRIM_AFTER_SECONDS * sampleRate)),
    };
  }
}

class LangoMicCapture extends AudioWorkletProcessor {
  constructor({ processorOptions }) {
    super();
    this.stopped = false;
    this.denoiser = null;
    this.compare = processorOptions?.compare === true;
    this.gate = new SpeakerGate(processorOptions?.gate !== false);

    if (sampleRate === RNNOISE_SAMPLE_RATE && processorOptions?.wasmBinary) {
      try {
        this.denoiser = new MicDenoiser(processorOptions.wasmBinary);
      } catch {
        // Keep the browser-processed microphone usable if WASM is unavailable.
      }
    }
    this.frames = this.denoiser || new MicFramer(Math.round(sampleRate / 100));
    // Plain Float32Array messages are the recording. Compare mode also sends
    // the browser-only and RNNoise-only versions for the test page.
    this.emit = (pcm, vad) => {
      if (this.compare && this.denoiser) {
        const denoised = pcm.slice();
        this.port.postMessage({ denoised }, [denoised.buffer]);
      }
      const out = this.gate.process(pcm, vad);
      this.port.postMessage(out, [out.buffer]);
    };
    if (this.compare) this.port.postMessage({ denoiseReady: !!this.denoiser });

    this.port.onmessage = ({ data }) => {
      if (data !== "flush" || this.stopped) return;
      this.stopped = true;
      this.frames.finish(this.emit);
      this.denoiser = null;
      this.port.postMessage({ trim: this.gate.trim() });
      this.port.postMessage("flushed");
    };
  }

  process(inputs) {
    if (this.stopped) return false;
    const channels = inputs[0];
    if (!channels?.[0]?.length) return true;
    if (channels.length === 1 && !this.compare) {
      this.frames.write(channels[0], this.emit);
      return true;
    }

    const mono = new Float32Array(channels[0].length);
    for (const channel of channels) {
      for (let i = 0; i < mono.length; i += 1) mono[i] += channel[i] / channels.length;
    }
    this.frames.write(mono, this.emit);
    if (this.compare) this.port.postMessage({ baseline: mono }, [mono.buffer]);
    return true;
  }
}

registerProcessor("lango-mic-capture", LangoMicCapture);

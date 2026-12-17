// Web microphone (the guest join page): the PCM capture of
// public/audio-wav-utils.js, on the audio thread where AudioWorklet exists.
import { useMemo } from "react";
import type { MicPermission, Recorder } from "./types.ts";
import { mergeFloat32, rms, toRecording } from "./wav.ts";

async function loadDenoiser(context: AudioContext): Promise<ArrayBuffer | undefined> {
  if (context.sampleRate !== 48000 || new URLSearchParams(location.search).get("denoise") === "off") return;
  try {
    const response = await fetch("/vendor/rnnoise/rnnoise.wasm", { signal: AbortSignal.timeout(750) });
    if (response.ok) return await response.arrayBuffer();
  } catch {
    // Capture can continue with the browser's microphone processing.
  }
}

async function microphone(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("Microphone recording is not supported in this browser.");
  const base = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: { ...base, channelCount: { ideal: 1 }, sampleRate: { ideal: 48000 } } });
  } catch {
    return await navigator.mediaDevices.getUserMedia({ audio: base });
  }
}

export function createWebRecorder(): Recorder {
  let stream: MediaStream | null = null;
  let context: AudioContext | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let worklet: AudioWorkletNode | null = null;
  let processor: ScriptProcessorNode | null = null;
  let silent: GainNode | null = null;
  let chunks: Float32Array[] = [];
  let recording = false;
  let lastLevel = 0;
  // Where the worklet heard the answer start and end; null keeps everything.
  let trim: { start: number; end: number } | null = null;

  const take = (mono: Float32Array) => {
    if (!recording || !mono.length) return;
    chunks.push(mono);
    lastLevel = rms(mono);
  };

  function close() {
    recording = false;
    worklet?.disconnect();
    if (worklet) worklet.port.onmessage = null;
    processor?.disconnect();
    if (processor) processor.onaudioprocess = null;
    source?.disconnect();
    silent?.disconnect();
    void context?.close();
    stream?.getTracks().forEach((track) => track.stop());
    worklet = processor = source = silent = context = stream = null;
  }

  // Waits for PCM still on the audio thread, so the end of the answer is kept.
  function flush(): Promise<void> {
    const node = worklet;
    if (!node) return Promise.resolve();
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, 500);
      node.port.onmessage = (event) => {
        if (event.data instanceof Float32Array) {
          if (event.data.length) chunks.push(event.data);
        } else if (typeof event.data === "object" && event.data && "trim" in event.data) {
          trim = event.data.trim;
        } else if (event.data === "flushed") {
          clearTimeout(timer);
          resolve();
        }
      };
      node.port.postMessage("flush");
    });
  }

  return {
    async start() {
      close();
      stream = await microphone();
      rememberMic();
      const Ctor = window.AudioContext || (window as any).webkitAudioContext;
      if (!Ctor) throw new Error("This browser cannot record audio.");
      let captureContext: AudioContext;
      try {
        captureContext = new Ctor({ sampleRate: 48000 });
      } catch {
        captureContext = new Ctor();
      }
      try {
        source = captureContext.createMediaStreamSource(stream);
      } catch {
        void captureContext.close();
        captureContext = new Ctor();
        source = captureContext.createMediaStreamSource(stream);
      }
      context = captureContext;
      if (context.state === "suspended") await context.resume();
      silent = context.createGain();
      silent.gain.value = 0;
      silent.connect(context.destination);
      chunks = [];
      trim = null;
      lastLevel = 0;
      recording = true;
      try {
        if (!context.audioWorklet || typeof AudioWorkletNode === "undefined") throw new Error("no worklet");
        const [, wasmBinary] = await Promise.all([
          context.audioWorklet.addModule("/mic-capture-worklet.js"),
          loadDenoiser(context),
        ]);
        if (context !== captureContext || !recording) return;
        worklet = new AudioWorkletNode(captureContext, "lango-mic-capture", {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          outputChannelCount: [1],
          processorOptions: { wasmBinary, gate: new URLSearchParams(location.search).get("gate") !== "off" },
        });
        worklet.port.onmessage = (event) => {
          if (event.data instanceof Float32Array) take(event.data);
        };
        source.connect(worklet);
        worklet.connect(silent);
      } catch {
        if (context !== captureContext || !recording) return;
        // Older browsers: main-thread capture, which can drop audio when the page is busy.
        processor = context.createScriptProcessor(4096, Math.min(2, source.channelCount || 1), 1);
        processor.onaudioprocess = (event) => {
          const input = event.inputBuffer;
          const mono = new Float32Array(input.length);
          for (let ch = 0; ch < input.numberOfChannels; ch += 1) {
            const data = input.getChannelData(ch);
            for (let i = 0; i < mono.length; i += 1) mono[i] += data[i] / input.numberOfChannels;
          }
          take(mono);
        };
        source.connect(processor);
        processor.connect(silent);
      }
    },
    async stop() {
      if (!context) throw new Error("No audio captured. Try recording again.");
      const rate = context.sampleRate;
      recording = false;
      await flush();
      let captured = chunks;
      if (trim) captured = [mergeFloat32(captured).subarray(trim.start, trim.end)];
      chunks = [];
      trim = null;
      close();
      return toRecording(captured, rate);
    },
    cancel() {
      chunks = [];
      close();
    },
    isRecording: () => recording,
    level: () => lastLevel,
    permission: webPermission,
    requestPermission: webRequestPermission,
  };
}

// Safari cannot query the microphone permission, so a granted one is
// remembered (the same flag as the old page, public/join-awake.js).
const MIC_FLAG = "lango_mic_ready";
function rememberMic() {
  try {
    localStorage.setItem(MIC_FLAG, "1");
  } catch {
    /* private mode */
  }
}

async function webPermission(): Promise<MicPermission> {
  if (!navigator.mediaDevices?.getUserMedia) return "denied";
  try {
    const status = await navigator.permissions?.query({ name: "microphone" as PermissionName });
    if (status?.state) return status.state as MicPermission;
  } catch {
    /* Safari: fall back to the flag */
  }
  try {
    return localStorage.getItem(MIC_FLAG) === "1" ? "granted" : "prompt";
  } catch {
    return "prompt";
  }
}

async function webRequestPermission(): Promise<boolean> {
  try {
    const stream = await microphone();
    stream.getTracks().forEach((track) => track.stop());
    rememberMic();
    return true;
  } catch {
    return false;
  }
}

export function useRecorder(): Recorder {
  return useMemo(createWebRecorder, []);
}

// Web microphone (the guest join page): the PCM capture of
// public/audio-wav-utils.js, on the audio thread where AudioWorklet exists.
import { useMemo } from "react";
import type { MicPermission, Recorder } from "./types.ts";
import { rms, toRecording } from "./wav.ts";

const WORKLET_NAME = "lango-pcm-capture";
const WORKLET_SOURCE = `
class LangoPcmCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.stopped = false;
    this.port.onmessage = (event) => {
      if (event.data === "flush") { this.stopped = true; this.port.postMessage("flushed"); }
    };
  }
  process(inputs) {
    if (this.stopped) return false;
    const channels = inputs[0];
    if (!channels || !channels.length || !channels[0].length) return true;
    const mono = new Float32Array(channels[0].length);
    for (let ch = 0; ch < channels.length; ch += 1) {
      const data = channels[ch];
      for (let i = 0; i < mono.length; i += 1) mono[i] += data[i] / channels.length;
    }
    this.port.postMessage(mono, [mono.buffer]);
    return true;
  }
}
registerProcessor("${WORKLET_NAME}", LangoPcmCapture);
`;
let workletUrl = "";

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
      context = new Ctor();
      if (context.state === "suspended") await context.resume();
      source = context.createMediaStreamSource(stream);
      silent = context.createGain();
      silent.gain.value = 0;
      silent.connect(context.destination);
      chunks = [];
      lastLevel = 0;
      recording = true;
      try {
        if (!context.audioWorklet || typeof AudioWorkletNode === "undefined") throw new Error("no worklet");
        if (!workletUrl) workletUrl = URL.createObjectURL(new Blob([WORKLET_SOURCE], { type: "application/javascript" }));
        await context.audioWorklet.addModule(workletUrl);
        worklet = new AudioWorkletNode(context, WORKLET_NAME, { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
        worklet.port.onmessage = (event) => {
          if (event.data instanceof Float32Array) take(event.data);
        };
        source.connect(worklet);
        worklet.connect(silent);
      } catch {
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
      const captured = chunks;
      chunks = [];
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

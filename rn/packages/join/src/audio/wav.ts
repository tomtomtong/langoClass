// 16 kHz mono 16-bit WAV for speech-to-text and pronunciation marking, the
// same as public/audio-wav-utils.js makes. Pure code: used by the web and the
// native recorder.

export const STT_SAMPLE_RATE = 16000;

export function mergeFloat32(chunks: Float32Array[]): Float32Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const merged = new Float32Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  return merged;
}

// Hamming-windowed sinc FIR with unity DC gain; cutoff is a fraction of the rate (0..0.5).
function lowPassTaps(cutoff: number, count: number): Float64Array {
  const taps = new Float64Array(count);
  const mid = (count - 1) / 2;
  let sum = 0;
  for (let n = 0; n < count; n += 1) {
    const x = n - mid;
    const sinc = x === 0 ? 2 * cutoff : Math.sin(2 * Math.PI * cutoff * x) / (Math.PI * x);
    taps[n] = sinc * (0.54 - 0.46 * Math.cos((2 * Math.PI * n) / (count - 1)));
    sum += taps[n];
  }
  for (let n = 0; n < count; n += 1) taps[n] /= sum;
  return taps;
}

function filter(input: Float32Array, taps: Float64Array): Float32Array {
  const output = new Float32Array(input.length);
  const mid = (taps.length - 1) >> 1;
  for (let i = 0; i < input.length; i += 1) {
    let acc = 0;
    for (let t = 0; t < taps.length; t += 1) {
      const idx = i - mid + t;
      if (idx >= 0 && idx < input.length) acc += input[idx] * taps[t];
    }
    output[i] = acc;
  }
  return output;
}

export function resample(input: Float32Array, inputRate: number, outputRate: number = STT_SAMPLE_RATE): Float32Array {
  if (!inputRate || inputRate === outputRate) return input;
  const ratio = inputRate / outputRate;
  // Low-pass below the new Nyquist first, so high sounds do not alias into speech.
  const source = ratio > 1 ? filter(input, lowPassTaps((0.5 / ratio) * 0.9, 33)) : input;
  const length = Math.max(1, Math.round(input.length / ratio));
  const output = new Float32Array(length);
  for (let i = 0; i < length; i += 1) {
    const at = i * ratio;
    const idx = Math.floor(at);
    const s0 = source[idx] ?? 0;
    const s1 = source[idx + 1] ?? s0;
    output[i] = s0 + (s1 - s0) * (at - idx);
  }
  return output;
}

export function encodeWav(samples: Float32Array, sampleRate: number = STT_SAMPLE_RATE): Uint8Array {
  const dataSize = samples.length * 2;
  const bytes = new Uint8Array(44 + dataSize);
  const view = new DataView(bytes.buffer);
  const text = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) view.setUint8(offset + i, value.charCodeAt(i));
  };
  text(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, dataSize, true);
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return bytes;
}

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

// Base64 without btoa or Buffer, so it runs the same on Hermes and in browsers.
export function bytesToBase64(bytes: Uint8Array): string {
  let out = "";
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    out += ALPHABET[(n >> 18) & 63] + ALPHABET[(n >> 12) & 63] + ALPHABET[(n >> 6) & 63] + ALPHABET[n & 63];
  }
  const rest = bytes.length - i;
  if (rest === 1) {
    const n = bytes[i] << 16;
    out += ALPHABET[(n >> 18) & 63] + ALPHABET[(n >> 12) & 63] + "==";
  } else if (rest === 2) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8);
    out += ALPHABET[(n >> 18) & 63] + ALPHABET[(n >> 12) & 63] + ALPHABET[(n >> 6) & 63] + "=";
  }
  return out;
}

// Loudness of a chunk, 0 to about 1, so a screen can show the phone hears the student.
export function rms(samples: Float32Array): number {
  if (!samples.length) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i += 1) sum += samples[i] * samples[i];
  return Math.sqrt(sum / samples.length);
}

export type Recording = { base64: string; format: "wav"; durationMs: number };

export function toRecording(chunks: Float32Array[], captureRate: number): Recording {
  const merged = mergeFloat32(chunks);
  if (!merged.length) throw new Error("No audio captured. Try recording again.");
  const samples = resample(merged, captureRate, STT_SAMPLE_RATE);
  return { base64: bytesToBase64(encodeWav(samples)), format: "wav", durationMs: Math.round((merged.length / captureRate) * 1000) };
}

import { test } from "node:test";
import assert from "node:assert/strict";
import { bytesToBase64, encodeWav, resample, toRecording } from "../src/audio/wav.ts";

test("base64 matches Buffer", () => {
  for (const length of [0, 1, 2, 3, 4, 5, 100]) {
    const bytes = new Uint8Array(length).map((_, i) => (i * 37 + 11) & 255);
    assert.equal(bytesToBase64(bytes), Buffer.from(bytes).toString("base64"));
  }
});

test("a WAV header for 16 kHz mono 16-bit", () => {
  const wav = encodeWav(new Float32Array([0, 1, -1]), 16000);
  const view = new DataView(wav.buffer);
  assert.equal(String.fromCharCode(...wav.slice(0, 4)), "RIFF");
  assert.equal(view.getUint32(24, true), 16000);
  assert.equal(view.getUint16(22, true), 1);
  assert.equal(view.getUint16(34, true), 16);
  assert.equal(view.getUint32(40, true), 6);
  assert.equal(view.getInt16(46, true), 32767);
  assert.equal(view.getInt16(48, true), -32768);
});

test("48 kHz is resampled to a third of the samples", () => {
  const out = resample(new Float32Array(4800).fill(0.5), 48000, 16000);
  assert.equal(out.length, 1600);
  assert.ok(Math.abs(out[800] - 0.5) < 0.01);
  const rec = toRecording([new Float32Array(48000)], 48000);
  assert.equal(rec.durationMs, 1000);
  assert.equal(rec.format, "wav");
});

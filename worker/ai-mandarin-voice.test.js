// Tommy's feedback in a Mandarin lesson (a cheer, a poll summary, an answer to a question) is read
// by the same Mandarin voice as the lesson's own lines, not his English/Cantonese-lesson voice.
import assert from "node:assert/strict";
import test from "node:test";
import gameplayTtsStyle from "../lib/gameplay-tts-style.js";
import { speakAsTommy } from "./ai.js";
import { MANDARIN_VOICE } from "../video-container/voice.mjs";

const env = { CMS_API_BASE: "https://cms.example" };

async function callFor(text, options) {
  const realFetch = globalThis.fetch;
  let req;
  globalThis.fetch = async (url, init) => {
    req = { url, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ audio: "data:audio/mpeg;base64,SUQz" }));
  };
  try {
    await speakAsTommy(env, text, options);
  } finally {
    globalThis.fetch = realFetch;
  }
  return req;
}

test("Mandarin feedback uses the dedicated ElevenLabs v4 voice while Cantonese keeps its own", async () => {
  const zh = await callFor("答对了，你真棒！", { language: "zh" });
  assert.equal(zh.url, "https://cms.example/api/router/elevenlabs-tts");
  assert.equal(zh.body.voiceId, "3Fu2ba1p3GBAcN99nHTj");
  assert.equal(zh.body.voiceId, MANDARIN_VOICE);
  assert.equal(zh.body.modelId, "eleven_v4");
  assert.equal(zh.body.languageCode, "zh");
  const zhCn = await callFor("答对了，你真棒！", { language: "zh-CN", voice: MANDARIN_VOICE });
  assert.equal(zhCn.url, "https://cms.example/api/router/elevenlabs-tts");
  assert.equal(zhCn.body.voiceId, "3Fu2ba1p3GBAcN99nHTj");
  assert.equal(zhCn.body.modelId, "eleven_v4");
  assert.equal(zhCn.body.languageCode, "zh");
  const yue = await callFor("答啱晒，好叻！", { language: "yue-HK" });
  assert.equal(yue.url, "https://cms.example/api/router/elevenlabs-tts");
  assert.equal(yue.body.voiceId, "SPRXwABrRtJGzRFBpO1H");
  assert.equal(yue.body.modelId, "eleven_v4");
  assert.equal(yue.body.languageCode, "yue");
});

test("English keeps Tommy's own voice, and a custom Inworld voice is still respected", async () => {
  const english = await callFor("Well done!", { language: "en" });
  assert.equal(english.url, "https://cms.example/api/router/tts");
  assert.equal(english.body.voice, "default-zylgts2tamenvybeti3z0w__uncle_tommy");
  assert.equal(english.body.synthesisContext.reasoningContext, gameplayTtsStyle.INWORLD_REASONING_CONTEXT);
  assert.equal((await callFor("你好", { language: "zh", voice: "some-voice" })).body.voice, "some-voice");
});

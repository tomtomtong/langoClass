// Tommy's feedback in a Mandarin lesson (a cheer, a poll summary, an answer to a question) is read
// by the same Mandarin voice as the lesson's own lines, not his English/Cantonese-lesson voice.
import assert from "node:assert/strict";
import test from "node:test";
import gameplayTtsStyle from "../lib/gameplay-tts-style.js";
import { speakAsTommy } from "./ai.js";
import { MANDARIN_VOICE } from "../video-container/voice.mjs";

const env = { CMS_API_BASE: "https://cms.example" };

async function voiceFor(text, options) {
  const realFetch = globalThis.fetch;
  let body;
  globalThis.fetch = async (url, init) => {
    body = JSON.parse(init.body);
    return new Response(JSON.stringify({ audio: "data:audio/mpeg;base64,SUQz" }));
  };
  try {
    await speakAsTommy(env, text, options);
  } finally {
    globalThis.fetch = realFetch;
  }
  return body;
}

test("Mandarin feedback with no voice given uses the lesson's Mandarin voice", async () => {
  assert.equal((await voiceFor("答对了，你真棒！", { language: "zh" })).voice, MANDARIN_VOICE);
  const mandarin = await voiceFor("答对了，你真棒！", { language: "zh-CN" });
  assert.equal(mandarin.voice, MANDARIN_VOICE);
  assert.equal(mandarin.synthesisContext.reasoningContext, gameplayTtsStyle.INWORLD_MANDARIN_REASONING_CONTEXT);
});

test("English keeps Tommy's own voice, and a voice given is used as it is", async () => {
  const english = await voiceFor("Well done!", { language: "en" });
  assert.equal(english.voice, "default-zylgts2tamenvybeti3z0w__uncle_tommy");
  assert.equal(english.synthesisContext.reasoningContext, gameplayTtsStyle.INWORLD_REASONING_CONTEXT);
  assert.equal((await voiceFor("你好", { language: "zh", voice: "some-voice" })).voice, "some-voice");
});

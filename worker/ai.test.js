import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import gameplayTtsStyle from "../lib/gameplay-tts-style.js";
import { INWORLD_MANDARIN_REASONING_CONTEXT, INWORLD_REASONING_CONTEXT, INWORLD_TTS_MODEL } from "../video-container/voice.mjs";
import { completeText, evaluatePronunciation, evaluatePronunciationDetail, speak, speakAsTommy, speechProvider, speechReady, suntoneLanguage, transcribe } from "./ai.js";
import { buzzFeedbackPrompt, nameToSay, parseBuzzFeedback } from "./buzz-feedback.js";

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("speech uses the chosen provider, then keys, then keyless Inworld through the router", () => {
  assert.equal(speechProvider({ GAMEPLAY_TTS_PROVIDER: "openrouter" }), "openrouter");
  assert.equal(speechProvider({ INWORLD_API_KEY: "k" }), "inworld");
  assert.equal(speechProvider({ INWORLD_API_KEY: "k", OPENROUTER_API_KEY: "o" }, "hk-elderly"), "openrouter");
  assert.equal(speechProvider({}), "inworld");
  assert.equal(speechProvider({ OPENROUTER_API_KEY: "o" }), "inworld");
  assert.equal(speechReady({}), true);
  assert.equal(speechReady({ GAMEPLAY_TTS_PROVIDER: "openrouter" }), false);
});

test("without an Inworld key, speech goes through the router's Inworld TTS", async () => {
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "https://cms.example/api/router/tts");
    const body = JSON.parse(init.body);
    assert.equal(body.text, "Hello Ada");
    assert.equal(body.model, "inworld-tts-2");
    assert.equal(body.synthesisContext.reasoning, "REASONING_ON");
    assert.equal(body.synthesisContext.reasoningContext, gameplayTtsStyle.INWORLD_REASONING_CONTEXT);
    assert.equal(body.language, "en-US");
    assert.match(body.voice, /uncle_tommy/);
    return new Response(JSON.stringify({ audio: "data:audio/mpeg;base64,SUQz" }));
  };
  const audio = await speak({ CMS_API_BASE: "https://cms.example" }, "Hello Ada", { language: "en-US" });
  assert.deepEqual(audio, { audioContent: "SUQz", format: "mp3" });
});

test("the lesson voice cache and the speech request use the same Reasoning note", () => {
  assert.equal(INWORLD_TTS_MODEL, gameplayTtsStyle.INWORLD_TTS_MODEL);
  assert.equal(INWORLD_REASONING_CONTEXT, gameplayTtsStyle.INWORLD_REASONING_CONTEXT);
  assert.equal(INWORLD_MANDARIN_REASONING_CONTEXT, gameplayTtsStyle.INWORLD_MANDARIN_REASONING_CONTEXT);
  assert.notEqual(INWORLD_MANDARIN_REASONING_CONTEXT, INWORLD_REASONING_CONTEXT);
  assert.equal(gameplayTtsStyle.reasoningContextFor("zh-CN"), INWORLD_MANDARIN_REASONING_CONTEXT);
  assert.equal(gameplayTtsStyle.reasoningContextFor("en"), INWORLD_REASONING_CONTEXT);
});

test("with an Inworld key, speech asks TTS-2 to reason about the line", async () => {
  let body;
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "https://api.inworld.ai/tts/v1/voice");
    assert.equal(init.headers.Authorization, "Basic k");
    body = JSON.parse(init.body);
    return new Response(JSON.stringify({ audioContent: "SUQz" }));
  };
  const audio = await speak({ INWORLD_API_KEY: "k" }, "I can't believe you did that.", { language: "en" });
  assert.deepEqual(audio, { audioContent: "SUQz", format: "mp3" });
  assert.equal(body.modelId, "inworld-tts-2");
  assert.equal(body.instruction, undefined);
  assert.deepEqual(body.synthesisContext, gameplayTtsStyle.inworldSynthesisContext());
});

test("English speech uses the UK voice and other languages keep the default voice", async () => {
  const voices = [];
  globalThis.fetch = async (url, init) => {
    voices.push(JSON.parse(init.body).voice);
    return new Response(JSON.stringify({ audio: "data:audio/mpeg;base64,SUQz" }));
  };
  const env = { CMS_API_BASE: "https://cms.example" };
  await speak(env, "Hello Ada", { language: "en-US" });
  await speak(env, "Hola Ada", { language: "es" });
  assert.equal(voices[0], "default-zylgts2tamenvybeti3z0w__uncle_tommy_uk");
  assert.equal(voices[1], "default-zylgts2tamenvybeti3z0w__uncle_tommy");
});

test("speakAsTommy uses the lesson videos' voice for English", async () => {
  const bodies = [];
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "https://cms.example/api/router/tts");
    bodies.push(JSON.parse(init.body));
    return new Response(JSON.stringify({ audio: "data:audio/mpeg;base64,SUQz" }));
  };
  const env = { CMS_API_BASE: "https://cms.example" };
  assert.deepEqual(await speakAsTommy(env, "Hello Ada"), { audioContent: "SUQz", format: "mp3" });
  for (const body of bodies) {
    assert.equal(body.voice, "default-zylgts2tamenvybeti3z0w__uncle_tommy"); // not the _uk one
    assert.equal(body.speakingRate, 1);
    assert.equal(body.model, "inworld-tts-2");
    assert.equal(body.synthesisContext.reasoning, "REASONING_ON");
  }
  assert.deepEqual(bodies.map((body) => body.language), ["en-US"]);
  await assert.rejects(() => speakAsTommy(env, "  "), /No text/);
});

test("speakAsTommy reads Cantonese with the ElevenLabs Cantonese voice", async () => {
  let body;
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "https://cms.example/api/router/elevenlabs-tts");
    body = JSON.parse(init.body);
    return new Response(JSON.stringify({ audio: "data:audio/mpeg;base64,SUQz" }));
  };
  await speakAsTommy({ CMS_API_BASE: "https://cms.example" }, "你好", { language: "yue" });
  assert.equal(body.voiceId, "SPRXwABrRtJGzRFBpO1H");
  assert.equal(body.languageCode, "yue");
});

test("speakAsTommy reads a role-play reply in the character's Cantonese voice", async () => {
  const voices = [];
  globalThis.fetch = async (_url, init) => {
    voices.push(JSON.parse(init.body).voiceId);
    return new Response(JSON.stringify({ audio: "data:audio/mpeg;base64,SUQz" }));
  };
  const env = { CMS_API_BASE: "https://cms.example" };
  await speakAsTommy(env, "廿蚊一斤！", { language: "yue", voice: "YCAPSHGzUmYdPAwR2mmV" });
  await speakAsTommy(env, "廿蚊一斤！", { language: "yue", voice: "not-a-voice" });
  assert.deepEqual(voices, ["YCAPSHGzUmYdPAwR2mmV", "SPRXwABrRtJGzRFBpO1H"]);
});

test("ElevenLabs speech goes through the CMS router", async () => {
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "https://cms.example/api/router/elevenlabs-tts");
    const body = JSON.parse(init.body);
    assert.equal(body.text, "Hello Ada");
    assert.equal(body.languageCode, "en");
    return new Response(JSON.stringify({ audio: "data:audio/mpeg;base64,SUQz" }));
  };
  const audio = await speak({ CMS_API_BASE: "https://cms.example", GAMEPLAY_TTS_PROVIDER: "elevenlabs" }, "Hello Ada", {
    language: "en-US",
  });
  assert.deepEqual(audio, { audioContent: "SUQz", format: "mp3" });
});

test("without an OpenRouter key, text goes through the router with the system message apart", async () => {
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "https://newcms.lango.ai/api/router/text");
    assert.deepEqual(JSON.parse(init.body), { prompt: "User: hi\n\nAssistant: hello\n\nUser: mark it", system: "Be kind." });
    return new Response(JSON.stringify({ text: " Verdict: Correct " }));
  };
  const messages = [
    { role: "system", content: "Be kind." },
    { role: "user", content: "hi" },
    { role: "assistant", content: "hello" },
    { role: "user", content: [{ type: "text", text: "mark it" }] },
  ];
  assert.equal(await completeText({}, messages), "Verdict: Correct");
});

test("with an OpenRouter key, text goes straight to OpenRouter", async () => {
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
    assert.equal(init.headers.Authorization, "Bearer secret");
    assert.equal(JSON.parse(init.body).max_tokens, 220);
    return new Response(JSON.stringify({ choices: [{ message: { content: " Verdict: Correct " } }] }));
  };
  assert.equal(await completeText({ OPENROUTER_API_KEY: "secret" }, [{ role: "user", content: "hi" }], 220), "Verdict: Correct");
});

test("speech to text prefers Inworld in the round's language", async () => {
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "https://api.inworld.ai/stt/v1/transcribe");
    const body = JSON.parse(init.body);
    assert.equal(body.transcribeConfig.language, "yue");
    assert.equal(body.transcribeConfig.audioEncoding, "LINEAR16");
    assert.equal(body.audioData.content, "UklGRg==");
    return new Response(JSON.stringify({ transcription: { transcript: " 蘋果 " } }));
  };
  const text = await transcribe({ INWORLD_API_KEY: "k" }, { audioBase64: "data:audio/wav;base64,UklGRg==", format: "wav", language: "yue-HK" });
  assert.equal(text, "蘋果");
});

test("without keys, speech to text uploads the WAV to the router", async () => {
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "https://newcms.lango.ai/api/router/transcribe");
    const audio = init.body.get("audio");
    assert.equal(audio.name, "speech.wav");
    assert.equal(audio.type, "audio/wav");
    assert.deepEqual([...new Uint8Array(await audio.arrayBuffer())], [82, 73, 70, 70]);
    assert.equal(init.body.get("language"), "yue");
    return new Response(JSON.stringify({ text: " 蘋果 " }));
  };
  assert.equal(await transcribe({}, { audioBase64: "UklGRg==", format: "wav", language: "yue-HK" }), "蘋果");
  // A saved OpenRouter key does not move speech recognition off Inworld.
  assert.equal(await transcribe({ OPENROUTER_API_KEY: "o" }, { audioBase64: "UklGRg==", format: "wav", language: "yue-HK" }), "蘋果");
  await assert.rejects(transcribe({}, { audioBase64: "UklGRg==", format: "webm" }), /WAV or MP3/);
});

test("Buzz In feedback splits the host lines from the spoken line", () => {
  const parsed = parseBuzzFeedback(
    "Verdict: Partially correct\n✅ Correctness (60): Close\n🧩 Completeness (50): Short\n🗣️ Fluency (70): Clear\nSpoken Feedback: \"Nice try, Ada!\"",
    "Ada"
  );
  assert.equal(parsed.answerVerdict, "partial");
  assert.equal(parsed.isCorrect, false);
  assert.equal(parsed.spokenFeedback, "Nice try, Ada!");
  assert.match(parsed.analysis, /^✅ Correctness/);
  assert.doesNotMatch(parsed.analysis, /Verdict|Spoken/);
  assert.match(parseBuzzFeedback("", "Bo").spokenFeedback, /Thanks for your answer, Bo!/);
  assert.match(parseBuzzFeedback("", "小明", "zh").spokenFeedback, /谢谢你的回答，小明/);
  assert.match(buzzFeedbackPrompt({ topic: "茶餐厅点餐", studentName: "小明", responseText: "不知道", hasAudio: true, language: "zh" }), /普通话口语（绝不用英文）/);
});

test("the Cantonese marking prompt is chosen for yue rooms", () => {
  const prompt = buzzFeedbackPrompt({ topic: "水果", correctAnswer: "蘋果", studentName: "Ada", responseText: "橙", hasAudio: true, language: "yue" });
  assert.match(prompt, /香港廣東話老師助手/);
  assert.match(prompt, /預期正確答案（老師參考）：蘋果/);
  assert.match(buzzFeedbackPrompt({ topic: "Fruit", studentName: "Ada", responseText: "apple", language: "en" }), /No recording was supplied/);
});

test("Chinese text saved with the English speech language is read in Chinese, not by the English voice", async () => {
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(url);
    return new Response(JSON.stringify({ audio: "data:audio/mpeg;base64,SUQz" }));
  };
  const env = { CMS_API_BASE: "https://cms.example" };
  await speak(env, "深偽係指？", { language: "en" });
  await speak(env, "Hello Ada", { language: "en" });
  assert.deepEqual(urls, ["https://cms.example/api/router/elevenlabs-tts", "https://cms.example/api/router/tts"]);
});

const WAV = Buffer.from("RIFF....WAVEfmt ").toString("base64");

test("pronunciation marking sends the recording and the sentence to the router's Suntone", async () => {
  let seen;
  globalThis.fetch = async (url, init) => {
    seen = { url, form: init.body };
    return new Response(JSON.stringify({ result: { overall: 87.5, pronunciation: 90 } }));
  };
  const score = await evaluatePronunciation({ CMS_API_BASE: "https://cms.example" }, { audioBase64: WAV, format: "wav", text: "おはよう", language: "ja" });
  assert.equal(score, 87.5);
  assert.equal(seen.url, "https://cms.example/api/router/evaluate");
  assert.equal(seen.form.get("refText"), "おはよう");
  assert.equal(seen.form.get("languageCode"), "jp");
  assert.equal(seen.form.get("exerciseType"), "sentence", "Japanese: more than 2 characters, the word core would refuse it");
  assert.equal(seen.form.get("sampleRate"), "16000");
  assert.equal(seen.form.get("audio").type, "audio/wav");

  await evaluatePronunciation({}, { audioBase64: WAV, format: "wav", text: "ねこ", language: "ja" });
  assert.equal(seen.form.get("exerciseType"), "vocabulary", "Japanese: 2 characters or fewer is a word");

  await evaluatePronunciation({}, { audioBase64: `data:audio/wav;base64,${WAV}`, format: "wav", text: "A bird lives in a nest.", language: "en-US" });
  assert.equal(seen.form.get("exerciseType"), "sentence", "more than one word");
  assert.equal(seen.form.get("languageCode"), "en");
});

test("pronunciation marking maps languages like the app, clamps the score and refuses what it cannot mark", async () => {
  assert.deepEqual(["en", "ja", "zh", "ko", "es", "yue", "xx", ""].map(suntoneLanguage), ["en", "jp", "zh-tw", "kr", "sp", "hk", "", ""]);
  globalThis.fetch = async () => new Response(JSON.stringify({ overall: 140 }));
  assert.equal(await evaluatePronunciation({}, { audioBase64: WAV, format: "wav", text: "ねこ", language: "ja" }), 100, "top-level overall, clamped");
  await assert.rejects(evaluatePronunciation({}, { audioBase64: WAV, format: "wav", text: "你好", language: "xx" }), /does not cover/);
  // Cantonese goes to Suntone's .hk cores: one character as a word, anything longer as a sentence.
  const sent = [];
  globalThis.fetch = async (_url, init) => {
    sent.push([init.body.get("languageCode"), init.body.get("exerciseType")]);
    return new Response(JSON.stringify({ overall: 80 }));
  };
  await evaluatePronunciation({}, { audioBase64: WAV, format: "wav", text: "早", language: "yue" });
  await evaluatePronunciation({}, { audioBase64: WAV, format: "wav", text: "食咗飯未？", language: "yue" });
  assert.deepEqual(sent, [["hk", "vocabulary"], ["hk", "sentence"]]);
  await assert.rejects(evaluatePronunciation({}, { audioBase64: WAV, format: "webm", text: "ねこ", language: "ja" }), /WAV/);
  await assert.rejects(evaluatePronunciation({}, { audioBase64: WAV, format: "wav", text: " ", language: "ja" }), /sentence/);
  await assert.rejects(evaluatePronunciation({}, { audioBase64: "", format: "wav", text: "ねこ", language: "ja" }), /Record/);
  globalThis.fetch = async () => new Response(JSON.stringify({ error: "boom" }), { status: 502 });
  await assert.rejects(evaluatePronunciation({}, { audioBase64: WAV, format: "wav", text: "ねこ", language: "ja" }), /boom/);
  globalThis.fetch = async () => new Response(JSON.stringify({ result: {} }));
  await assert.rejects(evaluatePronunciation({}, { audioBase64: WAV, format: "wav", text: "ねこ", language: "ja" }), /no score/);
});

test("the detailed pronunciation marking keeps Suntone's dimensions and each word's own score", async () => {
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        result: {
          overall: 78.6,
          pronunciation: 81,
          fluency: 70.2,
          integrity: 100,
          rhythm: "64",
          tone: 55,
          words: [
            { word: "早", scores: { overall: 90 } },
            { word: "晨", overall: 42 },
            { word: "，", charType: 1, overall: 0 },
            { word: "未知" },
          ],
        },
      })
    );
  const detail = await evaluatePronunciationDetail({}, { audioBase64: WAV, format: "wav", text: "早晨", language: "yue" });
  assert.deepEqual(detail, {
    overall: 78.6,
    pronunciation: 81,
    fluency: 70.2,
    integrity: 100,
    rhythm: 64,
    tone: 55,
    words: [{ word: "早", overall: 90 }, { word: "晨", overall: 42 }],
  });
  globalThis.fetch = async () => new Response(JSON.stringify({ result: { overall: 60, sentences: [{ details: [{ word: "你", scores: { overall: 30 } }] }] } }));
  const bare = await evaluatePronunciationDetail({}, { audioBase64: WAV, format: "wav", text: "你好", language: "yue" });
  assert.deepEqual(bare, { overall: 60, words: [{ word: "你", overall: 30 }] }, "dimensions a core does not return are left out");
  assert.equal(await evaluatePronunciation({}, { audioBase64: WAV, format: "wav", text: "你好", language: "yue" }), 60);
});

test("each word keeps its sounds, and in a tone language its tone and romanisation", async () => {
  const WAV = btoa("RIFF....WAVEfmt ");
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ result: { overall: 80, words: [
      { word: "coffee,", scores: { overall: 70 }, phonemes: [{ phoneme: "k", pronunciation: 98 }, { phoneme: "ɑ", pronunciation: 41.6 }] },
      { word: "一", rawpinyin: "yi1", scores: { overall: 90, tone: 49 }, phonemes: [{ phone: "y", phoneme: "II", pronunciation: 100 }] },
    ] } }));
  const detail = await evaluatePronunciationDetail({}, { audioBase64: WAV, format: "wav", text: "coffee 一", language: "en" });
  assert.deepEqual(detail.words, [
    { word: "coffee,", overall: 70, sounds: [{ sound: "k", score: 98 }, { sound: "ɑ", score: 42 }] },
    { word: "一", overall: 90, sounds: [{ sound: "y", score: 100 }], tone: 49, pinyin: "yi1" },
  ]);
});

test("a player called \"Me\" is never spoken to by that word", () => {
  for (const me of ["我", "Me", " me ", "I", "私"]) assert.equal(nameToSay(me), "", me);
  for (const name of ["Mia", "小我", "Ian", "Mei"]) assert.equal(nameToSay(name), name);
  for (const language of ["yue", "zh", "en"]) {
    const about = { topic: "T", responseText: "R", hasAudio: true, language };
    const prompt = buzzFeedbackPrompt({ ...about, studentName: "我" });
    assert.doesNotMatch(prompt, /姓名|Student name:|include the student's name|undefined/, language);
    assert.match(prompt, /用「你」稱呼|用“你”称呼|as "you", with no name/, language);
    assert.match(buzzFeedbackPrompt({ ...about, studentName: "Mia" }), /(姓名：|Student name: )Mia\n/, language);
    assert.doesNotMatch(parseBuzzFeedback("", "我", language).spokenFeedback, /我|undefined/, language);
  }
  assert.match(parseBuzzFeedback("", "我").spokenFeedback, /^Thanks for your answer! /);
});

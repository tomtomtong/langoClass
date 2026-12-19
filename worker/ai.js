// Model calls the Worker makes: text from OpenRouter, speech to text from
// Inworld, and speech from Inworld, OpenRouter or ElevenLabs.
// With a Worker secret (OPENROUTER_API_KEY, INWORLD_API_KEY) the provider is
// called directly; without one the same call goes to the keyless newcms
// router (/api/router/text, /transcribe, /tts, /elevenlabs-tts).
// Defaults match server.js so the room sounds the same as it did on Node.

import gameplayTtsStyle from "../lib/gameplay-tts-style.js";
import { dropRomanisation } from "./room-core.js";

const OPENROUTER_API_BASE = "https://openrouter.ai/api/v1";
const INWORLD_API_BASE = "https://api.inworld.ai";
const DEFAULT_GENERATE_MODEL = "x-ai/grok-4.3";
const DEFAULT_OPENROUTER_TTS_MODEL = "x-ai/grok-voice-tts-1.0";
const DEFAULT_OPENROUTER_TTS_VOICE = "eve";
const DEFAULT_INWORLD_STT_MODEL = "inworld/inworld-stt-1";
// Word timings come from Whisper-style models, not inworld-stt-1 (server.js).
const CAPTION_STT_MODEL = "groq/whisper-large-v3";
const INWORLD_TTS_MODEL = gameplayTtsStyle.INWORLD_TTS_MODEL;
const INWORLD_TTS_VOICE = "default-zylgts2tamenvybeti3z0w__uncle_tommy";
// English is read in a UK accent; INWORLD_TTS_VOICE, when set, overrides both.
const INWORLD_UK_TTS_VOICE = "default-zylgts2tamenvybeti3z0w__uncle_tommy_uk";

function inworldVoice(env, code) {
  if (code === "zh") return INWORLD_MANDARIN_TTS_VOICE;
  return setting(env, "INWORLD_TTS_VOICE", code === "en" ? INWORLD_UK_TTS_VOICE : INWORLD_TTS_VOICE);
}
const INWORLD_SPEAKING_RATE = 1.12;
const GROK_TTS_SPEED = 1.12;
const ELEVENLABS_VOICE_ID = "JBFqnCBsd6RMkjVDRZzb";
const ELEVENLABS_STABILITY = 0.5;
const ELEVENLABS_MODEL_ID = "eleven_v4";
// Cantonese and Mandarin both use ElevenLabs v4 with their own voices.
const ELEVENLABS_CANTONESE_VOICE_ID = "SPRXwABrRtJGzRFBpO1H";
const ELEVENLABS_MANDARIN_VOICE_ID = "3Fu2ba1p3GBAcN99nHTj";
// Mandarin is always read by Inworld with this designed voice.
const INWORLD_MANDARIN_TTS_VOICE = "default-zylgts2tamenvybeti3z0w__design-voice-b16f9c28";
const STT_SAMPLE_RATE = 16000;
const AUDIO_MAX_BYTES = 4 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 40000;

const BCP47 = {
  en: "en-US",
  zh: "zh-CN",
  yue: "yue-HK",
  ja: "ja-JP",
  ko: "ko-KR",
  es: "es-ES",
  fr: "fr-FR",
  de: "de-DE",
  hi: "hi-IN",
  id: "id-ID",
  it: "it-IT",
  ru: "ru-RU",
  tr: "tr-TR",
  vi: "vi-VN",
  bn: "bn-BD",
};

// The keyless router is always there behind the Worker's own keys.
export function textModelReady() {
  return true;
}

// timeoutMs lets long CMS generations outlast the classroom's 40 second limit.
export async function completeText(env, messages, maxTokens = 1024, { title = "Lango Classroom", model: chosen, timeoutMs } = {}) {
  const key = secret(env, "OPENROUTER_API_KEY");
  if (!key) return completeTextWithRouter(env, messages, timeoutMs);
  const model = String(chosen || "").trim() || setting(env, "OPENROUTER_GENERATE_MODEL", DEFAULT_GENERATE_MODEL);
  const data = await postJson(`${OPENROUTER_API_BASE}/chat/completions`, {
    headers: openRouterHeaders(env, key, title),
    body: { model, messages, max_tokens: maxTokens },
    label: `LLM (${model})`,
    timeoutMs,
  });
  return messageText(data);
}

// allowEmpty: a silent piece of a longer recording gives "" instead of an error.
export async function transcribe(env, { audioBase64, format, language, allowEmpty = false } = {}) {
  const audio = audioPayload(audioBase64, format);
  const lang = sttLanguage(language);
  // Inworld STT handles Cantonese better than voxtral, so without an Inworld key
  // the router's Inworld STT comes before a saved OpenRouter key.
  const inworld = secret(env, "INWORLD_API_KEY");
  const text = inworld
    ? await transcribeWithInworld(env, inworld, audio, lang)
    : await transcribeWithRouter(env, audio, lang);
  if (!text && !allowEmpty) throw new Error("Could not transcribe your recording. Try again.");
  return text;
}

// For captions: { text, words } where words carry timings when Inworld gives
// them; through the router there are none and the caller spreads the text.
export async function transcribeTimed(env, { audioBase64, format, language } = {}) {
  const audio = audioPayload(audioBase64, format);
  const lang = sttLanguage(language);
  const inworld = secret(env, "INWORLD_API_KEY");
  if (!inworld) return { text: await transcribeWithRouter(env, audio, lang), words: [] };
  const configured = setting(env, "INWORLD_STT_MODEL", DEFAULT_INWORLD_STT_MODEL);
  const model = /whisper|assemblyai|soniox|deepgram/i.test(configured) ? configured : CAPTION_STT_MODEL;
  const data = await inworldTranscription(inworld, audio, lang, model, { includeWordTimestamps: true });
  const words = data?.transcription?.wordTimestamps;
  return { text: String(data?.transcription?.transcript || "").trim(), words: Array.isArray(words) ? words : [] };
}

// Pronunciation marking for "say it with me": Suntone, through the router's /evaluate, as the Lango
// app does. Returns how close a 16 kHz WAV recording is to `text`, 0 to 100. Throws for a language
// Suntone does not mark or a recording that is not a WAV.
const SUNTONE_CODES = { en: "en", zh: "zh-tw", yue: "hk", ja: "jp", ko: "kr", fr: "fr", de: "de", ru: "ru", es: "sp", ar: "ar" };
const SUNTONE_SAMPLE_RATE = 16000;
const EVALUATE_TIMEOUT_MS = 20_000;

export function suntoneLanguage(value) {
  return SUNTONE_CODES[speakLangCode(value)] || "";
}

export async function evaluatePronunciation(env, args = {}) {
  return (await evaluatePronunciationDetail(env, args)).overall;
}

// The same marking with every dimension Suntone returns: overall, pronunciation (accuracy), fluency,
// integrity (completeness), rhythm and tone where the core has them, and each word's own score.
// Only numbers and the words themselves are kept (0 to 100).
export async function evaluatePronunciationDetail(env, { audioBase64, format, text, language } = {}) {
  const code = suntoneLanguage(language);
  if (!code) throw new Error(`Pronunciation marking does not cover "${language || "this language"}".`);
  const audio = audioPayload(audioBase64, format);
  if (audio.format !== "wav") throw new Error("Pronunciation marking needs a WAV recording.");
  const refText = String(text || "").trim();
  if (!refText) throw new Error("Pronunciation marking needs the sentence.");
  const form = new FormData();
  form.append("audio", new File([base64ToBytes(audio.base64)], "recording.wav", { type: "audio/wav" }));
  form.append("refText", refText);
  // A single word is marked as a word, anything longer as a sentence (as in the app).
  // Cantonese (.hk): the word core takes one character, anything longer goes to the sentence core.
  // Japanese has no spaces and its word core takes at most 2 characters (4 of おはよう is a sentence).
  const length = Array.from(refText).length;
  const single = code === "hk" ? length === 1 : code === "jp" ? length <= 2 : !/\s/u.test(refText);
  form.append("exerciseType", single ? "vocabulary" : "sentence");
  form.append("languageCode", code);
  form.append("sampleRate", String(SUNTONE_SAMPLE_RATE));
  form.append("userId", "autoclass");
  const response = await timedFetch(`${routerBase(env)}/evaluate`, { method: "POST", body: form }, EVALUATE_TIMEOUT_MS);
  const data = await readJson(response);
  if (!response.ok) throw new Error(`Pronunciation (router): ${errorMessage(data, response.status)}`);
  const result = data?.result || data;
  const overall = Number(result?.overall);
  if (!Number.isFinite(overall)) throw new Error("Pronunciation (router): no score returned.");
  const detail = { overall: clampScore(overall) };
  for (const key of ["pronunciation", "fluency", "integrity", "rhythm", "tone"]) {
    const value = result?.[key];
    if (value != null && value !== "" && Number.isFinite(Number(value))) detail[key] = clampScore(Number(value));
  }
  const words = suntoneWords(result);
  if (words.length) detail.words = words;
  return detail;
}

function clampScore(value) {
  return Math.max(0, Math.min(100, value));
}

// Each word with its own score, from result.words or result.sentences[].details (punctuation, charType 1, skipped).
function suntoneWords(result) {
  const list = Array.isArray(result?.words)
    ? result.words
    : (Array.isArray(result?.sentences) ? result.sentences : []).flatMap((sentence) => (Array.isArray(sentence?.details) ? sentence.details : []));
  const out = [];
  for (const item of list) {
    if (!item || typeof item !== "object" || Number(item.charType) === 1) continue;
    const word = typeof item.word === "string" ? item.word.trim() : "";
    const scores = item.scores && typeof item.scores === "object" ? item.scores : {};
    const overall = Number(scores.overall ?? item.overall ?? scores.overall_pron ?? scores.pronunciation ?? item.pronunciation);
    if (!word || !Number.isFinite(overall)) continue;
    const entry = { word: word.slice(0, 40), overall: clampScore(Math.round(overall)) };
    // Each sound's own score (English IPA, Cantonese and Mandarin initials and finals, Japanese kana), and for
    // tone languages the tone's score with the syllable's romanisation (zoek3, wo3), for the report's tips.
    const sounds = (Array.isArray(item.phonemes) ? item.phonemes : [])
      .map((p) => ({ sound: String(p?.phone || p?.phoneme || "").trim().slice(0, 12), score: Number(p?.pronunciation) }))
      .filter((p) => p.sound && Number.isFinite(p.score))
      .slice(0, 12)
      .map((p) => ({ sound: p.sound, score: clampScore(Math.round(p.score)) }));
    if (sounds.length) entry.sounds = sounds;
    const tone = Number(scores.tone);
    if (scores.tone != null && Number.isFinite(tone)) entry.tone = clampScore(Math.round(tone));
    const pinyin = typeof item.rawpinyin === "string" ? item.rawpinyin.trim().slice(0, 12) : "";
    if (pinyin) entry.pinyin = pinyin;
    out.push(entry);
  }
  return out.slice(0, 40);
}

export function speechProvider(env, variant) {
  const chosen = setting(env, "GAMEPLAY_TTS_PROVIDER", "").toLowerCase();
  if (chosen === "elevenlabs" || chosen === "inworld" || chosen === "openrouter") return chosen;
  // As on Node: the classroom speaks with Inworld unless a provider is chosen;
  // HK Elderly uses OpenRouter when there is a key for it.
  if (variant === "hk-elderly" && secret(env, "OPENROUTER_API_KEY")) return "openrouter";
  return "inworld";
}

export function speechReady(env, variant) {
  const provider = speechProvider(env, variant);
  if (provider === "inworld") return true;
  if (provider === "openrouter") return Boolean(secret(env, "OPENROUTER_API_KEY"));
  return Boolean(elevenLabsEndpoint(env));
}

// An exercise saved with the default "en" speech language but written in Chinese would be read by the
// English Uncle Tommy voice. Pick the language the text is written in: Cantonese when it has Cantonese
// words, else Mandarin. Any other language setting is left as it is.
export function speechLanguageFor(text, language) {
  const code = speakLangCode(language) || "en";
  if (code !== "en" || !/[\u3400-\u9fff]/.test(String(text || ""))) return language || "en";
  return /[嘅咩唔喺噉乜哋佢睇冇咗啲嚟係]/.test(text) ? "yue" : "zh";
}

// Returns { audioContent, format } with base64 MP3 audio.
export async function speak(env, text, { language = "en", purpose = "question", variant = "" } = {}) {
  const trimmed = dropRomanisation(String(text || "").trim());
  if (!trimmed) throw new Error("No text to synthesize.");
  const code = speakLangCode(speechLanguageFor(trimmed, language)) || "en";
  const spoken = await cantoneseSpeech(env, trimmed, code);
  const provider = code === "yue" || code === "zh" ? "elevenlabs" : speechProvider(env, variant);
  if (provider === "elevenlabs") return speakWithElevenLabs(env, spoken, code);
  if (provider === "openrouter") return speakWithOpenRouter(env, spoken, code, purpose);
  return speakWithInworld(env, spoken, code);
}

// Uncle Tommy exactly as he sounds in the lesson videos (video-container/autoclass/): the
// plain uncle_tommy voice (not the UK one the room uses for English), at normal speed, in
// English, Cantonese or Mandarin alike. Used where his voice must match a video he is in.
const TOMMY_VIDEO_SPEAKING_RATE = 1.0;
// No `voice`: Tommy's own voice, or for Mandarin the Mandarin voice the lesson lines use
// (video-container/voice.mjs MANDARIN_VOICE), so his feedback in a Mandarin lesson sounds the same.
export async function speakAsTommy(env, text, { language = "en", speakingRate = TOMMY_VIDEO_SPEAKING_RATE, voice, reasoningContext } = {}) {
  const trimmed = dropRomanisation(String(text || "").trim());
  if (!trimmed) throw new Error("No text to synthesize.");
  const code = speakLangCode(language) || "en";
  // Cantonese and Mandarin both use ElevenLabs v4 with their respective voices.
  if (code === "yue" || (code === "zh" && (!voice || voice === ELEVENLABS_MANDARIN_VOICE_ID))) {
    return speakWithElevenLabs(env, trimmed, code, code === "yue" ? voice : undefined);
  }
  const body = {
    voice: voice || (code === "zh" ? INWORLD_MANDARIN_TTS_VOICE : INWORLD_TTS_VOICE),
    model: INWORLD_TTS_MODEL,
    language: BCP47[code] || "en-US",
    sampleRate: 24000,
    speakingRate: Number(speakingRate) > 0 ? Number(speakingRate) : TOMMY_VIDEO_SPEAKING_RATE,
  };
  const synthesisContext = gameplayTtsStyle.inworldSynthesisContext(reasoningContext || gameplayTtsStyle.reasoningContextFor(code));
  const key = secret(env, "INWORLD_API_KEY");
  if (key) {
    const data = await postJson(`${INWORLD_API_BASE}/tts/v1/voice`, {
      headers: { Authorization: `Basic ${key}` },
      body: {
        text: trimmed,
        voiceId: body.voice,
        modelId: body.model,
        audioConfig: { audioEncoding: "MP3", sampleRateHertz: body.sampleRate, speakingRate: body.speakingRate },
        synthesisContext,
        language: body.language,
      },
      label: "TTS (Tommy)",
    });
    const audioContent = String(data?.audioContent || "").trim();
    if (!audioContent) throw new Error("TTS: No audio returned.");
    return { audioContent, format: "mp3" };
  }
  const data = await postJson(`${routerBase(env)}/tts`, {
    body: { text: trimmed, ...body, audioEncoding: "MP3", synthesisContext },
    label: "TTS (router, Tommy)",
  });
  const match = typeof data?.audio === "string" && data.audio.match(/^data:audio\/(?:mpeg|mp3);base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) throw new Error("TTS (router): No MP3 audio returned.");
  return { audioContent: match[1].replace(/\s/g, ""), format: "mp3" };
}

export function speakLangCode(value) {
  const code = String(value || "")
    .trim()
    .toLowerCase()
    .split(/[-_]/)[0]
    .slice(0, 8);
  return code || "";
}

export function sttLanguage(value, fallback = "en") {
  const code = speakLangCode(value);
  if (/^[a-z]{2,3}$/.test(code)) return code;
  const backup = speakLangCode(fallback);
  return /^[a-z]{2,3}$/.test(backup) ? backup : "en";
}

async function transcribeWithInworld(env, key, audio, language) {
  const model = setting(env, "INWORLD_STT_MODEL", DEFAULT_INWORLD_STT_MODEL);
  const data = await inworldTranscription(key, audio, language, model);
  return String(data?.transcription?.transcript || "").trim();
}

async function inworldTranscription(key, audio, language, model, extra = {}) {
  const encoding = inworldEncoding(audio.format);
  const config = { modelId: model, audioEncoding: encoding, language, ...extra };
  if (encoding === "LINEAR16") {
    config.sampleRateHertz = STT_SAMPLE_RATE;
    config.numberOfChannels = 1;
  }
  return postJson(`${INWORLD_API_BASE}/stt/v1/transcribe`, {
    headers: { Authorization: `Basic ${key}` },
    body: { transcribeConfig: config, audioData: { content: audio.base64 } },
    label: `Transcription (${model})`,
  });
}

async function speakWithInworld(env, text, code) {
  const key = secret(env, "INWORLD_API_KEY");
  if (!key) return speakWithRouter(env, text, code);
  const data = await postJson(`${INWORLD_API_BASE}/tts/v1/voice`, {
    headers: { Authorization: `Basic ${key}` },
    body: {
      text,
      voiceId: inworldVoice(env, code),
      modelId: INWORLD_TTS_MODEL,
      audioConfig: { audioEncoding: "MP3", sampleRateHertz: 24000, speakingRate: INWORLD_SPEAKING_RATE },
      synthesisContext: gameplayTtsStyle.inworldSynthesisContext(gameplayTtsStyle.reasoningContextFor(code)),
      language: BCP47[code] || "en-US",
    },
    label: "TTS",
  });
  const audioContent = String(data?.audioContent || "").trim();
  if (!audioContent) throw new Error("TTS: No audio returned.");
  return { audioContent, format: "mp3" };
}

// The router takes one prompt and an optional system message, so the chat
// history is written out as a transcript.
async function completeTextWithRouter(env, messages, timeoutMs) {
  const base = routerBase(env);
  const list = Array.isArray(messages) ? messages : [];
  const system = list
    .filter((message) => message?.role === "system")
    .map((message) => contentText(message.content))
    .filter(Boolean)
    .join("\n\n");
  const turns = list.filter((message) => message?.role !== "system");
  const prompt =
    turns.length === 1
      ? contentText(turns[0].content)
      : turns.map((message) => `${message.role === "assistant" ? "Assistant" : "User"}: ${contentText(message.content)}`).join("\n\n");
  const data = await postJson(`${base}/text`, {
    body: { prompt, ...(system ? { system } : {}) },
    label: "LLM (router)",
    timeoutMs,
  });
  return String(data?.text || "").trim();
}

async function transcribeWithRouter(env, audio, language) {
  const base = routerBase(env);
  if (audio.format !== "wav" && audio.format !== "mp3") {
    throw new Error("Speech recognition needs a WAV or MP3 recording.");
  }
  const form = new FormData();
  const type = audio.format === "wav" ? "audio/wav" : "audio/mpeg";
  form.append("audio", new File([base64ToBytes(audio.base64)], `speech.${audio.format}`, { type }));
  form.append("language", language);
  const response = await timedFetch(`${base}/transcribe`, { method: "POST", body: form });
  const data = await readJson(response);
  if (!response.ok) throw new Error(`Transcription (router): ${errorMessage(data, response.status)}`);
  return String(data?.text || "").trim();
}

async function speakWithRouter(env, text, code) {
  const base = routerBase(env);
  const data = await postJson(`${base}/tts`, {
    body: {
      text,
      voice: inworldVoice(env, code),
      model: INWORLD_TTS_MODEL,
      language: BCP47[code] || "en-US",
      audioEncoding: "MP3",
      sampleRate: 24000,
      speakingRate: INWORLD_SPEAKING_RATE,
      synthesisContext: gameplayTtsStyle.inworldSynthesisContext(gameplayTtsStyle.reasoningContextFor(code)),
    },
    label: "TTS (router)",
  });
  const match = typeof data?.audio === "string" && data.audio.match(/^data:audio\/(?:mpeg|mp3);base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) throw new Error("TTS (router): No MP3 audio returned.");
  return { audioContent: match[1].replace(/\s/g, ""), format: "mp3" };
}

async function speakWithOpenRouter(env, text, code, purpose) {
  const key = secret(env, "OPENROUTER_API_KEY");
  if (!key) throw new Error("OpenRouter API key not configured.");
  const model = setting(env, "OPENROUTER_TTS_MODEL", DEFAULT_OPENROUTER_TTS_MODEL);
  const response = await timedFetch(`${OPENROUTER_API_BASE}/audio/speech`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      input: grokStyle(text, purpose),
      voice: setting(env, "OPENROUTER_TTS_VOICE", DEFAULT_OPENROUTER_TTS_VOICE),
      response_format: "mp3",
      speed: GROK_TTS_SPEED,
      language: code === "zh" ? "zh" : code,
    }),
  });
  if (!response.ok) {
    const data = await readJson(response);
    throw new Error(`TTS (${model}): ${errorMessage(data, response.status)}`);
  }
  const audioContent = bytesToBase64(new Uint8Array(await response.arrayBuffer()));
  if (!audioContent) throw new Error("TTS: No audio returned.");
  return { audioContent, format: "mp3" };
}

async function speakWithElevenLabs(env, text, code, voiceId) {
  const endpoint = elevenLabsEndpoint(env);
  const stability = Number(setting(env, "ELEVENLABS_STABILITY", String(ELEVENLABS_STABILITY)));
  // A role-play character passes its own ElevenLabs voice. Anything else stays Tommy's Cantonese voice.
  const character = code === "yue" && /^[A-Za-z0-9]{20,30}$/.test(String(voiceId || "").trim()) ? String(voiceId).trim() : "";
  const data = await postJson(endpoint, {
    body: {
      text,
      voiceId:
        character ||
        (code === "yue"
          ? ELEVENLABS_CANTONESE_VOICE_ID
          : code === "zh"
            ? ELEVENLABS_MANDARIN_VOICE_ID
            : setting(env, "ELEVENLABS_VOICE_ID", ELEVENLABS_VOICE_ID)),
      modelId: ELEVENLABS_MODEL_ID,
      languageCode: code,
      stability: Number.isFinite(stability) ? stability : ELEVENLABS_STABILITY,
    },
    label: "ElevenLabs TTS",
  });
  const match = typeof data?.audio === "string" && data.audio.match(/^data:audio\/(?:mpeg|mp3);base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) throw new Error("ElevenLabs TTS: No MP3 audio returned.");
  return { audioContent: match[1].replace(/\s/g, ""), format: "mp3" };
}

// Quiz lines written in Mandarin wording are read with a Mandarin accent, so
// Cantonese rooms rewrite them first, as server.js prepareTextForGameplayTts does.
async function cantoneseSpeech(env, text, code) {
  if (code !== "yue" || !needsCantonesePrep(text) || !textModelReady(env)) return text;
  try {
    const rewritten = await completeText(
      env,
      [
        {
          role: "system",
          content:
            "Rewrite quiz lines into natural spoken Hong Kong Cantonese for text-to-speech. " +
            "Keep Traditional Chinese characters. Keep meaning and place names accurate. Keep it concise. " +
            "Use spoken Cantonese grammar (e.g. 係, 嘅, 咩, 點樣, 呢個, 嗰個, 冇, 喺). " +
            "Return ONLY the rewritten line with no quotes or explanation.",
        },
        {
          role: "user",
          content:
            "Use spoken Hong Kong Cantonese (廣東話口語), NOT Mandarin (普通話) or mainland written Chinese. " +
            "Prefer: 咩/什麼, 點樣, 呢個, 嗰個, 同, 冇, 喺, 嘅, 佢, 哋, 講/形容, 睇, 鍾意, 細個. " +
            "Avoid mainland Mandarin-only words like 通过, 进行, 以及, 并且, 什么, 这个, 怎样, 描述, 这些, 那些." +
            `\n\nLine:\n${text}`,
        },
      ],
      120
    );
    const cleaned = dropRomanisation(
      String(rewritten || "")
        .trim()
        .replace(/^["'`]+|["'`]+$/g, "")
    ).replace(/\s+/g, " ").trim();
    return cleaned || text;
  } catch {
    return text;
  }
}

const SIMPLIFIED_CHARS = /[这国们时说会个还问图书长开关听语华现从让给进远东电画产业页风龙马鸟鱼见车无云专两为乐习买卖学对头来发广东门时]/;
const STRONG_MANDARIN =
  /(?:怎样|什么|这个|那个|以及|通过|进行|已经|他们|我们|你们|为什么|如何|是否|并且|但是|关于|其中|应该|认为|实际|目前|描述|社区|连接|追溯到|这些|那些|哪个|哪些|非常|因为|所以|如果|可以|需要|现在|还是|没有)/;
const CANTONESE_PARTICLES = /[嘅咩唔喺噉乜邊個邊度係哋佢睇講]/;
const MANDARIN_PREP =
  /(?:怎样|什么|这个|那个|以及|通过|进行|已经|他们|我们|你们|为什么|如何|是否|并且|但是|关于|其中|应该|认为|实际|目前|描述|社区|连接|追溯到|还是|现在|没有|这些|那些|哪个|哪些)/;

function needsCantonesePrep(text) {
  if (SIMPLIFIED_CHARS.test(text) || STRONG_MANDARIN.test(text)) return true;
  if (CANTONESE_PARTICLES.test(text)) return /描述/.test(text);
  return MANDARIN_PREP.test(text);
}

function grokStyle(text, purpose) {
  if (/<(fast|loud|build-intensity|emphasis|whisper|slow|soft)>/.test(text)) return text;
  let lively = text;
  if (!/[!！?？]$/.test(lively)) {
    lively = /[.。…]$/.test(lively) ? lively.replace(/[.。…]+$/, "!") : purpose === "feedback" ? lively : `${lively}!`;
  }
  if (purpose === "feedback" || purpose === "topic") return `<fast><emphasis>${lively}</emphasis></fast>`;
  return `<fast><loud>${lively}</loud></fast>`;
}

function audioPayload(audioBase64, format) {
  const raw = String(audioBase64 || "").trim();
  if (!raw) throw new Error("Record your answer before submitting.");
  const base64 = raw.startsWith("data:") ? raw.slice(raw.indexOf(",") + 1) : raw;
  if (!base64 || /[^A-Za-z0-9+/=\s]/.test(base64)) throw new Error("Invalid audio data.");
  if (Math.floor((base64.replace(/\s/g, "").length * 3) / 4) > AUDIO_MAX_BYTES) {
    throw new Error("Recording is too long. Try a shorter answer.");
  }
  const audioFormat = String(format || "webm").trim().toLowerCase().replace(/^\./, "") || "webm";
  return { base64: base64.replace(/\s/g, ""), format: audioFormat };
}

function inworldEncoding(format) {
  if (format === "wav") return "LINEAR16";
  return { webm: "AUTO_DETECT", mp3: "MP3", m4a: "MP3", ogg: "OGG_OPUS", flac: "FLAC" }[format] || "AUTO_DETECT";
}

function openRouterHeaders(env, key, title) {
  return {
    Authorization: `Bearer ${key}`,
    "HTTP-Referer": setting(env, "PUBLIC_BASE_URL", "https://class.lango.ai"),
    "X-Title": title,
  };
}

function elevenLabsEndpoint(env) {
  return setting(env, "ELEVENLABS_TTS_URL", "") || `${routerBase(env)}/elevenlabs-tts`;
}

function routerBase(env) {
  const cms = String(env?.CMS_API_BASE || "https://newcms.lango.ai").replace(/\/$/, "");
  return `${cms}/api/router`;
}

function contentText(content) {
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content
      .filter((part) => part?.type === "text")
      .map((part) => String(part.text || "").trim())
      .filter(Boolean)
      .join(" ");
  }
  return "";
}

async function postJson(url, { headers = {}, body, label, timeoutMs }) {
  const response = await timedFetch(
    url,
    {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    timeoutMs
  );
  const data = await readJson(response);
  if (!response.ok) throw new Error(`${label}: ${errorMessage(data, response.status)}`);
  return data;
}

function timedFetch(url, init, timeoutMs = REQUEST_TIMEOUT_MS) {
  return fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs || REQUEST_TIMEOUT_MS) });
}

async function readJson(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return { message: text || response.statusText };
  }
}

function errorMessage(data, status) {
  const message = data?.error?.message || data?.message || (typeof data?.error === "string" ? data.error : "");
  return message || `API returned ${status}.`;
}

function messageText(data) {
  return contentText(data?.choices?.[0]?.message?.content);
}

function secret(env, name) {
  return String(env?.[name] || "").trim();
}

function setting(env, name, fallback) {
  return String(env?.[name] || "").trim() || fallback;
}

function base64ToBytes(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function bytesToBase64(bytes) {
  let binary = "";
  const size = 0x8000;
  for (let index = 0; index < bytes.length; index += size) {
    binary += String.fromCharCode(...bytes.subarray(index, index + size));
  }
  return btoa(binary);
}

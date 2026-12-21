// Uncle Tommy's voice for each slide, from the newcms router's Inworld TTS with
// the same voice and settings the Worker uses (worker/ai.js speakWithRouter).
// Cantonese (yue-HK) and Mandarin (zh*) are the exceptions: both use ElevenLabs v4
// with the same voice below, via the router's /elevenlabs-tts, as in worker/ai.js.
import { createHash } from "node:crypto";

const VOICE = "default-zylgts2tamenvybeti3z0w__uncle_tommy";
// Keep in step with lib/gameplay-tts-style.js. TTS-2 Reasoning reads the note
// with the line and writes the tone, pace, and emotion. The note is never spoken.
export const INWORLD_TTS_MODEL = "inworld-tts-2";
export const INWORLD_REASONING_CONTEXT =
  "Uncle Tommy, a warm, playful, slightly cheeky language-class host speaking to adults. Let this line set the emotion, tone, and pace.";
// Same words as lib/gameplay-tts-style.js. Mandarin's designed voice reads straight
// unless this note makes the delivery comic. It is never spoken.
export const INWORLD_MANDARIN_REASONING_CONTEXT =
  "Uncle Tommy speaking Mandarin to adults. Funny variety-show uncle: smiling, cheeky, a little exaggerated, comic timing — lift the playful beat, then ease off. Amused, never a newsreader, never stiff, never sarcastic. Every syllable stays clear for learners. Do not add words or change the line; delivery only.";
const MODEL = INWORLD_TTS_MODEL;

function reasoningContextFor(language) {
  return /^zh(?:-|$)/i.test(String(language || "")) ? INWORLD_MANDARIN_REASONING_CONTEXT : INWORLD_REASONING_CONTEXT;
}
const SPEAKING_RATE = 1.12;
const ELEVENLABS_CANTONESE_VOICE = "SPRXwABrRtJGzRFBpO1H";
const ELEVENLABS_MANDARIN_VOICE = "3Fu2ba1p3GBAcN99nHTj";
const ELEVENLABS_MODEL = "eleven_v4";
const ELEVENLABS_STABILITY = 0.5;
// Mandarin uses a dedicated ElevenLabs v4 voice (3Fu2ba1p3GBAcN99nHTj), while Cantonese
// keeps SPRXwABrRtJGzRFBpO1H, matching worker/ai.js.
export const MANDARIN_VOICE = ELEVENLABS_MANDARIN_VOICE;
export const isMandarin = (language) => /^zh(?:-|$)/i.test(String(language || ""));

// Custom Cantonese role voices use their own recordings. Inworld voices
// (including the default) never override the Cantonese narrator.
const cantoneseVoice = (voice) => /^[A-Za-z0-9]{20,30}$/.test(voice) ? voice : ELEVENLABS_CANTONESE_VOICE;

// The name a line is kept under in the autoclass voice cache (R2 uploads/autoclass/_voice/):
// everything that changes how it sounds is in it, so a cached line is never the wrong one.
export function voiceKey(text, language, speakingRate = SPEAKING_RATE, voice = VOICE, reasoningContext = reasoningContextFor(language)) {
  if (language === "yue-HK") {
    return createHash("sha1").update(`v2|elevenlabs|${cantoneseVoice(voice)}|${ELEVENLABS_MODEL}|${text}`).digest("hex").slice(0, 24);
  }
  if (isMandarin(language) && (voice === MANDARIN_VOICE || voice === VOICE)) {
    return createHash("sha1").update(`v2|elevenlabs|${ELEVENLABS_MANDARIN_VOICE}|${ELEVENLABS_MODEL}|zh|${text}`).digest("hex").slice(0, 24);
  }
  return createHash("sha1")
    .update(`v1|${voice}|${MODEL}|${reasoningContext}|${language}|${speakingRate}|${text}`)
    .digest("hex")
    .slice(0, 24);
}

export function speechLanguage(text) {
  if (/[぀-ヿ]/.test(text)) return "ja-JP";
  if (/[가-힯]/.test(text)) return "ko-KR";
  if (/[一-鿿]/.test(text)) return /[嘅咩唔喺噉乜哋佢睇]/.test(text) ? "yue-HK" : "zh-CN";
  return "en-US";
}

export async function speak(routerBase, text, language, speakingRate = SPEAKING_RATE, voice = VOICE) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const cantonese = language === "yue-HK";
      const useElevenLabs = cantonese || (isMandarin(language) && (voice === MANDARIN_VOICE || voice === VOICE));
      const res = await fetch(`${routerBase}/${useElevenLabs ? "elevenlabs-tts" : "tts"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(
          useElevenLabs
            ? {
                text,
                voiceId: cantonese ? cantoneseVoice(voice) : ELEVENLABS_MANDARIN_VOICE,
                modelId: ELEVENLABS_MODEL,
                languageCode: cantonese ? "yue" : "zh",
                stability: ELEVENLABS_STABILITY,
              }
            : {
                text,
                voice,
                model: MODEL,
                language,
                audioEncoding: "MP3",
                sampleRate: 24000,
                speakingRate,
                synthesisContext: { reasoning: "REASONING_ON", reasoningContext: reasoningContextFor(language) },
              }
        ),
        signal: AbortSignal.timeout(90_000),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(`Voice (router): ${data?.message || data?.error || res.status}`);
      const match = typeof data?.audio === "string" && data.audio.match(/^data:audio\/(?:mpeg|mp3);base64,([A-Za-z0-9+/=\s]+)$/);
      if (!match) throw new Error("Voice (router): no MP3 audio returned.");
      return Buffer.from(match[1].replace(/\s/g, ""), "base64");
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)));
    }
  }
  throw lastError;
}

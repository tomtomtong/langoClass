/** Grok Voice TTS playback speed (0.7–1.5). Slightly above 1.0 sounds more energetic. */
const GROK_GAMEPLAY_TTS_SPEED = 1.12;

/** Inworld speaking rate (0.5–1.5). Slightly above 1.0 sounds more upbeat. */
const INWORLD_GAMEPLAY_SPEAKING_RATE = 1.12;

/** TTS-2 is the model that can write a delivery direction before it speaks. */
const INWORLD_TTS_MODEL = "inworld-tts-2";

// Same words as video-container/voice.mjs. Reasoning reads this with the line
// and writes the tone, pace, and emotion. It is never spoken.
const INWORLD_REASONING_CONTEXT =
  "Uncle Tommy, a warm, playful, slightly cheeky language-class host speaking to adults. Let this line set the emotion, tone, and pace.";

// Mandarin is a designed Inworld voice, so it stays flat unless the note pushes it.
// Cantonese is a different engine (ElevenLabs) whose voice is already comic; this
// note is how Mandarin keeps up. Never spoken.
const INWORLD_MANDARIN_REASONING_CONTEXT =
  "Uncle Tommy speaking Mandarin to adults. Funny variety-show uncle: smiling, cheeky, a little exaggerated, comic timing — lift the playful beat, then ease off. Amused, never a newsreader, never stiff, never sarcastic. Every syllable stays clear for learners. Do not add words or change the line; delivery only.";

function reasoningContextFor(language) {
  const code = String(language || "")
    .trim()
    .toLowerCase()
    .split(/[-_]/)[0];
  return code === "zh" ? INWORLD_MANDARIN_REASONING_CONTEXT : INWORLD_REASONING_CONTEXT;
}

function inworldSynthesisContext(context = INWORLD_REASONING_CONTEXT) {
  const reasoningContext = String(context || "").trim().slice(0, 600);
  return reasoningContext
    ? { reasoning: "REASONING_ON", reasoningContext }
    : { reasoning: "REASONING_ON" };
}

/**
 * Style Grok TTS input for happier, more excited delivery.
 * Uses xAI inline/wrapping speech tags plus livelier punctuation.
 * @param {string} text
 * @param {"question"|"topic"|"announcement"|"feedback"} [purpose]
 */
function styleGrokGameplayTtsText(text, purpose = "question") {
  const trimmed = String(text || "").trim();
  if (!trimmed) return trimmed;
  if (/<(fast|loud|build-intensity|emphasis|whisper|slow|soft)>/.test(trimmed)) {
    return trimmed;
  }

  const lively = addExcitedPunctuation(trimmed, purpose);

  switch (purpose) {
    case "feedback":
      return `<fast><emphasis>${lively}</emphasis></fast>`;
    case "announcement":
      return `<fast><loud>${lively}</loud></fast>`;
    case "topic":
      return `<fast><emphasis>${lively}</emphasis></fast>`;
    case "question":
    default:
      return `<fast><loud>${lively}</loud></fast>`;
  }
}

function addExcitedPunctuation(text, purpose) {
  if (/[!！?？]$/.test(text)) return text;
  if (purpose === "feedback") {
    if (/[.。…]$/.test(text)) return text.replace(/[.。…]+$/, "!");
    return text;
  }
  if (/[.。…]$/.test(text)) return text.replace(/[.。…]+$/, "!");
  return `${text}!`;
}

module.exports = {
  GROK_GAMEPLAY_TTS_SPEED,
  INWORLD_GAMEPLAY_SPEAKING_RATE,
  INWORLD_TTS_MODEL,
  INWORLD_REASONING_CONTEXT,
  INWORLD_MANDARIN_REASONING_CONTEXT,
  reasoningContextFor,
  inworldSynthesisContext,
  styleGrokGameplayTtsText,
  addExcitedPunctuation,
};

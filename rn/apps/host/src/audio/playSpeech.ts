// Plays Tommy's voice from the room (base64 audio in question_tts) on the
// web. Resolves when it ends, fails or is stopped, so the host can tell the
// room to open answers. A browser that blocks autoplay ends it at once.
let current: HTMLAudioElement | null = null;
let finish: (() => void) | null = null;

export function stopSpeech() {
  current?.pause();
  current = null;
  finish?.();
  finish = null;
}

export function playSpeech(base64: string, format = "mp3"): Promise<void> {
  stopSpeech();
  if (!base64 || typeof Audio === "undefined") return Promise.resolve();
  return new Promise((resolve) => {
    const audio = new Audio(`data:audio/${format === "mp3" ? "mpeg" : format};base64,${base64}`);
    current = audio;
    const done = () => {
      if (finish !== done) return;
      finish = null;
      if (current === audio) current = null;
      resolve();
    };
    finish = done;
    audio.onended = done;
    audio.onerror = done;
    audio.play().catch(done);
  });
}

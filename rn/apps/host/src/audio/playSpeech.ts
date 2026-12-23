// Plays Tommy's voice from the room (base64 audio in question_tts) on the
// web. Resolves when it ends, fails or is stopped, so the host can tell the
// room to open answers. A browser that blocks autoplay ends it at once.
import { followSpeechRate } from "./speechRate.ts";

let current: HTMLAudioElement | null = null;
let finish: (() => void) | null = null;

export function stopSpeech() {
  current?.pause();
  current = null;
  finish?.();
  finish = null;
}

export function playSpeech(base64: string, format = "mp3"): Promise<void> {
  if (!base64) {
    stopSpeech();
    return Promise.resolve();
  }
  return playUrl(`data:audio/${format === "mp3" ? "mpeg" : format};base64,${base64}`);
}

// One of Tommy's recorded lines (a URL); resolves when it ends, fails or is stopped.
// `onTime(progress)` follows it, 0 to 1.
export function playUrl(url: string, volume = 1, onTime?: (progress: number) => void): Promise<void> {
  stopSpeech();
  if (!url || typeof Audio === "undefined") return Promise.resolve();
  return new Promise((resolve) => {
    const audio = new Audio(url);
    audio.volume = volume;
    current = audio;
    const unfollow = followSpeechRate((rate) => (audio.playbackRate = rate));
    const done = () => {
      if (finish !== done) return;
      finish = null;
      unfollow();
      if (current === audio) current = null;
      resolve();
    };
    finish = done;
    audio.onended = done;
    audio.onerror = done;
    if (onTime) audio.ontimeupdate = () => audio.duration && onTime(audio.currentTime / audio.duration);
    audio.play().catch(done);
  });
}

// A sound effect (applause, a ding) over whatever plays; nothing waits for it.
export function playEffect(url: string, volume = 1) {
  if (!url || typeof Audio === "undefined") return;
  const audio = new Audio(url);
  audio.volume = volume;
  audio.play().catch(() => {});
}

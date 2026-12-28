// A looping track whose volume can be changed while it plays (the lesson's background music), on
// the web.
export type Loop = { setVolume(volume: number): void; remove(): void };

export function createLoop(url: string, onError?: () => void): Loop {
  if (typeof Audio === "undefined" || !url) return { setVolume() {}, remove() {} };
  const audio = new Audio(url);
  audio.loop = true;
  audio.volume = 0;
  if (onError) audio.addEventListener("error", onError, { once: true });
  let wantPlaying = false;
  const unlock = () => {
    if (wantPlaying && audio.paused) audio.play().catch(() => {});
  };
  if (typeof window !== "undefined") {
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
  }
  return {
    setVolume(volume) {
      const level = Math.max(0, Math.min(1, volume));
      audio.volume = level;
      if (level < 0.002) {
        wantPlaying = false;
        if (!audio.paused) audio.pause();
      } else {
        wantPlaying = true;
        if (audio.paused) audio.play().catch(() => {});
      }
    },
    remove() {
      wantPlaying = false;
      if (typeof window !== "undefined") {
        window.removeEventListener("pointerdown", unlock);
        window.removeEventListener("keydown", unlock);
      }
      audio.pause();
      // Letting the file go is an "error" to the browser: not one of the track's, which may be wanted again.
      if (onError) audio.removeEventListener("error", onError);
      audio.src = "";
    },
  };
}

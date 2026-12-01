// A looping track whose volume can be changed while it plays (the lesson's background music), on
// the web.
export type Loop = { setVolume(volume: number): void; remove(): void };

export function createLoop(url: string): Loop {
  if (typeof Audio === "undefined" || !url) return { setVolume() {}, remove() {} };
  const audio = new Audio(url);
  audio.loop = true;
  audio.volume = 0;
  return {
    setVolume(volume) {
      audio.volume = Math.max(0, Math.min(1, volume));
      if (volume < 0.002) {
        if (!audio.paused) audio.pause();
      } else if (audio.paused) audio.play().catch(() => {});
    },
    remove() {
      audio.pause();
      audio.src = "";
    },
  };
}

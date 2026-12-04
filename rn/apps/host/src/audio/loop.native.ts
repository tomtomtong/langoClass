// A looping track whose volume can be changed while it plays (the lesson's background music), on
// iOS and Android, with expo-audio. It plays alongside Tommy's lines and the sound effects.
import { createAudioPlayer } from "expo-audio";
import { audioMode } from "./playSpeech.native";

export type Loop = { setVolume(volume: number): void; remove(): void };

export function createLoop(url: string): Loop {
  if (!url) return { setVolume() {}, remove() {} };
  let player: ReturnType<typeof createAudioPlayer> | null = null;
  void audioMode();
  try {
    player = createAudioPlayer({ uri: url });
    player.loop = true;
    player.volume = 0;
  } catch {
    player = null;
  }
  return {
    setVolume(volume) {
      if (!player) return;
      player.volume = Math.max(0, Math.min(1, volume));
      if (volume < 0.002) {
        if (player.playing) player.pause();
      } else if (!player.playing) player.play();
    },
    remove() {
      try {
        player?.remove();
      } catch {
        /* already gone */
      }
      player = null;
    },
  };
}

// Plays Tommy's voice from the room (base64 audio in question_tts) on iOS
// and Android: written to a cache file (the players cannot read data: URLs),
// then played with expo-audio. Resolves when it ends, fails or is stopped.
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { File, Paths } from "expo-file-system";

let current: { player: AudioPlayer; file: File } | null = null;
let finish: (() => void) | null = null;
let count = 0;

function release() {
  if (!current) return;
  const { player, file } = current;
  current = null;
  try {
    player.remove();
  } catch {
    /* already gone */
  }
  try {
    file.delete();
  } catch {
    /* already gone */
  }
}

export function stopSpeech() {
  release();
  finish?.();
  finish = null;
}

export async function playSpeech(base64: string, format = "mp3"): Promise<void> {
  stopSpeech();
  if (!base64) return;
  count += 1;
  const file = new File(Paths.cache, `tommy-${Date.now()}-${count}.${format || "mp3"}`);
  try {
    file.create({ overwrite: true });
    file.write(base64, { encoding: "base64" });
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => {});
  } catch {
    return;
  }
  const player = createAudioPlayer({ uri: file.uri });
  current = { player, file };
  await new Promise<void>((resolve) => {
    const done = () => {
      if (finish !== done) return;
      finish = null;
      sub.remove();
      clearTimeout(guard);
      if (current?.player === player) release();
      resolve();
    };
    finish = done;
    const sub = player.addListener("playbackStatusUpdate", (status) => {
      if (status.didJustFinish) done();
    });
    // A clip that never reports its end must not hold the class: the room
    // opens answers by itself too, after a wait.
    const guard = setTimeout(done, 45_000);
    try {
      player.play();
    } catch {
      done();
    }
  });
}

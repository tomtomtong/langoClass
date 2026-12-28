// Plays Tommy's voice from the room (base64 audio in question_tts) on iOS
// and Android: written to a cache file (the players cannot read data: URLs),
// then played with expo-audio. Resolves when it ends, fails or is stopped.
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { File, Paths } from "expo-file-system";
import { followSpeechRate, speechLimit } from "./speechRate.ts";

let current: { player: AudioPlayer; file: File | null } | null = null;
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
    file?.delete();
  } catch {
    /* already gone */
  }
}

// Sound even with the iPad's silent switch on, as a class needs; set once, before the first sound.
let mode: Promise<void> | null = null;
export function audioMode(): Promise<void> {
  if (!mode) mode = setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => {});
  return mode;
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
    await audioMode();
  } catch {
    return;
  }
  await playUri(file.uri, file);
}

// One of Tommy's recorded lines (a URL, or data: audio); resolves when it ends, fails or is
// stopped. `onTime(progress)` follows it, 0 to 1.
export async function playUrl(url: string, volume = 1, onTime?: (progress: number) => void): Promise<void> {
  stopSpeech();
  if (!url) return;
  await audioMode();
  // The players cannot read data: URLs: such a clip goes through a cache file, like playSpeech.
  const data = /^data:audio\/([a-z0-9]+);base64,(.*)$/i.exec(url);
  if (data) {
    count += 1;
    const file = new File(Paths.cache, `tommy-${Date.now()}-${count}.${data[1] === "mpeg" ? "mp3" : data[1]}`);
    try {
      file.create({ overwrite: true });
      file.write(data[2], { encoding: "base64" });
    } catch {
      return;
    }
    return playUri(file.uri, file, volume, onTime);
  }
  await playUri(url, null, volume, onTime);
}

// A piece of a sound file the class listens to (a song, a conversation): from `from` for `seconds`, at its own
// speed, fading in and out over `fade` seconds. Resolves when it ends, fails or is stopped.
export async function playClip(url: string, { from, seconds, fade }: { from: number; seconds: number; fade: number }): Promise<void> {
  stopSpeech();
  if (!url) return;
  await audioMode();
  const player = createAudioPlayer({ uri: url });
  player.volume = fade ? 0 : 1;
  current = { player, file: null };
  await new Promise<void>((resolve) => {
    const done = () => {
      if (finish !== done) return;
      finish = null;
      clearInterval(timer);
      clearTimeout(guard);
      sub.remove();
      if (current?.player === player) release();
      resolve();
    };
    finish = done;
    const sub = player.addListener("playbackStatusUpdate", (status) => {
      if (status.didJustFinish) done();
    });
    const timer = setInterval(() => {
      const t = player.currentTime - from;
      if (fade) player.volume = Math.max(0, Math.min(1, t / fade, (seconds - t) / fade));
      if (t >= seconds) done();
    }, 100);
    // A clip that never loads must not hold the class.
    const guard = setTimeout(done, seconds * 1000 + 15_000);
    void (async () => {
      if (from) await player.seekTo(from).catch(() => {});
      if (finish === done) player.play();
    })().catch(done);
  });
}

// A sound effect (applause, a ding) over whatever plays; nothing waits for it.
export function playEffect(url: string, volume = 1) {
  if (!url) return;
  void audioMode();
  try {
    const player = createAudioPlayer({ uri: url });
    player.volume = volume;
    const sub = player.addListener("playbackStatusUpdate", (status) => {
      if (!status.didJustFinish) return;
      sub.remove();
      player.remove();
    });
    player.play();
  } catch {
    /* no sound, the page still shows */
  }
}

async function playUri(uri: string, file: File | null, volume = 1, onTime?: (progress: number) => void): Promise<void> {
  const player = createAudioPlayer({ uri });
  player.volume = volume;
  current = { player, file };
  await new Promise<void>((resolve) => {
    const done = () => {
      if (finish !== done) return;
      finish = null;
      unfollow();
      sub.remove();
      clearTimeout(guard);
      if (current?.player === player) release();
      resolve();
    };
    finish = done;
    // The players keep the pitch, so a slower Tommy still sounds like himself.
    const unfollow = followSpeechRate((rate) => player.setPlaybackRate(rate));
    const sub = player.addListener("playbackStatusUpdate", (status) => {
      if (onTime && status.duration) onTime(status.currentTime / status.duration);
      if (status.didJustFinish) done();
    });
    // A clip that never reports its end must not hold the class: the room
    // opens answers by itself too, after a wait.
    const guard = setTimeout(done, speechLimit(45_000));
    try {
      player.play();
    } catch {
      done();
    }
  });
}

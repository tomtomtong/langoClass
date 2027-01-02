// The host's sound, as on the old page (public/host.js HOST_SOUND_EFFECTS, HOST_BGM_*, the Sound
// menu): background music on every screen from the first tap, quiet under videos and Uncle Tommy's
// speech (all the way with audio isolation on, else to a murmur), short effects on Next and Back,
// and the music and effects switches and volumes, remembered on this device. On the web with
// <audio>, on iOS and Android with expo-audio (audio/loop.native.ts, audio/playSpeech.native.ts).
import { useEffect, useSyncExternalStore } from "react";
import { createLoop, type Loop } from "./audio/loop";
import { playEffect as playClip } from "./audio/playSpeech";
import { loadJson, saveJson } from "./storage";

const KEY = "lango_host_sound";
const BGM = [
  { src: "/assets/bgm/BGM_1.mp3", trim: 1 },
  { src: "/assets/bgm/BGM_2.mp3", trim: 0.68 },
];
// The old page's music level at the slider's starting point (30 of 100 is 0.2).
const BGM_LEVEL_PER_STEP = 0.2 / 30;
const FADE_PER_TICK = 0.2 / 7; // about 700 ms from full to silent, in 100 ms steps

export const EFFECTS = {
  loginSuccess: { src: "/assets/soundeffect/login_success.mp3", trim: 0.38 },
  loginFail: { src: "/assets/soundeffect/login_fail.mp3", trim: 0.37 },
  joined: { src: "/assets/soundeffect/login_success.mp3", trim: 0.5 },
  startSession: { src: "/assets/soundeffect/Start.mp3", trim: 1 },
  letsGo1: { src: "/assets/soundeffect/uncletommy_letsgo_1.mp3", trim: 0.39 },
  letsGo2: { src: "/assets/soundeffect/uncletommy_letsgo_2.mp3", trim: 0.6 },
  pageNext: { src: "/assets/soundeffect/Page_nextbutton.mp3", trim: 0.62 },
  pageBack: { src: "/assets/soundeffect/Page_Backforward.mp3", trim: 1 },
};
export type Effect = keyof typeof EFFECTS;

export type SoundState = { bgmOn: boolean; bgmVolume: number; effectsOn: boolean; effectsVolume: number };
const saved = loadJson<Partial<SoundState>>(KEY, {});
let state: SoundState = {
  bgmOn: saved.bgmOn !== false,
  bgmVolume: typeof saved.bgmVolume === "number" ? saved.bgmVolume : 30,
  effectsOn: saved.effectsOn !== false,
  effectsVolume: typeof saved.effectsVolume === "number" ? saved.effectsVolume : 100,
};
const listeners = new Set<() => void>();
function emit() {
  listeners.forEach((fn) => fn());
}

export function setSound(patch: Partial<SoundState>) {
  state = { ...state, ...patch };
  saveJson(KEY, state);
  emit();
}

export function useSound(): SoundState {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => state,
    () => state
  );
}

let origin = "";
export function soundOrigin(value: string) {
  origin = value.replace(/\/+$/, "");
}

export function playEffect(name: Effect) {
  if (!origin || !state.effectsOn) return;
  const effect = EFFECTS[name];
  playClip(`${origin}${effect.src}`, Math.max(0, Math.min(1, (state.effectsVolume / 100) * effect.trim)));
}

// Who wants the music down: "duck" under a video or speech, "silence" where a screen plays its own.
const holds = new Map<number, "duck" | "silence">();
let nextHold = 1;
let isolation = true;

export function useSoundHold(kind: "duck" | "silence", active: boolean) {
  useEffect(() => {
    if (!active) return;
    const id = nextHold++;
    holds.set(id, kind);
    return () => {
      holds.delete(id);
    };
  }, [kind, active]);
}

// Runs the music; mounted once for the whole app (app/_layout.tsx).
export function useBackgroundMusic(appOrigin: string, audioIsolation: boolean, enabled: boolean) {
  isolation = audioIsolation;
  useEffect(() => {
    soundOrigin(appOrigin);
  }, [appOrigin]);
  useEffect(() => {
    if (!enabled || !appOrigin) return;
    const track = BGM[Math.floor(Math.random() * BGM.length)];
    const loop: Loop = createLoop(`${appOrigin.replace(/\/+$/, "")}${track.src}`);
    let now = 0;
    const timer = setInterval(() => {
      const kinds = [...holds.values()];
      let target = state.bgmOn ? state.bgmVolume * BGM_LEVEL_PER_STEP : 0;
      if (kinds.includes("silence")) target = 0;
      else if (kinds.includes("duck")) target = Math.min(target, isolation ? 0 : 0.06);
      target *= track.trim;
      const next = now < target ? Math.min(target, now + FADE_PER_TICK) : Math.max(target, now - FADE_PER_TICK);
      // Every tick, so the music starts once the browser allows it (after the first tap).
      loop.setVolume(next);
      now = next;
    }, 100);
    return () => {
      clearInterval(timer);
      loop.remove();
    };
  }, [appOrigin, enabled]);
}

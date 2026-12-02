// The lesson's background music and background on the big screen (public/autoclass.js).
// Music plays from the moment the lesson is open until it ends, only while the video is paused,
// lower while Tommy talks; the Music button mutes it. Both choices are remembered on this device.
import { useCallback, useState } from "react";
import { Platform } from "react-native";
import { Autoclass } from "@lango/core";
import { useBgm } from "./useBgm";
import { useSoundHold } from "./sound";
import { loadJson, saveJson } from "./storage";

const LOOK_KEY = "lango_host_autoclass_look";
type Look = { background: string; blur: number };

// A see-through video (cues.videoAlpha) is a WebM, which only some browsers play: not Safari, and
// not the iPad or Android players. Elsewhere the lesson's own background stays.
export function playsSeeThrough(): boolean {
  if (Platform.OS !== "web" || typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return !(/safari/i.test(ua) && !/chrome|chromium|crios|edg|android/i.test(ua));
}

export function useLessonLook({ origin, active, ended, videoPlaying, talking }: { origin: string; active: boolean; ended: boolean; videoPlaying: boolean; talking: boolean }) {
  const [look, setLook] = useState<Look>(() => ({ background: "", blur: 8, ...loadJson<Partial<Look>>(LOOK_KEY, {}) }));
  const update = useCallback((patch: Partial<Look>) => {
    setLook((prev) => {
      const next = { ...prev, ...patch };
      saveJson(LOOK_KEY, next);
      return next;
    });
  }, []);

  // ---- Music: only while the video is paused, lower while Tommy talks ----
  // The lesson plays its own music, so the app's music stays quiet here.
  useSoundHold("silence", active);
  const music = useBgm({
    origin,
    active,
    level: () => Autoclass.bgmTarget({ muted: false, ended, videoPlaying, talking }),
  });

  return {
    muted: music.muted,
    toggleMusic: music.toggleMusic,
    background: Autoclass.BACKGROUNDS.find((b) => b.id === look.background) || Autoclass.BACKGROUNDS[0],
    blur: look.blur,
    setBackground: (id: string) => update({ background: id }),
    setBlur: (blur: number) => update({ blur }),
  };
}

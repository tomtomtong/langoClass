// The lesson's background music and background on the big screen (public/autoclass.js).
// Music plays from the moment the lesson is open until its last page is left, only while the video is paused,
// lower while Tommy talks and on the last page; the Music button mutes it. Subtitles and how fast Tommy talks are here too.
// The choices are remembered on this device.
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";
import { Autoclass } from "@lango/core";
import { useBgm } from "./useBgm";
import { useSoundHold } from "./sound";
import { setSpeechRate } from "./audio/speechRate.ts";
import { loadJson, saveJson } from "./storage";

const LOOK_KEY = "lango_host_autoclass_look";
type Look = { background: string; blur: number; subtitles: boolean; rate: number };

// A see-through video (cues.videoAlpha) is a WebM, which only some browsers play: not Safari, and
// not the iPad or Android players. Elsewhere the lesson's own background stays.
export function playsSeeThrough(): boolean {
  if (Platform.OS !== "web" || typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return !(/safari/i.test(ua) && !/chrome|chromium|crios|edg|android/i.test(ua));
}

export function useLessonLook({ origin, active, ended, videoPlaying, talking, bgm = null }: { origin: string; active: boolean; ended: boolean; videoPlaying: boolean; talking: boolean; bgm?: Autoclass.BgmChoice }) {
  const [look, setLook] = useState<Look>(() => ({ background: "", blur: 8, subtitles: true, rate: 1, ...loadJson<Partial<Look>>(LOOK_KEY, {}) }));
  const update = useCallback((patch: Partial<Look>) => {
    setLook((prev) => {
      const next = { ...prev, ...patch };
      saveJson(LOOK_KEY, next);
      return next;
    });
  }, []);

  // ---- How fast Tommy talks, while the lesson is open ----
  const rate = Autoclass.speechRateOf(look.rate);
  useEffect(() => {
    setSpeechRate(rate);
    return () => setSpeechRate(1);
  }, [rate]);

  // ---- Music: soft bed while Tommy teaches/talks, fuller while the class answers or waits ----
  // The lesson plays its own music, so the app's music stays quiet here.
  useSoundHold("silence", active);
  const music = useBgm({
    origin,
    active,
    choice: bgm, // the scene on screen's own music, when the lesson asks for one
    level: () => {
      const speaking = talking || videoPlaying;
      return Autoclass.bgmTarget({
        muted: false,
        ended,
        videoPlaying: false,
        talking: speaking,
        volume: Autoclass.BGM_VOLUME,
      });
    },
  });

  return {
    muted: music.muted,
    toggleMusic: music.toggleMusic,
    background: Autoclass.BACKGROUNDS.find((b) => b.id === look.background) || Autoclass.BACKGROUNDS[0],
    blur: look.blur,
    subtitles: look.subtitles !== false,
    rate,
    setBackground: (id: string) => update({ background: id }),
    setBlur: (blur: number) => update({ blur }),
    setSubtitles: (subtitles: boolean) => update({ subtitles }),
    setRate: (next: number) => update({ rate: next }),
  };
}

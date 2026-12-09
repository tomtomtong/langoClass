// Background music on the big screen (public/host.js HOST_BGM_*): one of the BGM tracks, looping,
// faded to whatever level the screen wants (`level`, before the Music button) every 100 ms. The
// Music button mutes it, and that choice is remembered on this device for every screen.
import { useCallback, useEffect, useRef, useState } from "react";
import { Autoclass } from "@lango/core";
import { createLoop, type Loop } from "./audio/loop";
import { loadJson, saveJson } from "./storage";

const MUSIC_KEY = "lango_host_music";

export function useBgm({ origin, active, level }: { origin: string; active: boolean; level: () => number }) {
  const [muted, setMuted] = useState<boolean>(() => !!loadJson<{ muted?: boolean }>(MUSIC_KEY, {}).muted);
  const toggleMusic = useCallback(() => {
    setMuted((prev) => {
      saveJson(MUSIC_KEY, { muted: !prev });
      return !prev;
    });
  }, []);

  const want = useRef({ muted, level });
  want.current = { muted, level };
  useEffect(() => {
    if (!active || !origin) return;
    const track = Autoclass.BGM_TRACKS[Math.floor(Math.random() * Autoclass.BGM_TRACKS.length)];
    const loop: Loop = createLoop(Autoclass.lessonMediaUrl(origin, track.src));
    let now = 0;
    const timer = setInterval(() => {
      const target = want.current.muted ? 0 : Math.max(0, want.current.level()) * track.trim;
      const next = Autoclass.bgmStep(now, target);
      if (next !== now || target === 0 || next > 0) loop.setVolume(next);
      now = next;
    }, 100);
    return () => {
      clearInterval(timer);
      loop.remove();
    };
  }, [active, origin]);

  return { muted, toggleMusic };
}

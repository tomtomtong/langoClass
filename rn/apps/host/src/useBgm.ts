// Background music on the big screen (public/host.js HOST_BGM_*): one of the BGM tracks, looping,
// faded to whatever level the screen wants (`level`, before the Music button) every 100 ms. The
// Music button mutes it, and that choice is remembered on this device for every screen.
//
// A lesson played from its script can ask for other music scene by scene (`choice`: a track, "silent", or
// null for the usual track). The track that was playing fades out as the new one fades in. A track that
// fails to load is replaced by the usual one.
import { useCallback, useEffect, useRef, useState } from "react";
import { Autoclass } from "@lango/core";
import { createLoop, type Loop } from "./audio/loop";
import { loadJson, saveJson } from "./storage";

const MUSIC_KEY = "lango_host_music";

type Slot = { loop: Loop; now: number; trim: number };

export function useBgm({ origin, active, level, choice = null }: { origin: string; active: boolean; level: () => number; choice?: Autoclass.BgmChoice }) {
  const [muted, setMuted] = useState<boolean>(() => !!loadJson<{ muted?: boolean }>(MUSIC_KEY, {}).muted);
  const toggleMusic = useCallback(() => {
    setMuted((prev) => {
      saveJson(MUSIC_KEY, { muted: !prev });
      return !prev;
    });
  }, []);

  const want = useRef({ muted, level, choice });
  want.current = { muted, level, choice };
  useEffect(() => {
    if (!active || !origin) return;
    const usual = Autoclass.BGM_TRACKS[Math.floor(Math.random() * Autoclass.BGM_TRACKS.length)];
    const slots = new Map<string, Slot>();
    const failed = new Set<string>();
    const slotFor = (src: string, trim: number) => {
      let slot = slots.get(src);
      if (!slot) {
        slot = { loop: createLoop(Autoclass.lessonMediaUrl(origin, src), () => failed.add(src)), now: 0, trim };
        slots.set(src, slot);
      }
      return slot;
    };
    const timer = setInterval(() => {
      const c = want.current.choice;
      const wanted = c === "silent" ? null : c && !failed.has(c.src) ? c : usual;
      const base = want.current.muted || !wanted ? 0 : Math.max(0, want.current.level());
      const soft = !!c && c !== "silent" && !!c.soft;
      if (wanted) slotFor(wanted.src, wanted.trim);
      for (const [src, slot] of slots) {
        const isWanted = src === wanted?.src;
        const target = isWanted ? (soft ? Math.min(base, Autoclass.BGM_SOFT_VOLUME) : base) * slot.trim : 0;
        const next = Autoclass.bgmStep(slot.now, target);
        if (next !== slot.now || target === 0 || next > 0) slot.loop.setVolume(next);
        slot.now = next;
        if (!isWanted && next === 0) {
          slot.loop.remove();
          slots.delete(src);
        }
      }
    }, 100);
    return () => {
      clearInterval(timer);
      for (const slot of slots.values()) slot.loop.remove();
      slots.clear();
    };
  }, [active, origin]);

  return { muted, toggleMusic };
}

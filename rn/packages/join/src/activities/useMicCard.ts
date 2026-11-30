// The microphone, asked for once, kindly, after joining (lesson rules,
// public/join-awake.js). The system's own permission box would otherwise pop
// up the first time anything records: the worst moment, with a question open
// and the clock running, and a wrong tap on "Don't allow" blocks the class.
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Linking, Platform } from "react-native";
import type { PlayerState } from "@lango/core";
import type { Recorder } from "../audio/types.ts";

export type MicCardRoom = {
  shown: boolean;
  view: "ask" | "blocked" | "done";
  busy: boolean;
  // Only an app can open its own settings page; a browser cannot.
  canOpenSettings: boolean;
  allow(): void;
  openSettings(): void;
  close(): void;
};

// Screens where a card does not get in the way of an answer.
const CALM = new Set(["waiting", "watch", "results", "fastResults", "finished"]);
const DONE_MS = 1800;

export function useMicCard(recorder: Recorder, state: PlayerState): MicCardRoom {
  const [view, setView] = useState<"hidden" | "ask" | "blocked" | "done">("hidden");
  const [busy, setBusy] = useState(false);
  const offered = useRef(false);
  const seated = !!state.seat;

  useEffect(() => {
    if (!seated || offered.current || !recorder.permission || !recorder.requestPermission) return;
    offered.current = true;
    recorder
      .permission()
      .then((permission) => {
        if (permission !== "granted") setView(permission === "denied" ? "blocked" : "ask");
      })
      .catch(() => {});
  }, [seated, recorder]);

  // Back from the Settings app: check again.
  useEffect(() => {
    if (view !== "blocked" || !recorder.permission) return;
    const sub = AppState.addEventListener("change", (next) => {
      if (next !== "active") return;
      recorder.permission?.().then((permission) => {
        if (permission === "granted") setView("done");
      });
    });
    return () => sub.remove();
  }, [view, recorder]);

  useEffect(() => {
    if (view !== "done") return;
    const timer = setTimeout(() => setView("hidden"), DONE_MS);
    return () => clearTimeout(timer);
  }, [view]);

  const allow = useCallback(async () => {
    if (!recorder.requestPermission) return;
    setBusy(true);
    const ok = await recorder.requestPermission().catch(() => false);
    setBusy(false);
    setView(ok ? "done" : "blocked");
  }, [recorder]);

  const openSettings = useCallback(() => {
    Linking.openSettings().catch(() => {});
  }, []);

  const close = useCallback(() => setView("hidden"), []);

  return {
    shown: view !== "hidden" && CALM.has(state.screen.name),
    view: view === "hidden" ? "ask" : view,
    busy,
    canOpenSettings: Platform.OS !== "web",
    allow,
    openSettings,
    close,
  };
}

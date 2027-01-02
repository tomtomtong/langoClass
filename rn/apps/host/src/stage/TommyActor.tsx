// Uncle Tommy, drawn live: 22 gestures, he blinks and breathes, and his mouth follows his recording. The puppet is the web
// page's own (public/autoclass-tommy.js, drawn on a canvas); until it is there, and on iPad and Android, the same pose
// is a still picture. Every pose is 360 x 504 with his feet on the same spot.
import { createElement, useEffect, useRef, useState } from "react";
import { Platform, View, type StyleProp, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import { Autoclass } from "@lango/core";
import { audioCtx } from "../audio/sfx.ts";
import { followVoice } from "../audio/voiceNow.ts";
import { STILL, type TommyPose } from "./tommyPoses.ts";

export const TOMMY_RATIO = 504 / 360;
const STILLS: Partial<Record<TommyPose, number>> = {
  idle: require("../../assets/tommy/idle.webp"),
  wave: require("../../assets/tommy/wave.webp"),
  ask: require("../../assets/tommy/ask.webp"),
  explain: require("../../assets/tommy/explain.webp"),
  point: require("../../assets/tommy/point.webp"),
  idea: require("../../assets/tommy/idea.webp"),
  listen: require("../../assets/tommy/listen.webp"),
  read: require("../../assets/tommy/read.webp"),
  thanks: require("../../assets/tommy/thanks.webp"),
  think: require("../../assets/tommy/think.webp"),
  cheer: require("../../assets/tommy/cheer.webp"),
  praise: require("../../assets/tommy/praise.webp"),
};

type Puppet = { pose(name: string): void; voice(audio: HTMLAudioElement | null, context?: AudioContext | null, scene?: string, text?: string): void; pause(value: boolean): void; destroy(): void };
type Stagehand = { create(canvas: HTMLCanvasElement, src: (pose: string) => string): Puppet };
const stagehand = () => (globalThis as { LangoTommy?: Stagehand }).LangoTommy;

let loading: Promise<boolean> | null = null;
function loadPuppet(origin: string): Promise<boolean> {
  if (Platform.OS !== "web" || typeof document === "undefined") return Promise.resolve(false);
  if (stagehand()) return Promise.resolve(true);
  loading ||= new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = Autoclass.lessonMediaUrl(origin, "/autoclass-tommy.js");
    script.onload = () => resolve(!!stagehand());
    script.onerror = () => {
      loading = null; // the next Tommy on screen tries again
      resolve(false);
    };
    document.head.append(script);
  });
  return loading;
}

// Fetched while the class waits, so he is there at once when the lesson opens.
export function warmTommy(origin: string) {
  void loadPuppet(origin).then((ok) => {
    if (ok) for (const pose of Object.keys(STILLS)) new window.Image().src = Autoclass.lessonMediaUrl(origin, `/assets/tommy/${pose}.webp`);
  });
}

// `bust`: head and shoulders filling a box of `width`, cut off at the bottom; otherwise the whole figure. `scene`: the
// kind of page, for the gestures he adds to a line. `quiet`: someone else is speaking. `waiting`: out of sight.
export function TommyActor({ pose, width, bust = false, scene = "", origin = "", quiet = false, waiting = false, style, testID }: {
  pose: TommyPose; width: number; bust?: boolean; scene?: string; origin?: string; quiet?: boolean; waiting?: boolean; style?: StyleProp<ViewStyle>; testID?: string;
}) {
  const [ready, setReady] = useState(() => !!stagehand());
  const puppet = useRef<Puppet | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    let on = true;
    if (!ready) void loadPuppet(origin).then((ok) => on && ok && setReady(true));
    return () => {
      on = false;
    };
  }, [origin, ready]);
  useEffect(() => {
    if (!ready || !canvas.current) return;
    const actor = stagehand()!.create(canvas.current, (name) => Autoclass.lessonMediaUrl(origin, `/assets/tommy/${name}.webp`));
    puppet.current = actor;
    return () => {
      puppet.current = null;
      actor.destroy();
    };
  }, [ready, origin]);
  useEffect(() => puppet.current?.pose(pose), [pose, ready, origin]);
  useEffect(() => puppet.current?.pause(waiting), [waiting, ready, origin]);
  useEffect(() => {
    if (!ready || quiet || waiting) return;
    const stop = followVoice((voice) => puppet.current?.voice(voice?.audio ?? null, voice && audioCtx(), scene, voice?.text));
    return () => {
      stop();
      puppet.current?.voice(null);
    };
  }, [ready, origin, quiet, waiting, scene]);

  // Head and shoulders are drawn larger than the box: his hands may reach past its sides.
  const w = bust ? width * 1.3 : width;
  const h = w * TOMMY_RATIO;
  const figure = ready
    ? createElement("canvas", { ref: canvas, "aria-hidden": true, style: { display: "block", width: w, height: h, pointerEvents: "none" } })
    : <Image source={STILLS[STILL[pose] || pose] || STILLS.idle} style={{ width: w, height: h }} contentFit="contain" accessibilityIgnoresInvertColors />;
  return (
    <View pointerEvents="none" accessible={false} style={[{ width, height: bust ? width * 1.07 : h }, style]} testID={testID}>
      {bust ? <View style={{ position: "absolute", left: (width - w) / 2, top: 0, width: w, height: width * 1.07, overflow: "hidden" }}>{figure}</View> : figure}
    </View>
  );
}

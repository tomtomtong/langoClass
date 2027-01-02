// A short preview of the lesson, playing round and round while the class comes in: the start of its
// films, its pictures and the names of its parts (@lango/core host/preview.ts picks them). It takes the
// size it is given and everything on it follows its width. The films start silent, under the music.
import { createElement, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { VideoView, useVideoPlayer } from "expo-video";
import Svg, { Path, Rect } from "react-native-svg";
import type { PreviewClip } from "@lango/core";
import { useI18n } from "@lango/ui";
import { FocusPressable } from "../FocusPressable.tsx";
import { useHostSession } from "../HostSession.tsx";
import { mediaUrl } from "../mediaUrl.ts";
import { useSoundHold } from "../sound.ts";
import { web } from "./css.ts";
import { prefersReducedMotion } from "./Impact.tsx";
import { T } from "./kit.tsx";
import { colourOf } from "./Poster.tsx";

const STILL_MS = 5500;
const FILM_MS = 15000;
// A film that has not started by then is left out.
const FILM_WAIT_MS = 9000;
const FADE_MS = 650;
// A drawing that is still not there by then is left out: its title goes on a card.
const SCENE_WAIT_MS = 15000;

// A film that will not play is left out; a picture or drawing that will not load leaves its title on a
// card, once for each title. The drawings are web pages (Scene below), so the iPad and TV apps have the card. With "reduce motion" on, the films stay out as long as there is something else.
function playable(all: PreviewClip[], bad: string[]): PreviewClip[] {
  const good = all
    .filter((clip) => clip.kind === "still" || !bad.includes(clip.url))
    .map((clip) => (bad.includes(clip.url) ? { ...clip, url: "" } : clip))
    .map((clip) => (clip.scene && (Platform.OS !== "web" || bad.includes(clip.scene)) ? { ...clip, scene: "" } : clip))
    .map((clip) => (clip.behind && bad.includes(clip.behind) ? { ...clip, behind: "" } : clip))
    .filter((clip, i, list) => clip.url || clip.scene || (clip.title && list.findIndex((other) => other.title === clip.title) === i));
  const stills = good.filter((clip) => clip.kind === "still");
  const clips = prefersReducedMotion() && stills.length ? stills : good;
  // Nothing at all came through: the first title, on its own.
  return clips.length ? clips : all.slice(0, 1).map((clip) => ({ ...clip, kind: "still", url: "" }));
}

type Shown = { key: number; clip: PreviewClip };

export function LessonReel({ clips: all, label, still, glow, style }: {
  clips: PreviewClip[];
  label?: string;
  // The elderly look: the pictures stay put and only fade into each other.
  still?: boolean;
  // Light from the picture falls on the wall behind the screen.
  glow?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { t } = useI18n();
  const { origin } = useHostSession();
  const calm = still || prefersReducedMotion();
  const [bad, setBad] = useState<string[]>([]);
  const clips = useMemo(() => playable(all, bad), [all, bad]);
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const [loud, setLoud] = useState(false);
  // The clip on the screen, over the one it is fading out of.
  const count = useRef(0);
  const [layers, setLayers] = useState<Shown[]>([]);
  // The one after it, got ready out of sight (a film is not): with its key, it becomes the next layer as it is.
  const [ahead, setAhead] = useState<Shown | null>(null);
  const index = clips.length ? at % clips.length : 0;
  const clip = clips[index];
  const id = clip ? `${clip.kind} ${clip.url || clip.scene || ""} ${clip.title}` : "";
  useEffect(() => {
    if (!clip) return;
    const next = { key: ++count.current, clip };
    setLayers((before) => [...before.slice(-1), next]);
    const after = clips[(index + 1) % clips.length];
    setAhead(clips.length > 1 && after.kind === "still" ? { key: next.key + 1, clip: after } : null);
    const timer = setTimeout(() => setLayers([next]), FADE_MS + 60);
    return () => clearTimeout(timer);
    // A new turn of the same clip is a new layer too.
  }, [id, at]);
  const top = layers[layers.length - 1];

  // How far the clip is: moves its segment and, at the end, the reel. A film counts from its first picture,
  // a drawing from when it is there.
  const [ready, setReady] = useState<number[]>([]);
  const arrived = useCallback((key: number) => setReady((keys) => (keys.includes(key) ? keys : [...keys.slice(-3), key])), []);
  const run = useRef(new Animated.Value(0)).current;
  const far = useRef(0);
  const one = clips.length < 2;
  const going = !!top && !paused && (top.clip.kind === "film" || (top.clip.scene && !one) ? ready.includes(top.key) : !one);
  const next = useCallback(() => setAt((n) => n + 1), []);
  // The clip on the screen stays until the drawing after it is there: never an empty screen.
  const [over, setOver] = useState(0);
  const waiting = !!ahead?.clip.scene && !ready.includes(ahead.key);
  useEffect(() => {
    if (top && over === top.key && !waiting && !paused) next();
  }, [over, top?.key, waiting, paused, next]);
  useEffect(() => {
    far.current = 0;
    run.setValue(0);
  }, [top?.key, run]);
  useEffect(() => {
    if (!going || !top) return;
    const length = top.clip.kind === "film" ? FILM_MS : STILL_MS;
    const move = Animated.timing(run, { toValue: 1, duration: length * (1 - far.current), easing: Easing.linear, useNativeDriver: false });
    move.start(({ finished }) => finished && setOver(top.key));
    return () => run.stopAnimation((value) => (far.current = value));
  }, [going, top?.key, run]);

  const filmOn = top?.clip.kind === "film" && !paused;
  useSoundHold("duck", filmOn && loud);
  const fail = useCallback((url: string) => setBad((list) => (list.includes(url) ? list : [...list, url])), []);
  if (!clip) return null;
  const k = width / 1000;
  // The smallest words and buttons: the elderly page has its own floor (docs/host-tabs-plan.md 10).
  const least = still ? 24 : 20;
  const knob = Math.max(still ? 64 : 48, 60 * k);
  const lit = top?.clip.kind === "still" ? top.clip.url || top.clip.behind : "";
  const light = glow && lit ? mediaUrl(origin, lit) : "";
  return (
    <View style={style} onLayout={(event) => setWidth(event.nativeEvent.layout.width)} testID="lesson-reel">
      {glow && (
        <View style={[s.glow, BLUR]} pointerEvents="none">
          {!!light && <Image source={{ uri: light }} style={StyleSheet.absoluteFill} contentFit="cover" transition={FADE_MS} accessible={false} />}
        </View>
      )}
      <View style={[s.screen, { borderRadius: 30 * k }]}>
        {width > 0 &&
          [...layers, ...(ahead && top && ahead.key > top.key ? [ahead] : [])].map((layer) => (
            <Layer key={layer.key} first={layer.key === 1} on={layer !== ahead}>
              {layer.clip.kind === "film" ? (
                <Film
                  url={mediaUrl(origin, layer.clip.url)}
                  on={layer === top && !paused}
                  loud={loud && layer === top}
                  onReady={() => arrived(layer.key)}
                  onEnd={next}
                  onFail={() => fail(layer.clip.url)}
                />
              ) : layer.clip.scene ? (
                <Scene
                  clip={layer.clip}
                  origin={origin}
                  on={layer !== ahead}
                  paused={paused}
                  still={calm}
                  onReady={() => arrived(layer.key)}
                  onFail={() => {
                    fail(layer.clip.scene!);
                    arrived(layer.key);
                  }}
                />
              ) : !layer.clip.url && layer.clip.behind ? (
                <Behind uri={mediaUrl(origin, layer.clip.behind)} onFail={() => fail(layer.clip.behind!)} />
              ) : (
                <Still clip={layer.clip} uri={mediaUrl(origin, layer.clip.url)} paused={paused || layer === ahead} calm={calm} k={k} onFail={() => fail(layer.clip.url)} />
              )}
              <Words clip={layer.clip.scene && !ready.includes(layer.key) ? { ...layer.clip, scene: "" } : layer.clip} k={k} least={least} segments={!one} />
            </Layer>
          ))}
        {width > 0 && (
          <>
            {!!label && <View style={[s.tag, { left: 28 * k, top: 26 * k, paddingHorizontal: Math.max(10, 20 * k), paddingVertical: 9 * k, maxWidth: width - 66 * k - 2 * knob }]}>
              <T size={Math.max(least, 24 * k)} color="#FECA57" lines={1}>
                {label}
              </T>
            </View>}
            <View style={[s.buttons, { right: 24 * k, top: 22 * k, gap: 12 * k }]}>
              {clips.some((item) => item.kind === "film") && (
                <Knob size={knob} label={t(loud ? "video.mute" : "video.unmute")} onPress={() => setLoud(!loud)} testID="reel-sound">
                  <Path d="M4 9.5v5h3.6L12 18.5V5.5L7.6 9.5z" fill="#FFFFFF" />
                  <Path d={loud ? "M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" : "M15.5 9.5l5 5M20.5 9.5l-5 5"} stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" fill="none" />
                </Knob>
              )}
              {(!one || clip.kind === "film") && (
                <Knob size={knob} label={t(paused ? "video.play" : "video.pause")} onPress={() => setPaused(!paused)} testID="reel-pause">
                  {paused ? <Path d="M8 5v14l11-7z" fill="#FFFFFF" /> : [6.5, 13.5].map((x) => <Rect key={x} x={x} y={5} width={4} height={14} rx={1.3} fill="#FFFFFF" />)}
                </Knob>
              )}
            </View>
            {!one && (
              <View style={[s.segments, { left: 32 * k, right: 32 * k, bottom: 24 * k, gap: 8 * k }]} accessible={false}>
                {clips.map((_, i) => (
                  <View key={i} style={[s.segment, { height: Math.max(4, 6 * k) }]}>
                    {i <= index && <Animated.View style={[s.filled, { width: i < index ? "100%" : run.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} />}
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </View>
    </View>
  );
}

function Layer({ first, on, children }: { first: boolean; on: boolean; children: ReactNode }) {
  const v = useRef(new Animated.Value(first || (on && prefersReducedMotion()) ? 1 : 0)).current;
  useEffect(() => {
    if (on) Animated.timing(v, { toValue: 1, duration: prefersReducedMotion() ? 0 : FADE_MS, useNativeDriver: true }).start();
  }, [v, on]);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: v }]} aria-hidden={!on}>
      {children}
    </Animated.View>
  );
}

// A picture, slowly coming closer. One that is not as wide as the screen is shown whole, over a
// blurred copy of itself. With no picture, the card's own colour.
function Still({ clip, uri, paused, calm, k, onFail }: { clip: PreviewClip; uri: string; paused: boolean; calm: boolean; k: number; onFail: () => void }) {
  const [shape, setShape] = useState(0);
  const v = useRef(new Animated.Value(0)).current;
  const far = useRef(0);
  useEffect(() => {
    if (calm || paused) return;
    Animated.timing(v, { toValue: 1, duration: (STILL_MS + FADE_MS) * (1 - far.current), easing: Easing.linear, useNativeDriver: true }).start();
    return () => v.stopAnimation((value) => (far.current = value));
  }, [v, calm, paused]);
  const whole = shape > 0 && (shape < 1.45 || shape > 2.2);
  return (
    <View style={[StyleSheet.absoluteFill, s.behind]}>
      <LinearGradient colors={colourOf(clip.title)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {!!uri && (
        <>
          <Image source={{ uri }} style={s.spill} contentFit="cover" blurRadius={36} accessible={false} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(10,14,34,0.42)" }]} />
          <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, whole ? 1.05 : 1.1] }) }] }]}>
            <Image source={{ uri }} style={[StyleSheet.absoluteFill, whole && { margin: 20 * k }]} contentFit={whole ? "contain" : "cover"} onLoad={(event) => setShape(event.source.width / Math.max(1, event.source.height))} onError={onFail} accessible={false} />
          </Animated.View>
        </>
      )}
    </View>
  );
}

// The course's picture, blurred and dimmed, under the words of a card.
function Behind({ uri, onFail }: { uri: string; onFail: () => void }) {
  return (
    <View style={[StyleSheet.absoluteFill, s.behind, { backgroundColor: "#0B1030" }]}>
      <Image source={{ uri }} style={s.spill} contentFit="cover" blurRadius={22} onError={onFail} accessible={false} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(10,14,34,0.5)" }]} />
    </View>
  );
}

// A part's own animated drawing (public/autoclass-scene-frame.html), over the course's picture until it is
// drawn. It starts to move when it is `on` the screen. Nothing in it can be pressed or reached with the keys.
function Scene({ clip, origin, on, paused, still, onReady, onFail }: { clip: PreviewClip; origin: string; on: boolean; paused: boolean; still: boolean; onReady: () => void; onFail: () => void }) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const go = on && !clip.held && !still;
  const now = useRef({ go, paused, onReady, onFail });
  now.current = { go, paused, onReady, onFail };
  const post = (message: object) => frame.current?.contentWindow?.postMessage(message, "*");
  const tell = () => {
    post({ cf: "pause", paused: now.current.paused });
    if (now.current.go) post({ cf: "scene", go: true });
  };
  useEffect(tell, [paused, go]);
  useEffect(() => {
    const timer = setTimeout(() => now.current.onFail(), SCENE_WAIT_MS);
    const hear = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      if (event.data?.cf === "scene-error") now.current.onFail();
      if (event.data?.cf === "scene-ready") {
        clearTimeout(timer);
        tell();
        now.current.onReady();
      }
    };
    window.addEventListener("message", hear);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("message", hear);
    };
  }, []);
  const src = `${mediaUrl(origin, "/autoclass-scene-frame.html")}?scene=${encodeURIComponent(clip.scene || "")}&wide=1${still && !clip.held ? "&still=1" : "&hold=1"}`;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {clip.behind ? <Behind uri={mediaUrl(origin, clip.behind)} onFail={() => {}} /> : <LinearGradient colors={colourOf(clip.title)} style={StyleSheet.absoluteFill} />}
      <View style={StyleSheet.absoluteFill}>
        {createElement("iframe", { ref: (el: HTMLIFrameElement | null) => (frame.current = el), src, title: clip.title, tabIndex: -1, "aria-hidden": true, onLoad: tell, style: { width: "100%", height: "100%", border: 0, display: "block", pointerEvents: "none" } } as any)}
      </View>
    </View>
  );
}

function Film({ url, on, loud, onReady, onEnd, onFail }: { url: string; on: boolean; loud: boolean; onReady: () => void; onEnd: () => void; onFail: () => void }) {
  const player = useVideoPlayer(url, (made) => {
    made.muted = true;
    made.loop = false;
    made.play();
  });
  const calls = useRef({ onReady, onEnd, onFail });
  calls.current = { onReady, onEnd, onFail };
  useEffect(() => {
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      calls.current.onReady();
    };
    const timer = setTimeout(() => started || calls.current.onFail(), FILM_WAIT_MS);
    const subs = [
      player.addListener("statusChange", ({ status }) => (status === "readyToPlay" ? start() : status === "error" ? calls.current.onFail() : null)),
      player.addListener("playToEnd", () => calls.current.onEnd()),
    ];
    if (player.status === "readyToPlay") start();
    return () => {
      clearTimeout(timer);
      subs.forEach((sub) => sub.remove());
    };
  }, [player]);
  useEffect(() => {
    if (on) player.play();
    else player.pause();
  }, [player, on]);
  useEffect(() => {
    player.muted = !loud;
  }, [player, loud]);
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: "#0B1030" }]}>
      <VideoView player={player} style={{ width: "100%", height: "100%" }} contentFit="cover" nativeControls={false} />
    </View>
  );
}

function Words({ clip, k, least, segments }: { clip: PreviewClip; k: number; least: number; segments: boolean }) {
  const size = (n: number) => Math.max(least, n * k);
  if (!clip.url && !clip.scene) {
    return (
      <View style={[StyleSheet.absoluteFill, s.card, { padding: 70 * k, gap: 18 * k }]}>
        {!!clip.emojis?.length && (
          <T size={size(120)} lines={1} style={{ lineHeight: size(120) * 1.25, letterSpacing: 14 * k }}>
            {clip.emojis.slice(0, 4).join("")}
          </T>
        )}
        <T size={size(76)} color="#FFFFFF" lines={3} style={[s.shadow, { textAlign: "center", lineHeight: size(76) * 1.22 }]}>
          {clip.title}
        </T>
        {!!clip.sub && (
          <T w={800} size={size(34)} color="rgba(255,255,255,0.92)" lines={2} style={{ textAlign: "center", lineHeight: size(34) * 1.35 }}>
            {clip.sub}
          </T>
        )}
      </View>
    );
  }
  if (!clip.title) return null;
  return (
    <LinearGradient colors={["rgba(9,8,30,0)", "rgba(9,8,30,0.82)"]} style={[s.words, { paddingHorizontal: 34 * k, paddingTop: 90 * k, paddingBottom: (segments ? 48 : 28) * k }]}>
      <T size={size(50)} color="#FFFFFF" lines={2} style={[s.shadow, { lineHeight: size(50) * 1.22 }]}>
        {clip.title}
      </T>
      {!!clip.sub && (
        <T w={800} size={size(28)} color="rgba(255,255,255,0.88)" lines={1} style={{ lineHeight: size(28) * 1.4 }}>
          {clip.sub}
        </T>
      )}
    </LinearGradient>
  );
}

function Knob({ size, label, onPress, testID, children }: { size: number; label: string; onPress: () => void; testID: string; children: ReactNode }) {
  return (
    <FocusPressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} testID={testID} style={{ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(9,8,30,0.62)" }}>
      <Svg width={size * 0.52} height={size * 0.52} viewBox="0 0 24 24">
        {children}
      </Svg>
    </FocusPressable>
  );
}

const BLUR = web({ filter: "blur(70px) saturate(1.3)" });

const s = StyleSheet.create({
  glow: { position: "absolute", top: -30, right: -30, bottom: -30, left: -30, opacity: 0.5 },
  screen: { flex: 1, overflow: "hidden", backgroundColor: "#0B1030" },
  behind: { overflow: "hidden" },
  spill: { position: "absolute", top: -60, right: -60, bottom: -60, left: -60 },
  tag: { position: "absolute", borderRadius: 999, backgroundColor: "rgba(9,8,30,0.68)" },
  buttons: { position: "absolute", flexDirection: "row" },
  segments: { position: "absolute", flexDirection: "row" },
  segment: { flex: 1, borderRadius: 9, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.34)" },
  filled: { height: "100%", borderRadius: 9, backgroundColor: "#FECA57" },
  card: { alignItems: "center", justifyContent: "center" },
  words: { position: "absolute", left: 0, right: 0, bottom: 0 },
  shadow: { textShadowColor: "rgba(0,0,0,0.45)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 10 },
});

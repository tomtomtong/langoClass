// The stage of a lesson played from its script (Autoclass.LiveView, walked by LiveLessonPlayer):
// the intro, teaching cards, a question with its options, an open question, a poll's teaching scene
// and the recap, with Uncle Tommy in the corner, like public/autoclass-live.js draws them.
// Everything is sized from the stage's own width (u = 1% of it), so it reads the same on a laptop
// and a projector, with big type for the
// older learners (docs/autoclass-lesson-rules.md). Things come in as on the web page, gently
// (src/motion.tsx).
import { createElement, Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Image, Platform, Pressable, Text, View, type LayoutChangeEvent, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Autoclass, fitWords, widestStage } from "@lango/core";
import { QrCode, TOKENS, useI18n, useTokens } from "@lango/ui";
import { CastActor, CastPair, SERIF, useAdultLook, useCoachPose } from "./AdultLesson.tsx";
import { usePhoneRoom } from "./LessonShell.tsx";
import { PhoneAsk, PhoneChoices, quizChoices, usePhoneColumns } from "./SoloPhone.tsx";
import { useLiveCaption, useLiveRunning, useLiveSpeaker, useLiveTommy, useLiveView, type LiveLessonPlayer } from "./liveLessonPlayer.ts";
import { setApplianceFrame } from "./applianceFrame.ts";
import { Bob, Drift, Enter, Pop, Reveal, Swap } from "./motion.tsx";
import { web } from "./stage/css.ts";
import { nunito } from "./stage/kit.tsx";
import { CHOICES } from "./stage/LessonPages.tsx";
import { TommyActor, TOMMY_RATIO } from "./stage/TommyActor.tsx";
import { scenePose } from "./stage/tommyPoses.ts";
import { prefersReducedMotion } from "./stage/Impact.tsx";
import { GOLD } from "./stage/show.tsx";

function ApplianceFrame({ view }: { view: Extract<Autoclass.LiveView, { kind: "appliance" }> }) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const toured = useRef(false);
  if (view.tourFocus) toured.current = true;
  const send = () => {
    if (toured.current && typeof window !== "undefined") {
      frame.current?.contentWindow?.postMessage({ cf: "tour-focus", parts: view.tourFocus || [] }, window.location.origin);
    }
  };
  useEffect(send, [view.tourFocus]);
  return createElement("iframe", {
    ref: (el: HTMLIFrameElement | null) => { frame.current = el; setApplianceFrame(el); },
    onLoad: send,
    src: `/figures/${view.figure}.html?embed=view${view.inside ? "&xr=1&labels=1" : ""}${view.query ? `&${view.query}` : ""}`,
    title: view.title,
    style: { width: "100%", height: "100%", border: 0, display: "block" },
  } as any);
}

const STANDARD = { cream: "#FFFDF8", ink: "#1F1A24", purple: "#A1268E", deep: "#743C9B", muted: "#526579", gold: "#F9B545", correct: "#007F78", dim: "rgba(31,26,36,0.35)" };
const TONES: Record<string, string> = { pink: "#E84C8A", purple: "#743C9B", teal: "#0F8C8C", gold: "#C98A12" };
const isUrl = (s: string) => /^(\/|https?:)/.test(s);
// Chris and Jessica guess along on a trivia card: a strip of four square poses each (public/autoclass-scenes/story-poses.js),
// thinking until the answer is out, then cheering.
const DETECTIVES = ["chris", "jessica"].map((name, i) => ({ src: `/assets/autoclass/story-poses/${name}.webp`, think: i ? 2 : 0, cheer: 3 }));
function sceneAnswering(view: Autoclass.LiveView) {
  return "answering" in view && view.answering;
}

// The opening and the two closing pages: Tommy stands there full length.
// A drawing that fills the screen, or is drawn on its own paper: the page behind it does not show.
const ownPaper = (view: Autoclass.LiveView) => (view.kind === "fact" && (!!view.scene || isUrl(view.media))) || (view.kind === "speak" && !!view.scene) || (view.kind === "teach" && !!view.big && !!view.pair?.scene) || (view.kind === "quiz" && !!view.big && !!view.scene);
const isHero = (view: Autoclass.LiveView) => view.kind === "intro" || view.kind === "outro" || view.kind === "practice";

// Uncle Tommy in the corner, as .ls-tommy on the web page. He steps aside while the class answers.
// A scene may pick another shot (`scene.tommy`): "full" the whole figure (web only; elsewhere the corner bust),
// "side" a larger bust with room kept for him, "off" not on screen. The intro and the outro always show him full.
function Tommy({ view, u, origin, shot, words, speaker, waiting }: { view: Autoclass.LiveView; u: number; origin: string; shot: string; words: string; speaker: string; waiting: boolean }) {
  const paper = useTokens() === TOKENS["paper-collage"];
  const hero = isHero(view);
  const hidden = sceneAnswering(view);
  const adult = useAdultLook();
  const pose = useCoachPose(words, view.kind === "outro" ? "thumbsUp" : view.kind === "practice" ? "present" : view.kind === "qa" ? "think" : hero || shot === "side" ? "wave" : "present");
  if (!hero && shot === "off") return null;
  if (adult) {
    // A suit to welcome and to close, the cardigan while he coaches.
    const full = hero || shot === "full";
    const size = (hero ? 50 : full ? 40 : shot === "side" ? 30 : 22) * u;
    return (
      <CastActor
        who="tommy"
        flip
        look={hero ? "suit" : "smart-casual"}
        pose={pose}
        size={size}
        zoom={full ? 1 : shot === "side" ? 1.9 : 2}
        bleed={full ? 0 : 0.16}
        origin={origin}
        style={{ position: "absolute", right: (hero ? -5 : full ? -8 : shot === "side" ? -3 : -1) * u, bottom: 0, zIndex: 4, opacity: hidden ? 0 : 1 }}
        testID="live-tommy"
      />
    );
  }
  const scene = view.kind === "fact" && view.story ? "story" : view.kind;
  const own = ownPaper(view);
  const tommy = { pose: scenePose(scene, !!words), scene, origin, quiet: !!speaker, waiting: waiting || hidden, testID: "live-tommy" };
  // On a drawing that fills the screen he leans in from the corner; the picture goes on behind him.
  if (own && shot !== "full") return <TommyActor {...tommy} bust width={(shot === "side" ? 27 : 19) * u} style={{ position: "absolute", right: 0, bottom: 0, zIndex: 4, opacity: hidden ? 0 : 1 }} />;
  const height = (hero ? 39 : shot === "full" ? 33.5 : shot === "side" ? 37 : 28) * u;
  const width = height / TOMMY_RATIO;
  // The pages with no drawing of their own give him the gold disc and the name he has on the results.
  const disc = width * 0.84;
  return (
    <View pointerEvents="none" style={{ position: "absolute", right: (view.kind === "intro" ? 11 : hero ? 6.5 : shot === "side" ? 0.5 : 0) * u, bottom: own ? 0 : 0.4 * u, width, alignItems: "center", zIndex: 4, opacity: hidden ? 0 : 1 }}>
      {!own && !paper && <LinearGradient colors={["#FFE9A8", "#F9B545"]} style={{ position: "absolute", top: height * 0.1, width: disc, height: disc, borderRadius: disc / 2, borderWidth: 0.5 * u, borderColor: STANDARD.cream }} />}
      <TommyActor {...tommy} width={width} />
      {!own && !paper && (
        <View style={[{ marginTop: -1.3 * u, backgroundColor: STANDARD.cream, borderRadius: 99, paddingHorizontal: 1.3 * u, paddingVertical: 0.4 * u }, web({ boxShadow: `0 ${0.3 * u}px ${u}px rgba(11,14,44,0.3)` })]}>
          <Text style={[{ fontSize: 1.3 * u, lineHeight: 1.8 * u, color: STANDARD.deep }, nunito(900)]}>Uncle Tommy</Text>
        </View>
      )}
    </View>
  );
}

// `shot`: Tommy's shot when the view came up. The next scene's shot is sent before its view, so a page keeps its own
// until the change, or its picture would jump to a new size just before it goes.
type SceneLayer = { id: number; kind: string; view: Autoclass.LiveView; shot: string; leaving: boolean };

// One player answers on this screen: the question's options are the buttons while `open`, and the one picked stays
// marked once the answer shows. `talks`: a spoken answer is recorded here, so a speaking scene keeps its foot free for
// the button from the moment it comes in.
export type OwnAnswer = { talks: boolean; open: boolean; chosen: { q: string; index: number } | null; onPick(q: string, index: number): void };

// `qaLeft`: the seconds left in Q&A time, 0 once it is up, null while it has not opened.
// `night`: the page behind is the waiting room's night sky, so words straight on it are light. `waiting`: out of sight while
// a page of the frame is up.
export function LiveScene({ player, origin, qaLeft = null, own, night = false, waiting = false }: { player: LiveLessonPlayer; origin: string; qaLeft?: number | null; own?: OwnAnswer; night?: boolean; waiting?: boolean }) {
  const view = useLiveView(player);
  const shot = useLiveTommy(player);
  const speaker = useLiveSpeaker(player);
  const caption = useLiveCaption(player);
  const running = useLiveRunning(player);
  // On a phone the scene has the whole room between the buttons, and is drawn in the 16:9 middle of it.
  const phone = usePhoneRoom();
  const [measured, setW] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);
  const stage = phone && widestStage(phone);
  const w = stage ? stage.width : measured;
  const u = w / 100;
  // A change of scene fades the old one out over the new one coming in, as the web page does. The old one is
  // kept as it was (the same layer, never remounted), so its picture and cards do not start their entrance again.
  const [layers, setLayers] = useState<SceneLayer[]>([]);
  const nextId = useRef(1);
  const cur = layers.find((l) => !l.leaving);
  if (!view) {
    if (layers.length) setLayers([]);
  } else if (!cur || cur.kind !== view.kind) {
    const keep = prefersReducedMotion() ? [] : layers.map((l) => ({ ...l, leaving: true }));
    setLayers([...keep, { id: nextId.current++, kind: view.kind, view, shot, leaving: false }]);
  } else if (cur.view !== view) {
    setLayers(layers.map((l) => (l === cur ? { ...l, view, shot } : l)));
  }
  const whole: ViewStyle = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 };
  const fill: ViewStyle = phone && stage ? { position: "absolute", ...stage, left: (phone.width - stage.width) / 2, top: (phone.height - stage.height) / 2, overflow: "hidden", borderRadius: 14 } : whole;
  const asks = !!phone && !!own && !!view && fillsPhone(view);
  return (
    <View onLayout={onLayout} pointerEvents={own?.open ? "box-none" : "none"} style={whole} testID="live-scene">
      {!!view && u > 0 && (
        <>
          {layers.map((l) => (
            <Swap key={l.id} leaving={l.leaving} rise={2 * u} style={phone && own && fillsPhone(l.view) ? whole : own?.talks && !phone && (l.kind === "ask" || l.kind === "speak") ? { ...fill, bottom: 9 * u } : fill} onGone={() => setLayers((all) => all.filter((x) => x.id !== l.id))}>
              <Scene view={l.view} u={u} origin={origin} running={running && !l.leaving} shot={isHero(l.view) ? "" : l.shot} turn={player.speakerTurn} speaker={l.leaving ? "" : speaker} words={l.leaving ? "" : caption} qaLeft={qaLeft} own={l.leaving ? undefined : own} night={night} />
            </Swap>
          ))}
          {!asks && (
            <View style={fill} pointerEvents="none">
              <Tommy view={view} u={u} origin={origin} shot={cur?.shot ?? shot} words={speaker ? "" : caption} speaker={speaker} waiting={waiting} />
            </View>
          )}
        </>
      )}
    </View>
  );
}

// A question with its options is laid out for a phone's room, not drawn on the stage; a song is listened to first.
const fillsPhone = (view: Autoclass.LiveView) => view.kind === "quiz" && (!view.clip || view.clip.step === "done");

// The little street (public/autoclass-city-frame.html in an iframe, as the play-along machines are): the page draws the
// street and moves the camera; this tells it which step the lesson is on (0 the street, 1 dive, 2 landed).
function CityScene({ view, u, origin }: { view: Extract<Autoclass.LiveView, { kind: "city" }>; u: number; origin: string }) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const step = useRef(view.step);
  step.current = view.step;
  const send = () => frame.current?.contentWindow?.postMessage({ cf: "city", step: step.current }, "*");
  useEffect(send, [view.step]);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    // The page says it is ready once it has loaded: send it the step the lesson is already on.
    const ready = (e: MessageEvent) => {
      if (e.data?.cf === "city-ready" && e.source === frame.current?.contentWindow) send();
    };
    addEventListener("message", ready);
    return () => removeEventListener("message", ready);
  }, []);
  const box: ViewStyle = { position: "absolute", top: 3.4 * u, left: 6.8 * u, right: 6.8 * u, bottom: 10.6 * u, borderRadius: 2.4 * u, overflow: "hidden", backgroundColor: "#F6E6CC" };
  if (Platform.OS !== "web")
    return (
      <View style={[box, { alignItems: "center", justifyContent: "center", gap: 1.2 * u }]}>
        <Text style={{ fontSize: 14 * u, lineHeight: 16 * u }}>🏙️</Text>
        <Text style={{ fontSize: 4 * u, fontWeight: "900", color: STANDARD.ink }}>{view.title}</Text>
      </View>
    );
  const src = `${Autoclass.lessonMediaUrl(origin, "/autoclass-city-frame.html")}?spot=${encodeURIComponent(view.spot)}&title=${encodeURIComponent(view.title)}`;
  return (
    <View style={[box, { shadowColor: "#502878", shadowOpacity: 0.14, shadowRadius: 3 * u, shadowOffset: { width: 0, height: u } }]} testID="live-city">
      {createElement("iframe", { ref: (el: HTMLIFrameElement | null) => (frame.current = el), src, title: view.title, onLoad: send, style: { width: "100%", height: "100%", border: 0, display: "block" } } as any)}
    </View>
  );
}

// The phone and the raised hand in a hint are drawn and move a little on the web, in place of the 📱 and ✋ emoji the
// words carry (the same icons as public/autoclass-live.js); elsewhere the emoji stays.
const HINT_ICONS: Record<string, string> = {
  "📱": `<svg viewBox="0 0 24 28" width="100%" height="100%" aria-hidden="true" style="overflow:visible"><g><animateTransform attributeName="transform" type="rotate" values="0 12 26;-9 12 26;9 12 26;-6 12 26;0 12 26;0 12 26" keyTimes="0;0.1;0.2;0.3;0.4;1" dur="2.4s" repeatCount="indefinite"/><rect x="5" y="2" width="14" height="24" rx="3.5" fill="#ffffff" stroke="#3a2a55" stroke-width="2"/><rect x="7.5" y="5.5" width="9" height="13.5" rx="1.5" fill="#C9B6F2"/><circle cx="12" cy="22.5" r="1.5" fill="#3a2a55"/></g></svg>`,
  "✋": `<svg viewBox="0 0 24 28" width="100%" height="100%" aria-hidden="true" style="overflow:visible"><g><animateTransform attributeName="transform" type="rotate" values="0 12 26;-14 12 26;12 12 26;-8 12 26;0 12 26;0 12 26" keyTimes="0;0.12;0.24;0.36;0.48;1" dur="2s" repeatCount="indefinite"/><g fill="#f7d3b5" stroke="#b8805c" stroke-width="1.4"><rect x="5" y="5" width="3.4" height="11" rx="1.7"/><rect x="8.6" y="2.5" width="3.4" height="13" rx="1.7"/><rect x="12.2" y="2.5" width="3.4" height="13" rx="1.7"/><rect x="15.8" y="4.5" width="3.4" height="11" rx="1.7"/><rect x="17" y="12" width="3.4" height="8" rx="1.7" transform="rotate(30 18.7 16)"/><rect x="5" y="12" width="14.6" height="13" rx="5.5"/></g></g></svg>`,
};
function hintParts(text: string): ReactNode {
  if (Platform.OS !== "web") return text;
  return String(text || "").split(/(📱|✋)/u).map((part, i) =>
    HINT_ICONS[part]
      ? createElement("span", { key: i, "aria-hidden": true, dangerouslySetInnerHTML: { __html: HINT_ICONS[part] }, style: { display: "inline-block", width: "1.2em", height: "1.4em", marginRight: "0.2em", verticalAlign: "-0.32em" } })
      : part,
  );
}

// A hand-drawn animated scene (public/autoclass-scene-frame.html in an iframe, as the street is). `hold`: it shows
// still and starts when `go` turns true (a story card's reveal). `speaker`: the character to light up while they
// talk. `answer`: a question's right option, once it is out. `area`: the part of the drawing to show (x,y,w,h), for a
// card that fills the screen. Where there is no page to show, `fallback` (the
// animal as an emoji) stands in.
function SceneArt({ scene, hold, go, origin, fallback, revealed = false, speaker = "", turn, answer = "", area = "" }: { scene: string; hold: boolean; go: boolean; origin: string; fallback: ReactNode; revealed?: boolean; speaker?: string; turn?: number; answer?: string; area?: string }) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const now = useRef({ go, speaker, turn, answer });
  now.current = { go, speaker, turn, answer };
  const post = (message: object) => frame.current?.contentWindow?.postMessage(message, "*");
  const sendGo = () => now.current.go && post({ cf: "scene", go: true });
  const sendSpeaker = () => post({ cf: "speaker", speaker: now.current.speaker, turn: now.current.turn });
  const sendAnswer = () => now.current.answer && post({ cf: "answer", answer: now.current.answer });
  // The page may load after any of these has changed: it hears all of them then.
  const send = () => {
    sendGo();
    sendSpeaker();
    sendAnswer();
  };
  useEffect(() => void sendGo(), [go]);
  useEffect(() => void sendSpeaker(), [speaker, turn]);
  useEffect(() => void sendAnswer(), [answer]);
  if (Platform.OS !== "web") return <>{fallback}</>;
  const src = `${Autoclass.lessonMediaUrl(origin, "/autoclass-scene-frame.html")}?scene=${encodeURIComponent(scene)}${hold ? "&hold=1" : ""}${revealed ? "&revealed=1" : ""}${area ? `&view=${area}` : ""}`;
  return createElement("iframe", { ref: (el: HTMLIFrameElement | null) => (frame.current = el), src, title: scene, onLoad: send, style: { width: "100%", height: "100%", border: 0, display: "block" } } as any);
}

// Under a story scene, so nothing covers the characters: a name or label, then the words. One thing at a time: who
// question, who is talking and what they say, then why, then try it, then the card to remember.
function StoryStrip({ view, u, C, speaker, words, right }: { view: Extract<Autoclass.LiveView, { kind: "fact" }>; u: number; C: typeof STANDARD; speaker: string; words: string; right: number }) {
  const phone = usePhoneRoom();
  const talking = view.step === 1 && !!speaker;
  const now = talking
    ? { tag: speaker, text: words, tone: C.purple }
    : view.step === 2
      ? { ...view.why, tone: C.deep }
      : view.step === 3 && view.doIt
        ? { ...view.doIt, tone: C.correct }
        : view.step === 4
          ? { ...view.card, tone: C.gold }
          : { tag: view.badge, text: (view.step === 1 && view.bubble) || view.hook, tone: C.gold };
  // On a phone as large as its two lines allow.
  const tagSize = phone ? 14 : 2.2 * u;
  const room = 100 * u - 3 * u - right - now.tag.length * tagSize * (now.tag > "\u2e80" ? 1 : 0.6) - 6 * u;
  const size = phone ? fitWords(now.text, room, { lines: 2, most: 17, least: 12 }) : (now.text.length > 60 ? 2.2 : 2.9) * u;
  return (
    <View testID="live-story-strip" style={{ position: "absolute", top: STORY_ART * u, left: 0, right: 0, bottom: 0, backgroundColor: C.cream, flexDirection: "row", alignItems: "center", gap: 1.8 * u, paddingLeft: 3 * u, paddingRight: right }}>
      <View style={{ backgroundColor: now.tone, borderRadius: 99, paddingHorizontal: 1.8 * u, paddingVertical: 0.6 * u }}>
        <Text style={{ color: now.tone === STANDARD.gold ? C.ink : "#fff", fontWeight: "900", fontSize: tagSize }}>{now.tag}</Text>
      </View>
      <Text style={{ flex: 1, fontSize: size, lineHeight: phone ? size * 1.22 : (now.text.length > 60 ? 2.8 : 3.6) * u, fontWeight: "800", color: C.ink }} numberOfLines={2}>
        {now.text}
      </Text>
    </View>
  );
}

// The record player of a song quiz (public/autoclass-live.css .ls-record): the record turns while the song plays.
function Record({ size, playing = false }: { size: number; playing?: boolean }) {
  const turn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!playing || prefersReducedMotion()) return;
    const spin = Animated.loop(Animated.timing(turn, { toValue: 1, duration: 2400, easing: Easing.linear, useNativeDriver: Platform.OS !== "web" }));
    spin.start();
    return () => spin.stop();
  }, [playing, turn]);
  const ring = (share: number, style: ViewStyle) => <View style={[{ position: "absolute", width: size * share, height: size * share, left: (size * (1 - share)) / 2, top: (size * (1 - share)) / 2, borderRadius: size }, style]} />;
  return (
    <View style={{ width: size * 1.2, height: size }} testID={playing ? "live-record-playing" : "live-record"}>
      <Animated.View style={{ width: size, height: size, borderRadius: size, backgroundColor: "#1F1A24", transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) }] }}>
        {[0.86, 0.72, 0.58].map((share) => (
          <Fragment key={share}>{ring(share, { borderWidth: 1, borderColor: "rgba(255,255,255,0.18)" })}</Fragment>
        ))}
        {ring(0.38, { backgroundColor: STANDARD.gold })}
        {ring(0.2, { backgroundColor: "transparent", borderTopWidth: size * 0.02, borderColor: STANDARD.deep })}
        {ring(0.05, { backgroundColor: STANDARD.cream })}
      </Animated.View>
      <View style={{ position: "absolute", right: size * 0.1, top: size * 0.02, width: size * 0.035, height: size * 0.5, borderRadius: size, backgroundColor: "#8A8494", transform: [{ rotate: playing ? "24deg" : "6deg" }] }} />
    </View>
  );
}

// The drawn story scenes are 1100 x 520 (public/autoclass-scenes/ai-scam.js shell); the strip takes the rest of the stage.
const STORY_ART = (100 * 520) / 1100;
// The areas of a big picture's 800 x 600 drawing, 16:9: a card full height, a question with some paper above and below.
const BIG_TEACH_AREA = "30,0,1067,600";
const BIG_QUIZ_AREA = "0,-57,1269,714";

function Scene({ view, u, origin, running, shot, speaker, turn, words, qaLeft, own, night: dark }: { view: Autoclass.LiveView; u: number; origin: string; running: boolean; shot: string; speaker: string; turn: number; words: string; qaLeft: number | null; own?: OwnAnswer; night: boolean }) {
  const { t } = useI18n();
  const side = shot === "side";
  const off = shot === "off";
  const tokens = useTokens();
  // On a phone the small words of a scene are drawn larger than the stage's scale gives them.
  const phone = usePhoneRoom();
  const twoColumns = usePhoneColumns(view.kind === "quiz" ? view.options.length : 0) > 1;
  const least = !phone ? 0 : tokens.minTouch >= 64 ? 17 : 14;
  const fs = (n: number) => Math.max(n * u, least);
  const lh = (n: number) => Math.max(n * u, least * 1.22);
  const paper = tokens === TOKENS["paper-collage"];
  const adult = useAdultLook();
  const C = adult ? { ...STANDARD, cream: tokens.color.surface, ink: tokens.color.ink, muted: tokens.color.muted, deep: tokens.color.ink, purple: tokens.color.primary, correct: tokens.color.primary, gold: "#8A5A1E" }
    : paper ? { ...STANDARD, cream: tokens.color.surface, ink: tokens.color.ink, muted: tokens.color.muted,
    deep: tokens.color.primary, purple: tokens.color.wrong, correct: tokens.color.correct, gold: "#976322" } : STANDARD;
  const plain = !adult && !paper;
  const night = dark && plain && !ownPaper(view);
  // Words straight on the page, not on a card.
  const P = night ? { ink: "#FFFFFF", muted: "#DCD3F2", accent: GOLD, good: "#8CE8CC" } : { ink: C.ink, muted: C.muted, accent: C.purple, good: C.correct };
  const card: ViewStyle = plain ? { backgroundColor: C.cream, borderRadius: 1.8 * u,
    ...(web({ boxShadow: `0 ${0.45 * u}px 0 ${night ? "#B9A4E4" : "#D3C6EA"}, 0 ${1.5 * u}px ${3.2 * u}px ${night ? "rgba(11,14,44,0.42)" : "rgba(80,40,120,0.18)"}` }) as ViewStyle | undefined || { shadowColor: "#502878", shadowOpacity: 0.2, shadowRadius: 2 * u, shadowOffset: { width: 0, height: 0.8 * u } }) }
    : { backgroundColor: C.cream, borderRadius: (paper ? 0.6 : 1.6) * u,
    shadowColor: adult ? "#142E40" : paper ? "#684a35" : "#502878", shadowOpacity: adult ? 0.08 : 0.12, shadowRadius: 2 * u,
    shadowOffset: { width: 0, height: 0.8 * u }, ...(paper || adult ? { borderColor: tokens.color.line, borderWidth: 1 } : {}) };
  // An adult lesson's headings are in a serif, and its small labels all in one teal.
  const display = adult ? SERIF : plain ? nunito(900) : null;
  // The waiting room's board: a card in a wide violet rim.
  const board: ViewStyle = plain ? { ...card, borderRadius: 2.6 * u, borderWidth: 0.55 * u, borderColor: night ? "#7B5FC0" : "#CDBDEA" } : card;
  const tagTone = adult ? C.correct : C.gold;
  const pad: ViewStyle = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, paddingHorizontal: 6 * u, paddingVertical: 5 * u, paddingRight: (side ? 27 : off && adult ? 14 : 20) * u, justifyContent: "center", gap: 1.6 * u };
  const media = (src: string, size: number) =>
    isUrl(src) ? (
      <Image source={{ uri: Autoclass.lessonMediaUrl(origin, src) }} style={{ width: size, height: size, borderRadius: 1.6 * u }} resizeMode="cover" />
    ) : (
      <Text style={{ fontSize: size * 0.55, lineHeight: size * 0.7 }}>{src}</Text>
    );
  const eyebrow = (text: string, tone = adult ? C.correct : night ? C.gold : C.deep) =>
    text ? (
      <View style={{ alignSelf: "flex-start", backgroundColor: tone, borderRadius: 99, paddingHorizontal: 1.4 * u, paddingVertical: 0.45 * u }}>
        <Text style={[{ color: plain && tone === C.gold ? "#3A2456" : "#fff", fontWeight: "800", fontSize: fs(1.6) }, plain && nunito(900)]}>{text}</Text>
      </View>
    ) : null;
  // A picture letter on a card, on a gold coin.
  const badge = (emoji: string) => (
    <LinearGradient colors={["#FFF0BF", "#FBC356"]} style={[{ width: 13 * u, height: 13 * u, borderRadius: 6.5 * u, borderWidth: 0.5 * u, borderColor: "#FFFFFF", alignItems: "center", justifyContent: "center" }, web({ boxShadow: `0 ${0.5 * u}px 0 #E0A23A, 0 ${1.2 * u}px ${2.2 * u}px rgba(80,40,120,0.22)` })]}>
      <Bob height={0.6 * u}>
        <Text style={{ fontSize: fs(6.6), lineHeight: lh(8.4) }}>{emoji}</Text>
      </Bob>
    </LinearGradient>
  );
  const heading = (words: string[], hl: number, size: number) => (
    <Text style={[{ fontSize: size, fontWeight: "900", color: P.ink, lineHeight: size * 1.2 }, display]} accessibilityRole="header">
      {words.map((word, i) => (
        <Text key={i} style={i === hl ? { color: P.accent } : null}>
          {word}
          {i < words.length - 1 ? " " : ""}
        </Text>
      ))}
    </Text>
  );

  // "Say it with me" under a teaching pair.
  const sayWith = (w?: Autoclass.LiveSayWith) =>
    w ? (
      <Pop key={w.word} from={0.85} style={{ alignSelf: "flex-start" }}>
        <View style={{ alignSelf: "flex-start", backgroundColor: night ? GOLD : C.deep, borderRadius: 1.6 * u, paddingHorizontal: 2.2 * u, paddingVertical: 1.1 * u }} testID="live-say-with">
          <Text style={{ color: night ? "#3A2456" : "#fff", fontSize: fs(2.8), fontWeight: "800" }}>
            {w.lead}
            {!!w.word && <Text style={{ color: adult ? "#F9C688" : night ? C.purple : C.gold }}>{w.word}</Text>}
            {w.end}
          </Text>
        </View>
      </Pop>
    ) : null;
  // Which of a teaching page's cards is up.
  const dots = (count: number, active: number) =>
    count > 1 ? (
      <View style={{ flexDirection: "row", gap: 0.6 * u }}>
        {Array.from({ length: count }, (_, i) => (
          <View key={i} style={{ width: i === active ? 2.4 * u : 0.9 * u, height: 0.9 * u, borderRadius: u, backgroundColor: i === active ? (night ? GOLD : C.deep) : night ? "rgba(255,255,255,0.32)" : "rgba(116,60,155,0.25)" }} />
        ))}
      </View>
    ) : null;
  const hintPill = (text: string, shown: boolean, onCard = false) => (
    <Reveal shown={shown} rise={u} style={{ alignSelf: "center", backgroundColor: night && !onCard ? GOLD : C.deep, borderRadius: 99, paddingHorizontal: 2.2 * u, paddingVertical: 0.9 * u }}>
      <Text style={[{ color: night && !onCard ? "#3A2456" : "#fff", fontSize: fs(2.2), fontWeight: "900" }, plain && nunito(900)]}>{hintParts(text)}</Text>
    </Reveal>
  );

  if (view.kind === "intro")
    return (
      <View style={[pad, { paddingRight: 36 * u }]}>
        {eyebrow(view.eyebrow)}
        {heading(view.title, view.hl, 6 * u)}
        {!!view.sub && <Text style={[{ fontSize: fs(2.6), color: P.muted, fontWeight: "700" }, plain && nunito(800)]}>{view.sub}</Text>}
        <View style={{ flexDirection: "row", gap: 1.4 * u, marginTop: 1.4 * u }}>
          {view.tiles.map((tile, i) => (
            <Pop key={i} delay={250 + i * 90} style={[card, { width: 9 * u, height: 9 * u, alignItems: "center", justifyContent: "center" }]}>
              {tile.startsWith("scene:") ? <SceneArt scene={`icon-${tile.slice(6)}`} hold={false} go origin={origin} fallback={media("✨", 7 * u)} /> : media(tile, 7 * u)}
            </Pop>
          ))}
        </View>
      </View>
    );

  // Big pictures (Autoclass.bigArt): the drawing fills the screen, its paper out to every edge, and the words are written
  // on that same paper, right of the drawing and under the join code in the corner (.ls-bigteach and .ls-quiz.is-bigart on the web page).
  const paperPage = (scene: string, area: string, fallback: ReactNode, answer = "") => (
    <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#F3EBDD" }}>
      <SceneArt key={scene} scene={scene} area={area} hold={false} go origin={origin} answer={answer} fallback={fallback} />
    </View>
  );
  if (view.kind === "teach" && view.big && view.pair?.scene)
    return (
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} testID="live-big-teach">
        {paperPage(view.pair.scene, BIG_TEACH_AREA, <View style={{ width: 75 * u, flex: 1, alignItems: "center", justifyContent: "center" }}>{media(view.pair.media, 30 * u)}</View>)}
        <Enter key={view.active} rise={u} style={{ position: "absolute", top: 16 * u, bottom: 1.5 * u, left: 76.3 * u, right: 4.6 * u, justifyContent: "center", gap: u }}>
          <Text style={{ fontSize: fs(1.8), lineHeight: lh(2.4), fontWeight: "800", color: C.muted }} accessibilityRole="header">
            {view.title.join(" ")}
          </Text>
          <Text style={{ fontSize: fs(view.pair.home.length > 1 ? 7 : 9), lineHeight: (view.pair.home.length > 1 ? 7.8 : 10) * u, fontWeight: "900", color: C.deep }}>{view.pair.home}</Text>
          <Text style={{ fontSize: fs(2.5), lineHeight: lh(3.5), fontWeight: "800", color: C.ink }}>{view.pair.sentence}</Text>
          {dots(view.dots, view.active)}
        </Enter>
        {!!view.sayWith && <View style={{ position: "absolute", left: 3 * u, bottom: 2.6 * u }}>{sayWith(view.sayWith)}</View>}
      </View>
    );

  if (view.kind === "teach") {
    // A drawn card is 4:3 and shown whole. With Tommy off the screen it grows into his place.
    const art = (off ? 27 : 21) * u;
    const drawn = !!view.pair?.scene;
    return (
      <View style={[pad, off && { paddingRight: 6 * u }]}>
        {eyebrow(view.tag)}
        {heading(view.title, view.hl, 4.2 * u)}
        {dots(view.dots, view.active)}
        {view.pair && (
          <Enter key={view.active} rise={2 * u} style={[card, { flexDirection: "row", alignItems: "center", gap: 2.4 * u, padding: 2 * u }]}>
            {view.pair.scene ? (
              <View style={{ width: art * (4 / 3), height: art, overflow: "hidden", backgroundColor: "#F3ECF2", borderRadius: 1.4 * u }}>
                <SceneArt scene={view.pair.scene} hold={false} go origin={origin} fallback={<View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>{media(view.pair.media, 13 * u)}</View>} />
              </View>
            ) : (
              <View style={{ width: 16 * u, height: 16 * u, alignItems: "center", justifyContent: "center", backgroundColor: "#F3ECF2", borderRadius: 1.4 * u }}>
                {media(view.pair.media, 13 * u)}
              </View>
            )}
            <View style={{ flex: 1, gap: 0.6 * u }}>
              <Text style={{ fontSize: fs(drawn && off ? 5 : 3.6), fontWeight: "900", color: C.deep }}>{view.pair.big || view.pair.home}</Text>
              <Text style={{ fontSize: fs(drawn && off ? 3 : 2.6), fontWeight: "700", color: C.ink }}>{view.pair.sentence}</Text>
              {drawn && sayWith(view.sayWith)}
            </View>
          </Enter>
        )}
        {!drawn && sayWith(view.sayWith)}
      </View>
    );
  }

  if (view.kind === "build")
    return (
      <View style={pad}>
        {heading(view.title, view.hl, (adult ? 5 : 3.6) * u)}
        <View style={{ gap: 1 * u }}>
          {view.steps.map((step, i) =>
            step.shown ? (
              <Enter key={i} rise={1.6 * u}>
                <Reveal shown={view.now < 0 || view.now === i} dim={0.7} rise={0} style={[card, { flexDirection: "row", gap: 1.6 * u, padding: 1.3 * u, alignItems: "flex-start" }]}>
                  <Pop delay={120} style={{ minWidth: (adult && view.steps.some((x) => x.chip.length > 3) ? 10 : 5) * u, height: 5 * u, borderRadius: 2.5 * u, backgroundColor: adult ? (i % 2 ? C.correct : C.deep) : TONES[step.tone] || C.deep, alignItems: "center", justifyContent: "center", paddingHorizontal: 0.8 * u }}>
                    <Text style={{ color: "#fff", fontWeight: "900", fontSize: fs(2) }}>{step.chip}</Text>
                  </Pop>
                  <View style={{ flex: 1, gap: 0.4 * u }}>
                    <Text style={{ fontSize: fs(adult ? 2.2 : 2.4), fontWeight: "900", color: adult ? C.correct : C.ink }}>
                      {step.name} {adult ? "" : step.emoji}
                    </Text>
                    {step.shown === 1 && !!step.think && (
                      <Enter rise={u}>
                        <Text style={{ fontSize: fs(1.9), color: C.muted, fontWeight: "700" }}>🤔 {step.think}</Text>
                      </Enter>
                    )}
                    {step.shown >= 2 && (
                      <Enter rise={u}>
                        <Text style={adult ? [{ fontSize: fs(3), lineHeight: lh(3.9), color: C.ink }, SERIF] : { fontSize: fs(1.9), color: C.ink, fontWeight: "600" }}>{step.def}</Text>
                      </Enter>
                    )}
                    {step.shown >= 3 && !!step.quote && (
                      <Enter rise={u}>
                        <Text style={{ fontSize: fs(1.8), color: C.deep, fontStyle: "italic", fontWeight: "700" }}>“{step.quote}”</Text>
                      </Enter>
                    )}
                  </View>
                </Reveal>
              </Enter>
            ) : null
          )}
        </View>
        {sayWith(view.sayWith)}
      </View>
    );

  // A song or sound quiz: the class listens before the options show.
  if (view.kind === "quiz" && view.clip && view.clip.step !== "done")
    return (
      <View style={[pad, { alignItems: "center", paddingHorizontal: 17 * u, paddingVertical: 3 * u }]} testID="live-listen">
        <View style={{ alignSelf: "center" }}>{eyebrow(view.tag, tagTone)}</View>
        {adult && (
          <Text style={[{ fontSize: fs(3.8), lineHeight: lh(4.5), color: C.ink, textAlign: "center" }, SERIF]} accessibilityRole="header">
            {view.q}
          </Text>
        )}
        {view.clip.cast.length ? <CastPair cast={view.clip.cast} width={50 * u} origin={origin} src={view.clip.src} running={running && view.clip.step === "playing"} /> : <Record size={26 * u} playing={view.clip.step === "playing"} />}
        {hintPill(view.clip.hint, true)}
      </View>
    );

  if (view.kind === "quiz" && phone && own) {
    const wide = Math.round(Math.min(190, phone.width * 0.27));
    // Two options in a row need the width: then only a picture that belongs to the question stays.
    const picture = twoColumns && !view.scene && !view.media ? null : view.clip ? (
      view.clip.cast.length ? <CastPair cast={view.clip.cast} width={wide} origin={origin} /> : <Record size={wide * 0.75} />
    ) : view.scene ? (
      <View style={[card, { width: wide, height: wide * 0.75, borderRadius: 14, overflow: "hidden" }]}>
        <SceneArt scene={view.scene} hold={false} go origin={origin} fallback={<></>} answer={view.revealed ? view.options[view.correct]?.text : ""} />
      </View>
    ) : view.media ? (
      media(view.media, wide * 0.8)
    ) : adult ? null : (
      <TommyActor bust width={wide * 0.72} pose={scenePose("quiz", !!words)} scene="quiz" origin={origin} testID="live-tommy" />
    );
    const right = view.revealed && own.chosen?.q === view.q && own.chosen.index === view.correct;
    return (
      <>
        {/* Once it is answered, what Tommy says about the answer takes the question's place. */}
        <PhoneAsk question={view.revealed && view.line ? `✓ ${view.line}` : view.q} tone={view.revealed && view.line ? P.good : undefined} night={night} picture={picture} testID="phone-quiz">
          <PhoneChoices choices={quizChoices(view, own.chosen, t("play.yourPick"))} open={own.open} night={night} onPick={(i) => own.onPick(view.q, i)} />
        </PhoneAsk>
        {right && !adult && (
          <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 6 }}>
            <SceneArt scene="fx-confetti" hold={false} go origin={origin} fallback={<></>} />
          </View>
        )}
      </>
    );
  }

  if (view.kind === "quiz") {
    const big = !!view.big && !!view.scene;
    return (
      <View style={[pad, big && { paddingLeft: 64.5 * u, paddingRight: 9.5 * u, paddingTop: 16 * u, paddingBottom: 1.5 * u, gap: 1.2 * u }]} testID={big ? "live-big-quiz" : undefined}>
        {big && paperPage(view.scene!, BIG_QUIZ_AREA, <></>, view.revealed ? view.options[view.correct]?.text : "")}
        {view.revealed && !adult && (!own || (own.chosen?.q === view.q && own.chosen.index === view.correct)) && (
          // a gentle fall of confetti over the whole screen when the answer shows (a solo player's own right one)
          <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 6 }}>
            <SceneArt scene="fx-confetti" hold={false} go origin={origin} fallback={<></>} />
          </View>
        )}
        {big ? <View style={{ position: "absolute", left: 3 * u, top: 2.6 * u }}>{eyebrow(view.tag, tagTone)}</View> : eyebrow(view.tag, tagTone)}
        <Text style={[{ fontSize: fs(big ? 2.8 : 3.8), lineHeight: lh(big ? 3.5 : 4.8), fontWeight: "900", color: P.ink }, display]} accessibilityRole="header">
          {view.q}
        </Text>
        <View style={{ flexDirection: "row", gap: 2.4 * u, alignItems: "center" }}>
          {view.clip ? (
            view.clip.cast.length ? <CastPair cast={view.clip.cast} width={30 * u} origin={origin} /> : <Record size={18 * u} />
          ) : !big && (!!view.media || !!view.scene) && (
            // the picture pops in, a photo drifts slowly closer (an emoji bobs), and it bounces when the answer shows; a
            // drawn scene (4:3) stays as it is and settles on the answer
            <Pop key={view.revealed && !view.scene ? "revealed" : "asked"} from={view.revealed ? 0.9 : 0.8} style={[card, { width: (view.scene ? 24 : 18) * u, height: 18 * u, alignItems: "center", justifyContent: "center", overflow: "hidden" }]}>
              {view.scene ? <SceneArt scene={view.scene} hold={false} go origin={origin} fallback={<></>} answer={view.revealed ? view.options[view.correct]?.text : ""} /> : isUrl(view.media) ? <Drift style={{ width: "100%", height: "100%" }}>{media(view.media, 18 * u)}</Drift> : <Bob height={0.8 * u}>{media(view.media, 15 * u)}</Bob>}
            </Pop>
          )}
          <View style={{ flex: 1, gap: 1 * u }}>
            {view.options.map((option, i) => {
              const right = view.revealed && i === view.correct;
              // The player's own pick: filled in while they wait, and named beside the right answer afterwards.
              const picked = !!own?.chosen && own.chosen.q === view.q && own.chosen.index === i;
              const waiting = picked && !view.revealed;
              const dim = (view.revealed && !right && !picked) || (!view.revealed && !!own?.chosen && own.chosen.q === view.q && !picked);
              const edge = right ? (night ? "#5FE0BD" : C.correct) : picked || own?.open ? C.deep : "transparent";
              const tone = CHOICES[i % CHOICES.length];
              const row = (
                <Reveal shown={!dim || night} dim={0.45} rise={0} style={[card, { flexDirection: "row", alignItems: "center", gap: 1.4 * u, padding: (big ? 0.8 : 1.1) * u, borderWidth: right || own ? 0.3 * u : 0, borderColor: edge }, plain && { minHeight: (big ? 5.6 : 6.6) * u, padding: 0, paddingRight: 1.4 * u, overflow: "hidden" }, own && { minHeight: Math.max(tokens.minTouch, plain ? 6.6 * u : 0) }, dim && night && { backgroundColor: "#CFC2E2" }, waiting && { backgroundColor: C.deep }]}>
                  {plain ? (
                    // The letter in the colour it has on the phones and on the results.
                    <View style={{ alignSelf: "stretch", width: 6 * u, alignItems: "center", justifyContent: "center", backgroundColor: right ? C.correct : waiting ? "#fff" : tone.bg, opacity: dim ? 0.55 : 1 }}>
                      <Pop key={right ? "right" : "letter"} from={right ? 0.4 : 1}>
                        <Text style={[{ color: right ? "#fff" : waiting ? C.deep : tone.fg, fontSize: fs(2.8), lineHeight: lh(3.6) }, nunito(900)]}>{right || waiting ? "✓" : option.letter}</Text>
                      </Pop>
                    </View>
                  ) : (
                  <Pop key={right ? "right" : "letter"} from={right ? 0.4 : 1} style={{ width: 4 * u, height: 4 * u, borderRadius: 2 * u, backgroundColor: right ? C.correct : waiting ? "#fff" : C.deep, alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ color: waiting ? C.deep : "#fff", fontWeight: "900", fontSize: fs(2) }}>{right || waiting ? "✓" : option.letter}</Text>
                  </Pop>
                  )}
                  <Text style={[{ flex: 1, fontSize: fs(big ? 3.4 : 2.7), fontWeight: "800", color: waiting ? "#fff" : C.ink }, plain && nunito(900)]}>{option.text}</Text>
                  {picked && view.revealed && (
                    <Text style={{ fontSize: fs(1.8), fontWeight: "900", color: right ? C.correct : C.muted }} testID="own-pick">
                      {t("play.yourPick")}
                    </Text>
                  )}
                </Reveal>
              );
              return (
                <Enter key={i} delay={200 + i * 80} rise={1.4 * u}>
                  {own ? (
                    <Pressable
                      onPress={() => own.onPick(view.q, i)}
                      disabled={!own.open}
                      accessibilityRole="button"
                      aria-pressed={picked}
                      accessibilityLabel={`${option.letter}. ${option.text}`}
                      testID={`own-option-${i}`}
                      style={({ pressed, focused, hovered }: any) => [{ borderRadius: 1.6 * u }, own.open && (hovered || focused || pressed) && { outlineWidth: 0.4 * u, outlineStyle: "solid", outlineColor: C.gold }, pressed && own.open && { transform: [{ scale: 0.985 }] }] as any}
                    >
                      {row}
                    </Pressable>
                  ) : (
                    row
                  )}
                </Enter>
              );
            })}
            {!!view.line && (
              <Enter rise={u}>
                <Text style={[{ fontSize: fs(2.4), fontWeight: "800", color: P.good }, plain && nunito(900)]}>✓ {view.line}</Text>
              </Enter>
            )}
          </View>
        </View>
      </View>
    );
  }

  if (view.kind === "ask")
    return (
      <View style={[pad, { alignItems: "center" }, off && { paddingHorizontal: 17 * u }, view.interviewer && { paddingLeft: 36 * u, paddingRight: 13 * u }]}>
        {view.interviewer && <CastActor who="jessica" look="suit" pose={words ? "present" : "tablet"} size={41 * u} zoom={1.6} origin={origin} style={{ position: "absolute", left: 0, bottom: 0 }} testID="live-interviewer" />}
        <View style={[board, { width: "100%", padding: 3.4 * u, alignItems: adult ? "flex-start" : "center", gap: (plain ? 2 : 1.4) * u }, plain && { paddingVertical: 4 * u }]}>
          {eyebrow(view.badge, C.correct)}
          {view.scene ? (
            <View style={{ width: 34 * u, height: 19.5 * u, borderRadius: 1.6 * u, overflow: "hidden" }}>
              <SceneArt scene={view.scene} hold={false} go origin={origin} fallback={<Text style={{ fontSize: fs(5.4) }}>{view.emoji}</Text>} />
            </View>
          ) : !!view.emoji && (
            plain ? badge(view.emoji) : (
            <Bob height={0.8 * u}>
              <Text style={{ fontSize: fs(5.4) }}>{view.emoji}</Text>
            </Bob>
            )
          )}
          <Text style={[{ fontSize: fs(plain ? 4 : 3.4), fontWeight: "900", color: C.ink, textAlign: "center" }, plain && [nunito(900), { lineHeight: lh(5.2) }], adult && [SERIF, { fontSize: fs(4.2), lineHeight: lh(5), textAlign: "left" }]]} accessibilityRole="header">
            {view.q}
          </Text>
        </View>
      </View>
    );

  if (view.kind === "explain")
    return (
      <View style={pad}>
        {eyebrow(view.eyebrow)}
        <Text style={[{ fontSize: fs(4.6), fontWeight: "900", color: night ? "#fff" : C.deep }, plain && nunito(900)]} accessibilityRole="header">
          {view.option}
        </Text>
        <View style={{ flexDirection: "row", gap: 3 * u, alignItems: "center" }}>
          <Pop delay={200} from={0.8} style={[card, { width: view.scene ? 34 * u : 22 * u, height: view.scene ? 19.5 * u : 22 * u, alignItems: "center", justifyContent: "center", borderRadius: 2.6 * u, overflow: "hidden" }]}>
            {view.scene ? <SceneArt scene={view.scene} hold={false} go origin={origin} fallback={media(view.media, 19 * u)} /> : media(view.media, 19 * u)}
          </Pop>
          <View style={{ flex: 1, gap: 1.4 * u }}>
            {/* A phone shows the line being said, not all of them. */}
            {view.lines.map((line, i) => phone && i !== Math.max(0, view.shown - 1) ? null : (
              <Reveal key={i} shown={i < view.shown} rise={1.6 * u} style={[card, { padding: 1.6 * u }]}>
                <Text style={{ fontSize: fs(2.4), fontWeight: "800", color: C.ink, lineHeight: lh(3.1) }}>{line}</Text>
              </Reveal>
            ))}
          </View>
        </View>
      </View>
    );

  if (view.kind === "speak") {
    const drawing = view.scene;
    const fullscreen = { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 } as const;
    const content = (
      <>
        <View style={{ alignSelf: "center" }}>{eyebrow(view.tag, C.correct)}</View>
        {!drawing && (
          plain ? !!view.emoji && badge(view.emoji) : (
          <Bob height={u}>
            <Text style={{ fontSize: fs(9), lineHeight: lh(10.5) }}>{view.emoji}</Text>
          </Bob>
          )
        )}
        <Text style={{ fontSize: fs(5.4), fontWeight: "900", color: view.lit ? C.deep : C.ink, textAlign: "center", ...(plain ? nunito(900) : null) }} accessibilityRole="header">
          {view.words.join(" ")}
        </Text>
        {hintPill(view.hint, view.answering, true)}
        <Reveal shown={!!view.done} rise={u}>
          <Text style={{ fontSize: fs(2.8), fontWeight: "900", color: C.correct }}>{view.done || " "}</Text>
        </Reveal>
      </>
    );
    if (!drawing) return <View style={[pad, { alignItems: "center", paddingRight: (side ? 27 : plain ? 20 : 16) * u }]}>{plain ? <View style={[board, { width: "100%", alignItems: "center", gap: 1.6 * u, paddingHorizontal: 3 * u, paddingVertical: 3 * u }]}>{content}</View> : content}</View>;
    const fallback = view.image
      ? <Image source={{ uri: Autoclass.lessonMediaUrl(origin, view.image) }} style={fullscreen} resizeMode="cover" />
      : <View style={[fullscreen, { backgroundColor: C.cream }]} />;
    return (
      <View style={[fullscreen, { justifyContent: "flex-end", alignItems: "flex-start" }]}>
        <View style={fullscreen}>
          <SceneArt scene={drawing} hold={false} go origin={origin} fallback={fallback} revealed />
        </View>
        <View style={[card, { marginLeft: 6.8 * u, marginBottom: 3 * u, padding: 2 * u, alignItems: "center", gap: 0.7 * u }]}>
          {content}
        </View>
      </View>
    );
  }

  if (view.kind === "spell") {
    const many = view.words.length > 4;
    return (
      <View style={pad}>
        {eyebrow(view.tag, tagTone)}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 1.6 * u }}>
          {view.words.map((w, i) => (
            <Pop key={i} delay={150 + i * 90} from={0.8} style={[card, { width: many ? 17 * u : 20 * u, alignItems: "center", gap: 0.8 * u, paddingVertical: 1.4 * u }]}>
              {media(w.emoji, many ? 9 * u : 13 * u)}
              <Pop key={view.revealed ? "word" : "blank"} from={view.revealed ? 0.6 : 1} delay={view.revealed ? i * 120 : 0}>
                <Text style={{ fontSize: fs(many ? 2.6 : 3.2), fontWeight: "900", letterSpacing: 0.2 * u, color: view.revealed ? C.deep : C.ink }}>
                  {view.revealed ? w.word : "_".repeat(w.word.length).split("").join(" ")}
                </Text>
              </Pop>
            </Pop>
          ))}
        </View>
        {hintPill(view.hint, view.answering)}
      </View>
    );
  }

  if (view.kind === "qa") {
    // The clock is in the middle of the screen, so the room beside Tommy is kept on both sides.
    const beside = (side ? 28 : 20) * u;
    const secs = qaLeft ?? view.seconds;
    return (
      <View style={[pad, { alignItems: "center", gap: 2.6 * u, paddingLeft: beside, paddingRight: beside }]}>
        {plain ? (
          <View style={[board, { width: "100%", alignItems: "center", gap: 2 * u, paddingHorizontal: 3 * u, paddingVertical: 3.4 * u }]}>
            <View style={{ alignSelf: "center" }}>{eyebrow(view.tag, C.correct)}</View>
            <Text style={[{ fontSize: fs(3.2), lineHeight: lh(4.3), color: C.ink, textAlign: "center" }, nunito(900)]}>{hintParts(view.hint)}</Text>
            {!view.closed && (
              <LinearGradient colors={secs <= 0 ? ["#FFE08A", "#FBB034"] : secs <= 10 ? ["#D8455F", "#A3203F"] : ["#8E3AA8", "#5A3BB8"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: 2.4 * u, paddingHorizontal: 4 * u, paddingVertical: 0.8 * u }, web({ boxShadow: `0 ${0.45 * u}px 0 rgba(43,29,98,0.35)` })]} testID="live-qa-clock">
                <Text style={[{ fontSize: fs(secs > 0 ? 7 : 2.8), lineHeight: lh(secs > 0 ? 8.4 : 3.8), color: secs > 0 ? "#fff" : C.ink, textAlign: "center", fontVariant: ["tabular-nums"] }, nunito(900)]}>
                  {secs > 0 ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}` : view.last}
                </Text>
              </LinearGradient>
            )}
          </View>
        ) : (
          <>
            <View style={{ alignSelf: "center" }}>{eyebrow(view.tag, tagTone)}</View>
            <Text style={{ fontSize: fs(2.8), fontWeight: "900", color: C.deep, textAlign: "center", maxWidth: 60 * u }}>{hintParts(view.hint)}</Text>
            {!view.closed && (
              <View style={{ borderRadius: 8 * u, paddingHorizontal: 3.4 * u, paddingVertical: 1 * u, backgroundColor: secs <= 0 ? C.gold : secs <= 10 ? "#C0392B" : C.deep }} testID="live-qa-clock">
                <Text style={{ fontSize: fs(secs > 0 ? 6 : 2.8), lineHeight: (secs > 0 ? 6.8 : 3.8) * u, fontWeight: "900", color: secs > 0 || adult ? "#fff" : C.ink, textAlign: "center", fontVariant: ["tabular-nums"] }}>
                  {secs > 0 ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}` : view.last}
                </Text>
              </View>
            )}
          </>
        )}
      </View>
    );
  }

  if (view.kind === "city") return <CityScene view={view} u={u} origin={origin} />;

  if (view.kind === "appliance") {
    // The play-along machine: a page (public/figures) in a frame, view only, driven by the class.
    return (
      <View style={pad}>
        {eyebrow(view.tag, tagTone)}
        <View style={[card, { flex: 1, overflow: "hidden", borderRadius: 2.4 * u }]}>
          <ApplianceFrame view={view} />
        </View>
        {hintPill(view.hint, view.answering)}
      </View>
    );
  }

  if (view.kind === "fact") {
    // A drawn scene fills the whole screen, as in the old rendered video (Tommy and the words sit on top of it); a
    // photo or emoji stays in its framed card.
    // A photo fills it too, as in the video: the photo blurred behind, the photo itself popping in at the reveal.
    const photo = !view.scene && isUrl(view.media);
    const box: ViewStyle = view.story
      ? { position: "absolute", top: 0, left: 0, right: 0, height: STORY_ART * u, overflow: "hidden" }
      : view.scene || photo
      ? { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, overflow: "hidden" }
      : { position: "absolute", top: 4 * u, left: 5 * u, right: 22 * u, bottom: 16 * u, borderRadius: 2.4 * u, overflow: "hidden" };
    const bar = (b: { tag: string; text: string }, tone: string) => (
      <View style={[card, { paddingHorizontal: 1.8 * u, paddingVertical: 1 * u }]}>
        <Text style={{ fontSize: fs(2.3), fontWeight: "800", color: C.ink }}>
          <Text style={{ color: tone }}>{b.tag} </Text>
          {b.text}
        </Text>
      </View>
    );
    return (
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
        <View style={[box, view.scene ? null : photo ? { backgroundColor: "#3B2A55", paddingBottom: 8 * u } : card, { alignItems: "center", justifyContent: "center" }]}>
          {photo && <Image source={{ uri: Autoclass.lessonMediaUrl(origin, view.media) }} style={{ position: "absolute", top: -2 * u, left: -2 * u, right: -2 * u, bottom: -2 * u, filter: `blur(${1.8 * u}px) brightness(0.9)` } as any} resizeMode="cover" />}
          {photo ? (
            view.step >= 1 && (
              <Pop from={0.78} style={{ width: 44 * u, height: 44 * u }}>
                <View style={{ flex: 1, borderRadius: 3 * u, overflow: "hidden", shadowColor: "#1E143C", shadowOpacity: 0.35, shadowRadius: 4 * u, shadowOffset: { width: 0, height: 1.6 * u } }}>
                  <Drift style={{ flex: 1 }}>
                    <Image source={{ uri: Autoclass.lessonMediaUrl(origin, view.media) }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
                  </Drift>
                </View>
              </Pop>
            )
          ) : view.scene ? (
            <SceneArt scene={view.scene} hold go={view.step >= 1} origin={origin} turn={turn} speaker={view.step === 1 ? speaker : ""} fallback={<Text style={{ fontSize: fs(18), lineHeight: lh(21) }}>{view.media}</Text>} />
          ) : (
          <Drift style={{ width: "100%", height: "100%", alignItems: "center", justifyContent: "center" }}>
            {isUrl(view.media) ? (
              <Image source={{ uri: Autoclass.lessonMediaUrl(origin, view.media) }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
            ) : (
              <Text style={{ fontSize: fs(18), lineHeight: lh(21) }}>{view.media}</Text>
            )}
          </Drift>
          )}
        </View>
        {!view.story && view.step === 0 && (
          <View style={[box, { backgroundColor: "rgba(43,29,58,0.75)", alignItems: "center", justifyContent: "center", gap: 1.2 * u }]}>
            <Bob height={u}>
              <Text style={{ fontSize: fs(12), lineHeight: lh(13), fontWeight: "900", color: C.gold }}>?</Text>
            </Bob>
            <Text style={{ fontSize: fs(4.2), fontWeight: "900", color: "#fff", textAlign: "center", paddingHorizontal: 3 * u }} accessibilityRole="header">
              {view.hook}
            </Text>
          </View>
        )}
        {view.story && <StoryStrip view={view} u={u} C={C} speaker={speaker} words={words} right={off ? 3 * u : (side ? 27 : 20) * u} />}
        {!view.story && <View style={{ position: "absolute", top: 5.4 * u, left: 6.4 * u }}>{eyebrow(view.badge, C.gold)}</View>}
        {view.kids &&
          DETECTIVES.map(({ src, think, cheer }, i) => (
            <Pop key={src} delay={300 + i * 150} from={0.7} style={{ position: "absolute", bottom: 16 * u, left: (3.5 + i * 9.5) * u, width: 16 * u, height: 16 * u }}>
              <View style={{ width: 16 * u, height: 16 * u, overflow: "hidden" }} testID={`live-kid-${i + 1}`}>
                <Image source={{ uri: Autoclass.lessonMediaUrl(origin, src) }} style={{ position: "absolute", top: 0, left: -(view.step >= 1 ? cheer : think) * 16 * u, width: 64 * u, height: 16 * u }} resizeMode="stretch" />
              </View>
            </Pop>
          ))}
        {!view.story && view.step >= 1 && (
          <Pop from={0.7} style={{ position: "absolute", top: 6 * u, right: 24 * u, maxWidth: 34 * u }}>
            <Reveal shown={view.step !== 4} dim={0.4} rise={0} style={{ backgroundColor: "#fff", borderRadius: 2.4 * u, paddingHorizontal: 2.2 * u, paddingVertical: 1.4 * u }}>
              <Text style={{ fontSize: fs(3.2), fontWeight: "900", color: C.deep }}>{view.bubble}</Text>
            </Reveal>
          </Pop>
        )}
        {!view.story && <Reveal shown={view.step !== 4} dim={0.4} rise={0} style={{ position: "absolute", left: 5 * u, right: 22 * u, bottom: 3 * u, gap: 0.8 * u }}>
          {view.step >= 2 && <Enter rise={1.4 * u}>{bar(view.why, C.deep)}</Enter>}
          {view.step >= 3 && view.doIt && <Enter rise={1.4 * u}>{bar(view.doIt, C.correct)}</Enter>}
        </Reveal>}
        {!view.story && view.step === 4 && (
          <View style={{ position: "absolute", top: 0, left: 0, right: 17 * u, bottom: 12 * u, alignItems: "center", justifyContent: "center" }}>
            <Pop from={0.5}>
              <View style={{ backgroundColor: C.gold, borderRadius: 2 * u, paddingHorizontal: 3.4 * u, paddingVertical: 2 * u, alignItems: "center", gap: 0.6 * u, transform: [{ rotate: "-3deg" }] }}>
                <Text style={{ fontSize: fs(1.6), fontWeight: "900", color: C.deep, letterSpacing: 0.1 * u }}>{view.card.tag}</Text>
                <Text style={{ fontSize: fs(3.6), fontWeight: "900", color: C.ink }}>{view.card.text}</Text>
              </View>
            </Pop>
          </View>
        )}
      </View>
    );
  }

  if (view.kind === "practice")
    return (
      <View style={[pad, { paddingRight: 36 * u }]} testID="live-practice">
        {eyebrow(view.tag)}
        {heading([view.title], -1, 4.2 * u)}
        <Enter delay={150} rise={1.4 * u} style={[board, { flexDirection: "row", alignItems: "center", gap: 3 * u, padding: 2.4 * u }]}>
          <QrCode value={view.url} size={24 * u} label={view.title} />
          <View style={{ flex: 1, gap: 1.6 * u }}>
            {view.steps.map((step, i) => (
              <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 1.2 * u }}>
                <View style={{ width: 3.6 * u, height: 3.6 * u, borderRadius: 1.8 * u, backgroundColor: C.correct, alignItems: "center", justifyContent: "center" }}>
                  <Text style={{ color: "#fff", fontWeight: "900", fontSize: fs(1.9) }}>{i + 1}</Text>
                </View>
                <Text style={[{ flex: 1, fontSize: fs(2.4), lineHeight: lh(3.1), fontWeight: "700", color: C.ink }, plain && nunito(800)]}>{step}</Text>
              </View>
            ))}
          </View>
        </Enter>
        {!!view.note && <Text style={[{ fontSize: fs(2.2), fontWeight: "700", color: P.muted }, plain && nunito(800)]}>{view.note}</Text>}
      </View>
    );

  // outro
  return (
    <View style={[pad, { paddingRight: 36 * u }]}>
      {eyebrow(view.badge)}
      <View style={{ gap: 1 * u }}>
        {view.rows.map((row, i) => (
          <Enter key={i} delay={200 + i * 110} rise={1.4 * u} style={[card, { flexDirection: "row", alignItems: "center", gap: 1.4 * u, padding: 1.2 * u }]}>
            <View style={{ width: 6 * u, height: 6 * u, alignItems: "center", justifyContent: "center" }}>
              {row.scene ? <SceneArt scene={row.scene} hold={false} go origin={origin} fallback={media(row.media, 5.4 * u)} /> : media(row.media, 5.4 * u)}
            </View>
            <Text style={[{ fontSize: fs(2.4), color: C.ink }, plain && nunito(700)]}>
              <Text style={plain ? [nunito(900), { color: C.deep }] : { fontWeight: "900" }}>{row.word}</Text> {row.rest}
            </Text>
          </Enter>
        ))}
      </View>
      {!!view.bye && (
        <Enter delay={300 + view.rows.length * 110}>
          <Text style={[{ fontSize: fs(3), fontWeight: "900", color: P.accent }, display]}>{view.bye}</Text>
        </Enter>
      )}
    </View>
  );
}

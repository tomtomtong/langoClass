// The stage of a lesson played from its script (Autoclass.LiveView, walked by LiveLessonPlayer):
// the intro, teaching cards, a question with its options, an open question, a poll's teaching scene
// and the recap, like public/autoclass-live.js draws them. Everything is sized from the stage's own
// width (u = 1% of it), so it reads the same on a laptop and a projector, with big type for the
// older learners (docs/autoclass-lesson-rules.md).
import { useState } from "react";
import { Image, Text, View, type LayoutChangeEvent, type ViewStyle } from "react-native";
import { Autoclass } from "@lango/core";
import { useLiveView, type LiveLessonPlayer } from "./liveLessonPlayer.ts";

const C = { cream: "#FFFDF8", ink: "#1F1A24", purple: "#A1268E", deep: "#743C9B", muted: "#526579", gold: "#F9B545", correct: "#007F78", dim: "rgba(31,26,36,0.35)" };
const TONES: Record<string, string> = { pink: "#E84C8A", purple: "#743C9B", teal: "#0F8C8C", gold: "#C98A12" };
const isUrl = (s: string) => /^(\/|https?:)/.test(s);

export function LiveScene({ player, origin }: { player: LiveLessonPlayer; origin: string }) {
  const view = useLiveView(player);
  const [w, setW] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);
  const u = w / 100;
  return (
    <View onLayout={onLayout} pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} testID="live-scene">
      {!!view && u > 0 && <Scene key={view.kind} view={view} u={u} origin={origin} />}
    </View>
  );
}

function Scene({ view, u, origin }: { view: Autoclass.LiveView; u: number; origin: string }) {
  const card: ViewStyle = { backgroundColor: C.cream, borderRadius: 1.6 * u, shadowColor: "#502878", shadowOpacity: 0.12, shadowRadius: 2 * u, shadowOffset: { width: 0, height: 0.8 * u } };
  const pad: ViewStyle = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, paddingHorizontal: 6 * u, paddingVertical: 5 * u, paddingRight: 20 * u, justifyContent: "center", gap: 1.6 * u };
  const media = (src: string, size: number) =>
    isUrl(src) ? (
      <Image source={{ uri: Autoclass.lessonMediaUrl(origin, src) }} style={{ width: size, height: size, borderRadius: 1.6 * u }} resizeMode="cover" />
    ) : (
      <Text style={{ fontSize: size * 0.55, lineHeight: size * 0.7 }}>{src}</Text>
    );
  const eyebrow = (text: string, tone = C.deep) =>
    text ? (
      <View style={{ alignSelf: "flex-start", backgroundColor: tone, borderRadius: 99, paddingHorizontal: 1.4 * u, paddingVertical: 0.45 * u }}>
        <Text style={{ color: "#fff", fontWeight: "800", fontSize: 1.5 * u }}>{text}</Text>
      </View>
    ) : null;
  const heading = (words: string[], hl: number, size: number) => (
    <Text style={{ fontSize: size, fontWeight: "900", color: C.ink, lineHeight: size * 1.15 }} accessibilityRole="header">
      {words.map((word, i) => (
        <Text key={i} style={i === hl ? { color: C.purple } : null}>
          {word}
          {i < words.length - 1 ? " " : ""}
        </Text>
      ))}
    </Text>
  );

  if (view.kind === "intro")
    return (
      <View style={pad}>
        {eyebrow(view.eyebrow)}
        {heading(view.title, view.hl, 6 * u)}
        {!!view.sub && <Text style={{ fontSize: 2.4 * u, color: C.muted, fontWeight: "700" }}>{view.sub}</Text>}
        <View style={{ flexDirection: "row", gap: 1.4 * u, marginTop: 1.4 * u }}>
          {view.tiles.map((tile, i) => (
            <View key={i} style={[card, { width: 9 * u, height: 9 * u, alignItems: "center", justifyContent: "center" }]}>
              {media(tile, 7 * u)}
            </View>
          ))}
        </View>
      </View>
    );

  if (view.kind === "teach")
    return (
      <View style={pad}>
        {eyebrow("Key takeaway")}
        {heading(view.title, view.hl, 4.2 * u)}
        {view.dots > 1 && (
          <View style={{ flexDirection: "row", gap: 0.6 * u }}>
            {Array.from({ length: view.dots }, (_, i) => (
              <View key={i} style={{ width: i === view.active ? 2.4 * u : 0.9 * u, height: 0.9 * u, borderRadius: u, backgroundColor: i === view.active ? C.deep : "rgba(116,60,155,0.25)" }} />
            ))}
          </View>
        )}
        {view.pair && (
          <View style={[card, { flexDirection: "row", alignItems: "center", gap: 2.4 * u, padding: 2 * u }]}>
            <View style={{ width: 16 * u, height: 16 * u, alignItems: "center", justifyContent: "center", backgroundColor: "#F3ECF2", borderRadius: 1.4 * u }}>
              {media(view.pair.media, 13 * u)}
            </View>
            <View style={{ flex: 1, gap: 0.6 * u }}>
              <Text style={{ fontSize: 3.6 * u, fontWeight: "900", color: C.deep }}>{view.pair.big || view.pair.home}</Text>
              <Text style={{ fontSize: 2.6 * u, fontWeight: "700", color: C.ink }}>{view.pair.sentence}</Text>
            </View>
          </View>
        )}
      </View>
    );

  if (view.kind === "build")
    return (
      <View style={pad}>
        {heading(view.title, view.hl, 3.6 * u)}
        <View style={{ gap: 1 * u }}>
          {view.steps.map((step, i) =>
            step.shown ? (
              <View key={i} style={[card, { flexDirection: "row", gap: 1.6 * u, padding: 1.3 * u, alignItems: "flex-start", opacity: view.now < 0 || view.now === i ? 1 : 0.7 }]}>
                <View style={{ minWidth: 5 * u, height: 5 * u, borderRadius: 2.5 * u, backgroundColor: TONES[step.tone] || C.deep, alignItems: "center", justifyContent: "center", paddingHorizontal: 0.8 * u }}>
                  <Text style={{ color: "#fff", fontWeight: "900", fontSize: 2 * u }}>{step.chip}</Text>
                </View>
                <View style={{ flex: 1, gap: 0.4 * u }}>
                  <Text style={{ fontSize: 2.4 * u, fontWeight: "900", color: C.ink }}>
                    {step.name} {step.emoji}
                  </Text>
                  {step.shown === 1 && !!step.think && <Text style={{ fontSize: 1.9 * u, color: C.muted, fontWeight: "700" }}>🤔 {step.think}</Text>}
                  {step.shown >= 2 && <Text style={{ fontSize: 1.9 * u, color: C.ink, fontWeight: "600" }}>{step.def}</Text>}
                  {step.shown >= 3 && !!step.quote && <Text style={{ fontSize: 1.8 * u, color: C.deep, fontStyle: "italic", fontWeight: "700" }}>“{step.quote}”</Text>}
                </View>
              </View>
            ) : null
          )}
        </View>
      </View>
    );

  if (view.kind === "quiz")
    return (
      <View style={pad}>
        {eyebrow("Quick quiz", C.gold)}
        <Text style={{ fontSize: 3.8 * u, fontWeight: "900", color: C.ink }} accessibilityRole="header">
          {view.q}
        </Text>
        <View style={{ flexDirection: "row", gap: 2.4 * u, alignItems: "center" }}>
          {!!view.media && <View style={[card, { width: 18 * u, height: 18 * u, alignItems: "center", justifyContent: "center" }]}>{media(view.media, 15 * u)}</View>}
          <View style={{ flex: 1, gap: 1 * u }}>
            {view.options.map((option, i) => {
              const right = view.revealed && i === view.correct;
              const dim = view.revealed && !right;
              return (
                <View key={i} style={[card, { flexDirection: "row", alignItems: "center", gap: 1.4 * u, padding: 1.1 * u, borderWidth: right ? 0.3 * u : 0, borderColor: C.correct, opacity: dim ? 0.45 : 1 }]}>
                  <View style={{ width: 4 * u, height: 4 * u, borderRadius: 2 * u, backgroundColor: right ? C.correct : C.deep, alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ color: "#fff", fontWeight: "900", fontSize: 2 * u }}>{right ? "✓" : option.letter}</Text>
                  </View>
                  <Text style={{ flex: 1, fontSize: 2.5 * u, fontWeight: "800", color: C.ink }}>{option.text}</Text>
                </View>
              );
            })}
            {!!view.line && <Text style={{ fontSize: 2.2 * u, fontWeight: "800", color: C.correct }}>✓ {view.line}</Text>}
          </View>
        </View>
      </View>
    );

  if (view.kind === "ask")
    return (
      <View style={[pad, { alignItems: "center" }]}>
        <View style={[card, { width: "100%", padding: 3.4 * u, alignItems: "center", gap: 1.4 * u }]}>
          {eyebrow(view.badge, C.correct)}
          {!!view.emoji && <Text style={{ fontSize: 5.4 * u }}>{view.emoji}</Text>}
          <Text style={{ fontSize: 3.4 * u, fontWeight: "900", color: C.ink, textAlign: "center" }} accessibilityRole="header">
            {view.q}
          </Text>
        </View>
      </View>
    );

  if (view.kind === "explain")
    return (
      <View style={pad}>
        {eyebrow(view.eyebrow)}
        <Text style={{ fontSize: 4.6 * u, fontWeight: "900", color: C.deep }} accessibilityRole="header">
          {view.option}
        </Text>
        <View style={{ flexDirection: "row", gap: 3 * u, alignItems: "center" }}>
          <View style={[card, { width: 22 * u, height: 22 * u, alignItems: "center", justifyContent: "center", borderRadius: 2.6 * u }]}>{media(view.media, 19 * u)}</View>
          <View style={{ flex: 1, gap: 1.4 * u }}>
            {view.lines.map((line, i) => (
              <View key={i} style={[card, { padding: 1.6 * u, opacity: i < view.shown ? 1 : 0 }]}>
                <Text style={{ fontSize: 2.4 * u, fontWeight: "800", color: C.ink, lineHeight: 3.1 * u }}>{line}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    );

  // outro
  return (
    <View style={pad}>
      {eyebrow(view.badge)}
      <View style={{ gap: 1 * u }}>
        {view.rows.map((row, i) => (
          <View key={i} style={[card, { flexDirection: "row", alignItems: "center", gap: 1.4 * u, padding: 1.2 * u }]}>
            <View style={{ width: 6 * u, height: 6 * u, alignItems: "center", justifyContent: "center" }}>{media(row.media, 5.4 * u)}</View>
            <Text style={{ fontSize: 2.4 * u, color: C.ink }}>
              <Text style={{ fontWeight: "900" }}>{row.word}</Text> {row.rest}
            </Text>
          </View>
        ))}
      </View>
      {!!view.bye && <Text style={{ fontSize: 3 * u, fontWeight: "900", color: C.purple }}>{view.bye}</Text>}
    </View>
  );
}

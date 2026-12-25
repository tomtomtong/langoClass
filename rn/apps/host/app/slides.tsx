// The big screen during slides (public/slides-player.js, host-room-quiz.js showHostSlidesExercise):
// one slide at a time, its bullets coming in one by one, an optional picture and voice. Next (or a
// tap on the slide) shows the next bullet, then the next slide; a slide with a voice shows all its
// bullets and turns the page by itself a moment after the voice ends. Students watch the big screen;
// Finish closes it.
import { useEffect, useRef, useState } from "react";
import { Redirect } from "expo-router";
import { nav } from "../src/stage/Transition.tsx";
import { AccessibilityInfo, Animated, Text, View, useWindowDimensions } from "react-native";
import { FocusPressable } from "../src/FocusPressable.tsx";
import { Image } from "expo-image";
import { SLIDE_ADVANCE_MS, slideIsCard, slidesBack, slidesForward, slidesGo, slidesNarrated, slidesOf, slidesStart, type Slide, type SlidesState } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { useKeepAwake } from "../src/useKeepAwake.ts";
import { Button, useStyles } from "../src/kit.tsx";
import { Bar, usePictureWidth } from "../src/elderlyRoom.tsx";
import { Big, P } from "../src/tabs/elderly.tsx";
import { ExerciseFrame, WrapUpBoards, exerciseStyles } from "../src/exerciseKit.tsx";
import { mediaUrl } from "../src/mediaUrl.ts";
import { WrapUpStage } from "../src/stage/Podium.tsx";
import { playUrl, stopSpeech } from "../src/audio/playSpeech";
import type { WrapUp } from "../src/useExerciseRun.ts";

export default function Slides() {
  useKeepAwake();
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const { user, room, run, origin, prefs } = useHostSession();
  const [wrap, setWrap] = useState<WrapUp | null>(null);
  const [finishing, setFinishing] = useState(false);
  const exercise = run.running?.exercise || null;
  const slides = useRef<Slide[]>(slidesOf(exercise)).current;
  const narrate = slidesNarrated(exercise);
  const [deck, setDeck] = useState<SlidesState>(() => slidesStart(slides, narrate));
  const forward = () => setDeck((d) => slidesForward(d, slides, narrate));
  // The whole slide, its dots and the buttons fit on the screen (an iPad in landscape).
  const { width, height } = useWindowDimensions();
  const pictureWidth = usePictureWidth();
  const stageWidth = prefs.elderly ? pictureWidth : Math.max(320, ((height - 250) * 16) / 9);
  const back = () => setDeck((d) => slidesBack(d, slides, narrate));

  // The slide's voice, once per slide shown; with it the deck turns the page by itself. Any press
  // of Next, Back or a dot moves on and so stops it, and the teacher stays in charge.
  useEffect(() => {
    const slide = slides[deck.index];
    const url = narrate && slide?.audioUrl ? mediaUrl(origin, slide.audioUrl) : "";
    if (!url || finishing) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    playUrl(url)
      .then(() => {
        if (alive) timer = setTimeout(() => alive && forward(), SLIDE_ADVANCE_MS);
      })
      .catch(() => {});
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
      stopSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deck.index, finishing]);

  if (!user) return <Redirect href="/" />;
  if (!room.roomId) return <Redirect href="/classes" />;
  if (!run.running && !wrap && !finishing) return <Redirect href="/sections" />;

  const stop = async () => {
    stopSpeech();
    await run.end();
    nav.replace("/sections");
  };
  const finish = async () => {
    stopSpeech();
    setFinishing(true);
    run.markDone();
    const boards = await run.end();
    if (boards && (boards.exerciseLeaderboard.length || boards.semesterLeaderboard.length)) setWrap(boards);
    // The standard look always shows the boards, for "Next exercise" (host.js showHostExerciseFinishedScreen).
    else if (!prefs.elderly) setWrap({ exerciseLeaderboard: [], semesterLeaderboard: [] });
    else nav.replace("/sections");
  };

  if (wrap && !prefs.elderly)
    return (
      <WrapUpStage
        wrap={wrap}
        onBack={() => nav.replace("/sections")}
        onNextStarted={() => {
          setWrap(null);
          setFinishing(false);
        }}
      />
    );
  if (wrap) {
    return (
      <ExerciseFrame meta="" canStop={false} onStop={stop} footer={<Big label={t("host.backToSections")} onPress={() => nav.replace("/sections")} preferred testID="back-sections" />}>
        <WrapUpBoards wrap={wrap} />
      </ExerciseFrame>
    );
  }

  const slide = slides[deck.index];
  const atStart = deck.index === 0 && (deck.shown === 0 || !!(narrate && slide?.audioUrl));
  const place = t("slides.progress", { n: deck.index + 1, total: slides.length });
  // The elderly look says and draws how far along the deck is beside the buttons; its dots would be
  // too small to press.
  const footer = prefs.elderly ? (
    <>
      <View style={{ flex: 1, minWidth: 220, paddingHorizontal: 18, gap: 6 }}>
        <P live>{place}</P>
        <Bar share={(deck.index + 1) / Math.max(1, slides.length)} height={14} />
      </View>
      <Big label={t("slides.prev")} onPress={back} disabled={atStart} quiet back testID="slides-prev" />
      {!deck.ended && <Big label={t("openAnswer.finish")} onPress={finish} quiet testID="finish-early" />}
      {deck.ended ? <Big label={t("openAnswer.finish")} onPress={finish} still testID="finish" /> : <Big label={t("slides.next")} onPress={forward} preferred testID="slides-next" />}
    </>
  ) : (
    <View style={s.footerRow}>
      <View style={{ flex: 1 }}>
        <Button label={t("slides.prev")} back onPress={back} disabled={atStart} quiet testID="slides-prev" />
      </View>
      <View style={{ flex: 1 }}>
        {deck.ended ? (
          <Button label={t("openAnswer.finish")} onPress={finish} testID="finish" />
        ) : (
          <Button label={t("slides.next")} next onPress={forward} preferred testID="slides-next" />
        )}
      </View>
      {!deck.ended && (
        <View style={{ flex: 1 }}>
          <Button label={t("openAnswer.finish")} onPress={finish} quiet testID="finish-early" />
        </View>
      )}
    </View>
  );

  return (
    <ExerciseFrame meta={String(exercise?.title || t("exercise.slidesFallback"))} canStop onStop={stop} footer={footer} bar>
      <View style={{ gap: tokens.space.md }}>
        <FocusPressable onPress={forward} accessibilityRole="button" accessibilityLabel={t("slides.next")} style={{ width: "100%", maxWidth: stageWidth, alignSelf: "center" }} testID="slides-stage">
          <SlideView key={deck.index} slide={slide} shown={deck.shown} origin={origin} tall={prefs.elderly && width < 600} />
        </FocusPressable>
        {!prefs.elderly && <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: tokens.space.sm, flexWrap: "wrap" }}>
          {slides.map((_, i) => (
            <FocusPressable
              key={i}
              onPress={() => setDeck(slidesGo(slides, i, narrate))}
              accessibilityRole="button"
              accessibilityLabel={t("slides.goTo", { n: i + 1 })}
              hitSlop={10}
              style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: i === deck.index ? tokens.color.primary : tokens.color.line }}
            />
          ))}
          <Text style={[s.status, { marginLeft: tokens.space.sm }]} accessibilityLiveRegion="polite" testID="slides-progress">
            {place}
          </Text>
        </View>}
        {!!exercise?.subTitle && !prefs.elderly && <Text style={s.status}>{String(exercise.subTitle)}</Text>}
      </View>
    </ExerciseFrame>
  );
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

// Comes in like the web slides: rising and fading in (no motion when the iPad asks for less).
function Rise({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) {
      v.setValue(1);
      return;
    }
    Animated.timing(v, { toValue: 1, duration: 600, delay, useNativeDriver: true }).start();
  }, [reduced, delay, v]);
  return <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }}>{children}</Animated.View>;
}

function SlideView({ slide, shown, origin, tall }: { slide: Slide | undefined; shown: number; origin: string; tall?: boolean }) {
  const { tokens } = useStyles();
  const st = slideStyles(tokens, tall);
  if (!slide) return <View style={st.stage} />;
  if (slideIsCard(slide)) {
    return (
      <View style={[st.stage, { alignItems: "center", justifyContent: "center" }]}>
        <Rise>
          <Text style={st.cardTitle} accessibilityRole="header" testID="slide-title">
            {slide.title}
          </Text>
        </Rise>
      </View>
    );
  }
  return (
    <View style={st.stage}>
      {!!slide.title && (
        <Rise>
          <Text style={st.title} accessibilityRole="header" testID="slide-title">
            {slide.title}
          </Text>
        </Rise>
      )}
      <View style={st.body}>
        <View style={[{ gap: tokens.space.md }, !tall && { flex: 1 }]}>
          {slide.bullets.slice(0, shown).map((line, i) => (
            <Rise key={i} delay={i < shown - 1 ? 0 : 100}>
              <View style={st.bulletRow} testID="slide-bullet">
                <View style={st.dot} />
                <Text style={st.bullet}>{line}</Text>
              </View>
            </Rise>
          ))}
        </View>
        {!!slide.image && <Image source={{ uri: mediaUrl(origin, slide.image) }} style={st.image} contentFit="contain" accessibilityIgnoresInvertColors />}
      </View>
    </View>
  );
}

// tall: on a phone the big type does not fit a 16:9 slide, so the slide is as tall as its words and the
// picture goes under them.
function slideStyles(t: Tokens, tall?: boolean) {
  return {
    stage: { width: "100%", aspectRatio: tall ? undefined : 16 / 9, minHeight: tall ? 260 : undefined, borderRadius: t.radius.lg, backgroundColor: t.color.surface, borderWidth: 2, borderColor: t.color.line, padding: tall ? t.space.lg : "4%", gap: t.space.lg, overflow: "hidden" },
    cardTitle: { fontSize: t.font.display * 1.4, fontWeight: "900", color: t.color.primary, textAlign: "center" },
    title: { fontSize: t.font.display, fontWeight: "900", color: t.color.ink },
    body: { flex: tall ? undefined : 1, flexDirection: tall ? "column" : "row", gap: t.space.lg },
    bulletRow: { flexDirection: "row", alignItems: "flex-start", gap: t.space.md },
    dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: t.color.primary, marginTop: t.font.title * 0.45 },
    bullet: { flex: 1, fontSize: t.font.title, fontWeight: "700", color: t.color.ink, lineHeight: t.font.title * 1.35 },
    image: { flex: tall ? undefined : 1, width: tall ? "100%" : undefined, height: tall ? undefined : "100%", aspectRatio: tall ? 16 / 9 : undefined, borderRadius: t.radius.md },
  } as const;
}

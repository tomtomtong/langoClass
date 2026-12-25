// The Home tab: back to a room that is still open, carry on with the last class and course, or
// start one of the teacher's classes with one press.
import { useEffect, useState } from "react";
import { Redirect, router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { formatRoomCode, overallProgress, teacherDisplayName, type ClassItem } from "@lango/core";
import { useI18n } from "@lango/ui";
import { writingT } from "@lango/writing";
import { useHostSession } from "../src/HostSession.tsx";
import { C, PillButton, T, Toast, UtilityBar } from "../src/stage/kit.tsx";
import { Ring } from "../src/stage/charts.tsx";
import { Poster } from "../src/stage/Poster.tsx";
import { nav } from "../src/stage/Transition.tsx";
import { web } from "../src/stage/css.ts";
import { StageTabBar } from "../src/HomeTabs.tsx";
import { studentCount, useStartClass } from "../src/startClass.ts";
import { Big, Cover, E, ElderlyTab, Fit, H, P, Row, Wrong, useFit } from "../src/tabs/elderly.tsx";
import { LEFT, LILAC, LILAC_DEEP, PANEL_SHADOW, PageHead, RIGHT, TALL, TOP, panel } from "../src/tabs/parts.tsx";
import { Slide, TabStage } from "../src/tabs/travel.tsx";
import { useAllProgress, useClasses } from "../src/tabs/data.ts";

// The title of the section the teacher was last on in the last course, if the server knows it.
function useLastSection(): string {
  const { api, last } = useHostSession();
  const [title, setTitle] = useState("");
  const classId = last.classItem?.id;
  // An autoclass lesson has no units to have been on.
  const courseId = last.course?.lessonId ? undefined : last.course?.id;
  useEffect(() => {
    setTitle("");
    if (classId == null || courseId == null) return;
    let live = true;
    Promise.all([api.hostProgress(classId, courseId), api.course(courseId)])
      .then(([progress, detail]) => {
        const section = detail.sections.find((item) => item.id === progress.lastSectionId);
        if (live && section?.title) setTitle(section.title);
      })
      .catch(() => null);
    return () => {
      live = false;
    };
  }, [api, classId, courseId]);
  return title;
}

export default function Home() {
  const { t, locale } = useI18n();
  const write = writingT(locale);
  const { user, prefs, last, room, classItem, course, setCourse } = useHostSession();
  const { data: classes, error: loadError } = useClasses();
  const progress = useAllProgress(prefs.elderly ? null : classes);
  const { start, opening, error: startError } = useStartClass();
  const lastSection = useLastSection();
  // The elderly look: the big card's cover beside its words, and the classes in one row or two.
  const wide = useFit(420, 2) > 1;
  const classColumns = useFit(460, 2);
  const error = loadError || startError;

  if (!user) return <Redirect href="/" />;

  const openRoom = room.roomId ? { code: room.roomId, name: classItem?.name || "" } : null;
  const resume = () => nav.replace("/waiting");
  const carryOn = () => {
    if (!last.classItem) return;
    const again = last.course;
    void start(last.classItem, () => again && setCourse(again));
  };
  const count = (item: ClassItem) => {
    const n = studentCount(item);
    return n == null ? String(item.level || "") : n === 1 ? t("class.studentCountOne") : t("class.studentCount", { n });
  };

  const hour = new Date().getHours();
  const greeting = t(hour < 12 ? "home.morning" : hour < 18 ? "home.afternoon" : "home.evening", { name: teacherDisplayName(user) });

  if (prefs.elderly) {
    const heroClass = openRoom ? classItem : last.classItem;
    const heroCourse = openRoom ? course : last.course;
    return (
      <ElderlyTab tab="home" title={greeting}>
        {!!error && <Wrong>{error}</Wrong>}
        <View style={[s.bigHero, wide && { flexDirection: "row", alignItems: "center" }]}>
          <View style={wide ? { flex: 0.72 } : null}>
            {heroCourse ? <Cover course={heroCourse} /> : <Image source={TOMMY} style={{ width: "100%", height: 280 }} contentFit="contain" accessible={false} />}
          </View>
          <View style={[{ gap: 8 }, wide && { flex: 1 }]}>
            {heroClass ? (
              <>
                <T size={56} color="#FFFFFF" lines={2} style={{ lineHeight: 68 }}>
                  {heroClass.name}
                </T>
                {!!heroCourse && (
                  <T w={800} size={32} color="#FFFFFF" lines={2} style={{ lineHeight: 44 }}>
                    {heroCourse.name}
                  </T>
                )}
                {(openRoom || !!lastSection) && <P color="#FFFFFF">{openRoom ? t("home.resumeBody", { code: formatRoomCode(openRoom.code) }) : t("home.lastSection", { section: lastSection })}</P>}
                <View style={{ height: 8 }} />
                {openRoom ? (
                  <Big label={t("home.resume")} onPress={resume} preferred testID="home-resume" />
                ) : (
                  <Big label={opening ? t("class.creating") : t("home.continue")} onPress={carryOn} disabled={!!opening} preferred testID="home-continue" />
                )}
              </>
            ) : (
              <T size={44} color="#FFFFFF" style={{ lineHeight: 60 }}>
                {t("home.none")}
              </T>
            )}
          </View>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <H>{t("home.myClasses")}</H>
          <Big label={write("entry")} onPress={() => router.replace("/write")} quiet testID="home-write" />
        </View>
        {!classes && !loadError && <P>{t("class.loading")}</P>}
        {classes && !classes.length && <P>{t("class.none")}</P>}
        <Fit columns={classColumns}>
          {(classes || []).map((item) => (
            <Row
              key={String(item.id)}
              title={item.name}
              note={opening === String(item.id) ? t("class.creating") : count(item)}
              action={t("class.start")}
              onPress={() => void start(item)}
              disabled={!!opening}
              testID={`home-class-${item.id}`}
            />
          ))}
        </Fit>
      </ElderlyTab>
    );
  }

  const students = (classes || []).reduce((sum, item) => sum + (studentCount(item) || 0), 0);
  const facts = classes?.length ? [{ value: classes.length, label: t("tabs.classes") }, { value: students, label: t("class.students") }] : [];
  // The course on the big card, and how far its class got in it.
  const heroClass = openRoom ? classItem : last.classItem;
  const heroCourse = openRoom ? course : last.course;
  const heroProgress = heroCourse && !heroCourse.lessonId && heroClass ? progress?.[String(heroClass.id)]?.find((item) => item.courseId === heroCourse.id) : undefined;

  return (
    <TabStage tab="home">
      <PageHead title={greeting} facts={facts} />

      <Slide style={[s.hero, PANEL_SHADOW]}>
        <LinearGradient colors={["#8E2C93", "#4B2A86", "#241C57"]} start={{ x: 0, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
        {heroCourse ? (
          <>
            <Poster course={heroCourse} height={HERO_PICTURE} style={s.heroPoster} />
            <LinearGradient colors={["rgba(31,22,74,0)", "rgba(31,22,74,0.9)", "#1F164A"]} locations={[0, 0.42, 0.66]} style={s.heroShade} />
          </>
        ) : (
          <>
            <Rays />
            <Image source={TOMMY} style={s.heroTommy} contentFit="contain" accessible={false} />
          </>
        )}
        {heroProgress && (
          <View style={s.heroRing}>
            <Ring percent={heroProgress.percent} size={124} band={13} ink="#FFFFFF" color="#FECA57" track="rgba(255,255,255,0.2)" label={heroProgress.name} />
          </View>
        )}
        <View style={[s.heroText, !heroCourse && { right: 440 }, !!heroProgress && { right: 200 }]}>
          {heroClass ? (
            <>
              {/* Class and course side by side: low enough to leave the writing on a cover alone. */}
              <View style={s.heroNames}>
                <T size={84} color="#FFFFFF" lines={1} style={{ lineHeight: 92, letterSpacing: -1.5, flexShrink: 1, maxWidth: heroCourse ? 420 : undefined }}>
                  {heroClass.name}
                </T>
                {!!heroCourse && (
                  <View style={{ flex: 1 }}>
                    <T w={800} size={32} color="#FFFFFF" lines={1} style={{ lineHeight: 42 }}>
                      {heroCourse.name}
                    </T>
                    {(openRoom || !!lastSection) && (
                      <T w={700} size={24} color="rgba(255,255,255,0.86)" lines={1} style={{ lineHeight: 34 }}>
                        {openRoom ? t("home.resumeBody", { code: formatRoomCode(openRoom.code) }) : t("home.lastSection", { section: lastSection })}
                      </T>
                    )}
                  </View>
                )}
              </View>
              {!heroCourse && openRoom && (
                <T w={700} size={24} color="rgba(255,255,255,0.86)" lines={1} style={{ lineHeight: 34 }}>
                  {t("home.resumeBody", { code: formatRoomCode(openRoom.code) })}
                </T>
              )}
              <View style={{ marginTop: 22, alignSelf: "flex-start" }}>
                {openRoom ? (
                  <PillButton label={t("home.resume")} onPress={resume} tone="orange" height={84} size={32} width={420} next preferred testID="home-resume" />
                ) : (
                  <PillButton label={opening ? t("class.creating") : t("home.continue")} onPress={carryOn} disabled={!!opening} tone="orange" height={84} size={32} width={420} next preferred testID="home-continue" />
                )}
              </View>
            </>
          ) : (
            <T size={54} color="#FFFFFF" lines={3} style={{ lineHeight: 72 }}>
              {t("home.none")}
            </T>
          )}
        </View>
      </Slide>

      <Slide depth={1} style={[s.side, PANEL_SHADOW]}>
        <View style={s.sideHead}>
          <T size={34} color={C.title} style={{ flex: 1 }} accessibilityRole="header">
            {t("home.myClasses")}
          </T>
          <PillButton label={write("entry")} onPress={() => nav.replace("/write")} tone="ghost" height={54} size={22} testID="home-write" />
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 26, paddingBottom: 26 }} showsVerticalScrollIndicator={false}>
          {!classes && !loadError && (
            <T w={700} size={24} color={C.ink}>
              {t("class.loading")}
            </T>
          )}
          {classes && !classes.length && (
            <T w={700} size={24} color={C.ink} style={{ lineHeight: 34 }}>
              {t("class.none")}
            </T>
          )}
          {classes?.map((item) => {
            const id = String(item.id);
            return (
              <Pressable
                key={id}
                onPress={() => void start(item)}
                disabled={!!opening}
                accessibilityRole="button"
                accessibilityLabel={`${item.name} ${t("class.start")}`}
                testID={`home-class-${id}`}
                style={({ pressed, focused, hovered }: any) => [s.row, ROW_EASE, hovered && s.rowHover, (pressed || focused) && s.rowFocus, !!opening && opening !== id && { opacity: 0.5 }]}
              >
                <Ring percent={overallProgress(progress?.[id] || []).percent} size={82} band={9} number={23} label={t("tabs.progress")} />
                <View style={{ flex: 1 }}>
                  <T size={34} color={C.title} lines={1} style={{ lineHeight: 42 }}>
                    {item.name}
                  </T>
                  <T w={800} size={20} color={C.ink}>
                    {opening === id ? t("class.creating") : count(item)}
                  </T>
                </View>
                <T size={22} color={C.primaryDeep}>
                  {t("class.start")}
                </T>
                <View style={s.play}>
                  <Svg width={22} height={22} viewBox="0 0 24 24">
                    <Path d="M7 4.6v14.8c0 1 1.1 1.6 2 1.1l12-7.4c.8-.5.8-1.7 0-2.2L9 3.5c-.9-.5-2 .1-2 1.1Z" fill="#FFFFFF" />
                  </Svg>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </Slide>

      {!!error && (
        <View style={{ position: "absolute", top: 20, left: 0, right: 0 }}>
          <Toast text={error} tone="wrong" />
        </View>
      )}
      <UtilityBar onSettings still />
      <StageTabBar active="home" />
    </TabStage>
  );
}

// Light behind Tommy on the first visit's card.
function Rays() {
  return (
    <Svg width={900} height={900} viewBox="0 0 100 100" style={{ position: "absolute", right: -190, bottom: -330 }}>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        const b = a + Math.PI / 12;
        return <Path key={i} d={`M50 50L${50 + Math.cos(a) * 50} ${50 + Math.sin(a) * 50}L${50 + Math.cos(b) * 50} ${50 + Math.sin(b) * 50}Z`} fill="rgba(255,255,255,0.08)" />;
      })}
    </Svg>
  );
}

const TOMMY = require("../assets/stage/transition-tommy-1.webp");
const HERO_W = 1040;
const HERO_PICTURE = Math.round((HERO_W * 9) / 16);
const ROW_EASE = web({ transition: "background-color 160ms, transform 160ms" });

const s = StyleSheet.create({
  bigHero: { borderRadius: 36, padding: 24, gap: 28, backgroundColor: E.night },
  hero: { ...panel, position: "absolute", left: LEFT, top: TOP, width: HERO_W, height: TALL, overflow: "hidden", backgroundColor: "#1F164A" },
  heroPoster: { position: "absolute", top: 0, left: 0, width: HERO_W, borderRadius: 0 },
  heroShade: { position: "absolute", left: 0, right: 0, top: 310, bottom: 0 },
  heroText: { position: "absolute", left: 48, right: 48, bottom: 48 },
  heroNames: { flexDirection: "row", alignItems: "center", gap: 26 },
  heroRing: { position: "absolute", right: 44, bottom: 48 },
  heroTommy: { position: "absolute", right: -10, bottom: -26, width: 560, height: 560 },
  side: { ...panel, position: "absolute", left: LEFT + HERO_W + 32, top: TOP, width: RIGHT - LEFT - HERO_W - 32, height: TALL, overflow: "hidden" },
  sideHead: { flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 34, paddingTop: 28, paddingBottom: 18 },
  row: { flexDirection: "row", alignItems: "center", gap: 18, paddingVertical: 16, paddingHorizontal: 18, borderRadius: 26, borderWidth: 4, borderColor: "transparent", backgroundColor: LILAC },
  rowHover: { backgroundColor: LILAC_DEEP },
  rowFocus: { borderColor: "#2D73B5" },
  play: { width: 56, height: 56, borderRadius: 28, paddingLeft: 3, alignItems: "center", justifyContent: "center", backgroundColor: C.primaryDeep },
});

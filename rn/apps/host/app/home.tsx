// The Home tab: back to a room that is still open, carry on with the last class and course, or
// start one of the teacher's classes with one press.
import { useCallback, useEffect, useState } from "react";
import { Redirect, router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { formatRoomCode, teacherDisplayName, type ClassItem } from "@lango/core";
import { useI18n } from "@lango/ui";
import { writingT } from "@lango/writing";
import { useHostSession } from "../src/HostSession.tsx";
import { Body, Button, Card, Heading, Screen } from "../src/kit.tsx";
import { C, Decor, PillButton, Stage, StepTitle, T, Toast, TopChip, UtilityBar } from "../src/stage/kit.tsx";
import { Enter } from "../src/stage/Impact.tsx";
import { nav } from "../src/stage/Transition.tsx";
import { web } from "../src/stage/css.ts";
import { PlainTabBar, StageTabBar } from "../src/HomeTabs.tsx";
import { studentCount, useStartClass } from "../src/startClass.ts";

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
  const { api, user, prefs, last, room, classItem, setCourse } = useHostSession();
  const [classes, setClasses] = useState<ClassItem[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const { start, opening, error: startError } = useStartClass();
  const lastSection = useLastSection();
  const error = loadError || startError;

  const load = useCallback(() => {
    setLoadError("");
    api.classes().then(setClasses, (err) => setLoadError(String(err?.message || err)));
  }, [api]);
  useEffect(() => {
    if (user) load();
  }, [user, load]);
  if (!user) return <Redirect href="/" />;

  const openRoom = room.roomId ? { code: room.roomId, name: classItem?.name || "" } : null;
  const resume = () => nav.replace("/waiting");
  const carryOn = () => {
    if (!last.classItem) return;
    const course = last.course;
    void start(last.classItem, () => course && setCourse(course));
  };
  const count = (item: ClassItem) => {
    const n = studentCount(item);
    return n == null ? String(item.level || "") : n === 1 ? t("class.studentCountOne") : t("class.studentCount", { n });
  };

  if (prefs.elderly) {
    return (
      <Screen kicker={`${t("class.loggedInPrefix")} ${teacherDisplayName(user)}`} title={t("home.title")} footer={<PlainTabBar active="home" />}>
        {!!error && (
          <Body tone="wrong" live>
            {error}
          </Body>
        )}
        {openRoom ? (
          <Card active>
            <Heading>{t("home.resume")}</Heading>
            <Body tone="muted">{[openRoom.name, t("home.resumeBody", { code: formatRoomCode(openRoom.code) })].filter(Boolean).join(" · ")}</Body>
            <Button label={t("home.resume")} onPress={resume} preferred testID="home-resume" />
          </Card>
        ) : last.classItem ? (
          <Card active>
            <Heading>{t("home.continue")}</Heading>
            <Body>{[last.classItem.name, last.course?.name].filter(Boolean).join(" · ")}</Body>
            {!!lastSection && <Body tone="muted">{t("home.lastSection", { section: lastSection })}</Body>}
            <Button label={opening ? t("class.creating") : t("home.continue")} onPress={carryOn} disabled={!!opening} preferred testID="home-continue" />
          </Card>
        ) : (
          <Body tone="muted">{t("home.none")}</Body>
        )}
        <Card onPress={() => router.replace("/write")} testID="home-write">
          <Heading>{write("entry")}</Heading>
          <Body tone="muted">{write("tagline")}</Body>
        </Card>
        <Heading>{t("home.myClasses")}</Heading>
        {!classes && !loadError && <Body tone="muted">{t("class.loading")}</Body>}
        {classes?.map((item) => (
          <Card key={String(item.id)} onPress={() => void start(item)} disabled={!!opening} testID={`home-class-${item.id}`}>
            <Heading>{item.name}</Heading>
            <Body tone="muted">{opening === String(item.id) ? t("class.creating") : `${count(item)} · ${t("class.start")}`}</Body>
          </Card>
        ))}
      </Screen>
    );
  }

  return (
    <Stage background="sky">
      <Decor />
      <TopChip label={t("class.loggedInPrefix")} value={teacherDisplayName(user)} />
      <StepTitle step={t("tabs.home")} title={t("home.title")} />

      <Enter style={[s.panel, s.main, PANEL_SHADOW]} from={{ y: 22 }} duration={550} ease="expo">
        {openRoom ? (
          <>
            <T w={800} size={26} color="#C2410C" style={s.kicker}>
              {t("home.resume")}
            </T>
            <T size={54} color={C.title} lines={2} style={{ lineHeight: 62 }}>
              {openRoom.name || formatRoomCode(openRoom.code)}
            </T>
            <T w={700} size={24} color={C.ink}>
              {t("home.resumeBody", { code: formatRoomCode(openRoom.code) })}
            </T>
            <View style={s.grow} />
            <PillButton label={t("home.resume")} onPress={resume} tone="orange" height={76} size={30} next preferred testID="home-resume" />
          </>
        ) : last.classItem ? (
          <>
            <T w={800} size={26} color={C.primary} style={s.kicker}>
              {t("home.continue")}
            </T>
            <T size={54} color={C.title} lines={2} style={{ lineHeight: 62 }}>
              {last.classItem.name}
            </T>
            {!!last.course && (
              <T w={800} size={30} color={C.magenta} lines={2}>
                {last.course.name}
              </T>
            )}
            {!!lastSection && (
              <T w={700} size={24} color={C.ink} lines={2}>
                {t("home.lastSection", { section: lastSection })}
              </T>
            )}
            <View style={s.grow} />
            <PillButton label={opening ? t("class.creating") : t("home.continue")} onPress={carryOn} disabled={!!opening} height={76} size={30} next preferred testID="home-continue" />
          </>
        ) : (
          <>
            <T w={800} size={30} color={C.ink} style={{ lineHeight: 42 }}>
              {t("home.none")}
            </T>
            <View style={s.grow} />
            <PillButton label={t("tabs.classes")} onPress={() => nav.replace("/classes")} height={76} size={30} next preferred testID="home-to-classes" />
          </>
        )}
      </Enter>

      <Enter style={[s.panel, s.side, PANEL_SHADOW]} from={{ y: 22 }} delay={120} duration={550} ease="expo">
        <View style={s.sideHead}>
          <T w={800} size={26} color={C.teal} style={[s.kicker, { flex: 1 }]}>
            {t("home.myClasses")}
          </T>
          <PillButton label={write("entry")} onPress={() => nav.replace("/write")} tone="ghost" height={52} size={22} testID="home-write" />
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 12, paddingVertical: 4 }}>
          {!classes && !loadError && (
            <T w={700} size={22} color={C.ink}>
              {t("class.loading")}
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
                style={({ pressed, focused }: any) => [s.row, (pressed || focused) && s.rowFocus, !!opening && opening !== id && { opacity: 0.6 }]}
              >
                <View style={{ flex: 1 }}>
                  <T size={28} color={C.ink} lines={1}>
                    {item.name}
                  </T>
                  <T w={800} size={18} color={C.inkStrong}>
                    {opening === id ? t("class.creating") : count(item)}
                  </T>
                </View>
                <View style={s.rowStart}>
                  <T size={20} color="#FFFFFF">
                    {t("class.start")}
                  </T>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </Enter>

      {!!error && (
        <View style={{ position: "absolute", top: 300, left: 0, right: 0 }}>
          <Toast text={error} tone="wrong" />
        </View>
      )}
      <UtilityBar onSettings />
      <StageTabBar active="home" />
    </Stage>
  );
}

const PANEL_SHADOW = web({ boxShadow: "inset 0 0 0 3px rgba(255,255,255,0.55), 0 18px 40px rgba(0,0,0,0.16)" });

const s = StyleSheet.create({
  panel: { position: "absolute", top: 360, height: 560, padding: 36, gap: 14, borderRadius: 32, borderWidth: 4, backgroundColor: "rgba(255,255,255,0.94)" },
  main: { left: 200, width: 700, borderColor: "rgba(162,89,255,0.35)" },
  side: { left: 940, width: 780, borderColor: "rgba(0,127,120,0.3)" },
  kicker: { letterSpacing: 1, textTransform: "uppercase" },
  grow: { flex: 1 },
  sideHead: { flexDirection: "row", alignItems: "center", gap: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 14, paddingHorizontal: 20, borderRadius: 22, borderWidth: 2, borderColor: C.teal, backgroundColor: C.tealSoft },
  rowFocus: { borderColor: "#2D73B5", transform: [{ scale: 1.02 }] },
  rowStart: { paddingHorizontal: 22, height: 48, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: C.primaryDeep },
});

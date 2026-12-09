// The Progress tab (docs/host-tabs-plan.md, Phase 3): pick a class to see how far it got in each
// course, its recent lessons (from the saved scores) and who missed the last one.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Redirect } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { lessonsFrom, missedLastLesson, teacherDisplayName, type ClassItem, type CourseProgress, type LessonRecord, type ScoreRecord } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { Body, Card, Chip, Heading, Screen } from "../src/kit.tsx";
import { C, Decor, Stage, StepTitle, T, Toast, TopChip, UtilityBar } from "../src/stage/kit.tsx";
import { Enter } from "../src/stage/Impact.tsx";
import { web } from "../src/stage/css.ts";
import { PlainTabBar, StageTabBar } from "../src/HomeTabs.tsx";

const LESSONS_SHOWN = 4;

type ClassData = { courses: CourseProgress[]; scores: ScoreRecord[] };

export default function Progress() {
  const { t, locale } = useI18n();
  const { api, user, prefs, last } = useHostSession();
  const [classes, setClasses] = useState<ClassItem[] | null>(null);
  const [picked, setPicked] = useState<ClassItem | null>(null);
  const [data, setData] = useState<ClassData | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setError("");
    api.classes().then(setClasses, (err) => setError(String(err?.message || err)));
  }, [api]);
  useEffect(() => {
    if (user) load();
  }, [user, load]);

  // The class picked, else the last one opened, else the first.
  const shown = picked || classes?.find((item) => String(item.id) === String(last.classItem?.id)) || classes?.[0] || null;
  const shownId = shown ? String(shown.id) : "";
  useEffect(() => {
    setData(null);
    if (!shownId) return;
    let live = true;
    // Either half can fail alone: the courses still show without the scores, and the other way round.
    Promise.all([api.classProgress(shownId).catch(() => []), api.classScores(shownId).catch(() => [])]).then(([courses, scores]) => live && setData({ courses, scores }));
    return () => {
      live = false;
    };
  }, [api, shownId]);

  const lessons = useMemo(() => (data ? lessonsFrom(data.scores) : []), [data]);
  const missed = useMemo(() => (shown && data ? missedLastLesson(shown.studentList || [], lessons, data.scores) : []), [shown, data, lessons]);
  if (!user) return <Redirect href="/" />;

  const courseName = (id: number | null) => data?.courses.find((course) => course.courseId === id)?.name || "";
  const when = (at: string) => {
    const date = new Date(at);
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(locale, { month: "short", day: "numeric", weekday: "short" });
  };
  const lessonLine = (lesson: LessonRecord) => t("progress.lessonLine", { n: lesson.students.length, avg: lesson.average });
  const courseLine = (course: CourseProgress) =>
    course.status === "not_started" ? t("progress.notStarted") : t("progress.done", { done: course.completedCount, total: course.totalExercises });

  if (prefs.elderly) {
    return (
      <Screen kicker={`${t("class.loggedInPrefix")} ${teacherDisplayName(user)}`} title={t("progress.title")} footer={<PlainTabBar active="progress" />}>
        {!!error && (
          <Body tone="wrong" live>
            {error}
          </Body>
        )}
        {!classes && !error && <Body tone="muted">{t("class.loading")}</Body>}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {classes?.map((item) => (
            <Chip key={String(item.id)} label={item.name} active={String(item.id) === shownId} onPress={() => setPicked(item)} testID={`progress-class-${item.id}`} />
          ))}
        </View>
        {shown && !data && <Body tone="muted">{t("class.loading")}</Body>}
        {data && (
          <>
            <Heading>{t("progress.followUp")}</Heading>
            <Body tone={missed.length ? undefined : "muted"}>{lessons.length ? (missed.length ? missed.join("、") : t("progress.followUpNone")) : t("progress.noLessons")}</Body>
            <Heading>{t("progress.courses")}</Heading>
            {!data.courses.length && <Body tone="muted">{t("progress.noCourses")}</Body>}
            {data.courses.map((course) => (
              <Card key={course.courseId}>
                <Heading>{`${course.name} · ${course.percent}%`}</Heading>
                <Body tone="muted">{[courseLine(course), course.lastSectionTitle ? t("progress.lastSection", { section: course.lastSectionTitle }) : ""].filter(Boolean).join(" · ")}</Body>
              </Card>
            ))}
            <Heading>{t("progress.lessons")}</Heading>
            {!lessons.length && <Body tone="muted">{t("progress.noLessons")}</Body>}
            {lessons.slice(0, LESSONS_SHOWN).map((lesson) => (
              <Card key={lesson.roomId}>
                <Heading>{[when(lesson.at), courseName(lesson.courseId)].filter(Boolean).join(" · ")}</Heading>
                <Body tone="muted">{lessonLine(lesson)}</Body>
              </Card>
            ))}
          </>
        )}
      </Screen>
    );
  }

  return (
    <Stage background="sky">
      <Decor />
      <TopChip label={t("class.loggedInPrefix")} value={teacherDisplayName(user)} />
      <StepTitle step={t("tabs.progress")} title={t("progress.title")} />

      <Enter style={[s.panel, s.classes, PANEL_SHADOW]} from={{ y: 22 }} duration={550} ease="expo">
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 12, paddingVertical: 4 }}>
          {!classes && !error && (
            <T w={700} size={24} color={C.ink}>
              {t("class.loading")}
            </T>
          )}
          {classes && !classes.length && (
            <T w={700} size={24} color={C.ink}>
              {t("class.none")}
            </T>
          )}
          {classes?.map((item) => {
            const id = String(item.id);
            const on = id === shownId;
            return (
              <Pressable
                key={id}
                onPress={() => setPicked(item)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={item.name}
                testID={`progress-class-${id}`}
                style={({ pressed, focused }: any) => [s.row, on && s.rowOn, (pressed || focused) && s.rowFocus]}
              >
                <T size={30} color={on ? "#FFFFFF" : C.ink} lines={1}>
                  {item.name}
                </T>
              </Pressable>
            );
          })}
        </ScrollView>
      </Enter>

      <Enter style={[s.panel, s.courses, PANEL_SHADOW]} from={{ y: 22 }} delay={100} duration={550} ease="expo">
        <T size={34} color={C.magenta} accessibilityRole="header">
          {t("progress.courses")}
        </T>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 14, paddingVertical: 4 }}>
          {shown && !data && (
            <T w={700} size={22} color={C.ink}>
              {t("class.loading")}
            </T>
          )}
          {data && !data.courses.length && (
            <T w={700} size={22} color={C.ink}>
              {t("progress.noCourses")}
            </T>
          )}
          {data?.courses.map((course) => (
            <View key={course.courseId} style={s.course} accessible accessibilityLabel={`${course.name} ${course.percent}%`}>
              <View style={{ flexDirection: "row", alignItems: "baseline", gap: 12 }}>
                <T size={26} color={C.ink} lines={1} style={{ flex: 1 }}>
                  {course.name}
                </T>
                <T size={30} color={course.status === "completed" ? C.teal : C.primary}>
                  {`${course.percent}%`}
                </T>
              </View>
              <View style={s.track}>
                <View style={[s.fill, { width: `${course.percent}%`, backgroundColor: course.status === "completed" ? C.teal : C.primary }]} />
              </View>
              <T w={800} size={18} color={C.inkStrong} lines={1}>
                {[courseLine(course), course.lastSectionTitle ? t("progress.lastSection", { section: course.lastSectionTitle }) : ""].filter(Boolean).join(" · ")}
              </T>
            </View>
          ))}
        </ScrollView>
      </Enter>

      <Enter style={[s.panel, s.lessons, PANEL_SHADOW]} from={{ y: 22 }} delay={200} duration={550} ease="expo">
        <T size={34} color={C.teal} accessibilityRole="header">
          {t("progress.lessons")}
        </T>
        <View style={{ gap: 10 }}>
          {data && !lessons.length && (
            <T w={700} size={22} color={C.ink}>
              {t("progress.noLessons")}
            </T>
          )}
          {lessons.slice(0, LESSONS_SHOWN).map((lesson) => (
            <View key={lesson.roomId} style={s.lesson}>
              <T w={800} size={20} color={C.inkStrong} style={{ width: 150 }} lines={1}>
                {when(lesson.at)}
              </T>
              <View style={{ flex: 1 }}>
                <T size={22} color={C.ink} lines={1}>
                  {courseName(lesson.courseId) || t("common.course")}
                </T>
                <T w={800} size={17} color={C.inkStrong}>
                  {lessonLine(lesson)}
                </T>
              </View>
            </View>
          ))}
        </View>
        {data && lessons.length > 0 && (
          <View style={s.followUp}>
            <T size={26} color="#C2410C" accessibilityRole="header">
              {t("progress.followUp")}
            </T>
            {missed.length ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {missed.map((name, index) => (
                  <View key={index} style={s.missed}>
                    <T w={800} size={18} color="#9A3412" lines={1}>
                      {name}
                    </T>
                  </View>
                ))}
              </View>
            ) : (
              <T w={700} size={20} color={C.ink}>
                {t("progress.followUpNone")}
              </T>
            )}
          </View>
        )}
      </Enter>

      {!!error && (
        <View style={{ position: "absolute", top: 300, left: 0, right: 0 }}>
          <Toast text={error} tone="wrong" />
        </View>
      )}
      <UtilityBar onSettings />
      <StageTabBar active="progress" />
    </Stage>
  );
}

const PANEL_SHADOW = web({ boxShadow: "inset 0 0 0 3px rgba(255,255,255,0.55), 0 18px 40px rgba(0,0,0,0.16)" });

const s = StyleSheet.create({
  // The Home tab's panels (app/home.tsx), three across.
  panel: { position: "absolute", top: 360, height: 560, padding: 28, gap: 14, borderRadius: 32, borderWidth: 4, backgroundColor: "rgba(255,255,255,0.94)" },
  classes: { left: 100, width: 360, borderColor: "rgba(0,127,120,0.3)" },
  courses: { left: 490, width: 640, borderColor: "rgba(162,89,255,0.35)" },
  lessons: { left: 1160, width: 660, borderColor: "rgba(0,127,120,0.3)" },
  row: { paddingVertical: 16, paddingHorizontal: 22, borderRadius: 22, borderWidth: 2, borderColor: C.teal, backgroundColor: C.tealSoft },
  rowOn: { borderColor: C.primaryDeep, backgroundColor: C.primaryDeep },
  rowFocus: { borderColor: "#2D73B5", borderWidth: 4, transform: [{ scale: 1.02 }] },
  course: { gap: 8, padding: 16, borderRadius: 20, backgroundColor: "rgba(162,89,255,0.06)", borderWidth: 2, borderColor: "rgba(162,89,255,0.14)" },
  track: { height: 14, borderRadius: 7, backgroundColor: "rgba(52,67,86,0.12)", overflow: "hidden" },
  fill: { height: 14, borderRadius: 7 },
  lesson: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, backgroundColor: C.tealSoft },
  followUp: { marginTop: "auto", gap: 10, padding: 16, borderRadius: 20, backgroundColor: "#FFF7ED", borderWidth: 2, borderColor: "rgba(234,88,12,0.2)" },
  missed: { maxWidth: 300, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: "#FFEDD5" },
});

// The Progress tab (docs/host-tabs-plan.md, Phase 3): pick a class to see how far it got in each
// course, the average score of its recent lessons (from the saved scores) and who came to each.
import { useMemo, useState } from "react";
import { Redirect } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { absentFrom, lessonsFrom, missedLastLesson, overallProgress, studentName, type ClassItem, type CourseProgress, type LessonRecord } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { C, T, Toast, UtilityBar } from "../src/stage/kit.tsx";
import { Pips, Ring, ScoreColumns, Seat, Tick } from "../src/stage/charts.tsx";
import { web } from "../src/stage/css.ts";
import { StageTabBar } from "../src/HomeTabs.tsx";
import { Choice, E, ElderlyTab, H, P, Panel, Wrong } from "../src/tabs/elderly.tsx";
import { LEFT, LILAC, PANEL_SHADOW, PageHead, RIGHT, TALL, TOP, panel } from "../src/tabs/parts.tsx";
import { Slide, TabStage } from "../src/tabs/travel.tsx";
import { useClassData, useClasses } from "../src/tabs/data.ts";

const LESSONS_SHOWN = 4;
// The lessons on the score chart.
const CHARTED = 10;

export default function Progress() {
  const { t, locale } = useI18n();
  const { user, prefs, last } = useHostSession();
  const { data: classes, error } = useClasses();
  const [picked, setPicked] = useState<ClassItem | null>(null);
  // The lesson picked on the chart; "" is the newest.
  const [lessonId, setLessonId] = useState("");
  const pick = (item: ClassItem) => {
    setPicked(item);
    setLessonId("");
  };

  // The class picked, else the last one opened, else the first.
  const shown = picked || classes?.find((item) => String(item.id) === String(last.classItem?.id)) || classes?.[0] || null;
  const shownId = shown ? String(shown.id) : "";
  const data = useClassData(shownId);

  const lessons = useMemo(() => (data ? lessonsFrom(data.scores) : []), [data]);
  const missed = useMemo(() => (shown && data ? missedLastLesson(shown.studentList || [], lessons, data.scores) : []), [shown, data, lessons]);
  if (!user) return <Redirect href="/" />;

  const courseName = (id: number | null) => data?.courses.find((course) => course.courseId === id)?.name || "";
  const when = (at: string) => {
    const date = new Date(at);
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(locale, { month: "short", day: "numeric", weekday: "short" });
  };
  const day = (at: string) => {
    const date = new Date(at);
    return Number.isNaN(date.getTime()) ? "" : `${date.getMonth() + 1}/${date.getDate()}`;
  };
  const lessonLine = (lesson: LessonRecord) => t("progress.lessonLine", { n: lesson.students.length, avg: lesson.average });
  const courseLine = (course: CourseProgress) =>
    course.status === "not_started" ? t("progress.notStarted") : t("progress.done", { done: course.completedCount, total: course.totalExercises });

  if (prefs.elderly) {
    return (
      <ElderlyTab tab="progress" title={t("progress.title")}>
        {!!error && <Wrong>{error}</Wrong>}
        {!classes && !error && <P>{t("class.loading")}</P>}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }} accessibilityRole="radiogroup">
          {classes?.map((item) => (
            <Choice key={String(item.id)} label={item.name} on={String(item.id) === shownId} onPress={() => pick(item)} testID={`progress-class-${item.id}`} />
          ))}
        </View>
        {shown && !data && <P>{t("class.loading")}</P>}
        {data && (
          <>
            <Panel>
              <H>{t("progress.followUp")}</H>
              <P>{lessons.length ? (missed.length ? missed.join("、") : t("progress.followUpNone")) : t("progress.noLessons")}</P>
            </Panel>
            <Panel>
              <H>{t("progress.courses")}</H>
              {!data.courses.length && <P>{t("progress.noCourses")}</P>}
              {data.courses.map((course) => (
                <View key={course.courseId} style={{ gap: 6 }}>
                  <T size={28} color={E.ink} style={{ lineHeight: 40 }}>{`${course.name} · ${course.percent}%`}</T>
                  <View style={s.bar}>
                    <View style={{ width: `${course.percent}%`, height: "100%", borderRadius: 12, backgroundColor: E.purple }} />
                  </View>
                  <P>{[courseLine(course), course.lastSectionTitle ? t("progress.lastSection", { section: course.lastSectionTitle }) : ""].filter(Boolean).join(" · ")}</P>
                </View>
              ))}
            </Panel>
            <Panel>
              <H>{t("progress.lessons")}</H>
              {!lessons.length && <P>{t("progress.noLessons")}</P>}
              {lessons.slice(0, LESSONS_SHOWN).map((lesson) => (
                <View key={lesson.roomId}>
                  <T size={28} color={E.ink} style={{ lineHeight: 40 }}>
                    {[when(lesson.at), courseName(lesson.courseId)].filter(Boolean).join(" · ")}
                  </T>
                  <P>{lessonLine(lesson)}</P>
                </View>
              ))}
            </Panel>
          </>
        )}
      </ElderlyTab>
    );
  }

  const overall = overallProgress(data?.courses || []);
  const roster = shown?.studentList || [];
  // The chart reads left to right, oldest lesson first; the newest one is picked at first.
  const charted = lessons.slice(0, CHARTED).reverse();
  const lesson = charted.find((item) => item.roomId === lessonId) || lessons[0];
  const absent = absentFrom(roster, lesson, data?.scores || []);
  const absentNames = roster.filter((_, index) => absent.has(index)).map(studentName);
  const facts = data ? [{ value: lessons.length, label: t("progress.lessonsLabel") }, { value: roster.length, label: t("class.students") }] : [];

  return (
    <TabStage tab="progress">
      <PageHead title={t("progress.title")} facts={facts} />

      <Slide depth={0.4} style={s.picker} pointerEvents="box-none">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.pickerRow}>
          {classes?.map((item) => {
            const id = String(item.id);
            const on = id === shownId;
            return (
              <Pressable
                key={id}
                onPress={() => pick(item)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={item.name}
                testID={`progress-class-${id}`}
                style={({ pressed, focused, hovered }: any) => [s.chip, CHIP_SHADOW, hovered && !on && { backgroundColor: "#F3E8F7" }, on && s.chipOn, (pressed || focused) && s.chipFocus]}
              >
                <T size={26} color={on ? "#FFFFFF" : C.title} lines={1}>
                  {item.name}
                </T>
              </Pressable>
            );
          })}
        </ScrollView>
      </Slide>

      <Slide style={[s.courses, PANEL_SHADOW]}>
        <View style={s.overall}>
          <Ring key={shownId} percent={overall.percent} size={190} band={22} number={56} label={t("progress.overall")} />
          <View style={{ flex: 1, gap: 4 }}>
            <T size={30} color={C.title} lines={2} style={{ lineHeight: 40 }}>
              {t("progress.overall")}
            </T>
            <T w={800} size={22} color={C.ink}>
              {t("progress.done", { done: overall.done, total: overall.total })}
            </T>
          </View>
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 26, paddingHorizontal: 36, paddingTop: 26, paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
          {!data && !error && (
            <T w={700} size={24} color={C.ink}>
              {t("class.loading")}
            </T>
          )}
          {((classes && !classes.length) || (data && !data.courses.length)) && (
            <T w={700} size={24} color={C.ink} style={{ lineHeight: 34 }}>
              {t(classes?.length ? "progress.noCourses" : "class.none")}
            </T>
          )}
          {data?.courses.map((course) => (
            <View key={`${shownId}:${course.courseId}`} style={{ gap: 9 }} accessible accessibilityLabel={`${course.name} ${course.percent}%`}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <T size={26} color={C.title} lines={1} style={{ flex: 1 }}>
                  {course.name}
                </T>
                {course.status === "completed" && <Tick />}
                <T size={26} color={C.title}>{`${course.percent}%`}</T>
              </View>
              <Pips done={course.completedCount} total={course.totalExercises} />
              <T w={700} size={19} color={C.ink} lines={1}>
                {course.lastSectionTitle ? t("progress.lastSection", { section: course.lastSectionTitle }) : courseLine(course)}
              </T>
            </View>
          ))}
        </ScrollView>
      </Slide>

      <Slide depth={1} style={[s.scores, PANEL_SHADOW]}>
        <T size={30} color={C.title} accessibilityRole="header">
          {t("progress.scores")}
        </T>
        <View style={{ flex: 1, justifyContent: "flex-end" }}>
          {data && !lessons.length ? (
            <T w={700} size={24} color={C.ink} style={{ marginBottom: "auto", marginTop: 18 }}>
              {t("progress.noLessons")}
            </T>
          ) : (
            <ScoreColumns
              key={shownId}
              height={196}
              picked={lesson?.roomId || ""}
              onPick={setLessonId}
              columns={charted.map((item) => ({ key: item.roomId, label: day(item.at), value: item.average, name: courseName(item.courseId) || t("common.course") }))}
            />
          )}
        </View>
      </Slide>

      <Slide depth={1.8} style={[s.attendance, PANEL_SHADOW]}>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 18 }}>
          <T size={30} color={C.title} accessibilityRole="header">
            {t("progress.attendance")}
          </T>
          {lesson && (
            <T w={800} size={22} color={C.ink} lines={1} style={{ flex: 1 }}>
              {[when(lesson.at), courseName(lesson.courseId)].filter(Boolean).join("  ")}
            </T>
          )}
          {lesson && roster.length > 0 && (
            <T w={800} size={22} color={C.title}>
              {t("progress.came", { n: roster.length - absent.size, total: roster.length })}
            </T>
          )}
        </View>
        {lesson ? (
          <>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={s.seats} showsVerticalScrollIndicator={false}>
              {roster.map((student, index) => (
                <Seat key={index} name={studentName(student)} absent={absent.has(index)} size={roster.length > 30 ? 46 : roster.length > 12 ? 58 : 88} named={roster.length <= 12} label={absent.has(index) ? t("progress.absent", { names: studentName(student) }) : studentName(student)} />
              ))}
            </ScrollView>
            <T w={800} size={21} color={C.inkStrong} lines={2} style={{ lineHeight: 29 }}>
              {absentNames.length ? t("progress.absent", { names: absentNames.join("、") }) : t("progress.allCame")}
            </T>
          </>
        ) : (
          data && (
            <T w={700} size={24} color={C.ink} style={{ marginTop: 10 }}>
              {t("progress.noLessons")}
            </T>
          )
        )}
      </Slide>

      {!!error && (
        <View style={{ position: "absolute", top: 20, left: 0, right: 0 }}>
          <Toast text={error} tone="wrong" />
        </View>
      )}
      <UtilityBar onSettings still />
      <StageTabBar active="progress" />
    </TabStage>
  );
}

const CHIP_SHADOW = web({ boxShadow: "0 8px 20px rgba(43,38,96,0.16)", transition: "background-color 160ms" });
const SPLIT = 620;
const SIDE = { left: LEFT + SPLIT + 28, width: RIGHT - LEFT - SPLIT - 28 };
const CHART = 346;

const s = StyleSheet.create({
  bar: { height: 24, borderRadius: 12, overflow: "hidden", backgroundColor: "#D9CBE6" },
  // The classes sit at the right of the title.
  picker: { position: "absolute", top: 112, left: 860, width: RIGHT - 860, height: 88 },
  pickerRow: { flexGrow: 1, justifyContent: "flex-end", alignItems: "center", gap: 12, paddingLeft: 12, paddingVertical: 10 },
  chip: { height: 62, minWidth: 108, paddingHorizontal: 28, borderRadius: 31, borderWidth: 4, borderColor: "transparent", alignItems: "center", justifyContent: "center", backgroundColor: "#FFFDF8" },
  chipOn: { backgroundColor: C.primaryDeep },
  chipFocus: { borderColor: "#2D73B5" },
  courses: { ...panel, position: "absolute", left: LEFT, top: TOP, width: SPLIT, height: TALL, overflow: "hidden" },
  overall: { flexDirection: "row", alignItems: "center", gap: 28, padding: 34, paddingBottom: 28, backgroundColor: LILAC },
  scores: { ...panel, ...SIDE, position: "absolute", top: TOP, height: CHART, paddingHorizontal: 34, paddingTop: 26, paddingBottom: 22 },
  attendance: { ...panel, ...SIDE, position: "absolute", top: TOP + CHART + 26, height: TALL - CHART - 26, paddingHorizontal: 34, paddingTop: 26, paddingBottom: 26, gap: 14 },
  seats: { flexDirection: "row", flexWrap: "wrap", gap: 12, paddingVertical: 4 },
});

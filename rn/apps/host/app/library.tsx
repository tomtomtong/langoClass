// The Courses tab (docs/host-tabs-plan.md, Phase 2): every course, with no room open. An autoclass
// lesson is one of them, a course with no units. A course shows what is inside it before the class
// starts; then the teacher picks the class and starts it, and the course is already chosen in the
// waiting room, where Start opens its units or plays the lesson. The standard look lists them in
// rows like a streaming app (src/stage/CourseRows.tsx); the elderly look keeps one plain list.
import { useEffect, useMemo, useRef, useState } from "react";
import { Redirect } from "expo-router";
import { Animated, Easing, Platform, StyleSheet, View } from "react-native";
import { Autoclass, autoclassCourse, courseKey, exerciseSubtitleKey, sectionExercises, type ClassItem, type CmsExercise, type CmsSection, type CourseSummary } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { Body, Button, Card, Chip, Field, Grid, Heading, Screen } from "../src/kit.tsx";
import { PillButton, T, Toast, UtilityBar } from "../src/stage/kit.tsx";
import { prefersReducedMotion } from "../src/stage/Impact.tsx";
import { web } from "../src/stage/css.ts";
import { CourseRows, type Box, type CourseRow } from "../src/stage/CourseRows.tsx";
import { CourseDetail } from "../src/stage/CourseDetail.tsx";
import { PlainTabBar, StageTabBar } from "../src/HomeTabs.tsx";
import { useStartClass } from "../src/startClass.ts";
import { Slide, TabStage } from "../src/tabs/travel.tsx";
import { useClasses, useKept } from "../src/tabs/data.ts";

// The classes a course is for; a course with no classes set is for all of them (worker courseMatchesClass).
function classesFor(classes: ClassItem[], course: CourseSummary | null): ClassItem[] {
  const ids = (course?.classIds || []).map(String);
  return ids.length ? classes.filter((item) => ids.includes(String(item.id))) : classes;
}

const NO_CLASSES: ClassItem[] = [];

// The day as a number, by the clock on the wall here.
function dayNumber(now = new Date()): number {
  return Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
}

export default function Library() {
  const { t } = useI18n();
  const { api, user, prefs, last, setCourse } = useHostSession();
  // The teacher's courses, then the autoclass lessons as courses (own lessons first). Autoclass
  // lessons and classes are extras here: the list still shows without them.
  const { data: courses, error: loadError, reload: load } = useKept<CourseSummary[]>("library", () =>
    Promise.all([api.courses(), api.autoclassLibrary().catch(() => [])]).then(([list, lessons]) => [...list, ...lessons.map((lesson) => autoclassCourse(lesson))])
  );
  const classes = useClasses().data || NO_CLASSES;
  const [picked, setPicked] = useState<CourseSummary | null>(null);
  // An autoclass lesson's group code (rooms on the same lesson play together); "" links today's.
  const [groupCode, setGroupCode] = useState("");
  const [advanced, setAdvanced] = useState(false);
  const [sections, setSections] = useState<CmsSection[] | null>(null);
  const [classId, setClassId] = useState("");
  const { start, opening, error: startError } = useStartClass();
  const error = loadError || startError;

  // The standard look: 0 on the rows, 1 on the opened course, whose picture flies between the two.
  const open = useRef(new Animated.Value(0)).current;
  const [from, setFrom] = useState<Box | null>(null);
  // The rows are out of the way (kept, so they are where they were on the way back).
  const [away, setAway] = useState(false);
  const glide = (toValue: number, duration: number, then?: () => void) =>
    Animated.timing(open, { toValue, duration: prefersReducedMotion() ? 0 : duration, easing: Easing.bezier(0.22, 1, 0.36, 1), useNativeDriver: false }).start(({ finished }) => finished && then?.());
  const openCourse = (course: CourseSummary, box: Box | null) => {
    setFrom(box);
    setPicked(course);
    open.setValue(0);
    glide(1, 640, () => setAway(true));
  };
  const closeCourse = () => {
    setAway(false);
    glide(0, 440, () => setPicked(null));
  };

  // The course's units, for the preview (an autoclass lesson has none).
  const pickedCourse = picked && !picked.lessonId ? picked : null;
  useEffect(() => {
    setSections(null);
    if (!pickedCourse) return;
    let live = true;
    api.course(pickedCourse.id).then(
      (detail) => live && setSections([...detail.sections].sort((a, b) => (a.order || 0) - (b.order || 0))),
      () => live && setSections([])
    );
    return () => {
      live = false;
    };
  }, [api, pickedCourse]);

  const choices = useMemo(() => classesFor(classes, picked), [classes, picked]);
  // The class used last, when it can take this; else the first one.
  useEffect(() => {
    if (!picked) return;
    setGroupCode("");
    setAdvanced(false);
    const lastId = String(last.classItem?.id ?? "");
    setClassId(choices.some((item) => String(item.id) === lastId) ? lastId : String(choices[0]?.id ?? ""));
  }, [picked, choices]);
  if (!user) return <Redirect href="/" />;

  const chosenClass = choices.find((item) => String(item.id) === classId) || null;
  const isLesson = !!picked?.lessonId;
  const groupOk = !isLesson || Autoclass.groupInputOk(groupCode);
  // Into the waiting room with the course chosen; there Start opens its units or plays the lesson.
  const startPicked = () => {
    if (!picked || !chosenClass || !groupOk) return;
    const course = isLesson ? { ...picked, groupCode: groupCode.trim() } : picked;
    void start(chosenClass, () => setCourse(course));
  };
  const title = picked?.name || "";
  const countLine = (course: CourseSummary) =>
    course.lessonId ? t("library.scenes", { n: course.sceneCount || 0 }) : `${t("library.sections", { n: course.sectionCount })} · ${t("library.exercises", { n: course.exerciseCount })}`;
  const exerciseLabel = (exercise: CmsExercise) => {
    const sub = exerciseSubtitleKey(exercise);
    return sub.text || (sub.key ? t(sub.key) : "");
  };

  if (prefs.elderly) {
    if (picked) {
      return (
        <Screen title={title} onBack={() => setPicked(null)} footer={<PlainTabBar active="courses" />}>
          {!isLesson ? (
            <>
              {!!picked.description && <Body tone="muted">{picked.description}</Body>}
              <Heading>{t("library.preview")}</Heading>
              {!sections && <Body tone="muted">{t("section.loading")}</Body>}
              {sections && !sections.length && <Body tone="muted">{t("section.none")}</Body>}
              {sections?.map((section, index) => (
                <Card key={section.id}>
                  <Heading>{`${index + 1}. ${section.title || ""}`}</Heading>
                  <Body tone="muted">{sectionExercises(section).map((exercise) => exercise.title || exerciseLabel(exercise)).join("、")}</Body>
                </Card>
              ))}
            </>
          ) : (
            <>
              <Body tone="muted">{`${t("host.autoclass")} · ${t("library.scenes", { n: picked.sceneCount || 0 })}`}</Body>
              <Field label={t("host.autoclassGroupCode")} value={groupCode} onChangeText={setGroupCode} placeholder="1234" autoCapitalize="none" autoCorrect={false} maxLength={4} testID="library-group" />
              <Body tone={groupOk ? "muted" : "wrong"}>{t("host.autoclassGroupHint")}</Body>
            </>
          )}
          <Heading>{t("library.pickClass")}</Heading>
          {!choices.length && <Body tone="muted">{t("library.noClass")}</Body>}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {choices.map((item) => (
              <Chip key={String(item.id)} label={item.name} active={String(item.id) === classId} onPress={() => setClassId(String(item.id))} testID={`pick-class-${item.id}`} />
            ))}
          </View>
          {!!error && (
            <Body tone="wrong" live>
              {error}
            </Body>
          )}
          <Button label={opening ? t("class.creating") : t("class.start")} onPress={startPicked} disabled={!chosenClass || !groupOk || !!opening} preferred testID="library-start" />
        </Screen>
      );
    }
    return (
      <Screen title={t("library.title")} footer={<PlainTabBar active="courses" />}>
        {!courses && !error && <Body tone="muted">{t("course.loading")}</Body>}
        {!!error && (
          <>
            <Body tone="wrong" live>
              {error}
            </Body>
            <Button label={t("host.retry")} onPress={load} quiet />
          </>
        )}
        {courses && !courses.length && <Body tone="muted">{t("library.none")}</Body>}
        {courses && courses.length > 0 && (
          <Grid>
            {courses.map((course) => (
              <Card key={courseKey(course)} onPress={() => setPicked(course)} testID={`library-course-${courseKey(course)}`}>
                <Heading>{course.name || t("common.course")}</Heading>
                <Body tone="muted">{course.lessonId ? `${t("host.autoclass")} · ${countLine(course)}` : countLine(course)}</Body>
              </Card>
            ))}
          </Grid>
        )}
      </Screen>
    );
  }

  // The rows: what was used lately, the autoclass lessons, the teacher's own, then everything.
  const byKey = new Map((courses || []).map((course) => [courseKey(course), course] as const));
  // Before the list of recent courses was kept, only the last course was.
  const recentKeys = last.recent?.length ? last.recent : last.course ? [courseKey(last.course)] : [];
  const recent = recentKeys.map((key) => byKey.get(key)).filter((course): course is CourseSummary => !!course);
  const rows: CourseRow[] = courses
    ? [
        { key: "recent", title: t("library.recent"), courses: recent },
        { key: "autoclass", title: t("host.autoclass"), courses: courses.filter((course) => !!course.lessonId) },
        { key: "mine", title: t("library.myCourses"), courses: courses.filter((course) => !course.lessonId || course.mine) },
        { key: "all", title: t("library.all"), courses },
      ].filter((row) => row.courses.length)
    : [];
  // Today's pick up top: a lesson with a cover that was not used lately, another one each day.
  const picks = (courses || []).filter((course) => !!course.lessonId && !!course.banner && !recent.includes(course));
  const pick = picks.length ? picks[dayNumber() % picks.length] : null;
  const hero = pick || recent[0] || courses?.[0] || null;

  const gone = open.interpolate({ inputRange: [0, 0.45], outputRange: [1, 0], extrapolate: "clamp" });
  const down = open.interpolate({ inputRange: [0, 0.6], outputRange: [0, 170], extrapolate: "clamp" });
  return (
    <TabStage tab="courses" onBack={picked ? closeCourse : undefined} swipe={!picked}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: gone }, away && HIDDEN]} pointerEvents={picked ? "none" : "box-none"}>
        <Slide style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {((!courses && !loadError) || (courses && !courses.length)) && (
            <View style={s.message}>
              <T size={32} color="#FFFFFF">
                {t(courses ? "library.none" : "course.loading")}
              </T>
            </View>
          )}
          {!!courses?.length && <CourseRows hero={hero} heroLabel={pick ? t("library.pick") : recent[0] ? t("home.continue") : ""} rows={rows} countLine={countLine} onOpen={openCourse} />}
          {!!loadError && !courses && (
            <View style={{ position: "absolute", top: 320, left: 0, right: 0, alignItems: "center", gap: 16 }}>
              <Toast text={loadError} tone="wrong" />
              <PillButton label={t("host.retry")} onPress={load} tone="ghost" width={260} />
            </View>
          )}
        </Slide>
      </Animated.View>

      {picked && (
        <CourseDetail
          course={picked}
          meta={isLesson ? `${t("host.autoclass")} · ${countLine(picked)}` : countLine(picked)}
          from={from}
          open={open}
          sections={sections}
          choices={choices}
          classId={classId}
          onClass={setClassId}
          group={{ code: groupCode, ok: groupOk, shown: advanced, onCode: setGroupCode, onToggle: () => setAdvanced((v) => !v) }}
          opening={!!opening}
          canStart={!!chosenClass && groupOk}
          onStart={startPicked}
          onBack={closeCourse}
        />
      )}
      {!!picked && !!startError && (
        <View style={{ position: "absolute", top: 20, left: 0, right: 0 }}>
          <Toast text={startError} tone="wrong" />
        </View>
      )}
      <UtilityBar onSettings still />
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: down }] }, away && HIDDEN]} pointerEvents={picked ? "none" : "box-none"}>
        <StageTabBar active="courses" />
      </Animated.View>
    </TabStage>
  );
}

// Out of reach of the remote and the keyboard too; on the web the rows keep their scroll places.
const HIDDEN = Platform.OS === "web" ? web({ visibility: "hidden" }) : ({ display: "none" } as const);

const s = StyleSheet.create({
  message: { position: "absolute", top: 420, left: 0, right: 0, alignItems: "center" },
});

// The Courses tab (docs/host-tabs-plan.md, Phase 2): every course, with no room open. An autoclass
// lesson is one of them, a course with no units. A course shows what is inside it before the class
// starts; then the teacher picks the class and starts it, and the course is already chosen in the
// waiting room, where Start opens its units or plays the lesson. The standard look lists them in
// rows like a streaming app (src/stage/CourseRows.tsx); the elderly look has big cards with covers.
import { useEffect, useMemo, useRef, useState } from "react";
import { Redirect } from "expo-router";
import { Animated, Easing, Platform, StyleSheet, View } from "react-native";
import { Autoclass, autoclassCourse, courseKey, exerciseSubtitleKey, sectionExercises, type ClassItem, type CmsExercise, type CmsSection, type CourseSummary } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { Field } from "../src/kit.tsx";
import { PillButton, T, Toast, UtilityBar } from "../src/stage/kit.tsx";
import { prefersReducedMotion } from "../src/stage/Impact.tsx";
import { web } from "../src/stage/css.ts";
import { CourseRows, themedRows, type Box, type CourseRow } from "../src/stage/CourseRows.tsx";
import { CourseDetail } from "../src/stage/CourseDetail.tsx";
import { StageTabBar } from "../src/HomeTabs.tsx";
import { doneLinkLesson, linkLesson, linkLessonClass } from "../src/oldHost.ts";
import { useStartClass } from "../src/startClass.ts";
import { Big, Choice, CourseCard, Cover, E, ElderlyTab, Fit, H, P, Panel, Wrong, useFit } from "../src/tabs/elderly.tsx";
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
  // The elderly look: the cards in a row, and a course's cover beside its classes.
  const cardColumns = useFit(320, 3);
  const recentColumns = useFit(460, 2);
  const wide = useFit(420, 2) > 1;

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
    doneLinkLesson();
    setAway(false);
    glide(0, 440, () => setPicked(null));
  };

  // A lesson's own link (/autoclass.html?lesson=…) opens on that lesson, ready to pick the class.
  useEffect(() => {
    if (!courses) return;
    let live = true;
    void linkLesson(courses).then((linked) => {
      if (!linked || !live) return;
      setFrom(null);
      setPicked(linked);
      open.setValue(1);
      setAway(true);
    });
    return () => {
      live = false;
    };
  }, [courses, open]);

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
  // The class the link names, else the one used last, when it can take this; else the first one.
  useEffect(() => {
    if (!picked) return;
    setGroupCode("");
    setAdvanced(false);
    const linked = linkLessonClass(choices);
    const lastId = String(linked?.id ?? last.classItem?.id ?? "");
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
    void start(chosenClass, () => {
      doneLinkLesson();
      setCourse(course);
    });
  };
  const title = picked?.name || "";
  const countLine = (course: CourseSummary) =>
    course.lessonId ? t("library.scenes", { n: course.sceneCount || 0 }) : `${t("library.sections", { n: course.sectionCount })} · ${t("library.exercises", { n: course.exerciseCount })}`;
  const exerciseLabel = (exercise: CmsExercise) => {
    const sub = exerciseSubtitleKey(exercise);
    return sub.text || (sub.key ? t(sub.key) : "");
  };

  // The rows: what was used lately, each theme, the teacher's own, then everything. The elderly look
  // lays its rows out in full, so there the autoclass lessons are one row and nothing comes twice.
  const byKey = new Map((courses || []).map((course) => [courseKey(course), course] as const));
  // Before the list of recent courses was kept, only the last course was.
  const recentKeys = last.recent?.length ? last.recent : last.course ? [courseKey(last.course)] : [];
  const recent = recentKeys.map((key) => byKey.get(key)).filter((course): course is CourseSummary => !!course);
  const rows: CourseRow[] = courses
    ? [
        { key: "recent", title: t("library.recent"), courses: recent },
        ...(prefs.elderly ? [{ key: "autoclass", title: t("host.autoclass"), courses: courses.filter((course) => !!course.lessonId) }] : themedRows(courses, t)),
        { key: "mine", title: t("library.myCourses"), courses: courses.filter((course) => !course.lessonId || course.mine) },
        { key: "all", title: t("library.all"), courses, look: "small" as const },
      ].filter((row) => row.courses.length)
    : [];

  if (prefs.elderly) {
    if (picked) {
      return (
        <ElderlyTab key="course" tab="courses" onBack={() => { doneLinkLesson(); setPicked(null); }}>
          <View style={[{ gap: 24 }, wide && { flexDirection: "row", alignItems: "flex-start" }]}>
            <View style={[{ gap: 16 }, wide && { flex: 1.15 }]}>
              <Cover course={picked} style={{ borderRadius: 32 }} />
              <T size={42} color={E.ink} style={{ lineHeight: 56 }} accessibilityRole="header">
                {title || t("common.course")}
              </T>
              <P>{isLesson ? `${t("host.autoclass")} · ${countLine(picked)}` : countLine(picked)}</P>
              {!!picked.description && <P>{picked.description}</P>}
            </View>
            <Panel style={wide && { flex: 1 }}>
              <H>{t("library.pickClass")}</H>
              {!choices.length && <P>{t("library.noClass")}</P>}
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }} accessibilityRole="radiogroup">
                {choices.map((item) => (
                  <Choice key={String(item.id)} label={item.name} on={String(item.id) === classId} onPress={() => setClassId(String(item.id))} testID={`pick-class-${item.id}`} style={{ flexGrow: 1, flexBasis: choices.length > 4 ? "40%" : "100%" }} />
                ))}
              </View>
              {!!error && (
                <P color={E.wrong} live>
                  {error}
                </P>
              )}
              <Big label={opening ? t("class.creating") : t("class.start")} onPress={startPicked} disabled={!chosenClass || !groupOk || !!opening} preferred testID="library-start" />
              {/* The group code is rarely needed: rooms on the same lesson today join on their own. */}
              {isLesson && <Big label={`${t("library.advanced")} ${advanced ? "−" : "+"}`} onPress={() => setAdvanced((v) => !v)} quiet testID="library-advanced" />}
              {isLesson && advanced && (
                <>
                  <Field label={t("host.autoclassGroupCode")} value={groupCode} onChangeText={setGroupCode} placeholder="1234" autoCapitalize="none" autoCorrect={false} maxLength={4} testID="library-group" />
                  <P color={groupOk ? undefined : E.wrong}>{t("host.autoclassGroupHint")}</P>
                </>
              )}
            </Panel>
          </View>
          {!isLesson && (
            <Panel>
              <H>{t("library.preview")}</H>
              {!sections && <P>{t("section.loading")}</P>}
              {sections && !sections.length && <P>{t("section.none")}</P>}
              {sections?.map((section, index) => (
                <View key={section.id} style={s.unit}>
                  <T size={30} color={E.ink} style={{ lineHeight: 42 }}>{`${index + 1}. ${section.title || ""}`}</T>
                  <P>{sectionExercises(section).map((exercise) => exercise.title || exerciseLabel(exercise)).filter(Boolean).join("、")}</P>
                </View>
              ))}
            </Panel>
          )}
        </ElderlyTab>
      );
    }
    return (
      <ElderlyTab key="courses" tab="courses" title={t("library.title")}>
        {!courses && !error && <P>{t("course.loading")}</P>}
        {!!error && (
          <>
            <Wrong>{error}</Wrong>
            <Big label={t("host.retry")} onPress={load} quiet />
          </>
        )}
        {courses && !courses.length && <P>{t("library.none")}</P>}
        {/* The same rows as the standard look, laid out in full: no sideways scrolling. "All" would only repeat them. */}
        {rows
          .filter((row) => row.key !== "all")
          .map((row) => (
            <View key={row.key} style={{ gap: 16 }}>
              <H>{row.title}</H>
              <Fit columns={row.key === "recent" ? recentColumns : cardColumns}>
                {(row.key === "recent" ? row.courses.slice(0, 2) : row.courses).map((course) => (
                  <CourseCard key={courseKey(course)} course={course} flat={row.key === "recent" && cardColumns > 1} note={countLine(course)} onPress={() => setPicked(course)} testID={`library-course-${row.key}-${courseKey(course)}`} />
                ))}
              </Fit>
            </View>
          ))}
      </ElderlyTab>
    );
  }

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
  unit: { borderRadius: 22, paddingHorizontal: 22, paddingVertical: 14, backgroundColor: E.lilac },
  message: { position: "absolute", top: 420, left: 0, right: 0, alignItems: "center" },
});

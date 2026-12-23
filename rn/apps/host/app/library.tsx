// The Courses tab (docs/host-tabs-plan.md, Phase 2): every course, with no room open. An autoclass
// lesson is one of them, a course with no units. A course shows what is inside it before the class
// starts; then the teacher picks the class and starts it, and the course is already chosen in the
// waiting room, where Start opens its units or plays the lesson. The standard look lists them in
// rows like a streaming app (src/stage/CourseRows.tsx); the elderly look keeps one plain list.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Redirect } from "expo-router";
import { Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { FocusPressable } from "../src/FocusPressable.tsx";
import { Autoclass, autoclassCourse, courseKey, exerciseSubtitleKey, sectionExercises, type ClassItem, type CmsExercise, type CmsSection, type CourseSummary } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { Body, Button, Card, Chip, Field, Grid, Heading, Screen } from "../src/kit.tsx";
import { C, Decor, Dock, PillButton, Stage, T, Toast, UtilityBar } from "../src/stage/kit.tsx";
import { Enter } from "../src/stage/Impact.tsx";
import { web } from "../src/stage/css.ts";
import { Poster } from "../src/stage/Poster.tsx";
import { CourseRows, type CourseRow } from "../src/stage/CourseRows.tsx";
import { PlainTabBar, StageTabBar } from "../src/HomeTabs.tsx";
import { useStartClass } from "../src/startClass.ts";

// The classes a course is for; a course with no classes set is for all of them (worker courseMatchesClass).
function classesFor(classes: ClassItem[], course: CourseSummary | null): ClassItem[] {
  const ids = (course?.classIds || []).map(String);
  return ids.length ? classes.filter((item) => ids.includes(String(item.id))) : classes;
}

// The day as a number, by the clock on the wall here.
function dayNumber(now = new Date()): number {
  return Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
}

export default function Library() {
  const { t } = useI18n();
  const { api, user, prefs, last, setCourse } = useHostSession();
  // The teacher's courses, then the autoclass lessons as courses (own lessons first).
  const [courses, setCourses] = useState<CourseSummary[] | null>(null);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loadError, setLoadError] = useState("");
  const [picked, setPicked] = useState<CourseSummary | null>(null);
  // An autoclass lesson's group code (rooms on the same lesson play together); "" links today's.
  const [groupCode, setGroupCode] = useState("");
  const [advanced, setAdvanced] = useState(false);
  const [sections, setSections] = useState<CmsSection[] | null>(null);
  const [classId, setClassId] = useState("");
  const { start, opening, error: startError } = useStartClass();
  const error = loadError || startError;

  const load = useCallback(() => {
    setLoadError("");
    setCourses(null);
    // Autoclass lessons and classes are extras here: the list still shows without them.
    Promise.all([api.courses(), api.autoclassLibrary().catch(() => [])]).then(
      ([list, lessons]) => setCourses([...list, ...lessons.map((lesson) => autoclassCourse(lesson))]),
      (err) => setLoadError(String(err?.message || err))
    );
    api.classes().then(setClasses, () => setClasses([]));
  }, [api]);
  useEffect(() => {
    if (user) load();
  }, [user, load]);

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
  const kicker = isLesson ? t("host.autoclass") : t("tabs.courses");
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

  if (picked) {
    return (
      <Stage background="sky" onBack={() => setPicked(null)}>
        <Decor />
        <Enter style={[s.panel, s.detail, PANEL_SHADOW]} from={{ y: 22 }} duration={550} ease="expo">
          <T w={800} size={22} color={isLesson ? C.teal : C.primary} style={s.kicker}>
            {kicker}
          </T>
          <T size={50} color={C.title} lines={2} style={{ lineHeight: 58 }} accessibilityRole="header">
            {title}
          </T>
          {!isLesson ? (
            <>
              {!!picked.description && (
                <T w={700} size={22} color={C.ink} lines={2}>
                  {picked.description}
                </T>
              )}
              <T w={800} size={22} color={C.magenta} style={{ marginTop: 6 }}>
                {t("library.preview")}
              </T>
              <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 12, paddingBottom: 8 }}>
                {!sections && (
                  <T w={700} size={22} color={C.ink}>
                    {t("section.loading")}
                  </T>
                )}
                {sections && !sections.length && (
                  <T w={700} size={22} color={C.ink}>
                    {t("section.none")}
                  </T>
                )}
                {sections?.map((section, index) => (
                  <View key={section.id} style={s.unit}>
                    <T size={26} color={C.ink} lines={1}>
                      {`${index + 1}. ${section.title || ""}`}
                    </T>
                    <View style={s.exRow}>
                      {sectionExercises(section).map((exercise) => (
                        <View key={exercise.id} style={s.exChip}>
                          <T w={800} size={17} color={C.inkStrong} lines={1}>
                            {exercise.title || exerciseLabel(exercise)}
                          </T>
                        </View>
                      ))}
                    </View>
                  </View>
                ))}
              </ScrollView>
            </>
          ) : (
            <>
              <T w={700} size={26} color={C.ink}>
                {countLine(picked)}
              </T>
              {/* The cover, whole; smaller while the group code is open under it. */}
              <Poster course={picked} height={advanced ? 300 : 460} style={{ width: advanced ? 533 : 818, marginTop: 6 }} />
              <View style={{ flex: 1 }} />
              {/* The group code is rarely needed: rooms on the same lesson today join on their own. */}
              <FocusPressable onPress={() => setAdvanced((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: advanced }} testID="library-advanced" style={s.advanced}>
                <T w={800} size={20} color={C.primaryDeep}>
                  {`${advanced ? "▾" : "▸"} ${t("library.advanced")}`}
                </T>
              </FocusPressable>
              {advanced && (
                <View style={{ gap: 8 }}>
                  <T w={800} size={20} color={C.ink}>
                    {t("host.autoclassGroupCode")}
                  </T>
                  <TextInput
                    value={groupCode}
                    onChangeText={setGroupCode}
                    placeholder="1234"
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={4}
                    accessibilityLabel={t("host.autoclassGroupCode")}
                    testID="library-group"
                    style={[s.input, !groupOk && { borderColor: "#DC2626" }]}
                  />
                  <T w={700} size={18} color={groupOk ? C.ink : "#DC2626"}>
                    {t("host.autoclassGroupHint")}
                  </T>
                </View>
              )}
            </>
          )}
        </Enter>

        <Enter style={[s.panel, s.pick, PANEL_SHADOW]} from={{ y: 22 }} delay={120} duration={550} ease="expo">
          <T w={800} size={22} color={C.teal} style={s.kicker}>
            {t("library.pickClass")}
          </T>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 12, paddingVertical: 4 }}>
            {!choices.length && (
              <T w={700} size={22} color={C.ink}>
                {t("library.noClass")}
              </T>
            )}
            {choices.map((item) => {
              const on = String(item.id) === classId;
              return (
                <Pressable
                  key={String(item.id)}
                  onPress={() => setClassId(String(item.id))}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  testID={`pick-class-${item.id}`}
                  style={({ pressed, focused }: any) => [s.classRow, on && s.classOn, (pressed || focused) && s.classFocus]}
                >
                  <T size={26} color={on ? "#FFFFFF" : C.ink} lines={1}>
                    {item.name}
                  </T>
                </Pressable>
              );
            })}
          </ScrollView>
          <PillButton
            label={opening ? t("class.creating") : t("class.start")}
            onPress={startPicked}
            disabled={!chosenClass || !groupOk || !!opening}
            height={76}
            size={30}
            next
            preferred
            testID="library-start"
          />
        </Enter>

        {!!error && (
          <View style={{ position: "absolute", top: 120, left: 0, right: 0 }}>
            <Toast text={error} tone="wrong" />
          </View>
        )}
        <UtilityBar onSettings />
        <Dock>
          <PillButton label={t("common.back")} onPress={() => setPicked(null)} tone="ghost" back testID="library-back" />
        </Dock>
      </Stage>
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

  // The picture behind is dimmed and blurred so the course cards stand out from it.
  return (
    <Stage background="sky" backdrop={<View style={[s.dim, DIM_BLUR]} />}>
      {!courses && !loadError && (
        <View style={s.message}>
          <T size={30} color={C.ink}>
            {t("course.loading")}
          </T>
        </View>
      )}
      {courses && !courses.length && (
        <View style={s.message}>
          <T size={30} color={C.ink}>
            {t("library.none")}
          </T>
        </View>
      )}
      {!!courses?.length && <CourseRows hero={hero} heroLabel={pick ? t("library.pick") : recent[0] ? t("home.continue") : ""} rows={rows} countLine={countLine} onOpen={setPicked} />}
      {!!loadError && (
        <View style={{ position: "absolute", top: 320, left: 0, right: 0, alignItems: "center", gap: 16 }}>
          <Toast text={loadError} tone="wrong" />
          <PillButton label={t("host.retry")} onPress={load} tone="ghost" width={260} />
        </View>
      )}
      <UtilityBar onSettings />
      <StageTabBar active="courses" />
    </Stage>
  );
}

const DIM_BLUR = web({ backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" });
const PANEL_SHADOW = web({ boxShadow: "inset 0 0 0 3px rgba(255,255,255,0.55), 0 18px 40px rgba(0,0,0,0.16)" });

const s = StyleSheet.create({
  dim: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(10,14,34,0.9)" },
  message: { position: "absolute", top: 420, left: 0, right: 0, alignItems: "center" },
  advanced: { alignSelf: "flex-start", paddingVertical: 8 },
  input: { height: 56, width: 220, borderRadius: 16, borderWidth: 2, borderColor: C.line, backgroundColor: "#FFFFFF", paddingHorizontal: 16, fontSize: 24, color: C.ink },
  panel: { position: "absolute", top: 130, height: 800, padding: 36, gap: 12, borderRadius: 32, borderWidth: 4, backgroundColor: "rgba(255,255,255,0.95)" },
  detail: { left: 140, width: 1060, borderColor: "rgba(162,89,255,0.35)" },
  pick: { left: 1240, width: 540, borderColor: "rgba(0,127,120,0.3)" },
  kicker: { letterSpacing: 1, textTransform: "uppercase" },
  unit: { padding: 18, gap: 10, borderRadius: 20, backgroundColor: "rgba(236,72,153,0.07)", borderWidth: 2, borderColor: "rgba(236,72,153,0.12)" },
  exRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  exChip: { maxWidth: 460, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: C.line },
  classRow: { height: 72, paddingHorizontal: 24, borderRadius: 22, borderWidth: 2, borderColor: C.teal, backgroundColor: C.tealSoft, justifyContent: "center" },
  classOn: { backgroundColor: C.primaryDeep, borderColor: C.primaryDeep },
  classFocus: { borderColor: "#2D73B5", borderWidth: 3 },
});

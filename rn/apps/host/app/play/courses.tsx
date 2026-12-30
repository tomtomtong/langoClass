// The family host's Courses tab: the lessons anyone can play and the ones for a family that signs in: free at
// times, or had with Lango Plus or coins. One opens on its own page, where Start opens the room
// at once (no class to pick). A lesson's own link (/autoclass.html?lesson=…) lands here with it opened.
import { useEffect } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { courseKey, type CourseSummary } from "@lango/core";
import { useI18n } from "@lango/ui";
import { StageTabBar } from "../../src/HomeTabs.tsx";
import { useHostSession } from "../../src/HostSession.tsx";
import { todaysLesson, useFamilyLessons, useLessonInfo, usePlaysSolo, useStartFamily } from "../../src/familyLessons.ts";
import { doneLinkLesson, linkLessonId } from "../../src/oldHost.ts";
import { usePhoneScreen } from "../../src/phone.ts";
import { CourseDetail } from "../../src/stage/CourseDetail.tsx";
import { CourseRows } from "../../src/stage/CourseRows.tsx";
import { PhoneCourses, PhoneLesson, PhoneNote, PhonePage } from "../../src/stage/PhonePages.tsx";
import { PlayMode } from "../../src/stage/PlayMode.tsx";
import { PillButton, T, Toast, UtilityBar } from "../../src/stage/kit.tsx";
import { HIDDEN, useOpenCourse } from "../../src/stage/useOpenCourse.ts";
import { Big, CourseCard, Cover, E, ElderlyTab, Fit, H, P, Panel, Wrong, useFit } from "../../src/tabs/elderly.tsx";
import { Slide, TabStage } from "../../src/tabs/travel.tsx";

export default function FamilyCourses() {
  const { t } = useI18n();
  const { prefs } = useHostSession();
  const { data: lessons, error: loadError, reload } = useFamilyLessons();
  const { start, opening, error: startError } = useStartFamily();
  const { picked, setPicked, open, from, away, openCourse, showCourse, closeCourse } = useOpenCourse(doneLinkLesson);
  const solo = usePlaysSolo(picked);
  const cardColumns = useFit(320, 3);
  const wide = useFit(420, 2) > 1;
  const phone = usePhoneScreen();

  useEffect(() => {
    const linked = lessons?.find((item) => item.lessonId === linkLessonId());
    if (linked) showCourse(linked);
  }, [lessons, showCourse]);

  const { info } = useLessonInfo();
  const go = (course: CourseSummary, fromStart = false) => {
    doneLinkLesson();
    void start(course, fromStart);
  };
  const about = picked && info(picked);
  const startLabel = opening ? t("class.creating") : about?.start || t("play.start");
  const cannot = opening || !about?.can;
  const restart = picked && about?.resume && about.gate === "yes" ? () => go(picked, true) : undefined;
  const steps = solo ? [t("play.solo2"), t("play.solo3")] : [t("play.how2"), t("play.how3")];
  const mode = picked?.solo && <PlayMode />;
  const countLine = (course: CourseSummary) => info(course).line;
  const fullLine = (course: CourseSummary) => info(course).full;
  // The big one on top: a lesson to play now, or else one the family can get.
  const heroOf = (list: CourseSummary[]) => todaysLesson(list.filter((course) => info(course).can && info(course).gate !== "buy")) || todaysLesson(list.filter((course) => info(course).can));

  if (phone) {
    if (picked)
      return (
        <PhonePage key="course" tab="courses" onBack={() => { doneLinkLesson(); setPicked(null); }}>
          <PhoneLesson course={picked} label={fullLine(picked)} start={startLabel} opening={cannot} onStart={() => go(picked)} onRestart={restart} error={startError} />
        </PhonePage>
      );
    return (
      <PhonePage key="courses" tab="courses" title={t("library.title")} scroll={false}>
        {lessons?.length ? (
          <PhoneCourses lessons={lessons} note={countLine} badge={(course) => info(course).badge} onOpen={setPicked} />
        ) : (
          <PhoneNote text={lessons ? t("library.none") : loadError ? t("play.openFailed") : t("course.loading")} retry={loadError && !lessons ? reload : undefined} />
        )}
      </PhonePage>
    );
  }

  if (prefs.elderly) {
    if (picked)
      return (
        <ElderlyTab key="course" tab="courses" onBack={() => { doneLinkLesson(); setPicked(null); }}>
          <View style={[{ gap: 24 }, wide && { flexDirection: "row", alignItems: "flex-start" }]}>
            <View style={[{ gap: 16 }, wide && { flex: 1.15 }]}>
              <Cover course={picked} style={{ borderRadius: 32 }} />
              <T size={42} color={E.ink} style={{ lineHeight: 56 }} accessibilityRole="header">
                {picked.name}
              </T>
              <P>{fullLine(picked)}</P>
            </View>
            <Panel style={wide && { flex: 1 }}>
              <H>{t("play.howTitle")}</H>
              {mode}
              {steps.map((step, index) => (
                <P key={step}>{`${index + 1}. ${step}`}</P>
              ))}
              {!!startError && (
                <P color={E.wrong} live>
                  {startError}
                </P>
              )}
              <Big label={startLabel} onPress={() => go(picked)} disabled={cannot} preferred testID="play-start" />
              {restart && <Big label={t("play.fromStart")} onPress={restart} disabled={opening} quiet testID="play-restart" />}
            </Panel>
          </View>
        </ElderlyTab>
      );
    return (
      <ElderlyTab key="courses" tab="courses" title={t("library.title")}>
        {!lessons && !loadError && <P>{t("course.loading")}</P>}
        {!lessons && !!loadError && (
          <>
            <Wrong>{t("play.openFailed")}</Wrong>
            <Big label={t("host.retry")} onPress={reload} quiet />
          </>
        )}
        {lessons && !lessons.length && <P>{t("library.none")}</P>}
        <Fit columns={cardColumns}>
          {(lessons || []).map((course) => (
            <CourseCard key={courseKey(course)} course={course} note={fullLine(course)} onPress={() => setPicked(course)} testID={`play-course-${course.lessonId}`} />
          ))}
        </Fit>
      </ElderlyTab>
    );
  }

  const gone = open.interpolate({ inputRange: [0, 0.45], outputRange: [1, 0], extrapolate: "clamp" });
  const down = open.interpolate({ inputRange: [0, 0.6], outputRange: [0, 170], extrapolate: "clamp" });
  return (
    <TabStage tab="courses" onBack={picked ? closeCourse : undefined} swipe={!picked}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: gone }, away && HIDDEN]} pointerEvents={picked ? "none" : "box-none"}>
        <Slide style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {!!lessons?.length && (
            <CourseRows
              hero={heroOf(lessons)}
              heroLabel={t("library.pick")}
              rows={[{ key: "all", title: t("library.all"), courses: lessons }]}
              countLine={countLine}
              onOpen={openCourse}
              shareOf={(course) => (info(course).share ? { share: info(course).share, line: countLine(course) } : null)}
              badgeOf={(course) => info(course).badge}
              cardId={(_, key) => `play-course-${key.replace("autoclass:", "")}`}
            />
          )}
          {!lessons?.length && (
            <View style={s.message}>
              {!lessons && !!loadError ? (
                <>
                  <Toast text={t("play.openFailed")} tone="wrong" />
                  <PillButton label={t("host.retry")} onPress={reload} tone="ghost" width={260} />
                </>
              ) : (
                <T size={32} color="#FFFFFF">
                  {t(lessons ? "library.none" : "course.loading")}
                </T>
              )}
            </View>
          )}
        </Slide>
      </Animated.View>
      {picked && (
        <CourseDetail
          course={picked}
          meta={`${t("host.autoclass")} · ${fullLine(picked)}`}
          from={from}
          open={open}
          steps={steps}
          mode={mode}
          startLabel={startLabel}
          opening={opening}
          canStart={!cannot}
          onRestart={restart}
          onStart={() => go(picked)}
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

const s = StyleSheet.create({
  message: { position: "absolute", top: 380, left: 0, right: 0, alignItems: "center", gap: 20 },
});

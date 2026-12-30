// The family host's Courses tab: the lessons anyone can play. One opens on its own page, where Start opens the room
// at once (no class to pick). A lesson's own link (/autoclass.html?lesson=…) lands here with it opened.
import { useEffect } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { courseKey, type CourseSummary } from "@lango/core";
import { useI18n } from "@lango/ui";
import { StageTabBar } from "../../src/HomeTabs.tsx";
import { useHostSession } from "../../src/HostSession.tsx";
import { todaysLesson, useFamilyLessons, usePlaysSolo, useStartFamily } from "../../src/familyLessons.ts";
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

  const go = (course: CourseSummary) => {
    doneLinkLesson();
    void start(course);
  };
  const steps = solo ? [t("play.solo2"), t("play.solo3")] : [t("play.how2"), t("play.how3")];
  const mode = picked?.solo && <PlayMode />;
  const countLine = (course: CourseSummary) => t("library.scenes", { n: course.sceneCount || 0 });

  if (phone) {
    if (picked)
      return (
        <PhonePage key="course" tab="courses" onBack={() => { doneLinkLesson(); setPicked(null); }}>
          <PhoneLesson course={picked} label={countLine(picked)} start={opening ? t("class.creating") : t("play.start")} opening={opening} onStart={() => go(picked)} error={startError} />
        </PhonePage>
      );
    return (
      <PhonePage key="courses" tab="courses" title={t("library.title")} scroll={false}>
        {lessons?.length ? (
          <PhoneCourses lessons={lessons} note={countLine} onOpen={setPicked} />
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
              <Big label={opening ? t("class.creating") : t("play.start")} onPress={() => go(picked)} disabled={opening} preferred testID="play-start" />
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
            <CourseCard key={courseKey(course)} course={course} note={countLine(course)} onPress={() => setPicked(course)} testID={`play-course-${course.lessonId}`} />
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
              hero={todaysLesson(lessons)}
              heroLabel={t("library.pick")}
              rows={[{ key: "all", title: t("library.all"), courses: lessons }]}
              countLine={countLine}
              onOpen={openCourse}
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
          meta={`${t("host.autoclass")} · ${countLine(picked)}`}
          from={from}
          open={open}
          steps={steps}
          mode={mode}
          startLabel={t("play.start")}
          opening={opening}
          canStart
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

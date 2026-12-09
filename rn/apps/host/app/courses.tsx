// Pick the course for the class (public/host.js enterCourseStep).
import { useCallback, useEffect, useState } from "react";
import { Redirect } from "expo-router";
import { nav } from "../src/stage/Transition.tsx";
import { autoclassCourse, autoclassHref, courseKey, lobbyRows, type CourseSummary } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { Body, Button, Card, Grid, Heading, Screen } from "../src/kit.tsx";
import { CoursesStage } from "../src/stage/CoursesStage.tsx";
import { takeLinkCourse } from "../src/oldHost.ts";

export default function Courses() {
  const { t } = useI18n();
  const { api, user, room, classItem, course, setCourse, prefs } = useHostSession();
  const [courses, setCourses] = useState<CourseSummary[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    if (!classItem) return;
    setError("");
    setCourses(null);
    // The class's courses, then the autoclass lessons (each is a course with no units).
    Promise.all([api.courses(classItem.id), api.autoclassLibrary().catch(() => [])]).then(
      ([list, lessons]) => setCourses([...list, ...lessons.map((lesson) => autoclassCourse(lesson))]),
      (err) => setError(String(err?.message || err))
    );
  }, [api, classItem]);
  useEffect(load, [load]);

  const pick = (item: CourseSummary) => {
    setCourse(item);
    nav.replace((item.lessonId ? autoclassHref(item) : "/sections") as any);
  };
  // /host.html?course=12 picks that course when the teacher starts the class.
  useEffect(() => {
    const linked = courses && takeLinkCourse(courses);
    if (linked) pick(linked);
  }, [courses]);
  if (!user) return <Redirect href="/" />;
  if (!room.roomId || !classItem) return <Redirect href="/classes" />;
  // The standard look is the old web host's; the elderly look keeps the plain screen.
  if (!prefs.elderly) {
    const lobby = lobbyRows(classItem.studentList || [], room.participants);
    return (
      <CoursesStage
        className={classItem.name}
        roomCode={room.roomId}
        courses={courses}
        error={error}
        activeId={course ? courseKey(course) : undefined}
        online={{ joined: lobby.rosterJoined, total: lobby.rosterTotal }}
        onPick={pick}
        onRetry={load}
        onBack={() => nav.replace("/waiting")}
      />
    );
  }

  return (
    <Screen kicker={t("course.step")} title={t("course.title")} onBack={() => nav.replace("/waiting")} scene="classroom">
      {!courses && !error && <Body tone="muted">{t("course.loading")}</Body>}
      {!!error && (
        <>
          <Body tone="wrong" live>
            {error}
          </Body>
          <Button label={t("host.retry")} onPress={load} quiet />
        </>
      )}
      {courses && (
        <Grid>
          {courses.map((item) => (
            <Card
              key={courseKey(item)}
              active={!!course && courseKey(course) === courseKey(item)}
              onPress={() => pick(item)}
              testID={`course-${courseKey(item)}`}
            >
              <Heading>{item.name || t("common.course")}</Heading>
              {!!item.description && <Body tone="muted">{item.description}</Body>}
              <Body tone="muted">
                {item.lessonId ? `${t("host.autoclass")} · ${t("library.scenes", { n: item.sceneCount || 0 })}` : item.exerciseCount === 1 ? t("course.exerciseCountOne", { n: 1 }) : t("course.exerciseCount", { n: item.exerciseCount })}
              </Body>
            </Card>
          ))}
        </Grid>
      )}
    </Screen>
  );
}

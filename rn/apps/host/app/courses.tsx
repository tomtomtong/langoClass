// Pick the course for the class (public/host.js enterCourseStep).
import { useCallback, useEffect, useState } from "react";
import { Redirect } from "expo-router";
import { useWindowDimensions } from "react-native";
import { nav } from "../src/stage/Transition.tsx";
import { autoclassCourse, autoclassHref, courseKey, type CourseProgress, type CourseSummary } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { RoomTag } from "../src/elderlyRoom.tsx";
import { Big, CourseCard, ElderlyPage, Fit, P, Panel, Wrong, useFit } from "../src/tabs/elderly.tsx";
import { CoursesStage } from "../src/stage/CoursesStage.tsx";
import { takeLinkCourse } from "../src/oldHost.ts";

export default function Courses() {
  const { t } = useI18n();
  const { api, user, room, classItem, course, setCourse, prefs, last } = useHostSession();
  const [courses, setCourses] = useState<CourseSummary[] | null>(null);
  // How far this class got in each course, for the standard look.
  const [progress, setProgress] = useState<CourseProgress[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    if (!classItem) return;
    setError("");
    setCourses(null);
    // The class's courses, then the autoclass lessons (each is a course with no units).
    // The class's progress is an extra: the courses do not wait long for it.
    const far = prefs.elderly ? Promise.resolve([]) : Promise.race([api.classProgress(classItem.id).catch(() => []), new Promise<CourseProgress[]>((done) => setTimeout(() => done([]), 2500))]);
    Promise.all([api.courses(classItem.id), api.autoclassLibrary().catch(() => []), far]).then(
      ([list, lessons, done]) => {
        setProgress(done);
        setCourses([...list, ...lessons.map((lesson) => autoclassCourse(lesson))]);
      },
      (err) => setError(String(err?.message || err))
    );
  }, [api, classItem, prefs.elderly]);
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
  const columns = useFit(340, 3);
  const { width } = useWindowDimensions();
  if (!user) return <Redirect href="/" />;
  if (!room.roomId || !classItem) return <Redirect href="/classes" />;
  // The standard look is src/stage/CoursesStage.tsx; the elderly look is src/tabs/elderly.tsx's.
  if (!prefs.elderly) {
    return (
      <CoursesStage
        className={classItem.name}
        courses={courses}
        progress={progress}
        error={error}
        activeKey={course ? courseKey(course) : ""}
        recentKeys={last.recent || []}
        onPick={pick}
        onRetry={load}
        onBack={() => nav.replace("/waiting")}
      />
    );
  }

  const note = (item: CourseSummary) =>
    item.lessonId ? `${t("host.autoclass")} · ${t("library.scenes", { n: item.sceneCount || 0 })}` : t(item.exerciseCount === 1 ? "course.exerciseCountOne" : "course.exerciseCount", { n: item.exerciseCount });
  return (
    <ElderlyPage title={t("course.title")} onBack={() => nav.replace("/waiting")} trailing={<RoomTag settings />}>
      {!courses && !error && (
        <Panel>
          <P live>{t("course.loading")}</P>
        </Panel>
      )}
      {!!error && (
        <>
          <Wrong>{error}</Wrong>
          <Big label={t("host.retry")} onPress={load} quiet testID="retry" style={{ alignSelf: "flex-start" }} />
        </>
      )}
      {courses && (
        <Fit columns={columns}>
          {courses.map((item) => {
            const on = !!course && courseKey(course) === courseKey(item);
            return <CourseCard key={courseKey(item)} course={item} note={on ? `${t("course.lastUsed")} · ${note(item)}` : note(item)} on={on} flat={columns === 1 && width >= 620} onPress={() => pick(item)} testID={`course-${courseKey(item)}`} />;
          })}
        </Fit>
      )}
    </ElderlyPage>
  );
}

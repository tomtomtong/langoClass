// Pick the course for the class (public/host.js enterCourseStep).
import { useCallback, useEffect, useState } from "react";
import { Redirect, router } from "expo-router";
import { type CourseSummary } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { Body, Button, Card, Grid, Heading, Screen } from "../src/kit.tsx";

export default function Courses() {
  const { t } = useI18n();
  const { api, user, room, classItem, course, setCourse } = useHostSession();
  const [courses, setCourses] = useState<CourseSummary[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    if (!classItem) return;
    setError("");
    setCourses(null);
    api.courses(classItem.id).then(setCourses, (err) => setError(String(err?.message || err)));
  }, [api, classItem]);
  useEffect(load, [load]);
  if (!user) return <Redirect href="/" />;
  if (!room.roomId || !classItem) return <Redirect href="/classes" />;

  return (
    <Screen kicker={t("course.step")} title={t("course.title")} onBack={() => router.replace("/waiting")} scene="classroom">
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
              key={item.id}
              active={course?.id === item.id}
              onPress={() => {
                setCourse(item);
                router.replace("/sections");
              }}
              testID={`course-${item.id}`}
            >
              <Heading>{item.name || t("common.course")}</Heading>
              {!!item.description && <Body tone="muted">{item.description}</Body>}
              <Body tone="muted">{item.exerciseCount === 1 ? t("course.exerciseCountOne", { n: 1 }) : t("course.exerciseCount", { n: item.exerciseCount })}</Body>
            </Card>
          ))}
        </Grid>
      )}
    </Screen>
  );
}

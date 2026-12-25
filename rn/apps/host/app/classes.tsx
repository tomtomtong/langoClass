// The Classes tab: picking a class shows its students and a "Start class" button; only that
// button opens the room.
import { useEffect, useState } from "react";
import { Redirect } from "expo-router";
import type { ClassItem } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { ClassesStage } from "../src/stage/ClassesStage.tsx";
import { StageTabBar } from "../src/HomeTabs.tsx";
import { takeLinkClass } from "../src/oldHost.ts";
import { studentCount, studentNames, useStartClass } from "../src/startClass.ts";
import { Big, ElderlyTab, Fit, H, P, Panel, Row, Wrong, useFit } from "../src/tabs/elderly.tsx";
import { useClassData, useClasses } from "../src/tabs/data.ts";

export default function Classes() {
  const { t } = useI18n();
  const columns = useFit(460, 2);
  const { user, classItem, last, prefs } = useHostSession();
  const { data: classes, error: loadError, reload: load } = useClasses();
  const [picked, setPicked] = useState<ClassItem | null>(null);
  const { start, opening, error: startError } = useStartClass();
  const error = loadError || startError;

  // The standard look shows one class beside the list: the one picked, else the last one opened,
  // else the first.
  const lastId = String(classItem?.id ?? last.classItem?.id ?? "");
  const shown = picked || classes?.find((item) => String(item.id) === lastId) || classes?.[0] || null;
  const data = useClassData(shown && !prefs.elderly ? String(shown.id) : "");

  // /host.html?class=5 (the CMS home page) opens that class as soon as the list is in.
  useEffect(() => {
    const linked = classes && takeLinkClass(classes);
    if (linked) void start(linked);
  }, [classes]);
  if (!user) return <Redirect href="/" />;

  const names = picked ? studentNames(picked) : [];

  if (!prefs.elderly) {
    return (
      <ClassesStage
        classes={classes}
        selected={shown}
        data={data}
        opening={opening}
        error={error}
        studentCount={studentCount}
        onPick={setPicked}
        onStart={(item) => void start(item)}
        onRetry={load}
      >
        <StageTabBar active="classes" />
      </ClassesStage>
    );
  }

  return (
    <ElderlyTab tab="classes" title={t("home.myClasses")}>
      {!classes && !error && <P>{t("class.loading")}</P>}
      {!!opening && <P live>{t("class.creating")}</P>}
      {!!error && (
        <>
          <Wrong>{error}</Wrong>
          <Big label={t("host.retry")} onPress={load} quiet />
        </>
      )}
      {picked && (
        <Panel>
          <H>{picked.name}</H>
          <P>{names.length ? `${t("class.students")}: ${names.join("、")}` : t("class.noStudents")}</P>
          <Big label={t("class.start")} onPress={() => void start(picked, () => setPicked(null))} disabled={!!opening} preferred testID="class-start" />
        </Panel>
      )}
      {classes && !classes.length && <P>{t("class.none")}</P>}
      <Fit columns={columns}>
        {(classes || []).map((item) => {
          const n = studentCount(item);
          const size = n == null ? "" : n === 1 ? t("class.studentCountOne") : t("class.studentCount", { n });
          return <Row key={String(item.id)} title={item.name} note={[item.level ? String(item.level) : "", size].filter(Boolean).join(" · ")} onPress={() => setPicked(item)} disabled={!!opening} testID={`class-${item.id}`} />;
        })}
      </Fit>
    </ElderlyTab>
  );
}

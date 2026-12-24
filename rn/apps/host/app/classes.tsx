// The Classes tab: picking a class shows its students and a "Start class" button; only that
// button opens the room.
import { useEffect, useState } from "react";
import { Redirect } from "expo-router";
import { Text } from "react-native";
import { teacherDisplayName, type ClassItem } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { Body, Button, Card, Grid, Heading, Screen, useStyles } from "../src/kit.tsx";
import { ClassesStage } from "../src/stage/ClassesStage.tsx";
import { PlainTabBar, StageTabBar } from "../src/HomeTabs.tsx";
import { takeLinkClass } from "../src/oldHost.ts";
import { studentCount, studentNames, useStartClass } from "../src/startClass.ts";
import { useClassData, useClasses } from "../src/tabs/data.ts";

export default function Classes() {
  const { t } = useI18n();
  const { tokens } = useStyles();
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
    <Screen kicker={`${t("class.loggedInPrefix")} ${teacherDisplayName(user)}`} title={t("class.title")} footer={<PlainTabBar active="classes" />}>
      {!classes && !error && <Body tone="muted">{t("class.loading")}</Body>}
      {!!opening && <Body tone="muted" live>{t("class.creating")}</Body>}
      {!!error && (
        <>
          <Body tone="wrong" live>
            {error}
          </Body>
          <Button label={t("host.retry")} onPress={load} quiet />
        </>
      )}
      {picked && (
        <Card active>
          <Heading>{picked.name}</Heading>
          <Body tone="muted">{names.length ? `${t("class.students")}: ${names.join("、")}` : t("class.noStudents")}</Body>
          <Button label={t("class.start")} onPress={() => void start(picked, () => setPicked(null))} disabled={!!opening} preferred testID="class-start" />
        </Card>
      )}
      {classes && !classes.length && <Body tone="muted">{t("class.none")}</Body>}
      {classes && classes.length > 0 && (
        <Grid>
          {classes.map((item) => {
            const n = studentCount(item);
            return (
              <Card key={String(item.id)} onPress={() => setPicked(item)} disabled={!!opening} active={String(picked?.id ?? classItem?.id) === String(item.id)} testID={`class-${item.id}`}>
                <Heading>{item.name}</Heading>
                {!!item.level && <Text style={{ fontSize: tokens.font.body, color: tokens.color.muted }}>{String(item.level)}</Text>}
                {n != null && <Body tone="muted">{n === 1 ? t("class.studentCountOne") : t("class.studentCount", { n })}</Body>}
              </Card>
            );
          })}
        </Grid>
      )}
    </Screen>
  );
}

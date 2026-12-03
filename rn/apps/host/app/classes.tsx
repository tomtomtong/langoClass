// Pick the class (public/host.js enterClassStep); picking one opens its room.
import { useCallback, useEffect, useState } from "react";
import { Redirect } from "expo-router";
import { nav } from "../src/stage/Transition.tsx";
import { Text } from "react-native";
import { teacherDisplayName, type ClassItem } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { Body, Button, Card, Grid, Heading, Screen, useStyles } from "../src/kit.tsx";
import { ClassesStage } from "../src/stage/ClassesStage.tsx";
import { takeLinkClass } from "../src/oldHost.ts";

function studentCount(item: ClassItem): number | null {
  if (item.studentCount != null && Number.isFinite(Number(item.studentCount))) return Number(item.studentCount);
  return Array.isArray(item.studentList) ? item.studentList.length : null;
}

export default function Classes() {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const { api, user, openRoom, classItem, prefs, signOut } = useHostSession();
  const [classes, setClasses] = useState<ClassItem[] | null>(null);
  const [error, setError] = useState("");
  const [opening, setOpening] = useState<string>("");

  const load = useCallback(() => {
    setError("");
    setClasses(null);
    api.classes().then(setClasses, (err) => setError(String(err?.message || err)));
  }, [api]);
  useEffect(() => {
    if (user) load();
  }, [user, load]);

  const pick = async (item: ClassItem) => {
    if (opening) return;
    setOpening(String(item.id));
    setError("");
    try {
      await openRoom(item);
      nav.replace("/waiting");
    } catch (err: any) {
      setError(String(err?.message || err));
    } finally {
      setOpening("");
    }
  };
  // /host.html?class=5 (the CMS home page) opens that class as soon as the list is in.
  useEffect(() => {
    const linked = classes && takeLinkClass(classes);
    if (linked) void pick(linked);
  }, [classes]);
  if (!user) return <Redirect href="/" />;

  // The standard look is the old web host's; the elderly look keeps the plain screen.
  if (!prefs.elderly) {
    return (
      <ClassesStage
        teacher={teacherDisplayName(user)}
        classes={classes}
        opening={opening}
        error={error}
        activeId={classItem ? String(classItem.id) : undefined}
        studentCount={studentCount}
        onPick={(item) => void pick(item)}
        onRetry={load}
        onBack={() => void signOut()}
      />
    );
  }

  return (
    <Screen kicker={`${t("class.loggedInPrefix")} ${teacherDisplayName(user)}`} title={t("class.title")}>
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
      {classes && !classes.length && <Body tone="muted">{t("class.none")}</Body>}
      {classes && classes.length > 0 && (
        <Grid>
          {classes.map((item) => {
            const n = studentCount(item);
            return (
              <Card key={String(item.id)} onPress={() => pick(item)} disabled={!!opening} active={String(classItem?.id) === String(item.id)} testID={`class-${item.id}`}>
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

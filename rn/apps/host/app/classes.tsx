// The Classes tab (public/host.js enterClassStep): picking a class shows its students and a
// "Start class" button; only that button opens the room.
import { useCallback, useEffect, useState } from "react";
import { Redirect } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { teacherDisplayName, type ClassItem } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { Body, Button, Card, Grid, Heading, Screen, useStyles } from "../src/kit.tsx";
import { ClassesStage } from "../src/stage/ClassesStage.tsx";
import { C, PillButton, Sheet, T } from "../src/stage/kit.tsx";
import { PlainTabBar, StageTabBar } from "../src/HomeTabs.tsx";
import { takeLinkClass } from "../src/oldHost.ts";
import { studentCount, studentNames, useStartClass } from "../src/startClass.ts";

export default function Classes() {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const { api, user, classItem, prefs } = useHostSession();
  const [classes, setClasses] = useState<ClassItem[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [picked, setPicked] = useState<ClassItem | null>(null);
  const { start, opening, error: startError } = useStartClass();
  const error = loadError || startError;

  const load = useCallback(() => {
    setLoadError("");
    setClasses(null);
    api.classes().then(setClasses, (err) => setLoadError(String(err?.message || err)));
  }, [api]);
  useEffect(() => {
    if (user) load();
  }, [user, load]);

  // /host.html?class=5 (the CMS home page) opens that class as soon as the list is in.
  useEffect(() => {
    const linked = classes && takeLinkClass(classes);
    if (linked) void start(linked);
  }, [classes]);
  if (!user) return <Redirect href="/" />;

  const names = picked ? studentNames(picked) : [];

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
        onPick={setPicked}
        onRetry={load}
      >
        <StageTabBar active="classes" />
        <Sheet open={!!picked} onClose={() => setPicked(null)} title={picked?.name || ""}>
          <T w={800} size={22} color={C.ink}>
            {t("class.students")} · {names.length}
          </T>
          <ScrollView style={{ maxHeight: 280 }} contentContainerStyle={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {names.length ? (
              names.map((name, index) => (
                <View key={index} style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, backgroundColor: C.tealSoft }}>
                  <T w={800} size={18} color={C.ink}>
                    {name}
                  </T>
                </View>
              ))
            ) : (
              <T w={700} size={18} color={C.ink}>
                {t("class.noStudents")}
              </T>
            )}
          </ScrollView>
          <View style={{ flexDirection: "row", gap: 14 }}>
            <PillButton label={t("common.back")} onPress={() => setPicked(null)} tone="ghost" height={60} size={22} style={{ flex: 1 }} testID="class-sheet-close" />
            <PillButton
              label={opening ? t("class.creating") : t("class.start")}
              onPress={() => picked && void start(picked, () => setPicked(null))}
              disabled={!!opening}
              height={60}
              size={22}
              style={{ flex: 1 }}
              preferred
              testID="class-start"
            />
          </View>
        </Sheet>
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

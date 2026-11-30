// The course's sections in order (public/host.js enterSectionStep): a section
// opens once the one before is done; inside, the host may pick any exercise.
// Starting an exercise from the app comes in the next step of Phase 2.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Redirect, router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { emptyHostProgress, exerciseDone, exerciseSubtitleKey, sectionCards, sectionExercises, startingSection, type CmsSection, type HostProgress } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { Body, Button, Card, Chip, Grid, Heading, Screen, useStyles } from "../src/kit.tsx";

export default function Sections() {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const { api, user, room, classItem, course } = useHostSession();
  const [sections, setSections] = useState<CmsSection[] | null>(null);
  const [progress, setProgress] = useState<HostProgress>(emptyHostProgress());
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!course || !classItem) return;
    setError("");
    setSections(null);
    try {
      const [{ sections: list }, saved] = await Promise.all([api.course(course.id), api.hostProgress(classItem.id, course.id)]);
      setSections(list);
      setProgress(saved);
    } catch (err: any) {
      setError(String(err?.message || err));
    }
  }, [api, course, classItem]);
  useEffect(() => {
    void load();
  }, [load]);

  const cards = useMemo(() => sectionCards(sections || [], progress), [sections, progress]);
  useEffect(() => {
    if (selectedId == null && cards.length) setSelectedId(Number(startingSection(cards, progress)?.section.id ?? null));
  }, [cards, progress, selectedId]);

  if (!user) return <Redirect href="/" />;
  if (!room.roomId || !classItem) return <Redirect href="/classes" />;
  if (!course) return <Redirect href="/courses" />;

  const selected = cards.find((card) => Number(card.section.id) === selectedId) || null;
  const doneSections = cards.filter((card) => card.complete).length;

  return (
    <Screen kicker={`${t("section.coursePrefix")} · ${course.name}`} title={t("section.title")} onBack={() => router.replace("/courses")} wide>
      <View style={s.topRow}>
        <Chip label={`‹ ${t("common.waitingRoom")}`} onPress={() => router.replace("/waiting")} testID="to-waiting" />
        {cards.length > 0 && (
          <Body tone="muted">
            {t("section.progressLabel")}: {doneSections} {t("section.progressOutOf")} {cards.length}
          </Body>
        )}
      </View>
      {!sections && !error && <Body tone="muted">{t("section.loading")}</Body>}
      {!!error && (
        <>
          <Body tone="wrong" live>
            {error}
          </Body>
          <Button label={t("host.retry")} onPress={() => void load()} quiet />
        </>
      )}
      {sections && !cards.length && <Body tone="muted">{t("section.none")}</Body>}
      {cards.length > 0 && (
        <Grid min={240}>
          {cards.map((card) => (
            <Card
              key={card.section.id}
              onPress={card.unlocked ? () => setSelectedId(Number(card.section.id)) : undefined}
              active={Number(card.section.id) === selectedId}
              testID={`section-${card.section.id}`}
            >
              <Text style={s.kicker}>{t("section.transitionKicker", { n: card.number })}</Text>
              <Heading>
                {card.complete ? "✓ " : card.unlocked ? "" : "🔒 "}
                {card.section.title || "Section"}
              </Heading>
              <Body tone="muted">
                {card.unlocked
                  ? `${card.doneCount} / ${card.exerciseCount}`
                  : t("host.locked")}
              </Body>
            </Card>
          ))}
        </Grid>
      )}
      {selected && (
        <Card>
          <Heading>{selected.section.title || "Section"}</Heading>
          {sectionExercises(selected.section).map((exercise, index) => {
            const sub = exerciseSubtitleKey(exercise);
            const done = exerciseDone(progress, exercise.id);
            return (
              <View key={exercise.id} style={s.exercise} testID={`exercise-${exercise.id}`}>
                <Text style={s.number}>{done ? "✓" : index + 1}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={s.exerciseTitle}>{exercise.title || t("section.upNextFallback")}</Text>
                  {!!(sub.text || sub.key) && <Body tone="muted">{sub.text || t(sub.key!)}</Body>}
                </View>
                {done && <Text style={s.done}>{t("host.done")}</Text>}
              </View>
            );
          })}
          <Button label={t("section.startExercise")} onPress={() => {}} disabled testID="start-exercise" />
          <Body tone="muted">{t("host.exerciseSoon")}</Body>
        </Card>
      )}
    </Screen>
  );
}

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: t.space.md },
    kicker: { fontSize: Math.max(14, t.font.body * 0.8), fontWeight: "800", color: t.color.muted, textTransform: "uppercase" },
    exercise: { flexDirection: "row", alignItems: "center", gap: t.space.md, paddingVertical: t.space.sm, borderTopWidth: 1, borderTopColor: t.color.line },
    number: { width: 40, height: 40, borderRadius: 20, textAlign: "center", lineHeight: 40, fontSize: t.font.body, fontWeight: "800", color: t.color.onPrimary, backgroundColor: t.color.primary, overflow: "hidden" },
    exerciseTitle: { fontSize: t.font.body, fontWeight: "800", color: t.color.ink },
    done: { fontSize: t.font.body, fontWeight: "800", color: t.color.correct },
  });
}

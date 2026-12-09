// The course's sections in order (public/host.js enterSectionStep): a section
// opens once the one before is done; inside, the host may pick any exercise.
// MC and Fast MC start from here; the other kinds come in the next steps.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Redirect } from "expo-router";
import { nav } from "../src/stage/Transition.tsx";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { autoclassHref, emptyHostProgress, exerciseDone, exerciseSubtitleKey, hostModeOf, lobbyRows, sectionCards, sectionExercises, startingSection, type CmsExercise, type CmsSection, type HostProgress } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { Body, Button, Card, Chip, Grid, Heading, Screen, useStyles } from "../src/kit.tsx";
import { SectionsStage } from "../src/stage/SectionsStage.tsx";
import { takeSectionUnlock } from "../src/stage/UpNext.tsx";

export default function Sections() {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const { api, user, room, classItem, course, startExercise, startBusy, startError, progressVersion, prefs } = useHostSession();
  // The standard look shows the exercises in a panel over the map once a section is tapped.
  const [panelOpen, setPanelOpen] = useState(false);
  const [exerciseId, setExerciseId] = useState<number | null>(null);
  const [sections, setSections] = useState<CmsSection[] | null>(null);
  const [progress, setProgress] = useState<HostProgress>(emptyHostProgress());
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [error, setError] = useState("");
  // The section the class just moved into opens its lock here (useNextStep), once.
  const [unlockingId] = useState(takeSectionUnlock);

  const load = useCallback(async () => {
    if (!course || !classItem || course.lessonId) return;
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
  // An exercise finished: reload the progress so the next section opens.
  useEffect(() => {
    if (!progressVersion || !course || !classItem) return;
    api.hostProgress(classItem.id, course.id).then(setProgress, () => {});
  }, [progressVersion]);

  const cards = useMemo(() => sectionCards(sections || [], progress), [sections, progress]);
  useEffect(() => {
    if (selectedId == null && cards.length) setSelectedId(Number(startingSection(cards, progress)?.section.id ?? null));
  }, [cards, progress, selectedId]);

  if (!user) return <Redirect href="/" />;
  if (!room.roomId || !classItem) return <Redirect href="/classes" />;
  if (!course) return <Redirect href="/courses" />;
  // An autoclass lesson has no units: it plays on its own screen.
  if (course.lessonId) return <Redirect href={autoclassHref(course) as any} />;

  const selected = cards.find((card) => Number(card.section.id) === selectedId) || null;
  const exercises = selected ? sectionExercises(selected.section) : [];
  // The first one not done yet, unless the host picked another.
  const chosen: CmsExercise | null =
    exercises.find((exercise) => Number(exercise.id) === exerciseId) || exercises.find((exercise) => !exerciseDone(progress, exercise.id)) || exercises[0] || null;
  const canStart = !!chosen && !!hostModeOf(chosen) && !startBusy;
  const startChosen = async () => {
    if (!chosen || !selected) return;
    const screen = await startExercise(chosen, Number(selected.section.id));
    if (screen) nav.replace(screen as any);
  };
  const doneSections = cards.filter((card) => card.complete).length;

  // The standard look is the old web host's; the elderly look keeps the plain screen.
  if (!prefs.elderly) {
    const lobby = lobbyRows(classItem.studentList || [], room.participants);
    return (
      <SectionsStage
        className={classItem.name}
        roomCode={room.roomId}
        online={{ joined: lobby.rosterJoined, total: lobby.rosterTotal }}
        cards={cards}
        loading={!sections && !error}
        error={error}
        // Like the old page, no section looks picked until the teacher opens one.
        selectedId={panelOpen ? selectedId : null}
        unlockingId={unlockingId}
        panelOpen={panelOpen && !!selected}
        exercises={exercises}
        chosenId={chosen ? Number(chosen.id) : null}
        isDone={(exercise) => exerciseDone(progress, exercise.id)}
        startBusy={startBusy}
        startError={startError}
        onSection={(card) => {
          setSelectedId(Number(card.section.id));
          setExerciseId(null);
          setPanelOpen(true);
        }}
        onExercise={(exercise) => setExerciseId(Number(exercise.id))}
        onStart={() => void startChosen()}
        onClosePanel={() => setPanelOpen(false)}
        onRetry={() => void load()}
        onBack={() => nav.replace("/courses")}
      />
    );
  }

  return (
    <Screen kicker={`${t("section.coursePrefix")} · ${course.name}`} title={t("section.title")} onBack={() => nav.replace("/courses")} wide>
      <View style={s.topRow}>
        <Chip label={`‹ ${t("common.waitingRoom")}`} onPress={() => nav.replace("/waiting")} testID="to-waiting" />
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
              onPress={
                card.unlocked
                  ? () => {
                      setSelectedId(Number(card.section.id));
                      setExerciseId(null);
                    }
                  : undefined
              }
              active={Number(card.section.id) === selectedId}
              testID={`section-${card.section.id}`}
            >
              <Text style={s.kicker}>{t("section.transitionKicker", { n: card.number })}</Text>
              <Heading>
                {card.complete ? "✓ " : card.unlocked ? "" : "🔒 "}
                {card.section.title || t("host.sectionFallback")}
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
          <Heading>{selected.section.title || t("host.sectionFallback")}</Heading>
          {exercises.map((exercise, index) => {
            const sub = exerciseSubtitleKey(exercise);
            const done = exerciseDone(progress, exercise.id);
            const picked = chosen?.id === exercise.id;
            return (
              <Pressable
                key={exercise.id}
                onPress={() => setExerciseId(Number(exercise.id))}
                accessibilityRole="button"
                accessibilityState={{ selected: picked }}
                style={({ pressed, focused }: any) => [s.exercise, picked && s.exercisePicked, (pressed || focused) && s.exerciseFocus]}
                testID={`exercise-${exercise.id}`}
              >
                <Text style={s.number}>{done ? "✓" : index + 1}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={s.exerciseTitle}>{exercise.title || t("section.upNextFallback")}</Text>
                  {!!(sub.text || sub.key) && <Body tone="muted">{sub.text || t(sub.key!)}</Body>}
                </View>
                {done && <Text style={s.done}>{t("host.done")}</Text>}
              </Pressable>
            );
          })}
          <Button label={startBusy ? t("section.starting") : t("section.startExercise")} onPress={startChosen} disabled={!canStart} preferred testID="start-exercise" />
          {!!startError && (
            <Body tone="wrong" live>
              {startError}
            </Body>
          )}
          {!!chosen && !hostModeOf(chosen) && <Body tone="muted">{t("host.exerciseSoon")}</Body>}
        </Card>
      )}
    </Screen>
  );
}

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: t.space.md },
    kicker: { fontSize: Math.max(14, t.font.body * 0.8), fontWeight: "800", color: t.color.muted, textTransform: "uppercase" },
    exercise: { flexDirection: "row", alignItems: "center", gap: t.space.md, padding: t.space.sm, borderRadius: t.radius.md, borderWidth: 2, borderColor: "transparent", minHeight: t.minTouch },
    exercisePicked: { borderColor: t.color.primary, backgroundColor: t.color.page },
    exerciseFocus: { borderColor: t.color.selection },
    number: { width: 40, height: 40, borderRadius: 20, textAlign: "center", lineHeight: 40, fontSize: t.font.body, fontWeight: "800", color: t.color.onPrimary, backgroundColor: t.color.primary, overflow: "hidden" },
    exerciseTitle: { fontSize: t.font.body, fontWeight: "800", color: t.color.ink },
    done: { fontSize: t.font.body, fontWeight: "800", color: t.color.correct },
  });
}

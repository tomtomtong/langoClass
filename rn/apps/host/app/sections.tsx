// The course's sections in order (public/host.js enterSectionStep): a section
// opens once the one before is done; inside, the host may pick any exercise.
// MC and Fast MC start from here; the other kinds come in the next steps.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Redirect } from "expo-router";
import { nav } from "../src/stage/Transition.tsx";
import { View, useWindowDimensions } from "react-native";
import { autoclassHref, emptyHostProgress, exerciseDone, exerciseSubtitleKey, hostModeOf, sectionCards, sectionExercises, startingSection, type CmsExercise, type CmsSection, type HostProgress, type SectionCard } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { Bar, Foot, RoomTag } from "../src/elderlyRoom.tsx";
import { Big, E, ElderlyPage, H, Lock, P, Panel, Pick, Wrong } from "../src/tabs/elderly.tsx";
import { SectionsStage } from "../src/stage/SectionsStage.tsx";
import { takeSectionUnlock } from "../src/stage/UpNext.tsx";

export default function Sections() {
  const { t } = useI18n();
  const wide = useWindowDimensions().width >= 1000;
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
  const play = async (exercise: CmsExercise, sectionId: number) => {
    const screen = await startExercise(exercise, sectionId);
    if (screen) nav.replace(screen as any);
  };
  const startChosen = async () => {
    if (chosen && selected) await play(chosen, Number(selected.section.id));
  };
  const openSection = (card: SectionCard) => {
    setSelectedId(Number(card.section.id));
    setExerciseId(null);
    setPanelOpen(true);
  };
  // Where the class is: the first exercise not done in the first open section not finished.
  const nextCard = cards.find((card) => card.unlocked && !card.complete);
  const nextExercise = nextCard && sectionExercises(nextCard.section).find((exercise) => !exerciseDone(progress, exercise.id));
  const next = nextCard && nextExercise ? { card: nextCard, exercise: nextExercise } : null;
  const doneSections = cards.filter((card) => card.complete).length;

  // The standard look is src/stage/SectionsStage.tsx; the elderly look is src/tabs/elderly.tsx's.
  if (!prefs.elderly) {
    return (
      <SectionsStage
        courseName={course.name}
        cards={cards}
        loading={!sections && !error}
        error={error}
        // No section looks picked until the teacher opens one.
        selectedId={panelOpen ? selectedId : null}
        unlockingId={unlockingId}
        panelOpen={panelOpen && !!selected}
        exercises={exercises}
        chosenId={chosen ? Number(chosen.id) : null}
        isDone={(exercise) => exerciseDone(progress, exercise.id)}
        next={next}
        startBusy={startBusy}
        startError={startError}
        onSection={openSection}
        onExercise={(exercise) => setExerciseId(Number(exercise.id))}
        onStart={() => void startChosen()}
        // A kind this app can't play yet opens the list, which says so.
        onStartNext={() => next && (hostModeOf(next.exercise) ? void play(next.exercise, Number(next.card.section.id)) : openSection(next.card))}
        onClosePanel={() => setPanelOpen(false)}
        onRetry={() => void load()}
        onBack={() => nav.replace("/courses")}
      />
    );
  }

  // What Start will start, as the one chosen can be further down than the screen shows.
  const message = startError || (chosen && !hostModeOf(chosen) ? t("host.exerciseSoon") : chosen?.title || "");
  return (
    <ElderlyPage
      title={course.name || t("section.title")}
      onBack={() => nav.replace("/courses")}
      trailing={<RoomTag settings />}
      bar
      footer={
        <>
          <Foot tone={startError ? "wrong" : undefined} live>
            {message}
          </Foot>
          <Big label={t("common.waitingRoom")} onPress={() => nav.replace("/waiting")} quiet back testID="to-waiting" />
          {cards.length > 0 && <Big label={startBusy ? t("section.starting") : t("section.startExercise")} onPress={startChosen} disabled={!canStart} preferred testID="start-exercise" />}
        </>
      }
    >
      {!sections && !error && (
        <Panel>
          <P live>{t("section.loading")}</P>
        </Panel>
      )}
      {!!error && (
        <>
          <Wrong>{error}</Wrong>
          <Big label={t("host.retry")} onPress={() => void load()} quiet testID="retry" style={{ alignSelf: "flex-start" }} />
        </>
      )}
      {sections && !cards.length && (
        <Panel>
          <P>{t("section.none")}</P>
        </Panel>
      )}
      {cards.length > 0 && (
        <View style={{ gap: 16, ...(wide ? { flexDirection: "row" as const, alignItems: "flex-start" as const } : {}) }}>
          <Panel style={wide ? { width: "42%" } : undefined}>
            <View style={{ gap: 10 }}>
              <P>{`${t("section.progressLabel")} ${doneSections} ${t("section.progressOutOf")} ${cards.length}`}</P>
              <Bar share={doneSections / cards.length} color={E.good} />
            </View>
            <View style={{ gap: 12 }} accessibilityRole="radiogroup">
              {cards.map((card) => (
                <Pick
                  key={card.section.id}
                  on={Number(card.section.id) === selectedId}
                  done={card.complete}
                  number={card.number}
                  icon={card.unlocked ? undefined : <Lock />}
                  title={card.section.title || t("host.sectionFallback")}
                  note={card.unlocked ? `${card.doneCount} / ${card.exerciseCount}` : t("host.locked")}
                  disabled={!card.unlocked}
                  onPress={() => {
                    setSelectedId(Number(card.section.id));
                    setExerciseId(null);
                  }}
                  testID={`section-${card.section.id}`}
                />
              ))}
            </View>
          </Panel>
          {selected && (
            <Panel style={wide ? { flex: 1 } : undefined}>
              <H>{selected.section.title || t("host.sectionFallback")}</H>
              <View style={{ gap: 12 }} accessibilityRole="radiogroup">
                {exercises.map((exercise, index) => {
                  const sub = exerciseSubtitleKey(exercise);
                  const done = exerciseDone(progress, exercise.id);
                  return (
                    <Pick
                      key={exercise.id}
                      on={chosen?.id === exercise.id}
                      done={done}
                      number={index + 1}
                      title={exercise.title || t("section.upNextFallback")}
                      note={[sub.text || (sub.key ? t(sub.key) : ""), done ? t("host.done") : ""].filter(Boolean).join(" · ")}
                      onPress={() => setExerciseId(Number(exercise.id))}
                      testID={`exercise-${exercise.id}`}
                    />
                  );
                })}
              </View>
              {!exercises.length && <P>{t("section.exercisesEmpty")}</P>}
            </Panel>
          )}
        </View>
      )}
    </ElderlyPage>
  );
}

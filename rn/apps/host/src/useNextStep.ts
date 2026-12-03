// "Next exercise" on the boards after an exercise (public/host.js resolveHostNextAction,
// handleStartNextExercise, launchHostExercise): what comes next in the course, its button label,
// and starting it. Starting puts up the "Up next" card (or the new section's card), tells the room
// to start the exercise with that card for the students, and moves to its screen once the students
// have had the card for its time.
import { useEffect, useRef, useState } from "react";
import { emptyHostProgress, exerciseDone, hostModeOf, nextHostStep, sectionExercises, type CmsSection, type HostProgress, type NextHostStep } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "./HostSession.tsx";
import { nav } from "./stage/Transition.tsx";
import { markSectionUnlock, showUpNext } from "./stage/UpNext.tsx";

// How long the card stays up (host.js EXERCISE_TRANSITION_HOLD_MS, showSectionTransitionCard's default).
const HOLD_MS = { exercise: 1600, section: 2400 };

export function useNextStep(): { step: NextHostStep | null; label: string; busy: boolean; error: string; go: (reset?: () => void) => Promise<void> } {
  const { t } = useI18n();
  const { api, classItem, course, run, startExercise, progressVersion, prefs } = useHostSession();
  const [sections, setSections] = useState<CmsSection[] | null>(null);
  const [progress, setProgress] = useState<HostProgress>(emptyHostProgress());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    []
  );

  useEffect(() => {
    if (!course) return;
    api.course(course.id).then(({ sections: list }) => alive.current && setSections(list), () => {});
  }, [api, course]);
  useEffect(() => {
    if (!course || !classItem) return;
    api.hostProgress(classItem.id, course.id).then((saved) => alive.current && setProgress(saved), () => {});
  }, [api, course, classItem, progressVersion]);

  const current = run.running || run.last;
  const found = sections && current ? nextHostStep(sections, progress, current.exercise.id, current.sectionId) : null;
  // Only what this host can play (the others start from the map).
  const step = found && hostModeOf(found.exercise) && hostModeOf(found.exercise) !== "autoclass" ? found : null;
  const label = !step ? "" : step.type === "section" ? t("quiz.nextSectionNamed", { label: step.section.title || "" }) : t("quiz.nextExerciseNamed", { label: step.exercise.title || "" });

  const go = async (reset?: () => void) => {
    if (!step || busy) return;
    setBusy(true);
    setError("");
    const card =
      step.type === "section"
        ? { kind: "section" as const, title: step.section.title || "", index: step.sectionNumber, exerciseTitle: step.exercise.title || "" }
        : { kind: "exercise" as const, title: step.exercise.title || "" };
    // With the card switched off in Settings the next exercise starts straight away.
    const withCard = prefs.upNextCards;
    const hold = HOLD_MS[card.kind];
    // A new section: the standard look shows the journey map (its lock opening when nothing in it
    // is done yet) while the students have the card (host.js hostTransition: showHostMapUnlock).
    const toMap = step.type === "section" && !prefs.elderly;
    if (toMap) {
      const fresh = !sectionExercises(step.section).some((exercise) => exerciseDone(progress, exercise.id));
      markSectionUnlock(fresh ? Number(step.section.id) : null);
      nav.replace("/sections" as any, () => reset?.());
    }
    const hide = withCard && !toMap ? showUpNext(card) : () => {};
    const sectionTransition = withCard ? { id: step.type === "section" ? step.section.id : step.exercise.id, ...card, holdMs: hold } : undefined;
    try {
      // The students show the same card while the host's is up; starting waits out its time plus a
      // moment (useExerciseRun begin) before the exercise begins.
      const screen = await startExercise((sectionTransition ? { ...step.exercise, sectionTransition } : step.exercise) as typeof step.exercise, Number(step.section.id));
      // startExercise says why it could not start (startError).
      if (!screen) {
        hide();
        return;
      }
      nav.replace(screen as any, () => {
        reset?.();
        hide();
      });
    } catch (err: any) {
      hide();
      if (alive.current) setError(String(err?.message || err));
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  return { step, label, busy, error, go };
}

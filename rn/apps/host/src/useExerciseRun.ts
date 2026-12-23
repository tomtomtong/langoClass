// What every exercise on the big screen shares (public/host.js
// launchHostExercise, wrapUpRoomExercise, markHostExerciseCompleted):
// the room is told which exercise starts, the students see its card for a
// moment, and at the end the room closes it (saving the points) and the
// exercise counts in the host's progress so the next section opens.
import { useCallback, useEffect, useRef, useState } from "react";
import type { AckResult, ClassItem, CmsExercise, CourseSummary, HostApi, LeaderboardRow, RoomSocket } from "@lango/core";
import { stopSpeech } from "./audio/playSpeech";

// Students see the section card for about this long before the exercise begins (host.js transitionWaitMs).
export const START_GAP_MS = 1200;

export type RunningExercise = { exercise: CmsExercise; sectionId: number | null };
export type WrapUp = { exerciseLeaderboard: LeaderboardRow[]; semesterLeaderboard: LeaderboardRow[] };

export type ExerciseRun = {
  roomId: string;
  socket: RoomSocket;
  running: RunningExercise | null;
  // The exercise that ran last, kept after it ends (for "Next exercise" on the boards).
  last: RunningExercise | null;
  emit(event: string, data?: Record<string, unknown>): Promise<AckResult>;
  // Ends what runs, then starts `exercise` in the room. Throws when the room says no.
  begin(exercise: CmsExercise, sectionId: number | null): Promise<void>;
  // Closes the exercise for everyone; the ack carries the boards.
  end(): Promise<WrapUp | null>;
  // Counts the running exercise as done (once).
  markDone(): void;
  // The same for an item that plays on its own screen (an autoclass lesson), by its id.
  markItemDone(exerciseId: number, sectionId: number | null): void;
  // Registered by each screen's hook so it can drop its own state.
  onReset(fn: () => void): () => void;
};

export function useExerciseRun({
  socket,
  roomId,
  api,
  classItem,
  course,
  onProgress,
}: {
  socket: RoomSocket;
  roomId: string;
  api: HostApi;
  classItem: ClassItem | null;
  course: CourseSummary | null;
  onProgress?: () => void;
}): ExerciseRun {
  const [running, setRunning] = useState<RunningExercise | null>(null);
  const [last, setLast] = useState<RunningExercise | null>(null);
  const ctx = useRef({ running, classItem, course });
  ctx.current = { running, classItem, course };
  const savedFor = useRef("");
  const resets = useRef(new Set<() => void>());

  const emit = useCallback(
    (event: string, data: Record<string, unknown> = {}) =>
      new Promise<AckResult>((resolve) => socket.emit(event, { roomId, ...data }, (res: AckResult) => resolve(res || { ok: false }))),
    [socket, roomId]
  );

  const resetAll = useCallback(() => {
    stopSpeech();
    resets.current.forEach((fn) => fn());
  }, []);

  const end = useCallback(async (): Promise<WrapUp | null> => {
    const now = ctx.current.running;
    resetAll();
    setRunning(null);
    ctx.current.running = null;
    if (!now) return null;
    const res: any = await emit("end_room_exercise", { exerciseId: now.exercise.id, exerciseType: now.exercise.type });
    if (!res?.ok) return null;
    return { exerciseLeaderboard: res.exerciseLeaderboard || [], semesterLeaderboard: res.semesterLeaderboard || [] };
  }, [emit, resetAll]);

  const begin = useCallback(
    async (exercise: CmsExercise, sectionId: number | null) => {
      if (ctx.current.running) await end();
      const next = await emit("start_next_exercise", { exercise, course: ctx.current.course });
      if (!next?.ok) throw new Error(String(next?.error || "Could not start the exercise."));
      savedFor.current = "";
      const value = { exercise, sectionId };
      ctx.current.running = value;
      setRunning(value);
      setLast(value);
      // With the "Up next" or section card, the students hold it for its time first (host.js transitionWaitMs).
      const card = (exercise as { sectionTransition?: { holdMs?: number } }).sectionTransition;
      await new Promise((r) => setTimeout(r, card ? (card.holdMs || 2400) + 1000 : START_GAP_MS));
    },
    [emit, end]
  );

  const markItemDone = useCallback((exerciseId: number, sectionId: number | null) => {
    const { classItem: cls, course: crs } = ctx.current;
    if (!cls || !crs) return;
    const key = `${roomId}:${exerciseId}`;
    if (savedFor.current === key) return;
    savedFor.current = key;
    api
      .saveProgress(cls.id, crs.id, {
        completedExerciseIds: [exerciseId],
        lastExerciseId: exerciseId,
        ...(sectionId != null ? { lastSectionId: sectionId, visitedSectionIds: [sectionId] } : {}),
      })
      .then(() => onProgress?.(), () => {});
  }, [api, roomId, onProgress]);

  const markDone = useCallback(() => {
    const now = ctx.current.running;
    if (now) markItemDone(Number(now.exercise.id), now.sectionId);
  }, [markItemDone]);

  const onReset = useCallback((fn: () => void) => {
    resets.current.add(fn);
    return () => {
      resets.current.delete(fn);
    };
  }, []);

  // A new room (another class) starts clean.
  useEffect(() => {
    resetAll();
    setRunning(null);
    setLast(null);
    ctx.current.running = null;
  }, [roomId, resetAll]);

  return { roomId, socket, running, last, emit, begin, end, markDone, markItemDone, onReset };
}

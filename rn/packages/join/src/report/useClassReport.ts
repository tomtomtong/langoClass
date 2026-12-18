// "My report" for the class-ended screen: this phone notes each quiz answer and each "say it with me"
// verdict as the class goes, and takes the room's one "class_report" frame (pronunciation across the
// class) just before the class ends. Kept on the phone only (localStorage on the web, so a reload on
// the ended screen does not lose it); nothing about it is stored on the server.
import { useEffect, useRef, useState } from "react";
import {
  askEntry,
  EMPTY_REPORT,
  lessonFrom,
  openEntry,
  pronunciationFrom,
  reportOf,
  spellEntry,
  quizEntriesFromFast,
  quizEntry,
  sayDetail,
  sayScore,
  sayVerdict,
  upsert,
  type ClassReportData,
  type PlayerState,
  type RoomSocket,
} from "@lango/core";
import type { OpenAnswerRoom } from "../activities/useOpenAnswer.ts";

const KEY = "lango_class_report";

function storage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

function load(roomId: string): ClassReportData | null {
  try {
    const kept = JSON.parse(storage()?.getItem(KEY) || "null");
    if (kept?.roomId !== roomId || !kept.data) return null;
    return reportOf(kept.data);
  } catch {
    return null;
  }
}

export function useClassReport(session: RoomSocket, state: PlayerState, openAnswer: OpenAnswerRoom): ClassReportData {
  const [data, setData] = useState<ClassReportData>(EMPTY_REPORT);
  const roomId = state.seat?.roomId || "";
  const loaded = useRef("");
  const epoch = state.exerciseEpoch;
  const playerId = state.quizPlayerId || state.seat?.userId || "";

  // A phone that comes back to the same class gets its notes back; a new class starts clean.
  useEffect(() => {
    if (!roomId || loaded.current === roomId) return;
    loaded.current = roomId;
    setData(load(roomId) || EMPTY_REPORT);
  }, [roomId]);

  useEffect(() => {
    if (!roomId || loaded.current !== roomId) return;
    try {
      storage()?.setItem(KEY, JSON.stringify({ roomId, data }));
    } catch {
      // A full or blocked store only means no keeping across a reload.
    }
  }, [roomId, data]);

  // AutoClass skips the transient result screen. Its answer survives even
  // when React batches question_results, game_finished and the next scene.
  const autoClassAnswer = state.autoClassAnswer;
  useEffect(() => {
    if (autoClassAnswer) setData((d) => ({ ...d, quiz: upsert(d.quiz, autoClassAnswer) }));
  }, [autoClassAnswer]);

  const screen = state.screen;
  useEffect(() => {
    if (screen.name === "results") {
      const entry = quizEntry(epoch, screen.question, screen.correctIndex, screen.mine);
      if (entry) setData((d) => ({ ...d, quiz: upsert(d.quiz, entry) }));
    } else if (screen.name === "fastResults" && playerId) {
      const entries = quizEntriesFromFast(epoch, screen.answerReview, screen.answerHistory, playerId);
      if (entries.length) setData((d) => ({ ...d, quiz: entries.reduce((list, entry) => upsert(list, entry), d.quiz) }));
    }
  }, [screen, epoch, playerId]);

  const verdict = sayVerdict(openAnswer.mine?.practiceVerdict);
  const sentence = String(openAnswer.round?.topic || "").trim();
  const score = sayScore(openAnswer.mine?.practiceScore);
  const detailKey = JSON.stringify(openAnswer.mine?.practiceDetail ?? null);
  const roundId = openAnswer.round?.roundId;
  useEffect(() => {
    if (!verdict || !sentence || roundId == null) return;
    const detail = sayDetail(JSON.parse(detailKey));
    setData((d) => ({ ...d, say: upsert(d.say, { key: `${epoch}:${roundId}`, sentence, verdict, score, detail }) }));
  }, [verdict, sentence, score, detailKey, roundId, epoch]);

  // An open question's spoken answer, in the student's own words (not a "say it with me" go).
  const openText = String(openAnswer.mine?.text || "");
  const openKey = JSON.stringify([openText, openAnswer.mine?.answerVerdict ?? null, openAnswer.mine?.analysis ?? null, openAnswer.mine?.practiceVerdict ?? null]);
  useEffect(() => {
    if (!openText || !sentence || roundId == null) return;
    const entry = openEntry(`${epoch}:${roundId}`, sentence, openAnswer.mine);
    if (entry) setData((d) => ({ ...d, opens: upsert(d.opens, entry) }));
    // openAnswer.mine is read through openKey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openKey, sentence, roundId, epoch]);

  // The words of each spelling race, kept until this student's own result for it arrives.
  const spellWords = useRef<Record<string, unknown>>({});
  useEffect(() => {
    const onReport = (frame: unknown) => {
      const pronunciation = pronunciationFrom(frame);
      if (pronunciation) setData((d) => ({ ...d, pronunciation }));
    };
    const onSummary = (frame: unknown) => {
      const lesson = lessonFrom(frame);
      if (lesson) setData((d) => ({ ...d, lesson }));
    };
    const onAsk = (frame: unknown) => {
      const entry = askEntry(frame);
      if (entry) setData((d) => ({ ...d, asks: upsert(d.asks, entry) }));
    };
    const onSpellState = (frame: any) => {
      if (frame && !frame.open && frame.id != null && Array.isArray(frame.words)) spellWords.current[String(frame.id)] = frame.words;
    };
    const onSpellMine = (frame: any) => {
      const entry = spellEntry(spellWords.current[String(frame?.id)], frame);
      if (entry) setData((d) => ({ ...d, spells: upsert(d.spells, entry) }));
    };
    session.on("class_report", onReport);
    session.on("class_summary", onSummary);
    session.on("ask_status", onAsk);
    session.on("spell_state", onSpellState);
    session.on("spell_mine", onSpellMine);
    return () => {
      session.off("class_report", onReport);
      session.off("class_summary", onSummary);
      session.off("ask_status", onAsk);
      session.off("spell_state", onSpellState);
      session.off("spell_mine", onSpellMine);
    };
  }, [session]);

  return data;
}

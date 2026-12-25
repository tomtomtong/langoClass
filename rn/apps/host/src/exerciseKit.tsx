// Pieces every exercise screen on the big screen shares: the frame (Stop,
// what runs, the footer button), countdowns, leaderboards and media links.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { secondsLeft, type LeaderboardRow } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import { Body, Card, Confirm, Heading, useElderly, useStyles } from "./kit.tsx";
import { Pair, RoomTag, ScoreBoard, type ScoreRow } from "./elderlyRoom.tsx";
import { Big, E, ElderlyPage } from "./tabs/elderly.tsx";
import type { WrapUp } from "./useExerciseRun.ts";
import { T } from "./stage/kit.tsx";

// Closing an exercise clears its round before the boards arrive. Until they do, the screen keeps what it
// last showed, with its buttons off.
export function useKept<T extends { busy: boolean }>(live: T, closing: boolean): T {
  const last = useRef(live);
  if (!closing) last.current = live;
  return closing ? { ...last.current, busy: true } : live;
}

export function useSecondsLeft(deadline: number | null): number | null {
  const [left, setLeft] = useState<number | null>(deadline == null ? null : secondsLeft(deadline));
  useEffect(() => {
    if (deadline == null) {
      setLeft(null);
      return;
    }
    const tick = () => setLeft(secondsLeft(deadline));
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [deadline]);
  return left;
}

export function scoreRows(rows: LeaderboardRow[], t: (key: string, vars?: Record<string, string | number>) => string) {
  return rows.map((row) => ({ id: row.id, name: row.name, value: t("leaderboard.pts", { n: row.score }), none: !row.score }));
}

export function Board({ title, rows }: { title: string; rows: ScoreRow[] }) {
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const { t } = useI18n();
  if (useElderly()) return <ScoreBoard title={title} rows={rows} />;
  return (
    <View style={{ flex: 1 }}>
      <Card>
        <Heading>{title}</Heading>
        {rows.length ? (
          rows.slice(0, 10).map((row, index) => (
            <View key={row.id || index} style={s.boardRow}>
              <Text style={s.rank}>{index + 1}</Text>
              <Text style={s.boardName} numberOfLines={1}>
                {row.name}
              </Text>
              <Text style={s.boardValue}>{row.value}</Text>
            </View>
          ))
        ) : (
          <Body tone="muted">{t("leaderboard.noScores")}</Body>
        )}
      </Card>
    </View>
  );
}

// The round's and the class's boards after Finish (host.js showHostExerciseFinishedScreen), in the
// elderly look; the standard look has src/stage/Podium.tsx.
export function WrapUpBoards({ wrap }: { wrap: WrapUp }) {
  const { t } = useI18n();
  return (
    <>
      <BoardsTitle />
      <Pair>
        {/* Everyone Answers sends no round board, only the class one. */}
        {(wrap.exerciseLeaderboard.length > 0 || !wrap.semesterLeaderboard.length) && <Board title={t("leaderboard.currentSession")} rows={scoreRows(wrap.exerciseLeaderboard, t)} />}
        {wrap.semesterLeaderboard.length > 0 && <Board title={t("leaderboard.overall")} rows={scoreRows(wrap.semesterLeaderboard, t)} />}
      </Pair>
    </>
  );
}
export function BoardsTitle() {
  const { t } = useI18n();
  return (
    <T size={50} color={E.ink} style={{ lineHeight: 64, textAlign: "center" }} accessibilityRole="header">
      {t("leaderboard.exerciseResults")}
    </T>
  );
}

// The frame of an exercise in the elderly look; the standard look has src/stage/ExerciseStage.tsx.
export function ExerciseFrame({ meta, canStop, onStop, footer, bar, children }: { meta: string; canStop: boolean; onStop(): void; footer?: ReactNode; bar?: boolean; children: ReactNode }) {
  const { t } = useI18n();
  const [confirm, setConfirm] = useState(false);
  // The remote's Back or Menu button asks first, like the Stop button: it never ends the class at once.
  const ask = () => setConfirm(true);
  return (
    <ElderlyPage title={meta} onBack={canStop ? ask : null} leading={canStop ? <Big label={t("host.stopConfirm")} onPress={ask} quiet testID="stop" /> : undefined} trailing={<RoomTag />} footer={footer} bar={bar} center>
      {children}
      <Confirm
        open={confirm}
        title={t("host.stopTitle")}
        body={t("host.stopBody")}
        confirmLabel={t("host.stopConfirm")}
        cancelLabel={t("host.stay")}
        onConfirm={() => {
          setConfirm(false);
          onStop();
        }}
        onCancel={() => setConfirm(false)}
      />
    </ElderlyPage>
  );
}

export function exerciseStyles(t: Tokens) {
  return StyleSheet.create({
    big: { fontSize: t.font.display, fontWeight: "900", color: t.color.ink, textAlign: "center" },
    question: { fontSize: t.font.display, fontWeight: "900", color: t.color.ink, lineHeight: Math.round(t.font.display * 1.2) },
    correct: { fontSize: t.font.title * 1.2, fontWeight: "900", color: t.color.correct },
    barRow: { flexDirection: "row", alignItems: "center", gap: t.space.md },
    barLabel: { width: "30%", fontSize: t.font.body, fontWeight: "700", color: t.color.ink },
    barLabelCorrect: { color: t.color.correct, fontWeight: "900" },
    barTrack: { flex: 1, height: 28, borderRadius: 14, backgroundColor: t.color.page, overflow: "hidden" },
    barFill: { height: 28, borderRadius: 14 },
    barCount: { width: 48, textAlign: "right", fontSize: t.font.body, fontWeight: "900", color: t.color.ink },
    names: { flexDirection: "row", flexWrap: "wrap", gap: t.space.sm },
    name: { borderRadius: 999, paddingHorizontal: t.space.md, paddingVertical: t.space.sm, backgroundColor: t.color.correct },
    nameText: { fontSize: t.font.body, fontWeight: "800", color: "#FFFFFF" },
    boardRow: { flexDirection: "row", alignItems: "center", gap: t.space.md, paddingVertical: t.space.xs, borderTopWidth: 1, borderTopColor: t.color.line },
    rank: { width: 36, fontSize: t.font.body, fontWeight: "900", color: t.color.primary },
    boardName: { flex: 1, fontSize: t.font.body, fontWeight: "700", color: t.color.ink },
    boardValue: { fontSize: t.font.body, fontWeight: "800", color: t.color.muted },
    topic: { fontSize: t.font.display, fontWeight: "900", color: t.color.ink, lineHeight: Math.round(t.font.display * 1.2), textAlign: "center" },
    status: { fontSize: t.font.title, fontWeight: "800", color: t.color.ink, textAlign: "center" },
    key: { fontSize: t.font.title, fontWeight: "900", color: t.color.correct, textAlign: "center" },
    said: { fontSize: t.font.body, color: t.color.ink },
    video: { width: "100%", aspectRatio: 16 / 9, borderRadius: t.radius.lg, backgroundColor: "#000000", overflow: "hidden" },
  });
}

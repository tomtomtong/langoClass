// Pieces every exercise screen on the big screen shares: the frame (Stop,
// what runs, the footer button), countdowns, leaderboards and media links.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { secondsLeft, type LeaderboardRow } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import { Body, Card, Confirm, Heading, useElderly, useStyles } from "./kit.tsx";
import { Pair, RoomTag, ScoreBoard, type ScoreRow } from "./elderlyRoom.tsx";
import { Big, E, ElderlyPage } from "./tabs/elderly.tsx";
import { useBackButton } from "./tv.ts";
import type { WrapUp } from "./useExerciseRun.ts";
import { Image as ExpoImage } from "expo-image";
import { useHostSession } from "./HostSession.tsx";
import { BACKGROUNDS, PillButton, T, nunito } from "./stage/kit.tsx";
import { Enter } from "./stage/Impact.tsx";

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

export function ExerciseFrame({
  meta,
  canStop,
  onStop,
  footer,
  bar,
  children,
}: {
  meta: string;
  canStop: boolean;
  onStop(): void;
  footer?: ReactNode;
  // The elderly look's footer has words too (ElderlyPage).
  bar?: boolean;
  children: ReactNode;
}) {
  const { prefs } = useHostSession();
  if (!prefs.elderly) return <StageExerciseFrame meta={meta} canStop={canStop} onStop={onStop} footer={footer}>{children}</StageExerciseFrame>;
  return <ElderlyExerciseFrame meta={meta} canStop={canStop} onStop={onStop} footer={footer} bar={bar}>{children}</ElderlyExerciseFrame>;
}

// The standard look (the old web host's): the blurred classroom, the title in white, the content on a
// cream panel and the buttons in the frosted dock at the bottom.
function StageExerciseFrame({ meta, canStop, onStop, footer, children }: { meta: string; canStop: boolean; onStop(): void; footer?: ReactNode; children: ReactNode }) {
  const { t } = useI18n();
  const [confirm, setConfirm] = useState(false);
  useBackButton(canStop ? () => setConfirm(true) : null);
  const { width, height } = useWindowDimensions();
  const scale = Math.min(width / 1920, height / 1080);
  const padX = Math.max(16, (width - 1920 * scale) / 2 + 68 * scale);
  return (
    <View style={stage.page}>
      <ExpoImage source={BACKGROUNDS.classroomBlur} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
      {meta ? (
        <Text style={[nunito(900), stage.title, { fontSize: Math.max(24, 46 * scale), marginTop: Math.max(10, 30 * scale) }]} accessibilityRole="header" numberOfLines={1}>
          {meta}
        </Text>
      ) : null}
      <View style={[stage.body, { paddingHorizontal: padX }]}>
        <Enter style={stage.panel} from={{ y: 18, scale: 0.97 }} delay={80} duration={560} ease="expo">
          {children}
        </Enter>
      </View>
      <View style={[stage.dockRow, { paddingHorizontal: padX }]}>
        <Enter style={stage.dock} from={{ y: 22 }} delay={320} duration={500} ease="expo">
          {canStop && <PillButton label={t("common.dashboard")} onPress={() => setConfirm(true)} tone="ghost" back height={Math.max(44, 62 * scale)} size={Math.max(18, 26 * scale)} testID="stop" />}
          {footer ? <View style={{ width: Math.min(560, width - 2 * padX - (canStop ? 230 : 40)) }}>{footer}</View> : null}
        </Enter>
      </View>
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
    </View>
  );
}

const stage = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#EAF1FF", overflow: "hidden" },
  title: { color: "#FFFFFF", textAlign: "center", paddingHorizontal: 24, textShadowColor: "rgba(116,60,155,0.6)", textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 0 },
  body: { flex: 1, paddingVertical: 16, justifyContent: "center" },
  panel: { width: "100%", maxWidth: 1300, alignSelf: "center", backgroundColor: "rgba(255,253,248,0.94)", borderRadius: 40, borderWidth: 4, borderColor: "#FC7DBA", padding: 24, shadowColor: "#FF69B4", shadowOpacity: 0.4, shadowRadius: 25 },
  dockRow: { paddingBottom: 18, alignItems: "flex-start" },
  dock: { flexDirection: "row", alignItems: "center", gap: 14, padding: 10, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.22)", borderWidth: 1, borderColor: "rgba(255,255,255,0.5)", maxWidth: "100%" },
});

function ElderlyExerciseFrame({ meta, canStop, onStop, footer, bar, children }: { meta: string; canStop: boolean; onStop(): void; footer?: ReactNode; bar?: boolean; children: ReactNode }) {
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
    footerRow: { flexDirection: "row", gap: t.space.md, flexWrap: "wrap" },
    topic: { fontSize: t.font.display, fontWeight: "900", color: t.color.ink, lineHeight: Math.round(t.font.display * 1.2), textAlign: "center" },
    status: { fontSize: t.font.title, fontWeight: "800", color: t.color.ink, textAlign: "center" },
    key: { fontSize: t.font.title, fontWeight: "900", color: t.color.correct, textAlign: "center" },
    said: { fontSize: t.font.body, color: t.color.ink },
    video: { width: "100%", aspectRatio: 16 / 9, borderRadius: t.radius.lg, backgroundColor: "#000000", overflow: "hidden" },
  });
}

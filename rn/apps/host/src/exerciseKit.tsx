// Pieces every exercise screen on the big screen shares: the frame (Stop,
// what runs, the footer button), countdowns, leaderboards and media links.
import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { secondsLeft, type LeaderboardRow } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import { Body, Card, Chip, Confirm, Heading, SceneBackground, TV_SAFE, useBackButton, useScene, useStyles } from "./kit.tsx";
import type { WrapUp } from "./useExerciseRun.ts";
import { Image as ExpoImage } from "expo-image";
import { useHostSession } from "./HostSession.tsx";
import { BACKGROUNDS, PillButton, nunito } from "./stage/kit.tsx";
import { Enter } from "./stage/Impact.tsx";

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
  return rows.map((row) => ({ id: row.id, name: row.name, value: t("leaderboard.pts", { n: row.score }) }));
}

export function mediaUrl(origin: string, url: string | null | undefined): string {
  const u = String(url || "").trim();
  if (!u) return "";
  return /^(https?:|data:|blob:)/i.test(u) ? u : `${origin.replace(/\/$/, "")}/${u.replace(/^\//, "")}`;
}

export function Board({ title, rows }: { title: string; rows: { id: string; name: string; value: string }[] }) {
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const { t } = useI18n();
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

// The round's and the class's boards after Finish (host.js showHostExerciseFinishedScreen).
export function WrapUpBoards({ wrap }: { wrap: WrapUp }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const { width } = useWindowDimensions();
  return (
    <View style={{ gap: tokens.space.md }}>
      <Text style={s.big}>{t("leaderboard.exerciseResults")}</Text>
      <View style={[s.split, width >= 900 && s.splitWide]}>
        {/* Everyone Answers sends no round board, only the class one. */}
        {(wrap.exerciseLeaderboard.length > 0 || !wrap.semesterLeaderboard.length) && <Board title={t("leaderboard.currentSession")} rows={scoreRows(wrap.exerciseLeaderboard, t)} />}
        {wrap.semesterLeaderboard.length > 0 && <Board title={t("leaderboard.overall")} rows={scoreRows(wrap.semesterLeaderboard, t)} />}
      </View>
    </View>
  );
}

export function ExerciseFrame({
  meta,
  canStop,
  onStop,
  footer,
  children,
  plain,
}: {
  meta: string;
  canStop: boolean;
  onStop(): void;
  footer?: ReactNode;
  children: ReactNode;
  // Keep the plain frame in the standard look too (the autoclass lesson screen).
  plain?: boolean;
}) {
  const { prefs } = useHostSession();
  if (!prefs.elderly && !plain) return <StageExerciseFrame meta={meta} canStop={canStop} onStop={onStop} footer={footer}>{children}</StageExerciseFrame>;
  return <PlainExerciseFrame meta={meta} canStop={canStop} onStop={onStop} footer={footer}>{children}</PlainExerciseFrame>;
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

function PlainExerciseFrame({ meta, canStop, onStop, footer, children }: { meta: string; canStop: boolean; onStop(): void; footer?: ReactNode; children: ReactNode }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const [confirm, setConfirm] = useState(false);
  // The remote's Back or Menu button asks first, like the Stop button: it never ends the class at once.
  useBackButton(canStop ? () => setConfirm(true) : null);
  const scene = useScene("classroom");
  return (
    <View style={[s.page, TV_SAFE]}>
      <SceneBackground scene={scene} />
      <View style={s.header}>
        {canStop ? <Chip label={`‹ ${t("host.stopConfirm")}`} onPress={() => setConfirm(true)} testID="stop" /> : <View />}
        {meta ? <Text style={s.meta}>{meta}</Text> : <View />}
      </View>
      <View style={s.body}>
        <View style={[s.column, scene && s.panel]}>{children}</View>
      </View>
      {footer ? (
        <View style={s.footer}>
          <View style={s.footerInner}>{footer}</View>
        </View>
      ) : null}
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

export function exerciseStyles(t: Tokens) {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: t.color.page, overflow: "hidden" },
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: t.space.md, paddingHorizontal: t.space.lg, paddingTop: t.space.md },
    meta: { fontSize: t.font.body, fontWeight: "800", color: t.color.ink, backgroundColor: "rgba(255,253,248,0.92)", borderRadius: 999, paddingHorizontal: t.space.md, paddingVertical: t.space.xs, overflow: "hidden" },
    body: { flex: 1, padding: t.space.lg, justifyContent: "center" },
    column: { width: "100%", maxWidth: 1300, alignSelf: "center" },
    // On the classroom picture: a frosted panel so the question stays readable.
    panel: { backgroundColor: "rgba(255,253,248,0.92)", borderRadius: 32, padding: t.space.lg },
    footer: { padding: t.space.lg, borderTopWidth: 1, borderTopColor: t.color.line, backgroundColor: "rgba(255,253,248,0.95)" },
    footerInner: { width: "100%", maxWidth: 520, alignSelf: "flex-end" },
    big: { fontSize: t.font.display, fontWeight: "900", color: t.color.ink, textAlign: "center" },
    question: { fontSize: t.font.display, fontWeight: "900", color: t.color.ink, lineHeight: Math.round(t.font.display * 1.2) },
    image: { width: "100%", height: 260, borderRadius: t.radius.lg, backgroundColor: t.color.surface },
    questionTop: { flexDirection: "row", alignItems: "flex-start", gap: t.space.lg },
    timer: { width: 120, height: 120, borderRadius: 60, backgroundColor: t.color.primary, alignItems: "center", justifyContent: "center" },
    timerUrgent: { backgroundColor: t.color.wrong },
    timerText: { fontSize: 56, fontWeight: "900", color: t.color.onPrimary },
    options: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: t.space.md },
    option: { minHeight: 96, borderRadius: t.radius.lg, padding: t.space.lg, justifyContent: "center" },
    optionDim: { opacity: 0.55 },
    optionText: { fontSize: t.font.title * 1.2, fontWeight: "900" },
    correct: { fontSize: t.font.title * 1.2, fontWeight: "900", color: t.color.correct },
    barRow: { flexDirection: "row", alignItems: "center", gap: t.space.md },
    barLabel: { width: "30%", fontSize: t.font.body, fontWeight: "700", color: t.color.ink },
    barLabelCorrect: { color: t.color.correct, fontWeight: "900" },
    barTrack: { flex: 1, height: 28, borderRadius: 14, backgroundColor: t.color.page, overflow: "hidden" },
    barFill: { height: 28, borderRadius: 14 },
    barCount: { width: 48, textAlign: "right", fontSize: t.font.body, fontWeight: "900", color: t.color.ink },
    split: { gap: t.space.md },
    splitWide: { flexDirection: "row", alignItems: "flex-start" },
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
    row: { flexDirection: "row", alignItems: "flex-start", gap: t.space.md, paddingVertical: t.space.sm, borderTopWidth: 1, borderTopColor: t.color.line },
    rowBody: { flex: 1, gap: 2 },
    rowHead: { flexDirection: "row", alignItems: "center", gap: t.space.sm, flexWrap: "wrap" },
    rowName: { fontSize: t.font.body, fontWeight: "900", color: t.color.ink },
    said: { fontSize: t.font.body, color: t.color.ink },
    feedback: { fontSize: Math.round(t.font.body * 0.85), color: t.color.muted },
    play: { width: 56, height: 56, borderRadius: 28, backgroundColor: t.color.primary, alignItems: "center", justifyContent: "center" },
    playText: { fontSize: 22, fontWeight: "900", color: t.color.onPrimary },
    video: { width: "100%", aspectRatio: 16 / 9, borderRadius: t.radius.lg, backgroundColor: "#000000", overflow: "hidden" },
    badge: { borderRadius: 999, paddingHorizontal: t.space.sm, paddingVertical: 2, overflow: "hidden", fontSize: Math.round(t.font.body * 0.85), fontWeight: "800" },
  });
}

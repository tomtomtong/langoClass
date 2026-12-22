// Panels over the page: poll and spelling race (they cover the screen while
// open), the reactions round button, the round Ask / Answer button and the
// "switch on your microphone" card.
import { createElement, useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { spellAllSolved } from "@lango/core";
import { WritingPractice, writingAvailable } from "@lango/writing";
import { useI18n, type Tokens } from "@lango/ui";
import type { ApplianceRoom, PollRoom, ReactionsRoom, SpellRoom, TutorRoom } from "../activities/useOverlays.ts";
import type { MicCardRoom } from "../activities/useMicCard.ts";
import type { RecordPhase } from "../activities/common.ts";
import { Body, Button, Title, css, useFooterHeight, useStyles } from "./kit.tsx";

// A card over a dimmed screen: for short things that interrupt (a vote, a mic request). `plain` is
// for a task the student works at for minutes (the writing pad, the play-along machine): a page of its own, no dimming, no
// floating card, so it does not read as a pop-up.
function Sheet({ children, label, plain }: { children: ReactNode; label: string; plain?: boolean }) {
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  return (
    <View style={plain ? s.pageBackdrop : s.backdrop} accessibilityViewIsModal accessibilityLabel={label}>
      <ScrollView contentContainerStyle={plain ? s.pageScroll : s.sheetScroll}>
        <View style={plain ? s.pageBody : s.sheet}>{children}</View>
      </ScrollView>
    </View>
  );
}

export function PollPanel({ room }: { room: PollRoom }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const { poll, myVote } = room;
  if (!poll) return null;
  const voted = myVote !== null;
  return (
    <Sheet label={poll.question}>
      <Title>{poll.question}</Title>
      <Body live>{t(voted ? "join.pollThanks" : "join.pollHint")}</Body>
      {poll.options.map((text, index) => {
        const mine = myVote === index;
        return (
          <Pressable
            key={index}
            onPress={() => room.vote(index)}
            disabled={voted}
            accessibilityRole="button"
            accessibilityState={{ selected: mine, disabled: voted }}
            testID={`poll-${index}`}
            style={[s.option, mine && s.optionMine, voted && !mine && s.dim]}
          >
            <Text style={[s.optionText, mine && { color: tokens.color.onPrimary }]}>
              {mine ? "✓ " : ""}
              {text}
            </Text>
          </Pressable>
        );
      })}
    </Sheet>
  );
}

// The play-along machine: the machine on top, then every step as a big button. Only the next one is
// lit; the ones done are ticked and the ones to come wait.
export function AppliancePanel({ room }: { room: ApplianceRoom }) {
  const { t, locale } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const { run, msLeft, busy } = room;
  // The student pressed "Finish" on the last character of this run: the pad gives way to a "well done".
  const [wroteAll, setWroteAll] = useState("");
  if (!run) return null;
  const runKey = `${run.id}@${run.startedAt}`;
  const total = run.steps.length;
  const finished = run.done >= total;
  const over = msLeft <= 0;
  // An autoclass `write` scene: the steps are the characters, and the "machine" is the writing pad
  // on this phone (the big screen shows the stroke order). Without the pad (an app build with no SVG)
  // it falls through to the plain step buttons, which still tell the room the characters are done.
  if (run.figure === "write" && writingAvailable) {
    return (
      <Sheet plain label={run.title || t("join.applianceTitle")}>
        {/* One character: "0 of 1" and a bar say nothing, so the count is only for several. */}
        {total > 1 && (
          <>
            <Text style={s.small}>{t("join.applianceCount", { n: run.done, total })}</Text>
            <View style={s.track}>
              <View style={[s.fill, { width: `${Math.min(100, Math.round((run.done / total) * 100))}%` }]} />
            </View>
          </>
        )}
        {wroteAll === runKey || (over && finished) ? (
          <View style={s.doneCard} accessibilityLiveRegion="polite" testID="write-finished">
            <Text style={s.doneText}>{t("join.applianceAllDone")}</Text>
          </View>
        ) : over ? (
          <Body live>{t("join.applianceTimeUp")}</Body>
        ) : (
          <WritingPractice
            key={runKey}
            fixed
            locale={locale}
            initialWord={run.steps.map((step) => step.text).join("")}
            startIndex={Math.min(run.done, total - 1)}
            onGraded={({ index }) => room.finish(index)}
            onFinish={() => setWroteAll(runKey)}
            maxCanvas={420}
          />
        )}
      </Sheet>
    );
  }
  // A page of its own like the writing pad, not a card over a dimmed screen: the student plays with
  // the machine for a minute or two, so it should not read as a pop-up.
  return (
    <Sheet plain label={run.title || t("join.applianceTitle")}>
      <Title>{run.title || t("join.applianceTitle")}</Title>
      <Text style={s.small}>{t("join.applianceCount", { n: run.done, total })}</Text>
      <View style={s.track}>
        <View style={[s.fill, { width: `${Math.min(100, Math.round((run.done / total) * 100))}%` }]} />
      </View>
      <View style={{ height: 280, borderRadius: tokens.radius.md, overflow: "hidden", backgroundColor: "#ECE8E0" }}>
        {createElement("iframe", { key: `${run.id}@${run.startedAt}`, ref: room.setFrame, src: `/figures/${run.figure}.html?embed=view`, title: run.title, style: { width: "100%", height: "100%", border: 0, display: "block" } } as any)}
      </View>
      {run.steps.map((step, index) => {
        const done = index < run.done;
        const next = index === run.done && !over && !finished;
        return (
          <Button
            key={step.id}
            label={`${done ? "✓ " : `${index + 1}. `}${step.text}`}
            onPress={() => room.press(step.id)}
            disabled={!next || busy || !room.machineReady}
            quiet={!next}
            testID={`appliance-step-${step.id}`}
          />
        );
      })}
      {(finished || over) && <Body live>{t(finished ? "join.applianceAllDone" : "join.applianceTimeUp")}</Body>}
    </Sheet>
  );
}

export function SpellPanel({ room }: { room: SpellRoom }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const { spell, msLeft } = room;
  const race = spell.race;
  if (!race) return null;
  const total = race.puzzles.length;
  const allSolved = spellAllSolved(spell);
  const playing = !spell.answers && msLeft > 0 && !allSolved;
  const puzzle = race.puzzles[spell.current];
  const fraction = race.seconds ? msLeft / (race.seconds * 1000) : 0;
  return (
    <Sheet label={t("join.spellTitle")}>
      <View style={s.spellTop}>
        <Text style={s.small}>{t("join.spellCount", { n: spell.solved.length, total })}</Text>
        <Text style={s.small}>{t("join.spellPoints", { n: spell.points })}</Text>
      </View>
      {!spell.answers && (
        <View style={s.track}>
          <View style={[s.fill, { width: `${Math.round(fraction * 100)}%` }, msLeft < 10000 && { backgroundColor: tokens.color.wrong }]} />
        </View>
      )}
      {playing && puzzle && (
        <>
          <Text style={s.emoji}>{puzzle.emoji || "❓"}</Text>
          <Body>{puzzle.hint || t("join.spellHint")}</Body>
          <View style={[s.row, room.flash === "right" && s.right, room.flash === "wrong" && s.wrong]}>
            {puzzle.letters.map((_, slot) => {
              const tile = spell.filled[slot];
              const letter = tile === undefined ? "" : puzzle.letters[tile];
              return (
                <Pressable
                  key={slot}
                  onPress={() => room.slot(slot)}
                  disabled={tile === undefined || spell.busy}
                  accessibilityLabel={letter || t("join.spellEmptyBox")}
                  style={s.slot}
                >
                  <Text style={s.letter}>{letter}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={s.row}>
            {puzzle.letters.map((letter, tile) => {
              const used = spell.filled.includes(tile);
              return (
                <Pressable
                  key={tile}
                  onPress={() => room.tile(tile)}
                  disabled={used || spell.busy}
                  accessibilityRole="button"
                  testID={`spell-tile-${tile}`}
                  style={[s.tile, used && s.dim]}
                >
                  <Text style={[s.letter, { color: tokens.color.onPrimary }]}>{letter}</Text>
                </Pressable>
              );
            })}
          </View>
          {total - spell.solved.length >= 2 && <Button label={t("join.spellSkip")} onPress={room.skip} disabled={spell.busy} />}
        </>
      )}
      {!playing && !spell.answers && <Body live>{t(allSolved ? "join.spellAllDone" : "join.spellTimeUp")}</Body>}
      {spell.answers && (
        <>
          <Body live>{t("join.spellAnswers")}</Body>
          {spell.answers.map((entry, index) => (
            <Text key={index} style={[s.answer, spell.solved.includes(index) && { color: tokens.color.correct }]}>
              {spell.solved.includes(index) ? "✓ " : ""}
              {`${entry.emoji || ""} ${entry.word}`.trim()}
            </Text>
          ))}
        </>
      )}
    </Sheet>
  );
}

// Keep both the toggle and the open tray in the flow, clear of the Ask Tommy button.
export function ReactionsButton({ room }: { room: ReactionsRoom }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  if (!room.shown) return null;
  return (
    <View style={s.reactions} pointerEvents="box-none">
      {room.open && (
        <View style={s.tray} accessibilityRole="toolbar">
          {room.emojis.map((emoji) => (
            <Pressable key={emoji} onPress={() => room.send(emoji)} accessibilityRole="button" accessibilityLabel={emoji} style={({ pressed }) => [s.emojiButton, pressed && s.pressed]}>
              <Text style={s.emojiText}>{emoji}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <Pressable onPress={room.toggle} accessibilityRole="button" accessibilityState={{ expanded: room.open }} accessibilityLabel={t("join.reactions")} testID="reactions" style={({ pressed }) => [s.round, pressed && s.pressed]}>
        <Text style={s.emojiText}>{room.open ? "✕" : "😊"}</Text>
      </Pressable>
    </View>
  );
}

// What the round button records for the screen in front, if anything (an open question, a Buzz In turn).
export type DockRecord = {
  phase: RecordPhase;
  elapsedMs: number;
  limitMs: number;
  level: number;
  quiet: boolean;
  disabled?: boolean;
  onPress: () => void;
};

// A tap this soon after the round button changed job is taken as meant for the old job, and dropped.
const MODE_SETTLE_MS = 900;

// The one round button at the bottom left, for two jobs that swap as the screen changes, always in
// the same place and the same size. While the student can speak an answer it is 🎤 Answer (tap to
// start, tap again to send); any other time the teacher has questions open it is ✋ Ask Tommy, which
// records the question the same way, with no pop-up. A question being recorded keeps the button
// until it is sent, even if answers open meanwhile (the room then takes it as the answer). When the
// job changes the button pops and ignores taps for a moment, so a tap meant for the old job (a slow
// phone, a quick finger) does nothing. It sits above the footer bar when there is one.
export function DockButton({ room, record }: { room: TutorRoom; record?: DockRecord | null }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const footerHeight = useFooterHeight();
  const asking = room.busy;
  const mode: "ask" | "answer" | null = asking ? "ask" : record ? "answer" : room.shown ? "ask" : null;
  const [settleUntil, setSettleUntil] = useState(0);
  const lastMode = useRef(mode);
  const pop = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const before = lastMode.current;
    lastMode.current = mode;
    if (!before || !mode || before === mode) return;
    setSettleUntil(Date.now() + MODE_SETTLE_MS);
    pop.setValue(0.6);
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 120, useNativeDriver: false }).start();
    const timer = setTimeout(() => setSettleUntil(0), MODE_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [mode, pop]);
  if (!mode) return null;
  const settling = () => settleUntil > Date.now();
  const bottom = footerHeight > 0 ? { bottom: tokens.space.md + footerHeight } : null;

  const rec = mode === "ask" ? room.record : record!;
  const recording = rec.phase === "recording";
  const busy = rec.phase === "starting" || rec.phase === "sending";
  const left = Math.max(0, Math.ceil((rec.limitMs - rec.elapsedMs) / 1000));
  const off = mode === "ask" ? (room.locked && !recording) || busy : !!record!.disabled || busy;
  const onPress = () => {
    if (settling()) return;
    if (mode === "ask") void room.toggleMic();
    else record!.onPress();
  };
  const idleLabel = mode === "ask" ? (room.locked ? "join.barWait" : room.askButtonKey) : "join.dockAnswer";
  const label = rec.phase === "sending" ? (mode === "ask" ? "join.askSending" : "buzzin.submitting") : recording ? "buzzin.recordingTitle" : idleLabel;
  const emoji = recording ? "⏹" : mode === "ask" ? "✋" : "🎤";
  // The line beside the button: the meter while recording, else what happened to the question.
  const news = mode === "ask" && !recording && room.bubble && room.status !== "join.askIdle" && room.status !== "join.askRecording";

  return (
    <View style={[s.ask, s.dockRow, bottom]} pointerEvents="box-none">
      <View style={s.dockCol}>
        <Animated.View style={{ transform: [{ scale: pop }] }}>
          <Pressable
            onPress={onPress}
            disabled={off}
            accessibilityRole="button"
            accessibilityState={{ disabled: off, busy }}
            accessibilityLabel={t(mode === "ask" ? room.askTitleKey : "join.dockAnswer")}
            testID={mode === "ask" ? "ask-tommy" : "record"}
            style={({ pressed }) => [
              s.askRound,
              mode === "answer" && s.recordRound,
              recording && s.recordingRound,
              off && s.askLocked,
              pressed && s.pressed,
              mode === "answer" && !recording ? css({ backgroundImage: "linear-gradient(180deg, #feca57 0%, #ff9f43 100%)" }) : null,
            ]}
          >
            <Text style={s.askEmoji}>{emoji}</Text>
          </Pressable>
        </Animated.View>
        <Text style={s.askLabel} numberOfLines={1}>{t(label)}</Text>
      </View>
      {recording ? (
        <View style={s.meterBubble} accessibilityLiveRegion="polite">
          <View style={s.meterTrack}>
            <View style={[s.meterFill, { width: `${Math.round(Math.min(1, 0.06 + rec.level * 9) * 100)}%` }]} />
          </View>
          <Text style={s.meterText}>{t("buzzin.recordingTitle")} · {left}s</Text>
          <Text style={s.meterText}>{t(mode === "ask" ? "join.askRecording" : "buzzin.stepSubmit")}</Text>
          {rec.quiet && <Text style={s.meterText}>{t("openAnswer.noSound")}</Text>}
        </View>
      ) : news ? (
        <Pressable onPress={room.close} style={s.meterBubble} accessibilityLiveRegion="polite" accessibilityRole="button" accessibilityLabel={t("join.askClose")} testID="ask-status">
          <Text style={s.meterText}>{t(room.statusKey)}</Text>
          {!!room.heard && <Text style={s.meterText}>“{room.heard}”</Text>}
        </Pressable>
      ) : null}
    </View>
  );
}

export function MicCard({ room }: { room: MicCardRoom }) {
  const { t } = useI18n();
  if (!room.shown) return null;
  if (room.view === "done") {
    return (
      <Sheet label={t("join.micTitle")}>
        <Title>{`✅ ${t("join.micDone")}`}</Title>
      </Sheet>
    );
  }
  const blocked = room.view === "blocked";
  return (
    <Sheet label={t("join.micTitle")}>
      <Title>{`🎤 ${t("join.micTitle")}`}</Title>
      <Body live>{t(blocked ? (room.canOpenSettings ? "join.micBlockedApp" : "join.micBlocked") : "join.micBody")}</Body>
      {!blocked && <Button label={`🎤 ${t("join.micButton")}`} onPress={room.allow} disabled={room.busy} testID="mic-allow" />}
      {blocked && room.canOpenSettings && <Button label={t("join.micOpenSettings")} onPress={room.openSettings} testID="mic-settings" />}
      <Button label={t("join.micLater")} onPress={room.close} testID="mic-later" quiet />
    </Sheet>
  );
}

function makeStyles(t: Tokens) {
  const tile = Math.max(52, t.minTouch);
  return StyleSheet.create({
    backdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.55)", zIndex: 10 },
    sheetScroll: { flexGrow: 1, justifyContent: "center", padding: t.space.md },
    pageBackdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: t.color.page, zIndex: 10 },
    pageScroll: { flexGrow: 1, padding: t.space.md },
    doneCard: { backgroundColor: t.color.surface, borderRadius: t.radius.lg, paddingVertical: t.space.xl, paddingHorizontal: t.space.lg, marginTop: t.space.xl, alignItems: "center" },
    doneText: { fontSize: t.font.title, fontWeight: "900", color: t.color.correct, textAlign: "center", ...({ textWrap: "balance" } as object) },
    pageBody: { width: "100%", maxWidth: 560, alignSelf: "center", gap: t.space.md },
    sheet: { width: "100%", maxWidth: 560, alignSelf: "center", backgroundColor: t.color.surface, borderRadius: t.radius.lg, padding: t.space.lg, gap: t.space.md },
    option: { minHeight: t.minTouch, borderRadius: t.radius.md, borderWidth: 2, borderColor: t.color.primary, backgroundColor: t.color.surface, justifyContent: "center", padding: t.space.md },
    optionMine: { backgroundColor: t.color.primary },
    optionText: { fontSize: t.font.body, fontWeight: "800", color: t.color.ink, textAlign: "center" },
    dim: { opacity: 0.45 },
    spellTop: { flexDirection: "row", justifyContent: "space-between" },
    small: { fontSize: t.font.body, color: t.color.ink, fontWeight: "700" },
    track: { height: 12, borderRadius: 6, backgroundColor: t.color.line, overflow: "hidden" },
    fill: { height: 12, backgroundColor: t.color.correct },
    emoji: { fontSize: t.font.display * 1.4, textAlign: "center" },
    row: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: t.space.sm, padding: t.space.xs, borderRadius: t.radius.md },
    right: { backgroundColor: "#D8F3EF" },
    wrong: { backgroundColor: "#F6E2E7" },
    slot: { width: tile, height: tile, borderRadius: t.radius.md, borderWidth: 2, borderColor: t.color.ink, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF" },
    tile: { width: tile, height: tile, borderRadius: t.radius.md, backgroundColor: t.color.primary, alignItems: "center", justifyContent: "center" },
    letter: { fontSize: t.font.title, fontWeight: "800", color: t.color.ink },
    answer: { fontSize: t.font.body, color: t.color.ink, textAlign: "center", fontWeight: "700" },
    reactions: { alignSelf: "center", width: "100%", maxWidth: 460, flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: t.space.sm, paddingBottom: t.space.lg },
    tray: { flexShrink: 1, flexDirection: "row", flexWrap: "wrap", justifyContent: "center", width: 3 * t.minTouch + 4 * t.space.xs + 2, gap: t.space.xs, backgroundColor: t.color.surface, borderRadius: t.radius.lg, padding: t.space.xs, borderWidth: 1, borderColor: t.color.line },
    pressed: { transform: [{ scale: 0.94 }], backgroundColor: t.color.page },
    emojiButton: { width: t.minTouch, height: t.minTouch, alignItems: "center", justifyContent: "center" },
    emojiText: { fontSize: Math.round(t.minTouch * 0.5) },
    ask: { position: "absolute", left: t.space.lg, bottom: t.space.xl, alignItems: "center", gap: 4, zIndex: 5 },
    askRound: { width: t.minTouch + 24, height: t.minTouch + 24, borderRadius: (t.minTouch + 24) / 2, backgroundColor: t.color.primary, borderWidth: 3, borderColor: "#FFFFFF", alignItems: "center", justifyContent: "center", shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 6 },
    askLocked: { opacity: 0.5 },
    dockRow: { right: t.space.lg, flexDirection: "row", alignItems: "flex-end", gap: t.space.md },
    dockCol: { alignItems: "center", gap: 4 },
    recordRound: { backgroundColor: "#FF9F43" },
    recordingRound: { backgroundColor: t.color.wrong },
    meterBubble: { flexShrink: 1, maxWidth: 260, gap: 4, marginBottom: 28, padding: t.space.sm, borderRadius: t.radius.md, backgroundColor: "rgba(255,255,255,0.92)" },
    meterTrack: { height: 12, borderRadius: 6, backgroundColor: t.color.line, overflow: "hidden" },
    meterFill: { height: 12, backgroundColor: t.color.correct },
    meterText: { fontSize: Math.round(t.font.body * 0.8), fontWeight: "700", color: t.color.ink },
    askEmoji: { fontSize: Math.round((t.minTouch + 24) * 0.46) },
    askLabel: { fontSize: Math.round(t.font.body * 0.8), fontWeight: "800", color: t.color.ink, backgroundColor: "rgba(255,255,255,0.85)", borderRadius: t.radius.md, paddingHorizontal: 8, paddingVertical: 2, overflow: "hidden" },
    round: { width: t.minTouch + 8, height: t.minTouch + 8, borderRadius: (t.minTouch + 8) / 2, backgroundColor: t.color.surface, borderWidth: 2, borderColor: t.color.line, alignItems: "center", justifyContent: "center" },
  });
}

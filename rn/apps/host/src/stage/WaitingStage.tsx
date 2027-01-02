// The waiting room in the standard look: a cinema before the film. The big panel on the right is the
// class, whose faces light up as each student comes in. On the left a screen plays a preview of the
// lesson, over the ticket with the QR code and the room code, and Uncle Tommy counting down.
import { useEffect, useRef, useState } from "react";
import { Animated, ScrollView, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { WAITING_SECONDS, WAITING_URGENT_SECONDS, formatRoomCode, formatWaitingTimer, studentHue, studentInitials, waitingLeft, type LobbyRow } from "@lango/core";
import { QrCode, useI18n } from "@lango/ui";
import { FAMILY } from "../family.ts";
import { FocusPressable } from "../FocusPressable.tsx";
import { previewLabel, type LessonPreview } from "../useLessonPreview.ts";
import { CastPhoto, Evening, NAVY } from "../AdultLesson.tsx";
import { Enter, prefersReducedMotion } from "./Impact.tsx";
import { LessonReel } from "./LessonReel.tsx";
import { C, PillButton, QrSheet, Stage, T, TommySprite, UtilityBar, nunito } from "./kit.tsx";
import { Night } from "./Night.tsx";
import { CREAM, GOLD, SHOW } from "./show.tsx";

export function WaitingStage({
  className,
  roomCode,
  joinUrl,
  preview,
  adult = false,
  rows,
  joined,
  total,
  fresh,
  notice,
  status,
  statusWrong,
  onBack,
  onStart,
  startLabel,
}: {
  className: string;
  roomCode: string;
  joinUrl: string;
  preview: LessonPreview | null;
  // The room is for an adult lesson (AdultLesson.tsx): navy, and Uncle Tommy in a suit.
  adult?: boolean;
  rows: LobbyRow[];
  joined: number;
  total: number;
  fresh: Set<string>;
  notice: string;
  status: string;
  statusWrong: boolean;
  onBack: () => void;
  onStart: () => void;
  startLabel: string;
}) {
  const { t } = useI18n();
  const [qr, setQr] = useState(false);
  const shortUrl = joinUrl.replace(/^https?:\/\//, "").replace(/\?.*$/, "");
  const line = status || notice;
  const wrong = !!status && statusWrong;
  return (
    <Stage backdrop={adult ? <Evening /> : <Night />} onBack={onBack}>
      <Enter style={s.reel} from={{ scale: 0.94 }} delay={60} duration={700} ease="expo">
        {preview ? <LessonReel clips={preview.clips} label={previewLabel(preview, t)} glow style={StyleSheet.absoluteFill} /> : <View style={s.dark} />}
      </Enter>

      <Enter style={s.head} from={{ y: -14 }} duration={480} ease="expo" pointerEvents="none">
        <T size={54} color="#FFFFFF" lines={1} style={{ letterSpacing: -0.8, lineHeight: 72 }} accessibilityRole="header">
          {t("waiting.title")}
        </T>
        <T size={36} color={GOLD} lines={1} style={{ flexShrink: 1 }}>
          {className}
        </T>
      </Enter>

      <Enter style={s.ticket} from={{ y: 40 }} delay={180} duration={650} ease="expo">
        <View style={{ height: QR, justifyContent: "center" }}>{!!joinUrl && <QrCode value={joinUrl} size={QR} label={joinUrl} />}</View>
        <T w={800} size={27} color={C.ink} lines={1} style={{ lineHeight: 34 }}>
          {shortUrl}
        </T>
        <FocusPressable onPress={() => setQr(true)} accessibilityRole="button" accessibilityLabel={`${t("waiting.roomCode")} ${formatRoomCode(roomCode)}. ${t("waiting.qrHint")}`} testID="room-code" style={s.code}>
          <T size={72} color={adult ? NAVY : C.primaryDeep} lines={1} style={{ letterSpacing: 4, lineHeight: 78 }}>
            {formatRoomCode(roomCode)}
          </T>
        </FocusPressable>
      </Enter>

      <Enter style={s.tommy} from={{ y: 60 }} delay={260} duration={650} ease="back" pointerEvents="none">
        {FAMILY ? <Ready /> : <Clock />}
        {adult ? <CastPhoto who="tommy" look="suit" pose="wave" size={226} zoom={1.3} /> : <TommySprite width={132} />}
      </Enter>

      <Enter style={[s.panel, adult && { backgroundColor: "rgba(171,224,215,0.35)" }]} from={{ x: 48 }} delay={200} duration={700} ease="expo">
        <LinearGradient colors={adult ? ["#FFFFFF", "#FAF9F4"] : ["#FFFCFF", "#FFF4FC"]} style={s.panelInner}>
          <View style={s.panelHead}>
            <T size={42} color={adult ? NAVY : C.magenta} lines={1} style={{ flex: 1, lineHeight: 56 }}>
              {t("waiting.studentsTitle")}
            </T>
            <LinearGradient colors={adult ? ["#09695F", "#09695F"] : ["#B4307F", "#6D4BD8"]} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={s.count}>
              <T size={48} color="#FFFFFF" style={{ lineHeight: 60, fontVariant: ["tabular-nums"] }} testID="waiting-count">
                {joined}
              </T>
              {rows.length > 0 && !FAMILY && (
                <T w={800} size={30} color="#FFFFFF">
                  {" "}/ {total}
                </T>
              )}
            </LinearGradient>
          </View>
          <Class rows={rows} fresh={fresh} />
        </LinearGradient>
      </Enter>

      <View style={s.foot} pointerEvents="box-none">
        <PillButton label={t("common.back")} onPress={onBack} tone="ghost" height={76} size={30} back testID="back" />
        <View style={{ flex: 1, alignItems: "center" }}>
          {!!line && (
            <Enter key={line} from={{ y: 14, scale: 0.92 }} duration={380} ease="back" style={[s.line, wrong && { backgroundColor: "#FFE4EA" }]}>
              <T size={30} color={wrong ? "#A61F42" : C.title} lines={1} style={{ lineHeight: 42 }} accessibilityLiveRegion="polite">
                {line}
              </T>
            </Enter>
          )}
        </View>
        <PillButton label={startLabel} onPress={onStart} tone="gold" height={84} size={36} width={280} preferred testID="start" />
      </View>
      <UtilityBar />
      <QrSheet open={qr} roomCode={roomCode} onClose={() => setQr(false)} />
    </Stage>
  );
}

// The class, whoever is in first (lobbyRows). The faces are as big as the number of them lets them;
// up to 24 are all in view.
function Class({ rows, fresh }: { rows: LobbyRow[]; fresh: Set<string> }) {
  const { t } = useI18n();
  if (!rows.length) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <T w={800} size={36} color="#7A3A72" style={{ lineHeight: 50, textAlign: "center" }}>
          {t("waiting.forStudents")}
        </T>
      </View>
    );
  }
  const [columns, lines, face, name] = rows.length <= 6 ? [3, 2, 190, 32] : rows.length <= 12 ? [4, 3, 124, 27] : [6, 4, 94, 22];
  const height = (CLASS_H - GAP * (lines! - 1)) / lines!;
  const width = (CLASS_W - GAP * (columns! - 1)) / columns!;
  const more = rows.length > columns! * lines!;
  return (
    <View style={{ height: CLASS_H }}>
      <ScrollView scrollEnabled={more} showsVerticalScrollIndicator={false} contentContainerStyle={[s.class, more && { paddingBottom: 40 }]}>
        {rows.map((row) => (
          <Student key={row.key} row={row} width={width} height={height} face={face!} size={name!} pop={fresh.has(row.key)} />
        ))}
      </ScrollView>
      {more && <LinearGradient colors={["rgba(255,244,252,0)", "#FFF4FC"]} style={s.fade} pointerEvents="none" />}
    </View>
  );
}

function Student({ row, width, height, face, size, pop }: { row: LobbyRow; width: number; height: number; face: number; size: number; pop: boolean }) {
  return (
    <View style={{ width, height, alignItems: "center", justifyContent: "center", gap: 6 }} accessibilityLabel={row.name} testID={pop ? "waiting-pop" : undefined}>
      <Enter key={row.joined ? "in" : "out"} still={!pop} from={{ scale: 0.4 }} duration={560} ease="spring">
        <Bubble name={row.name} joined={row.joined} size={face} />
      </Enter>
      <T w={row.joined ? 900 : 700} size={size} color={row.joined ? C.inkStrong : "#64748B"} lines={1} style={{ width, textAlign: "center", lineHeight: size * 1.35 }}>
        {row.name}
      </T>
    </View>
  );
}

// A white highlight top left fading into the name's colour, with a green dot once the student is in;
// a plain dashed circle until then. The lesson's own pages (LessonPages.tsx) show the same face with a
// rim of their own and no dot.
export function Bubble({ name, joined = true, size, rim }: { name: string; joined?: boolean; size: number; rim?: string }) {
  const hue = studentHue(name);
  const shape = { width: size, height: size, borderRadius: size / 2 };
  const letters = (
    <T size={size * 0.33} color={joined ? "#FFFFFF" : "#64748B"} style={joined && s.letters}>
      {studentInitials(name)}
    </T>
  );
  if (!joined) return <View style={[s.avatar, shape, s.away]}>{letters}</View>;
  const dot = size * 0.23;
  return (
    <LinearGradient colors={[`hsl(${hue}, 80%, 84%)`, `hsl(${hue}, 68%, 60%)`, `hsl(${(hue + 34) % 360}, 66%, 48%)`]} locations={[0, 0.42, 1]} start={{ x: 0.2, y: 0.05 }} end={{ x: 0.8, y: 1 }} style={[s.avatar, shape, s.here, rim ? { borderColor: rim } : null]}>
      {letters}
      {!rim && <View style={[s.dot, { width: dot, height: dot, borderRadius: dot / 2 }]} />}
    </LinearGradient>
  );
}

// At home nobody is late: Uncle Tommy only says to start when everyone is in.
function Ready() {
  const { t } = useI18n();
  return (
    <View style={s.bubble}>
      <View style={s.tail} />
      <T size={29} color={C.title} lines={2} style={{ lineHeight: 42, textAlign: "center", paddingHorizontal: 8 }}>
        {t("play.ready")}
      </T>
    </View>
  );
}

// "Start in 05 : 00": five minutes from when the waiting room opens, said by Uncle Tommy, with a
// pulse on each of the last ten seconds.
function Clock() {
  const { t } = useI18n();
  const endsAt = useRef(Date.now() + WAITING_SECONDS * 1000).current;
  const [left, setLeft] = useState(WAITING_SECONDS);
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const timer = setInterval(() => setLeft(waitingLeft(endsAt, Date.now())), 250);
    return () => clearInterval(timer);
  }, [endsAt]);
  const urgent = left > 0 && left <= WAITING_URGENT_SECONDS;
  useEffect(() => {
    if (!urgent || prefersReducedMotion()) return;
    pulse.setValue(1.15);
    Animated.spring(pulse, { toValue: 1, friction: 5, useNativeDriver: true }).start();
  }, [left, urgent, pulse]);
  return (
    <View style={s.bubble}>
      <View style={s.tail} />
      <T w={800} size={28} color={C.ink} lines={1} style={{ lineHeight: 40 }}>
        {t("waiting.startIn")}
      </T>
      <Animated.Text
        style={[{ fontSize: 56, lineHeight: 64, color: urgent ? "#C22B33" : C.title, fontVariant: ["tabular-nums"] }, nunito(900), { transform: [{ scale: pulse }] }]}
        numberOfLines={1}
        accessibilityLiveRegion={urgent ? "polite" : "none"}
        testID="waiting-clock"
      >
        {formatWaitingTimer(left)}
      </Animated.Text>
    </View>
  );
}

const TOP = 116;
// The class panel keeps the size it had on the old page.
const PANEL_W = 1000;
const PANEL_H = 780;
const PANEL_PAD = 10;
const HEAD_H = 76;
const LEFT_W = SHOW.width - PANEL_W - 28;
const REEL_H = Math.round((LEFT_W * 9) / 16);
const LOW = TOP + REEL_H + 20;
const LOW_H = TOP + PANEL_H - LOW;
const TICKET_W = 430;
const QR = 212;
const CLASS_W = PANEL_W - 2 * PANEL_PAD - 2 * 36;
const CLASS_H = PANEL_H - 2 * PANEL_PAD - 26 - HEAD_H - 18 - 18;
const GAP = 12;

const s = StyleSheet.create({
  head: { position: "absolute", left: SHOW.left, top: 24, height: 80, width: 1240, flexDirection: "row", alignItems: "center", gap: 28 },
  reel: { position: "absolute", left: SHOW.left, top: TOP, width: LEFT_W, height: REEL_H },
  dark: { flex: 1, borderRadius: 30, backgroundColor: "#0B1030" },
  ticket: { position: "absolute", left: SHOW.left, top: LOW, width: TICKET_W, height: LOW_H, borderRadius: 30, backgroundColor: CREAM, alignItems: "center", justifyContent: "space-between", paddingVertical: 12, paddingHorizontal: 20 },
  code: { paddingHorizontal: 18, borderRadius: 18 },
  tommy: { position: "absolute", left: SHOW.left + TICKET_W + 20, top: LOW, width: LEFT_W - TICKET_W - 20, height: LOW_H, alignItems: "center", justifyContent: "space-between" },
  bubble: { alignSelf: "stretch", height: 128, borderRadius: 30, backgroundColor: CREAM, alignItems: "center", justifyContent: "center" },
  tail: { position: "absolute", bottom: -9, alignSelf: "center", width: 26, height: 26, borderRadius: 5, backgroundColor: CREAM, transform: [{ rotate: "45deg" }] },
  panel: { position: "absolute", left: SHOW.left + LEFT_W + 28, top: TOP, width: PANEL_W, height: PANEL_H, borderRadius: 48, padding: PANEL_PAD, backgroundColor: "rgba(196,160,255,0.42)" },
  panelInner: { flex: 1, borderRadius: 38, paddingTop: 26, paddingHorizontal: 36, paddingBottom: 18, gap: 18 },
  panelHead: { height: HEAD_H, flexDirection: "row", alignItems: "center", gap: 20 },
  count: { flexDirection: "row", alignItems: "baseline", height: HEAD_H, minWidth: 148, justifyContent: "center", paddingHorizontal: 28, paddingTop: 8, borderRadius: 999 },
  class: { flexDirection: "row", flexWrap: "wrap", gap: GAP },
  avatar: { alignItems: "center", justifyContent: "center", borderWidth: 4 },
  here: { borderColor: "#2DD4BF" },
  away: { borderStyle: "dashed", borderColor: "#B6BFCC", backgroundColor: "#EEF1F6" },
  letters: { textShadowColor: "rgba(50,20,80,0.45)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 5 },
  dot: { position: "absolute", right: -2, bottom: -2, borderWidth: 3, borderColor: "#FFFFFF", backgroundColor: "#10B981" },
  fade: { position: "absolute", left: 0, right: 0, bottom: 0, height: 56 },
  foot: { position: "absolute", left: SHOW.left, top: 940, width: SHOW.width, height: 88, flexDirection: "row", alignItems: "center", gap: 28 },
  line: { maxWidth: 1080, paddingHorizontal: 34, paddingVertical: 12, borderRadius: 999, backgroundColor: CREAM },
});

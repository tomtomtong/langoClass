// The waiting room in the standard look: a cinema before the film. The big screen plays a preview of
// the lesson, the ticket beside it is the QR code and the room code, and under them Uncle Tommy counts
// down to the start while the class takes its seats: a name turns gold as its student comes in.
import { useEffect, useRef, useState } from "react";
import { Animated, ScrollView, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { WAITING_SECONDS, WAITING_URGENT_SECONDS, formatRoomCode, formatWaitingTimer, waitingLeft, type LobbyRow } from "@lango/core";
import { QrCode, useI18n } from "@lango/ui";
import { FocusPressable } from "../FocusPressable.tsx";
import { previewLabel, type LessonPreview } from "../useLessonPreview.ts";
import { Enter, prefersReducedMotion } from "./Impact.tsx";
import { LessonReel } from "./LessonReel.tsx";
import { C, PillButton, QrSheet, Stage, T, TommySprite, UtilityBar, nunito } from "./kit.tsx";
import { web } from "./css.ts";
import { Night } from "./Night.tsx";
import { CREAM, Face, GOLD, SHOW } from "./show.tsx";

export function WaitingStage({
  className,
  roomCode,
  joinUrl,
  preview,
  rows,
  joined,
  total,
  fresh,
  notice,
  status,
  statusWrong,
  onBack,
  onStart,
}: {
  className: string;
  roomCode: string;
  joinUrl: string;
  preview: LessonPreview | null;
  rows: LobbyRow[];
  joined: number;
  total: number;
  fresh: Set<string>;
  notice: string;
  status: string;
  statusWrong: boolean;
  onBack: () => void;
  onStart: () => void;
}) {
  const { t } = useI18n();
  const [qr, setQr] = useState(false);
  const shortUrl = joinUrl.replace(/^https?:\/\//, "").replace(/\?.*$/, "");
  const line = status || notice;
  const wrong = !!status && statusWrong;
  return (
    <Stage backdrop={<Night />} onBack={onBack}>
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

      <Enter style={s.ticket} from={{ x: 48 }} delay={180} duration={650} ease="expo">
        <T size={36} color={C.title} lines={1} style={{ lineHeight: 46 }}>
          {t("waiting.scanToJoin")}
        </T>
        <View style={{ height: QR, justifyContent: "center" }}>{!!joinUrl && <QrCode value={joinUrl} size={QR} label={joinUrl} />}</View>
        <FocusPressable onPress={() => setQr(true)} accessibilityRole="button" accessibilityLabel={`${t("waiting.roomCode")} ${formatRoomCode(roomCode)}. ${t("waiting.qrHint")}`} testID="room-code" style={s.code}>
          <T size={88} color={C.primaryDeep} lines={1} style={{ letterSpacing: 6, lineHeight: 96 }}>
            {formatRoomCode(roomCode)}
          </T>
        </FocusPressable>
        <T w={800} size={25} color={C.ink} lines={2} style={[{ lineHeight: 33, textAlign: "center" }, web({ textWrap: "balance" })]}>
          {t("host.scanOrType", { url: shortUrl })}
        </T>
      </Enter>

      <Enter style={s.tommy} from={{ y: 60 }} delay={260} duration={650} ease="back" pointerEvents="none">
        <TommySprite width={122} />
        <Clock />
      </Enter>

      <Enter style={s.seats} from={{ y: 40 }} delay={320} duration={620} ease="expo">
        <View style={s.count}>
          <View style={{ flexDirection: "row", alignItems: "baseline" }}>
            <T size={84} color={GOLD} style={{ lineHeight: 92, fontVariant: ["tabular-nums"] }} testID="waiting-count">
              {joined}
            </T>
            {rows.length > 0 && (
              <T size={40} color="rgba(255,255,255,0.86)">
                {" "}/ {total}
              </T>
            )}
          </View>
          <T w={800} size={28} color="#FFFFFF" lines={2} style={{ lineHeight: 36 }}>
            {t("waiting.studentsTitle")}
          </T>
        </View>
        <Class rows={rows} fresh={fresh} />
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
        <PillButton label={t("common.start")} onPress={onStart} tone="gold" height={84} size={36} width={280} preferred testID="start" />
      </View>
      <UtilityBar />
      <QrSheet open={qr} roomCode={roomCode} onClose={() => setQr(false)} />
    </Stage>
  );
}

// The class in its seats, whoever is in first (lobbyRows). The names are as big as the number of them lets them.
function Class({ rows, fresh }: { rows: LobbyRow[]; fresh: Set<string> }) {
  const { t } = useI18n();
  if (!rows.length) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <T w={800} size={32} color="#FFFFFF" style={{ lineHeight: 44 }}>
          {t("waiting.forStudents")}
        </T>
      </View>
    );
  }
  const [columns, lines] = rows.length <= 6 ? [3, 2] : rows.length <= 12 ? [4, 3] : rows.length <= 20 ? [5, 4] : [6, 4];
  const height = (SEATS_H - GAP * (lines! - 1)) / lines!;
  const width = (CLASS_W - GAP * (columns! - 1)) / columns!;
  const more = rows.length > columns! * lines!;
  return (
    <View style={{ width: CLASS_W, height: SEATS_H }}>
      <ScrollView scrollEnabled={more} showsVerticalScrollIndicator={false} contentContainerStyle={[s.class, more && { paddingBottom: height / 2 }]}>
        {rows.map((row) => (
          <Seat key={row.key} row={row} width={width} height={height} pop={fresh.has(row.key)} />
        ))}
      </ScrollView>
      {more && <LinearGradient colors={["rgba(24,24,66,0)", "#1B1C48"]} style={s.fade} pointerEvents="none" />}
    </View>
  );
}

function Seat({ row, width, height, pop }: { row: LobbyRow; width: number; height: number; pop: boolean }) {
  const size = Math.max(20, Math.min(32, height * 0.46));
  // In the smallest seats the name needs the whole seat.
  const face = width >= 180 ? height - 16 : 0;
  return (
    <View style={[s.seat, { width, height, borderRadius: height * 0.36 }]} accessibilityLabel={row.name} testID={pop ? "waiting-pop" : undefined}>
      {row.joined && <Enter still={!pop} from={{ scale: 0.4 }} duration={520} ease="spring" style={[s.taken, { borderRadius: height * 0.36 }]} />}
      {face > 0 && <Face name={row.name} size={face} color={row.joined ? C.primaryDeep : "rgba(255,255,255,0.16)"} />}
      <T w={row.joined ? 900 : 800} size={size} color={row.joined ? "#2A1F5C" : "rgba(255,255,255,0.78)"} lines={1} style={{ flex: 1, lineHeight: size * 1.35, textAlign: face ? "left" : "center" }}>
        {row.name}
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
      <T w={800} size={30} color={C.ink} lines={1} style={{ lineHeight: 40 }}>
        {t("waiting.startIn")}
      </T>
      <Animated.Text
        style={[{ fontSize: 68, lineHeight: 78, color: urgent ? "#C22B33" : C.title, fontVariant: ["tabular-nums"] }, nunito(900), { transform: [{ scale: pulse }] }]}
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
const REEL_W = 1024;
const REEL_H = 576;
const QR = 306;
const BAND = TOP + REEL_H + 26;
const SEATS_H = 200;
const SEATS_LEFT = 560;
const COUNT_W = 236;
const CLASS_W = SHOW.left + SHOW.width - SEATS_LEFT - COUNT_W;
const GAP = 10;

const s = StyleSheet.create({
  head: { position: "absolute", left: SHOW.left, top: 24, height: 80, width: 1240, flexDirection: "row", alignItems: "center", gap: 28 },
  reel: { position: "absolute", left: SHOW.left, top: TOP, width: REEL_W, height: REEL_H },
  dark: { flex: 1, borderRadius: 30, backgroundColor: "#0B1030" },
  ticket: { position: "absolute", left: SHOW.left + REEL_W + 32, top: TOP, width: SHOW.width - REEL_W - 32, height: REEL_H, borderRadius: 30, backgroundColor: CREAM, alignItems: "center", justifyContent: "space-between", paddingVertical: 18, paddingHorizontal: 28 },
  code: { paddingHorizontal: 22, borderRadius: 20 },
  tommy: { position: "absolute", left: SHOW.left, top: BAND - 6, width: SEATS_LEFT - SHOW.left - 28, height: 208, flexDirection: "row", alignItems: "center", gap: 26 },
  bubble: { flex: 1, height: 146, borderRadius: 30, backgroundColor: CREAM, alignItems: "center", justifyContent: "center" },
  tail: { position: "absolute", left: -10, top: 58, width: 28, height: 28, borderRadius: 5, backgroundColor: CREAM, transform: [{ rotate: "45deg" }] },
  seats: { position: "absolute", left: SEATS_LEFT, top: BAND, height: SEATS_H, width: COUNT_W + CLASS_W, flexDirection: "row", alignItems: "center" },
  count: { width: COUNT_W, paddingRight: 20 },
  class: { flexDirection: "row", flexWrap: "wrap", gap: GAP },
  seat: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 8, backgroundColor: "rgba(255,255,255,0.1)" },
  taken: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: GOLD },
  fade: { position: "absolute", left: 0, right: 0, bottom: 0, height: 56 },
  foot: { position: "absolute", left: SHOW.left, top: 940, width: SHOW.width, height: 88, flexDirection: "row", alignItems: "center", gap: 28 },
  line: { maxWidth: 1080, paddingHorizontal: 34, paddingVertical: 12, borderRadius: 999, backgroundColor: CREAM },
});

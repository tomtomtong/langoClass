// The waiting room in the old host's look (public/host.html #screen-waiting): the room code and
// QR code in a small card, Uncle Tommy saying the "Start In" countdown in a speech bubble, and the class as round
// avatars that light up as each student joins.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Platform, ScrollView, StyleSheet, View } from "react-native";
import { FocusPressable } from "../FocusPressable.tsx";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { WAITING_SECONDS, WAITING_URGENT_SECONDS, formatRoomCode, formatWaitingTimer, waitingLeft, type LobbyRow } from "@lango/core";
import { QrCode, useI18n } from "@lango/ui";
import { Enter } from "./Impact.tsx";
import { Lottie } from "./Lottie.tsx";
import { useHostSession } from "../HostSession.tsx";
import { web } from "./css.ts";
import { C, CornerTitle, Dock, PillButton, QrSheet, Stage, T, TommySprite, Toast, UtilityBar, nunito } from "./kit.tsx";

export function WaitingStage({
  className,
  roomCode,
  joinUrl,
  rows,
  joined,
  total,
  fresh,
  notice,
  status,
  statusWrong,
  onBack,
  onStart,
  onAutoclass,
}: {
  className: string;
  roomCode: string;
  joinUrl: string;
  rows: LobbyRow[];
  joined: number;
  total: number;
  fresh: Set<string>;
  notice: string;
  status: string;
  statusWrong: boolean;
  onBack: () => void;
  onStart: () => void;
  // Autoclass lessons are courses now (Courses tab, course picker); this button is gone.
  onAutoclass?: () => void;
}) {
  const { t } = useI18n();
  const [qr, setQr] = useState(false);
  return (
    <Stage background="classroomBlur" onBack={onBack}>
      <CornerTitle>{t("waiting.title")}</CornerTitle>

      <Enter style={s.codeCard} from={{ y: 22 }} delay={60} duration={550} ease="expo">
        <View style={s.codeMain}>
          <T w={800} size={13} color={C.primary} style={{ letterSpacing: 2 }}>
            {t("waiting.roomCode").toUpperCase()}
          </T>
          <FocusPressable onPress={() => setQr(true)} accessibilityRole="button" accessibilityLabel={t("waiting.qrHint")} testID="room-code">
            <LinearGradient colors={["#FFF7ED", "#FFEDD5"]} style={s.codeDigits}>
              <T size={42} color="#EA580C" lines={1} style={{ letterSpacing: 4 }}>
                {formatRoomCode(roomCode)}
              </T>
            </LinearGradient>
          </FocusPressable>
          <T w={800} size={13} color="#C2410C">
            {t("waiting.qrHint")}
          </T>
        </View>
        <View style={s.qrWrap}>
          <View style={s.qr}>{!!joinUrl && <QrCode value={joinUrl} size={184} label={joinUrl} />}</View>
          <T w={800} size={14} color="#9A3412" style={{ letterSpacing: 1.1 }}>
            {t("waiting.scanToJoin").toUpperCase()}
          </T>
        </View>
      </Enter>

      {/* Uncle Tommy steps in beside the countdown he is hosting (lango-gsap.js playWaitingEnter). */}
      <Enter style={s.tommy} from={{ x: -56, y: 28, rotate: -4 }} delay={220} duration={800} ease="expo" pointerEvents="none">
        <TommySprite width={270} />
      </Enter>
      <Clock />

      <Enter style={s.panel} from={{ x: 48 }} delay={200} duration={700} ease="expo">
        <LinearGradient colors={["rgba(255,252,255,0.96)", "rgba(255,244,252,0.92)"]} style={s.panelInner}>
          <View style={s.panelHeader}>
            <View style={{ flex: 1, gap: 10 }}>
              <T size={42} color={C.magenta} style={{ lineHeight: 44 }}>
                {t("waiting.studentsTitle")}
              </T>
              <T w={700} size={20} color="#7A3A72" style={{ lineHeight: 28 }}>
                {t("waiting.studentsSubtitle")}
              </T>
            </View>
            <View style={{ alignItems: "flex-end", gap: 4 }}>
              <LinearGradient colors={["#FC7DBA", "#947AF7"]} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={s.count}>
                <T size={44} color="#FFFFFF" testID="waiting-count">
                  {joined}
                </T>
                <T w={800} size={26} color="rgba(255,255,255,0.88)">
                  {" "}/ {total}
                </T>
              </LinearGradient>
              <T w={800} size={12} color="#9D4B92" style={{ letterSpacing: 1.7 }}>
                {t("waiting.registeredCountLabel").toUpperCase()}
              </T>
            </View>
          </View>
          <ScrollView contentContainerStyle={s.students}>
            {rows.map((row, index) => (
              <Student key={row.key} row={row} index={index} pop={fresh.has(row.key)} />
            ))}
          </ScrollView>
        </LinearGradient>
      </Enter>

      <Toast text={notice || status} tone={statusWrong ? "wrong" : "info"} />
      <UtilityBar className={className} />
      <Dock>
        <PillButton label={t("common.back")} onPress={onBack} tone="ghost" back testID="back" />
        {onAutoclass && <PillButton label={t("host.autoclass")} onPress={onAutoclass} tone="ghost" testID="autoclass" />}
        <PillButton label={t("common.start")} onPress={onStart} width={220} preferred testID="start" />
      </Dock>
      <QrSheet open={qr} roomCode={roomCode} onClose={() => setQr(false)} />
    </Stage>
  );
}

// Each student's bubble colour comes from their name, like the old page (public/host.js
// waitingAvatarHue), so a child keeps the same colour on every screen and visit.
function avatarHue(name: string): number {
  let hash = 0;
  for (const character of name) hash = (hash * 31 + (character.codePointAt(0) || 0)) % 360;
  return hash;
}

// The old bubble (style.css #app.lango-host .waiting-student-avatar): a white highlight top left
// fading into the name's colour, a little darker and turned at the edge.
function Bubble({ name, joined, children }: { name: string; joined: boolean; children: ReactNode }) {
  const hue = avatarHue(name);
  const light = `hsl(${hue}, 72%, 72%)`;
  const deep = `hsl(${(hue + 34) % 360}, 68%, 54%)`;
  const look = [s.avatar, joined ? s.avatarHere : s.avatarAway, web({ boxShadow: joined ? HERE_SHADOW : AWAY_SHADOW, filter: joined ? undefined : "saturate(0.55) brightness(1.05)" })];
  if (Platform.OS === "web") {
    return <View style={[look, web({ backgroundImage: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.82), ${light} 42%, ${deep})` })]}>{children}</View>;
  }
  return (
    <LinearGradient colors={["#FFFFFF", light, deep]} locations={[0, 0.42, 1]} start={{ x: 0.3, y: 0.2 }} end={{ x: 0.8, y: 1 }} style={look}>
      {children}
    </LinearGradient>
  );
}
const HERE_SHADOW = "0 0 0 4px rgba(45,212,191,0.22), inset 0 -6px 10px rgba(15,23,42,0.1), inset 0 4px 8px rgba(255,255,255,0.4), 0 10px 16px rgba(15,118,110,0.14)";
const AWAY_SHADOW = "inset 0 -6px 10px rgba(15,23,42,0.12), inset 0 4px 8px rgba(255,255,255,0.35), 0 8px 14px rgba(116,60,155,0.12)";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (/[㐀-鿿]/.test(parts[0])) return parts.join("").slice(-2);
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2)).toUpperCase();
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

function Student({ row, index, pop }: { row: LobbyRow; index: number; pop: boolean }) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!pop || !row.joined || reduced) return;
    scale.setValue(0.4);
    Animated.spring(scale, { toValue: 1, friction: 4, tension: 140, useNativeDriver: true }).start();
  }, [pop, row.joined, reduced, scale]);
  return (
    <Animated.View style={[s.student, !row.joined && { opacity: 0.42 }, { transform: [{ scale }] }]} accessibilityLabel={row.name} testID={pop ? "waiting-pop" : undefined}>
      <LinearGradient colors={row.joined ? ["rgba(255,255,255,0.95)", "rgba(255,240,250,0.8)"] : ["rgba(248,250,252,0.72)", "rgba(241,245,249,0.35)"]} style={s.studentShell}>
        <Bubble name={row.name} joined={row.joined}>
          <LinearGradient colors={["rgba(255,255,255,0.85)", "rgba(255,255,255,0)"]} style={s.shine} pointerEvents="none" />
          <T size={35.84} color="#FFFFFF" style={{ textShadowColor: "rgba(50,20,80,0.28)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 5 }}>
            {initials(row.name)}
          </T>
          <LinearGradient colors={row.joined ? ["#34D399", "#10B981"] : ["#CBD5E1", "#CBD5E1"]} style={[s.presence, web({ boxShadow: row.joined ? "0 0 0 3px rgba(16,185,129,0.18), 0 2px 6px rgba(15,23,42,0.16)" : "0 2px 6px rgba(15,23,42,0.16)" })]} />
        </Bubble>
        <T w={700} size={22} color={row.joined ? C.inkStrong : "#64748B"} lines={2} style={{ textAlign: "center", lineHeight: 26, width: 110 }}>
          {row.name}
        </T>
      </LinearGradient>
    </Animated.View>
  );
}

// "Start In 05 : 00": five minutes from when the waiting room opens, said by Uncle Tommy in a speech
// bubble beside him (so it never covers him), with a pulse on each of the last ten seconds.
function Clock() {
  const { t } = useI18n();
  const { origin } = useHostSession();
  const reduced = useReducedMotion();
  const endsAt = useRef(Date.now() + WAITING_SECONDS * 1000).current;
  const [left, setLeft] = useState(WAITING_SECONDS);
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const timer = setInterval(() => setLeft(waitingLeft(endsAt, Date.now())), 250);
    return () => clearInterval(timer);
  }, [endsAt]);
  const urgent = left > 0 && left <= WAITING_URGENT_SECONDS;
  useEffect(() => {
    if (!urgent || reduced) return;
    pulse.setValue(1.15);
    Animated.spring(pulse, { toValue: 1, friction: 5, useNativeDriver: true }).start();
  }, [left, urgent, reduced, pulse]);
  const edge = urgent ? "#EA580C" : "#FECA57";
  return (
    <>
      <Enter style={s.bubble} from={{ x: -30, scale: 0.86 }} delay={420} duration={600} ease="back">
        <View style={[s.bubbleFace, { borderColor: edge }, web({ boxShadow: "0 18px 40px rgba(193,112,18,0.22)" })]}>
          <T w={800} size={40} color={C.magenta} style={{ letterSpacing: 0.8 }}>
            {t("waiting.startIn")}
          </T>
          <Animated.Text
            style={[{ fontSize: 104, lineHeight: 120, color: urgent ? "#EA580C" : C.orange, letterSpacing: 2 }, nunito(900), { transform: [{ scale: pulse }] }]}
            accessibilityLiveRegion={urgent ? "polite" : "none"}
            testID="waiting-clock"
          >
            {formatWaitingTimer(left)}
          </Animated.Text>
        </View>
        {/* The tail points down at Tommy; its white covers the bubble's edge where they join. */}
        <Svg width={70} height={90} viewBox="0 0 70 90" style={s.tail} pointerEvents="none">
          <Path d="M64 8 L0 82 L64 50 Z" fill="#FFFFFF" />
          <Path d="M58 14 L0 82 L58 52" fill="none" stroke={edge} strokeWidth={5} strokeLinejoin="round" />
        </Svg>
      </Enter>
      {/* The ticking watch on the bubble's corner (host.js initWaitingClockLottie). */}
      <Lottie path="/assets/lottie/clock.json" origin={origin} style={s.watch} />
    </>
  );
}

const s = StyleSheet.create({
  codeCard: {
    position: "absolute",
    left: 36,
    top: 118,
    width: 513,
    height: 253,
    flexDirection: "row",
    alignItems: "center",
    gap: 38,
    paddingHorizontal: 22,
    backgroundColor: C.surface,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: C.primary,
    shadowColor: "#344356",
    shadowOpacity: 0.14,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  codeMain: { width: 231, alignItems: "center", gap: 6 },
  codeDigits: { width: 231, height: 51, borderRadius: 14, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "rgba(234,88,12,0.18)" },
  qrWrap: { alignItems: "center", gap: 6 },
  qr: { width: 196, height: 196, borderRadius: 12, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  tommy: { position: "absolute", left: 35, top: 530 },
  // Up and to the right of Tommy's head, clear of him and of the students' panel.
  bubble: { position: "absolute", left: 330, top: 420, width: 520, height: 250 },
  bubbleFace: { flex: 1, borderRadius: 56, borderWidth: 5, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", shadowColor: "#C17012", shadowOpacity: 0.22, shadowRadius: 40, shadowOffset: { width: 0, height: 18 }, elevation: 6 },
  tail: { position: "absolute", left: -60, top: 150 },
  watch: { position: "absolute", left: 760, top: 360, width: 130, height: 130 },
  panel: { position: "absolute", left: 890, top: 118, width: 1000, height: 780, borderRadius: 56, padding: 10, backgroundColor: "rgba(162,89,255,0.28)" },
  panelInner: { flex: 1, borderRadius: 46, paddingTop: 39, paddingHorizontal: 40, paddingBottom: 24 },
  panelHeader: { flexDirection: "row", alignItems: "flex-start", gap: 20, marginBottom: 31 },
  count: { flexDirection: "row", alignItems: "baseline", height: 72, minWidth: 148, justifyContent: "center", paddingHorizontal: 26, borderRadius: 999, paddingTop: 6, borderWidth: 3, borderColor: "rgba(255,255,255,0.45)" },
  students: { flexDirection: "row", flexWrap: "wrap", gap: 27, paddingBottom: 20 },
  student: { width: 126 },
  studentShell: { borderRadius: 28, paddingTop: 10, paddingHorizontal: 8, alignItems: "center", gap: 10, height: 197 },
  avatar: { width: 110, height: 110, borderRadius: 55, alignItems: "center", justifyContent: "center", borderWidth: 4 },
  avatarHere: { borderColor: "#2DD4BF" },
  avatarAway: { borderStyle: "dashed", borderColor: "rgba(148,163,184,0.45)", opacity: 0.88 },
  shine: { position: "absolute", left: "14%", top: "12%", width: "42%", height: "28%", borderRadius: 999 },
  presence: { position: "absolute", right: 0, bottom: 0, width: 25, height: 25, borderRadius: 13, borderWidth: 3, borderColor: "#FFFFFF" },
});

// The waiting room (public/host.js showWaitingRoom): a big QR code and room
// code for the students, who has joined (each name pops in as the student
// arrives), a five-minute "start in" clock, and background music from the
// moment the room opens. Start goes on to the course.
import { useEffect, useRef, useState } from "react";
import { Redirect } from "expo-router";
import { nav } from "../src/stage/Transition.tsx";
import { AccessibilityInfo, Animated, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useKeepAwake } from "../src/useKeepAwake.ts";
import { WAITING_SECONDS, WAITING_URGENT_SECONDS, formatRoomCode, formatWaitingTimer, lobbyRows, newlyJoined, waitingLeft, type LobbyRow } from "@lango/core";
import { QrCode, useI18n, type Tokens } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { useJoinUrl } from "../src/useJoinUrl.ts";
import { Image } from "expo-image";
import { Body, Button, Card, Confirm, Heading, Screen, useScene, useStyles } from "../src/kit.tsx";

const TOMMY = require("../assets/tommy/tommy-happy.webp");
import { playEffect, setSound, useSound } from "../src/sound.ts";
import { WaitingStage } from "../src/stage/WaitingStage.tsx";

export default function Waiting() {
  useKeepAwake();
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const { width, height } = useWindowDimensions();
  const { api, origin, user, room, classItem, course, endRoom, prefs } = useHostSession();
  const joinUrl = useJoinUrl(api, origin, room.roomId);
  const [confirmEnd, setConfirmEnd] = useState(false);
  // The app-wide music (src/sound.ts); its switch is the Sound menu's music switch.
  const sound = useSound();
  const music = { muted: !sound.bgmOn, toggleMusic: () => setSound({ bgmOn: !sound.bgmOn }) };
  const lobby = lobbyRows(classItem?.studentList || [], room.participants);
  const { fresh, notice } = useJoins(lobby.rows);
  const tommyScene = useScene("classroom");
  if (!user) return <Redirect href="/" />;
  if (!room.roomId) return <Redirect href="/classes" />;

  const wide = width >= 900;
  // The room code must stay on screen under the QR code on an iPad in landscape.
  const qrSize = Math.max(200, Math.min(wide ? 360 : 300, width - 96, height - 580));
  const shortUrl = joinUrl.replace(/^https?:\/\//, "").replace(/\?.*$/, "");

  const end = async () => {
    setConfirmEnd(false);
    await endRoom();
    nav.replace("/classes");
  };

  const noticeText = notice ? (notice.length === 1 ? t("waiting.joinedOne", { name: notice[0] }) : t("waiting.joinedMore", { name: notice[0], n: notice.length - 1 })) : "";
  // Start rings and Uncle Tommy says "Let's go" (host.js startSession sounds).
  const start = () => {
    playEffect("startSession");
    playEffect(Math.random() < 0.5 ? "letsGo1" : "letsGo2");
    nav.replace(course ? "/sections" : "/courses");
  };

  // The standard look is the old web host's; the elderly look keeps the plain screen.
  if (!prefs.elderly) {
    return (
      <>
        <WaitingStage
          className={classItem?.name || ""}
          roomCode={room.roomId}
          joinUrl={joinUrl}
          rows={lobby.rows}
          joined={lobby.rosterTotal ? lobby.rosterJoined : lobby.online}
          total={lobby.rosterTotal || lobby.online}
          fresh={fresh}
          notice={noticeText}
          status={room.error || (room.connected ? "" : t("join.reconnecting"))}
          statusWrong={!!room.error || !room.connected}
          onBack={() => setConfirmEnd(true)}
          onStart={start}
          onAutoclass={() => nav.push("/autoclass")}
        />
        <Confirm
          open={confirmEnd}
          title={t("host.endTitle")}
          body={t("host.endBody")}
          confirmLabel={t("host.endConfirm")}
          cancelLabel={t("host.stay")}
          onConfirm={end}
          onCancel={() => setConfirmEnd(false)}
        />
      </>
    );
  }

  return (
    <Screen
      kicker={classItem?.name ? t("course.classDash", { name: classItem.name }) : undefined}
      title={t("waiting.title")}
      onBack={() => setConfirmEnd(true)}
      wide
      scene="classroom"
      footer={
        <View style={s.footerRow}>
          <Body tone={room.connected ? "muted" : "wrong"} live>
            {room.error || (room.connected ? t("waiting.studentsSubtitle") : t("join.reconnecting"))}
          </Body>
          <View style={{ minWidth: 160 }}>
            <Button label={music.muted ? t("host.autoclassMusicOff") : t("host.autoclassMusic")} onPress={music.toggleMusic} quiet testID="waiting-music" />
          </View>
          <View style={{ minWidth: 200 }}>
            <Button label={t("host.autoclass")} onPress={() => nav.push("/autoclass")} quiet testID="autoclass" />
          </View>
          <View style={{ minWidth: 220 }}>
            <Button label={`${t("common.start")} ›`} onPress={start} preferred testID="start" />
          </View>
        </View>
      }
    >
      <View style={[s.split, wide && s.splitWide]}>
        <Card>
          <View style={s.join}>
            <Text style={s.label}>{t("waiting.scanToJoin")}</Text>
            {!!joinUrl && <QrCode value={joinUrl} size={qrSize} label={joinUrl} />}
            <Text style={s.label}>{t("waiting.roomCode")}</Text>
            <Text style={s.code} selectable testID="room-code">
              {formatRoomCode(room.roomId)}
            </Text>
            <Body tone="muted">{t("host.scanOrType", { url: shortUrl })}</Body>
          </View>
        </Card>
        <View style={{ flex: 1, gap: tokens.space.md }}>
          <View style={s.clockRow}>
            <View style={{ flex: 1 }}>
              <WaitingClock />
            </View>
            {/* Uncle Tommy waits with the class, as in the old host's waiting room (not in the plain elderly look). */}
            {wide && tommyScene && <Image source={TOMMY} style={s.tommy} contentFit="contain" autoplay accessible={false} testID="tommy" />}
          </View>
          <Card>
            <Heading>{t("waiting.studentsTitle")}</Heading>
            <Body live>
              {lobby.rosterTotal
                ? t("host.joined", { joined: lobby.rosterJoined, total: lobby.rosterTotal }) +
                  (lobby.guests ? ` · ${t(lobby.guests === 1 ? "waiting.guestsOnline" : "waiting.guestsOnlinePlural", { n: lobby.guests })}` : "")
                : lobby.online
                  ? `${t("waiting.onlinePrefix")} ${lobby.online}`
                  : t("waiting.forStudents")}
            </Body>
            {!!notice && (
              <Text style={s.notice} accessibilityLiveRegion="polite" testID="waiting-joined">
                {notice.length === 1 ? t("waiting.joinedOne", { name: notice[0] }) : t("waiting.joinedMore", { name: notice[0], n: notice.length - 1 })}
              </Text>
            )}
            <View style={s.names}>
              {lobby.rows.map((row) => (
                <NameChip key={row.key} row={row} pop={fresh.has(row.key)} />
              ))}
            </View>
          </Card>
        </View>
      </View>
      <Confirm
        open={confirmEnd}
        title={t("host.endTitle")}
        body={t("host.endBody")}
        confirmLabel={t("host.endConfirm")}
        cancelLabel={t("host.stay")}
        onConfirm={end}
        onCancel={() => setConfirmEnd(false)}
      />
    </Screen>
  );
}

// Who has just joined: their names pop in, and a line says so for a few seconds.
function useJoins(rows: LobbyRow[]) {
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string[] | null>(null);
  const joinedKey = rows.filter((r) => r.joined).map((r) => r.key).join("|");
  useEffect(() => {
    const next = newlyJoined(rows, seen.current);
    seen.current = next.seen;
    if (!next.keys.length) return;
    setFresh(new Set(next.keys));
    setNotice(next.keys.map((k) => rows.find((r) => r.key === k)?.name || ""));
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joinedKey]);
  return { fresh, notice };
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

// A student's name: joined ones are filled in; one who has just joined pops in.
function NameChip({ row, pop }: { row: LobbyRow; pop: boolean }) {
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!pop || !row.joined || reduced) return;
    scale.setValue(0.4);
    Animated.spring(scale, { toValue: 1, friction: 4, tension: 140, useNativeDriver: true }).start();
  }, [pop, row.joined, reduced, scale]);
  return (
    <Animated.View style={[s.name, row.joined ? s.nameJoined : s.nameAway, { transform: [{ scale }] }]} accessibilityLabel={row.name} testID={pop ? "waiting-pop" : undefined}>
      <Text style={[s.nameText, row.joined && s.nameTextJoined]} numberOfLines={1}>
        {row.joined ? "● " : ""}
        {row.name}
      </Text>
    </Animated.View>
  );
}

// "Start in 05 : 00": five minutes from when the waiting room opens, a ring running down, and a
// pulse on each of the last ten seconds.
function WaitingClock() {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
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
  const size = 96;
  const stroke = 9;
  const r = (size - stroke) / 2;
  const round = 2 * Math.PI * r;
  return (
    <Card>
      <View style={s.clock}>
        <Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={tokens.color.line} strokeWidth={stroke} fill="none" />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={tokens.color.primary}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${round} ${round}`}
            strokeDashoffset={round * (1 - left / WAITING_SECONDS)}
          />
        </Svg>
        <View style={{ gap: 2 }}>
          <Text style={s.label}>{t("waiting.startIn")}</Text>
          <Animated.Text style={[s.clockValue, urgent && { color: tokens.color.primary }, { transform: [{ scale: pulse }] }]} accessibilityLiveRegion={urgent ? "polite" : "none"} testID="waiting-clock">
            {formatWaitingTimer(left)}
          </Animated.Text>
        </View>
      </View>
    </Card>
  );
}

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    split: { gap: t.space.md },
    splitWide: { flexDirection: "row", alignItems: "flex-start" },
    join: { alignItems: "center", gap: t.space.md },
    label: { fontSize: t.font.body, fontWeight: "800", color: t.color.muted, textTransform: "uppercase" },
    code: { fontSize: t.font.display * 1.2, fontWeight: "900", color: t.color.ink, letterSpacing: 4 },
    clockRow: { flexDirection: "row", alignItems: "flex-end", gap: t.space.sm },
    tommy: { height: 150, aspectRatio: 504 / 540 },
    names: { flexDirection: "row", flexWrap: "wrap", gap: t.space.sm },
    name: { borderRadius: 999, paddingHorizontal: t.space.md, paddingVertical: t.space.sm, borderWidth: 2, maxWidth: 260 },
    nameJoined: { backgroundColor: t.color.correct, borderColor: t.color.correct },
    nameAway: { backgroundColor: t.color.surface, borderColor: t.color.line, borderStyle: "dashed" },
    nameText: { fontSize: t.font.body, fontWeight: "700", color: t.color.muted },
    nameTextJoined: { color: "#FFFFFF" },
    notice: { fontSize: t.font.body, fontWeight: "800", color: t.color.primary },
    clock: { flexDirection: "row", alignItems: "center", gap: t.space.lg },
    clockValue: { fontSize: t.font.display, fontWeight: "900", color: t.color.ink, fontVariant: ["tabular-nums"] },
    footerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: t.space.md, flexWrap: "wrap", maxWidth: 1400, width: "100%", alignSelf: "center" },
  });
}

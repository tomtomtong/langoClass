// The waiting room (public/host.js showWaitingRoom): a big QR code and room
// code for the students, who has joined (each name pops in as the student
// arrives), a five-minute "start in" clock, and background music from the
// moment the room opens. Start goes on to the course.
// The family host has the same room at /play/waiting: no class list and no clock, and Start plays the lesson.
import { useEffect, useRef, useState } from "react";
import { Redirect } from "expo-router";
import { nav } from "../src/stage/Transition.tsx";
import { AccessibilityInfo, Animated, View, useWindowDimensions } from "react-native";
import { useKeepAwake } from "../src/useKeepAwake.ts";
import { Autoclass, WAITING_SECONDS, WAITING_URGENT_SECONDS, autoclassHref, formatRoomCode, formatWaitingTimer, lobbyRows, newlyJoined, waitingLeft, type LobbyRow } from "@lango/core";
import { QrCode, useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { FAMILY } from "../src/family.ts";
import { useJoinUrl } from "../src/useJoinUrl.ts";
import { Bar, Foot, Name, Names, Ring, RoomTag } from "../src/elderlyRoom.tsx";
import { Confirm } from "../src/kit.tsx";
import { T } from "../src/stage/kit.tsx";
import { Big, E, ElderlyPage, H, P, Panel } from "../src/tabs/elderly.tsx";
import { playEffect, setSound, useSound } from "../src/sound.ts";
import { LessonReel } from "../src/stage/LessonReel.tsx";
import { AdultLook } from "../src/AdultLesson.tsx";
import { WaitingStage } from "../src/stage/WaitingStage.tsx";
import { coolLesson, warmLesson } from "../src/lessonWarm.ts";
import { OpeningArt } from "../src/LessonOpening.tsx";
import { previewLabel, useLessonPreview } from "../src/useLessonPreview.ts";

// As in autoclass.tsx: a dev build can take its lessons from another site.
const LESSON_ORIGIN = process.env.EXPO_PUBLIC_LANGO_LESSON_ORIGIN || "";

export default function Waiting() {
  useKeepAwake();
  const { t } = useI18n();
  const { width, height } = useWindowDimensions();
  const { api, origin, user, room, classItem, course, endRoom, prefs, phoneLook, lessonFrom } = useHostSession();
  const preview = useLessonPreview();
  const adult = Autoclass.isAdultLesson(course?.lessonId);
  const joinUrl = useJoinUrl(api, origin, room.roomId, phoneLook.uiLocale, phoneLook.theme);
  const [confirmEnd, setConfirmEnd] = useState(false);
  // The lesson chosen for this room is got ready while the class scans in, so Start need not wait for it.
  const lessonId = course?.lessonId || "";
  useEffect(() => {
    if (!lessonId || !room.roomId) return;
    warmLesson({ origin: LESSON_ORIGIN || origin, lessonId, teacher: LESSON_ORIGIN && LESSON_ORIGIN !== origin ? null : user, from: lessonFrom, results: FAMILY ? "recorded" : "all" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId, room.roomId, origin]);
  // The app-wide music (src/sound.ts); its switch is the Sound menu's music switch.
  const sound = useSound();
  const music = { muted: !sound.bgmOn, toggleMusic: () => setSound({ bgmOn: !sound.bgmOn }) };
  const lobby = lobbyRows(classItem?.studentList || [], room.participants);
  const { fresh, notice } = useJoins(lobby.rows);
  if (!user && !FAMILY) return <Redirect href="/" />;
  if (!room.roomId || (FAMILY && !course)) return <Redirect href={FAMILY ? "/play" : "/classes"} />;
  const name = (FAMILY ? course?.name : classItem?.name) || "";

  const wide = width >= 900;
  const roomy = width >= 1200;
  // The room code must stay on screen under the QR code on an iPad in landscape, and on a phone.
  // On a wide but short screen its heading goes (the line under the code says the same), so all of it fits.
  const headed = !wide || height >= 740;
  const qrSize = width < 600 ? 170 : Math.max(200, Math.min(wide ? 460 : 300, width - 110, height - (!wide ? 510 : headed ? 540 : 486)));
  const shortUrl = joinUrl.replace(/^https?:\/\//, "").replace(/\?.*$/, "");

  const end = async () => {
    setConfirmEnd(false);
    coolLesson();
    await endRoom();
    nav.replace(FAMILY ? "/play" : "/home");
  };

  const noticeText = notice ? (notice.length === 1 ? t("waiting.joinedOne", { name: notice[0] }) : t("waiting.joinedMore", { name: notice[0], n: notice.length - 1 })) : "";
  // Start rings and Uncle Tommy says "Let's go" (host.js startSession sounds).
  const start = () => {
    playEffect("startSession");
    // An adult lesson opens in its own voices, without the cartoon's cheer.
    if (!adult) playEffect(Math.random() < 0.5 ? "letsGo1" : "letsGo2");
    // An autoclass lesson is a course with no units: Start plays it.
    nav.replace((FAMILY ? "/play/lesson" : course?.lessonId ? autoclassHref(course) : course ? "/sections" : "/courses") as any);
  };

  const confirm = (
    <Confirm
      open={confirmEnd}
      title={t("host.endTitle")}
      body={t("host.endBody")}
      confirmLabel={t("host.endConfirm")}
      cancelLabel={t("host.stay")}
      onConfirm={end}
      onCancel={() => setConfirmEnd(false)}
    />
  );

  // The standard look is src/stage/WaitingStage.tsx; the elderly look is src/tabs/elderly.tsx's.
  if (!prefs.elderly) {
    return (
      <>
        <AdultLook on={adult}>
        <WaitingStage
          className={name}
          roomCode={room.roomId}
          joinUrl={joinUrl}
          preview={preview}
          adult={adult}
          rows={lobby.rows}
          joined={lobby.rosterTotal ? lobby.rosterJoined : lobby.online}
          total={lobby.rosterTotal || lobby.online}
          fresh={fresh}
          notice={noticeText}
          status={room.error || (room.connected ? "" : t("join.reconnecting"))}
          statusWrong={!!room.error || !room.connected}
          onBack={() => setConfirmEnd(true)}
          onStart={start}
          startLabel={FAMILY && lessonFrom ? t("play.goOn") : t("common.start")}
        />
        </AdultLook>
        {!!lessonId && !adult && <OpeningArt />}
        {confirm}
      </>
    );
  }

  const status = room.error || (room.connected ? "" : t("join.reconnecting"));
  // Who is in first, so they are on the screen without scrolling.
  const rows = [...lobby.rows].sort((a, b) => Number(b.joined) - Number(a.joined));
  // At home the names of the few who play never go under the bottom bar: on a short screen they stand beside the
  // preview, or above it where there is no room for both.
  const beside = FAMILY && roomy && height < 900 && !!preview;
  const above = FAMILY && wide && !roomy;
  const players = (
    <Panel style={beside ? { flex: 0.75 } : undefined}>
      <H>{t("waiting.studentsTitle")}</H>
      {!!lobby.rosterTotal && <Bar share={lobby.rosterJoined / lobby.rosterTotal} color={E.good} />}
      <P live>
        {lobby.rosterTotal
          ? t("host.joined", { joined: lobby.rosterJoined, total: lobby.rosterTotal }) +
            (lobby.guests ? ` ${t(lobby.guests === 1 ? "waiting.guestsOnline" : "waiting.guestsOnlinePlural", { n: lobby.guests })}` : "")
          : lobby.online
            ? `${t("waiting.onlinePrefix")} ${lobby.online}`
            : t("waiting.forStudents")}
      </P>
      {!!noticeText && (
        <T size={28} color={E.good} accessibilityLiveRegion="polite" testID="waiting-joined">
          {noticeText}
        </T>
      )}
      <Names>
        {rows.map((row) => (
          <Joining key={row.key} row={row} pop={fresh.has(row.key)} />
        ))}
      </Names>
    </Panel>
  );
  return (
    <ElderlyPage
      title={name ? `${t("waiting.title")} ${name}` : t("waiting.title")}
      onBack={() => setConfirmEnd(true)}
      trailing={<RoomTag settings code={false} />}
      bar
      footer={
        <>
          <Foot tone={status ? "wrong" : undefined} live>
            {status || (lobby.rosterTotal && lobby.rosterJoined ? t("host.joined", { joined: lobby.rosterJoined, total: lobby.rosterTotal }) : t("waiting.studentsSubtitle"))}
          </Foot>
          <Big label={music.muted ? t("host.autoclassMusicOff") : t("host.autoclassMusic")} onPress={music.toggleMusic} quiet testID="waiting-music" />
          <Big label={FAMILY && lessonFrom ? t("play.goOn") : t("common.start")} onPress={start} preferred testID="start" style={{ minWidth: 240 }} />
        </>
      }
    >
      <View style={[{ gap: 16 }, wide && { flexDirection: "row", alignItems: "flex-start" }]}>
        <Panel style={{ alignItems: "center", gap: 10 }}>
          {headed && <H>{t("waiting.scanToJoin")}</H>}
          {!!joinUrl && <QrCode value={joinUrl} size={qrSize} label={joinUrl} />}
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", columnGap: 16 }}>
            <P>{t("waiting.roomCode")}</P>
            <T size={60} color={E.purple} style={{ lineHeight: 72, letterSpacing: 5 }} testID="room-code">
              {formatRoomCode(room.roomId)}
            </T>
          </View>
          <View style={{ maxWidth: Math.max(390, qrSize) }}>
            <P>{t("host.scanOrType", { url: shortUrl })}</P>
          </View>
        </Panel>
        <View style={[{ gap: 16 }, wide && { flex: 1 }]}>
          {above && players}
          {/* The clock, or at home who has joined, stands beside the preview where there is room. */}
          <View style={roomy ? { flexDirection: "row", gap: 16, ...(beside ? { alignItems: "flex-start" as const } : {}) } : { gap: 16 }}>
            {!roomy && !FAMILY && <WaitingClock />}
            {preview && (
              <Panel style={[{ paddingHorizontal: 12, paddingVertical: 12 }, roomy && { flex: 1 }]}>
                {width < 600 && !!previewLabel(preview, t) && <H>{previewLabel(preview, t)}</H>}
                <LessonReel clips={preview.clips} label={width < 600 ? "" : previewLabel(preview, t)} still style={{ width: "100%", aspectRatio: 16 / 9 }} />
              </Panel>
            )}
            {roomy && !FAMILY && <WaitingClock upright={!!preview} />}
            {beside && players}
          </View>
          {!beside && !above && players}
        </View>
      </View>
      {!!lessonId && !adult && <OpeningArt />}
      {confirm}
    </ElderlyPage>
  );
}

// Who has just joined: a chime, their names pop in, and a line says so for a few seconds.
const JOIN_CHIME_MS = 1000;
function useJoins(rows: LobbyRow[]) {
  const chimedAt = useRef(0);
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string[] | null>(null);
  const joinedKey = rows.filter((r) => r.joined).map((r) => r.key).join("|");
  useEffect(() => {
    const next = newlyJoined(rows, seen.current);
    seen.current = next.seen;
    if (!next.keys.length) return;
    // One chime at a time: a whole class scanning in together is not thirty on top of each other.
    if (Date.now() - chimedAt.current > JOIN_CHIME_MS) {
      chimedAt.current = Date.now();
      playEffect("joined");
    }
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

// A student's name: joined ones are filled in; one who has just joined comes up in place.
function Joining({ row, pop }: { row: LobbyRow; pop: boolean }) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!pop || !row.joined || reduced) return;
    scale.setValue(0.8);
    Animated.timing(scale, { toValue: 1, duration: 240, useNativeDriver: true }).start();
  }, [pop, row.joined, reduced, scale]);
  return (
    <Animated.View style={{ transform: [{ scale }] }} accessibilityLabel={row.name} testID={pop ? "waiting-pop" : undefined}>
      <Name on={row.joined}>{row.name}</Name>
    </Animated.View>
  );
}

// "Start in 05 : 00": five minutes from when the waiting room opens, with a ring running down.
function WaitingClock({ upright }: { upright?: boolean }) {
  const { t } = useI18n();
  const endsAt = useRef(Date.now() + WAITING_SECONDS * 1000).current;
  const [left, setLeft] = useState(WAITING_SECONDS);
  useEffect(() => {
    const timer = setInterval(() => setLeft(waitingLeft(endsAt, Date.now())), 250);
    return () => clearInterval(timer);
  }, [endsAt]);
  const urgent = left > 0 && left <= WAITING_URGENT_SECONDS;
  return (
    <Panel style={upright ? { width: 260, alignItems: "center", justifyContent: "center", gap: 12 } : { flexDirection: "row", alignItems: "center", gap: 22, paddingVertical: 18 }}>
      <View style={{ width: 84, height: 84 }}>
        <Ring share={left / WAITING_SECONDS} color={urgent ? E.wrong : E.purple} size={84} />
      </View>
      <View style={upright ? { alignItems: "center" } : { flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 20 }}>
        <H>{t("waiting.startIn")}</H>
        <T size={56} color={urgent ? E.wrong : E.ink} style={{ fontVariant: ["tabular-nums"] }} accessibilityLiveRegion={urgent ? "polite" : undefined} testID="waiting-clock">
          {formatWaitingTimer(left)}
        </T>
      </View>
    </Panel>
  );
}

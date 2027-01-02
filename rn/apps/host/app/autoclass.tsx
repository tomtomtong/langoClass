// An autoclass lesson on the big screen (public/autoclass.html): the lesson played from its script
// (LiveScene), its questions, polls and spelling races, Tommy answering the students' own
// questions, the results pages and the class's points at the end. The frame around it, with the
// teacher's settings (music, phones, background), is src/LessonShell.tsx.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { Animated, Easing, Pressable, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import Svg, { Circle } from "react-native-svg";
import { Autoclass, courseItemOf, formatRoomCode, type LeaderboardRow, type Participant, type RoomSocket } from "@lango/core";
import { QrCode, ThemeProvider, TOKENS, useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { FAMILY } from "../src/family.ts";
import { useUpright } from "../src/stage/kit.tsx";
import { useKeepAwake } from "../src/useKeepAwake.ts";
import { useJoinUrl } from "../src/useJoinUrl.ts";
import { Body, Button, Card, Field, Screen, useStyles } from "../src/kit.tsx";
import { Board, exerciseStyles, useSecondsLeft } from "../src/exerciseKit.tsx";
import { LessonButton, LessonCaption, LessonIcon, LessonSettings, LessonShell, LessonSwitch, shellStyles, useBarStyles, usePhoneRoom, useStageTokens, type LessonIconName } from "../src/LessonShell.tsx";
import { PhoneAsk, PhoneChoices, PhoneLine, RailButton, RailClock, RailRecord, talkVerdict } from "../src/SoloPhone.tsx";
import { usePhoneScreen } from "../src/phone.ts";
import { useAutoclass, type GroupView, type Live, type PollView, type ResultView, type TutorView } from "../src/useAutoclass.ts";
import { useLessonLook } from "../src/useLessonLook.ts";
import { useLiveBgm, useLiveCaption, useLiveLessonPlayer, useLiveSceneNumber, useLiveSpeaker } from "../src/liveLessonPlayer.ts";
import { LiveScene } from "../src/LiveScene.tsx";
import { LessonOpening, OpeningSwap } from "../src/LessonOpening.tsx";
import { SoloHeard, SoloMicCard, SoloTalk, talkText } from "../src/SoloTalk.tsx";
import { SoloWrite } from "../src/SoloWrite.tsx";
import { AdultLook, CastActor, CastPhoto, SERIF, useAdultLook, useCoachPose } from "../src/AdultLesson.tsx";
import { Enter, Pop } from "../src/motion.tsx";
import { SoloSpell } from "../src/SoloSpell.tsx";
import type { SoloSeat } from "../src/useSoloSeat.ts";
import { loadJson, saveJson } from "../src/storage";

const TOMMY = {
  neutral: require("../assets/tommy/tommy-neutral.webp"),
  happy: require("../assets/tommy/tommy-happy.webp"),
  excited: require("../assets/tommy/tommy-excited.webp"),
};
const PHONES_KEY = "lango_host_autoclass_phones";

// Rendered lessons live on the server that rendered them; a dev build can point elsewhere.
const LESSON_ORIGIN = process.env.EXPO_PUBLIC_LANGO_LESSON_ORIGIN || "";
const LESSON_ID = process.env.EXPO_PUBLIC_LANGO_LESSON_ID || "";

export default function AutoclassScreen() {
  const { t } = useI18n();
  const { user, room, origin, run, prefs, phoneLook } = useHostSession();
  // A course section's autoclass item brings its lesson (sections.tsx); a dev build may set one.
  // go=1: it plays at once. Opened from a course section it carries the item too (`exercise`,
  // `section`): finishing marks the item done and leaving goes back to the sections. Otherwise the
  // class's course is this lesson (waiting room Start) and leaving goes back to the waiting room.
  // Without go=1, the form below picks the lesson (dev builds).
  const { lesson, group, go: goNow, exercise, section } = useLocalSearchParams<{ lesson?: string; group?: string; go?: string; exercise?: string; section?: string }>();
  const item = courseItemOf({ exercise, section });
  const back = item ? "/sections" : "/waiting";
  const direct = goNow === "1" && !!lesson;
  const [lessonId, setLessonId] = useState(String(lesson || LESSON_ID));
  const [chosen, setChosen] = useState(direct ? String(lesson) : "");
  const [groupCode, setGroupCode] = useState(String(group || ""));
  if (!user) return <Redirect href="/" />;
  if (!room.roomId) return <Redirect href="/classes" />;

  // An adult lesson is all in English, on the big screen and the phones.
  const adult = Autoclass.isAdultLesson(chosen);
  if (chosen) return <AdultLook on={adult}><LessonStage lessonLocale={adult ? "en" : prefs.locale} lessonId={chosen} groupCode={groupCode.trim()} hostLook={phoneLook} lessonOrigin={LESSON_ORIGIN || origin} socket={run.socket} roomId={room.roomId} participants={room.participants} onLeave={() => (direct ? router.replace(back) : setChosen(""))} onDone={() => router.replace(back)} onFinished={item ? () => run.markItemDone(item.exerciseId, item.sectionId) : undefined} /></AdultLook>;

  const go = () => {
    const id = lessonId.trim();
    if (id && Autoclass.groupInputOk(groupCode)) setChosen(id);
  };
  const groupOk = Autoclass.groupInputOk(groupCode);
  return (
    <Screen
      title={t("host.autoclass")}
      onBack={() => router.replace("/waiting")}
      footer={<Button label={t("common.start")} next onPress={go} disabled={!lessonId.trim() || !groupOk} testID="lesson-go" />}
    >
      <Card>
        <Field label={t("host.autoclassLesson")} value={lessonId} onChangeText={setLessonId} autoCapitalize="none" autoCorrect={false} onSubmitEditing={go} testID="lesson-id" />
        <Field
          label={t("host.autoclassGroupCode")}
          value={groupCode}
          onChangeText={setGroupCode}
          placeholder="1234"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={4}
          onSubmitEditing={go}
          testID="lesson-group"
        />
        <Body tone={groupOk ? "muted" : "wrong"}>{t("host.autoclassGroupHint")}</Body>
      </Card>
    </Screen>
  );
}

// The lesson itself, in a class's room or a family's (app/play/lesson.tsx).
export function LessonStage({
  lessonId,
  lessonLocale,
  groupCode,
  hostLook,
  lessonOrigin,
  socket,
  roomId,
  participants,
  onLeave,
  onDone,
  onFinished,
  end,
  solo,
  from,
  onPlace,
}: {
  lessonId: string;
  // The phones' language while the lesson is open.
  lessonLocale: string;
  groupCode: string;
  // The room's look outside the lesson, put back when the lesson closes.
  hostLook: { uiLocale: string; theme: string };
  lessonOrigin: string;
  socket: RoomSocket;
  roomId: string;
  participants: Participant[];
  onLeave(): void;
  // The button on the last page, once the lesson has played to its end.
  onDone(): void;
  // The lesson has played to its end (not when the teacher stops it).
  onFinished?(): void;
  // The page after the lesson, in place of the class's board. `stop` ends the lesson in the room first.
  end?(done: { totals: LeaderboardRow[]; tally: Autoclass.SoloTally; practice: string; stop(): Promise<void> }): ReactNode;
  // The scene of its script it goes on from, read when it opens, and each one that comes on; at the end, what was got
  // right (nothing when it was not played from its beginning).
  from?: number;
  onPlace?(step: { scene: number } | { tally: Autoclass.SoloTally | null }): void;
  // One player, who answers on this screen (src/useSoloSeat.ts): no QR code and no phones.
  solo?: SoloSeat;
}) {
  useKeepAwake();
  const { t } = useI18n();
  const { tokens: hostTokens } = useStyles();
  const { course } = useHostSession();
  // An upright iPad: no room beside the lecture switch for the linked places (they are in Settings too).
  const narrow = useWindowDimensions().width < 1000;
  // One player on a phone on its side: the buttons go left and right of the stage (src/SoloPhone.tsx).
  const phone = usePhoneScreen() && !!solo;
  const player = useLiveLessonPlayer();
  const [isPlaying, setIsPlaying] = useState(false);
  useEffect(() => {
    const sub = player.addListener("playingChange", (e: { isPlaying: boolean }) => setIsPlaying(e.isPlaying));
    return () => {
      sub.remove();
    };
  }, [player]);
  const ac = useAutoclass({ socket, roomId, lessonOrigin, lessonId, player, participants, groupCode, solo: !!solo, voice: solo?.mic === "on", from });
  const left = useSecondsLeft(ac.live?.endsAt ?? null);
  const lessonBgm = useLiveBgm(player);
  const caption = useLiveCaption(player);
  const speaker = useLiveSpeaker(player);
  const scene = useLiveSceneNumber(player);
  const look = useLessonLook({
    origin: lessonOrigin,
    active: ac.status !== "loading" && ac.status !== "error" && !(end && ac.status === "ended"),
    ended: ac.status === "ended",
    // A live lesson has no soundtrack in a video, so the music stays on and ducks while it plays.
    // A rendered video would pass videoPlaying and go quiet, because that file already has music.
    videoPlaying: false,
    talking: isPlaying || ac.reading || ac.status === "result" || ac.status === "tutor" || (!!solo && solo.talk.record.phase !== "idle"),
    bgm: lessonBgm,
  });

  // ---- The students' phones: the teacher's choice, else the lesson's own look; they follow at once ----
  const [phones, setPhones] = useState<string>(() => loadJson<string>(PHONES_KEY, ""));
  const lessonTheme = ac.lesson?.theme;
  const adult = useAdultLook();
  const paper = ac.lesson?.visualStyle === "paper-collage" && ac.status !== "ready";
  const tokens = paper ? TOKENS["paper-collage"] : hostTokens;
  const s = exerciseStyles(tokens);
  // The lesson's practice in the Lango app goes to the phones too: from the practice page on, and at the end of the class.
  const practice = ac.lesson?.practice;
  const [practiceOpen, setPracticeOpen] = useState(false);
  useEffect(() => {
    const sub = player.addListener("view", (view: Autoclass.LiveView | null) => {
      if (view?.kind === "practice") setPracticeOpen(true);
    });
    return () => {
      sub.remove();
    };
  }, [player]);
  useEffect(() => {
    if (!ac.lesson) return;
    const say = () => socket.emit("host_session", { roomId, uiLocale: lessonLocale, theme: Autoclass.phonesTheme(phones, lessonTheme, lessonId), practice: practice ? { ...practice, open: practiceOpen } : null }, () => {});
    say();
    // After a reconnect the room hears the teacher's usual look first; the lesson's look goes after it.
    let again: ReturnType<typeof setTimeout> | null = null;
    const onConnect = () => {
      if (again) clearTimeout(again);
      again = setTimeout(say, 800);
    };
    socket.on("connect", onConnect);
    return () => {
      socket.off("connect", onConnect);
      if (again) clearTimeout(again);
    };
  }, [ac.lesson, phones, lessonTheme, lessonId, socket, roomId, lessonLocale, practice, practiceOpen]);
  useEffect(
    () => () => {
      socket.emit("host_session", { roomId, uiLocale: hostLook.uiLocale, theme: hostLook.theme }, () => {});
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [socket, roomId]
  );
  const choosePhones = (value: string) => {
    saveJson(PHONES_KEY, value);
    setPhones(value);
  };

  // The family host's screen was stood up: the lesson waits until it is on its side again. A question that is
  // already open runs on, since the answers are on the phones.
  const upright = useUpright();
  const heldUpright = useRef(false);
  useEffect(() => {
    if (upright && ac.status === "playing" && player.playing) {
      heldUpright.current = true;
      ac.togglePause();
    } else if (!upright && heldUpright.current) {
      heldUpright.current = false;
      if (!player.playing) ac.togglePause();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [upright, ac.status, isPlaying]);

  // One player has pressed Play already, so the lesson starts by itself once it is ready. After a reload nothing has
  // been pressed yet and a browser would play no sound: then Start stays.
  const seated = !solo || (solo.ready && participants.length > 0);
  // The microphone is asked for before a lesson with something to say.
  const asksMic = !!solo && solo.mic !== "on" && solo.mic !== "off" && !!ac.lesson?.cues.some((cue) => ["ask", "speak"].includes(Autoclass.cueKind(cue)));
  const startsAlone = !!solo && !asksMic && seated && !upright && ac.status === "ready" && ac.prepare == null;
  const byItself = startsAlone && !!(globalThis as any).navigator?.userActivation?.hasBeenActive;
  useEffect(() => {
    if (byItself) void ac.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startsAlone]);

  const leave = async () => {
    await ac.stop();
    onLeave();
  };
  useEffect(() => {
    const at = ac.placeAt(scene);
    if (at >= 0 && ac.status !== "ready") onPlace?.({ scene: at });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);
  useEffect(() => {
    if (ac.status === "ended") onPlace?.({ tally: ac.fromStart() ? ac.tally : null });
    if (ac.status === "ended") onFinished?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ac.status]);

  if (ac.status === "error") {
    return (
      <Screen title={t("host.autoclass")} onBack={onLeave}>
        <Body tone="wrong" live>
          {ac.error}
        </Body>
      </Screen>
    );
  }

  // Before the lesson: its cover, and the loading bar that becomes Start (src/LessonOpening.tsx). The same page is up
  // while the script is still on its way, with what the course list said of the lesson.
  const listed = course?.lessonId === lessonId ? course : null;
  const opening = ac.status === "loading" || ac.status === "ready";
  const openingPage = (
    <LessonOpening
      title={ac.lesson?.title || listed?.name || ""}
      cover={listed?.banner || ac.cover}
      percent={ac.status === "loading" ? 0 : ac.prepare}
      origin={lessonOrigin}
      disabled={!seated}
      byItself={byItself || (!!solo && !opening)}
      onStart={asksMic ? undefined : ac.start}
    />
  );
  if (ac.status === "loading")
    return (
      <LessonShell title={listed?.name || t("host.autoclass")} look={look} origin={lessonOrigin} onStop={leave} stopBody={solo ? t("play.soloStopBody") : undefined} bottom={null} phone={phone ? { left: null, right: null } : null}>
        <>
          <OpeningSwap opening page={openingPage}>
            {null}
          </OpeningSwap>
        </>
      </LessonShell>
    );

  const lesson = ac.lesson!;
  if (end && ac.status === "ended") return <>{end({ totals: ac.totals, tally: ac.tally, practice: practice?.url || "", stop: ac.stop })}</>;
  const counts = Autoclass.lessonCounts(lesson);
  const ended = ac.status === "ended";
  const sh = shellStyles(tokens);
  const canSkip = ac.status === "question" || ac.status === "result" || ac.status === "tutor";
  const paused = ac.paused && !isPlaying;

  // Q&A time has its clock in the middle of the stage (LiveScene), so the strip shows one only under an answer.
  const qaHeld = ac.status === "question" || ac.status === "tutor";
  const qaLeft = !qaHeld ? null : ac.live?.phase === "qa" ? left : ac.live?.phase === "timeUp" ? 0 : null;
  const stripLeft = ac.live?.phase === "qa" && ac.status === "question" ? null : left;

  // After a question the count stays up a moment, but Tommy's words on the answer take its place.
  // A character's words are already on the story's own strip (LiveScene).
  const subtitle = ac.status === "playing" && look.subtitles && !speaker ? caption : "";

  // Only what the teacher can use now: Pause while Tommy teaches, Skip while the class answers. Start is on the stage.
  let bottom;
  if (ac.status === "ready")
    bottom = (
      <>
        {!narrow && (
          <View style={{ flex: 1, minWidth: 0 }}>
            {ac.group && (
              <View style={[sh.pill, { alignSelf: "flex-start", maxWidth: "100%" }]}>
                <GroupStatus group={ac.group} />
              </View>
            )}
          </View>
        )}
        <View style={{ flex: 1, minWidth: 0, alignItems: "flex-end" }}>
          {/* A lecture is for a teacher in front of a class. */}
          {!FAMILY && (
            <LessonSwitch
              label={t("host.autoclassMode")}
              options={[
                { label: t("host.autoclassInteractive"), active: !ac.lecture, onPress: () => ac.chooseLecture(false), testID: "lesson-mode-interactive" },
                { label: t("host.autoclassLecture"), active: ac.lecture, onPress: () => ac.chooseLecture(true), testID: "lesson-mode-lecture" },
              ]}
            />
          )}
        </View>
      </>
    );
  else if (ended)
    bottom = (
      <>
        <View style={{ flex: 1 }} />
        <LessonButton label={t("host.backToSections")} onPress={() => ac.stop().then(onDone)} main wide preferred testID="lesson-back" />
        <View style={{ flex: 1 }} />
      </>
    );
  else
    bottom = (
      <>
        {ac.status === "playing" && (
          <LessonButton icon={paused ? "play" : "pause"} label={paused ? t("host.autoclassResume") : t("host.autoclassPause")} onPress={ac.togglePause} main={paused} testID="lesson-pause" />
        )}
        {ac.live && ac.status !== "result" && !subtitle ? <LiveStrip live={ac.live} left={stripLeft} solo={solo} /> : <LessonCaption text={subtitle} />}
        {ac.live?.phase === "talk" || ac.live?.phase === "heard" || (solo && ac.live?.phase === "together") ? (
          <LessonButton icon="play" label={t("host.autoclassGoOn")} onPress={ac.skip} main preferred testID="lesson-go-on" />
        ) : (
          canSkip && <LessonButton icon="skip" label={t("host.autoclassSkip")} onPress={ac.skip} testID="lesson-skip" />
        )}
      </>
    );

  // The same, on a phone: a line of words under the stage, and the buttons beside it.
  let rails = null;
  if (phone && solo && !ended) {
    const live = ac.status !== "result" && !subtitle ? ac.live : null;
    const goesOn = ac.live?.phase === "talk" || ac.live?.phase === "heard" || ac.live?.phase === "together";
    const talks = ac.status === "question" && !!ac.live && ["ask", "speak", "marking", "spoken"].includes(ac.live.phase);
    bottom = ac.status === "ready" ? null : live ? <PhoneLine text={talkVerdict(solo.talk, t) || soloText(live, solo, t)} icon={stripIcon(live, true)} testID="lesson-live" /> : <PhoneLine text={subtitle} testID="lesson-caption" />;
    rails = {
      left: ac.status === "playing" && <RailButton icon={paused ? "play" : "pause"} label={paused ? t("host.autoclassResume") : t("host.autoclassPause")} onPress={ac.togglePause} main={paused} testID="lesson-pause" />,
      right: (
        <>
          {live && stripLeft != null && !live.everyone ? <RailClock left={stripLeft} /> : <View />}
          {talks && <RailRecord talk={solo.talk} />}
          {goesOn ? (
            <RailButton icon="play" label={t("host.autoclassGoOn")} onPress={ac.skip} main testID="lesson-go-on" />
          ) : (
            canSkip && <RailButton icon="skip" label={t("host.autoclassSkip")} onPress={ac.skip} testID="lesson-skip" />
          )}
        </>
      ),
    };
  }

  // Before Start how many questions there are, then how far the class has got.
  let detail = "";
  if (ac.status === "ready" && ac.lecture) detail = narrow ? "" : t("host.autoclassLectureHint");
  else if (ac.status === "ready") detail = counts.questions > 0 ? t("host.autoclassCounts", { questions: counts.questions }) : "";
  else if (!ended && scene > 0) detail = t("host.autoclassScene", { n: scene, total: player.scenes });
  const hands = ac.hands && !ac.tutor && !ended ? `✋ ${ac.hands.count === 1 ? t("host.autoclassHand", { name: ac.hands.first || "?" }) : t("host.autoclassHands", { n: ac.hands.count })}` : "";
  const frame = (
    <LessonShell
      title={lesson.title}
      detail={detail}
      note={hands}
      look={look}
      origin={lessonOrigin}
      paper={paper}
      onStop={ended ? undefined : leave}
      stopBody={solo ? t("play.soloStopBody") : undefined}
      settings={ended ? undefined : <LessonSettings look={look} origin={lessonOrigin} phones={phones} onPhones={solo ? undefined : choosePhones} places={ac.group && <GroupStatus group={ac.group} onRetry={ac.retryGroup} />} />}
      bottom={bottom}
      scroll={ended}
      phone={rails}
    >
      {ended ? (
        <>
          {adult && <CastPhoto who="tommy" look="suit" pose="thumbsUp" size={260} zoom={1.35} origin={lessonOrigin} style={{ alignSelf: "center" }} testID="final-tommy" />}
          <Text style={[s.big, adult && SERIF]} accessibilityRole="header">
            {t("host.autoclassEnded")}
          </Text>
          {!ac.lecture && <Board title={lesson.title} rows={ac.totals.map((row) => ({ id: row.id, name: row.name, value: t("mcq.pts", { n: row.score }) }))} />}
        </>
      ) : (
        <>
          <OpeningSwap opening={opening} page={openingPage}>
            <LiveScene
              player={player}
              origin={lessonOrigin}
              qaLeft={qaLeft}
              own={solo && { talks: solo.mic === "on", open: solo.open && ac.status === "question" && ac.live?.phase === "mc", chosen: solo.chosen, onPick: solo.answer }}
            />
          </OpeningSwap>
          {ac.poll && (solo ? <HandsBoard poll={{ ...ac.poll, picked: solo.poll.myVote ?? undefined }} onPick={solo.poll.vote} waiting={!solo.poll.poll} /> : <PollBoard poll={ac.poll} onPick={ac.pickHands} />)}
          {solo && ac.status === "question" && ac.live?.phase === "spell" && <SoloSpell room={solo.spell} origin={lessonOrigin} />}
          {solo && ac.status === "question" && ac.live?.phase === "machine" && <SoloWrite room={solo.pad} onFinish={ac.finishWriting} />}
          {solo && ac.status === "question" && !!ac.live && !phone && ["ask", "speak", "marking", "spoken"].includes(ac.live.phase) && <SoloTalk talk={solo.talk} />}
          {solo && ac.status === "question" && ac.live?.phase === "heard" && <SoloHeard talk={solo.talk} />}
          {asksMic && ac.status === "ready" && solo.mic !== "checking" && <SoloMicCard solo={solo} />}
          {ac.result && <ResultPage view={ac.result} />}
          {ac.tutor && <TutorCard view={ac.tutor} />}
          {!solo && !!ac.live?.names.length && (
            <View pointerEvents="none" style={sh.names} testID="lesson-names">
              {ac.live.names.map((name, index) => (
                <Pop key={`${name}-${index}`} style={[s.name, { backgroundColor: tokens.color.primary }]}>
                  <Text style={[s.nameText, { fontSize: tokens.font.title }]}>👋 {name}</Text>
                </Pop>
              ))}
            </View>
          )}
          {/* The practice page has a QR code of its own: only one to scan. */}
          {!practiceOpen && !solo && <JoinCorner roomId={roomId} locale={lessonLocale} note={ac.lecture ? t("host.autoclassScanToAsk") : ""} />}
        </>
      )}
    </LessonShell>
  );
  return paper ? <ThemeProvider variant="paper-collage">{frame}</ThemeProvider> : frame;
}

// The QR code and room code in the top right for the whole lesson, so someone who comes in late can
// always scan in (public/autoclass.html .roomcard).
// `note` says what the phone is for in a lecture.
function JoinCorner({ roomId, locale, note }: { roomId: string; locale: string; note?: string }) {
  const { t } = useI18n();
  const { api, origin } = useHostSession();
  const adult = useAdultLook();
  const url = useJoinUrl(api, origin, roomId, locale);
  if (!url) return null;
  return (
    <View pointerEvents="none" testID="lesson-join-qr" style={{ position: "absolute", top: 10, right: 10, zIndex: 20, alignItems: "center", gap: 4, padding: 6, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.94)" }}>
      {!!note && <Text style={{ width: 104, fontSize: 15, lineHeight: 18, fontWeight: "900", textAlign: "center", color: "#1F2937" }}>{note}</Text>}
      <QrCode value={url} size={104} label={note || t("waiting.scanToJoin")} />
      <Text style={{ fontSize: 16, fontWeight: "900", letterSpacing: 2, color: adult ? "#09695F" : "#EA580C" }}>{formatRoomCode(roomId)}</Text>
    </View>
  );
}

// "Linked: 3 places · group 1234", so a teacher can check every place is in the same group.
function GroupStatus({ group, onRetry }: { group: GroupView; onRetry?(): void }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const failed = "error" in group;
  return (
    <View style={{ gap: tokens.space.sm, alignItems: "flex-start" }} testID="lesson-group-chip">
      <Text style={{ fontSize: tokens.font.body, fontWeight: "700", color: tokens.color.muted }}>
        {failed ? t("host.autoclassGroupFailed", { error: group.error }) : t("host.autoclassGroup", { n: group.members, code: group.code })}
      </Text>
      {failed && onRetry && <LessonButton label={t("host.autoclassGroupRetry")} onPress={onRetry} testID="lesson-group-retry" />}
    </View>
  );
}

// How the class answered: a ring with a slice per option, the count of answers in the middle.
function Donut({ rows, total, label, size = 200 }: { rows: { count: number; color: string }[]; total: number; label: string; size?: number }) {
  const { tokens } = useStyles();
  const stroke = size * 0.16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }} accessibilityLabel={`${label}: ${total}`}>
      <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        {Autoclass.donutSlices(rows).map((slice, index) => (
          <Circle
            key={index}
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={slice.color}
            strokeWidth={stroke}
            strokeDasharray={`${(slice.end - slice.start) * c} ${c}`}
            strokeDashoffset={-slice.start * c}
          />
        ))}
      </Svg>
      <Text style={{ fontSize: size * 0.24, fontWeight: "900", color: tokens.color.ink }}>{total}</Text>
      <Text style={{ fontSize: Math.max(12, size * 0.07), fontWeight: "700", color: tokens.color.muted, textAlign: "center", maxWidth: size * 0.6 }}>{label}</Text>
    </View>
  );
}

const stripIcon = (live: Live, solo: boolean): LessonIconName =>
  ["think", "talk", "together", "hands"].includes(live.phase) ? "talk" : solo && ["ask", "speak", "marking", "spoken"].includes(live.phase) ? "mic" : solo ? "tap" : "phone";

// While the class answers: what to do, how many are in, and the clock.
// One player reads what to do and how it went: there is nobody to count.
function LiveStrip({ live, left, solo }: { live: Live; left: number | null; solo?: SoloSeat }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = useBarStyles();
  const count = live.total ? t("host.answeredOf", { answered: live.answered, total: live.total }) : "";
  const join = (...parts: string[]) => parts.filter(Boolean).join(" · ");
  let text = count;
  switch (live.phase) {
    case "marking":
      text = t("host.autoclassMarking");
      break;
    case "spoken":
      text = t("host.autoclassSpoken");
      break;
    case "voted":
      text = live.answered ? t("host.autoclassVoteThanks") : t("host.autoclassNoVotes");
      break;
    case "timeUp":
      text = t("host.autoclassTimeUp");
      break;
    case "qa":
      text = t("host.autoclassQaPhone");
      break;
    case "think":
      text = t("host.autoclassThink");
      break;
    case "talk":
      text = t("host.autoclassTalk");
      break;
    case "together":
      text = t("host.autoclassTogether");
      break;
    case "hands":
      text = t("host.autoclassHandsUp");
      break;
    case "poll":
      text = join(t("host.autoclassVotePhone"), live.total ? t("host.autoclassVoted", { n: live.answered, total: live.total }) : "");
      break;
    case "spell":
      text = join(
        t("host.autoclassSpellPhone"),
        t("host.autoclassSpelled", { n: live.spelled || 0 }),
        live.finished ? t("host.autoclassSpelledAll", { n: live.finished }) : ""
      );
      break;
    case "machine":
      text = join(t("host.autoclassMachinePhone"), t("host.autoclassMachineStep", { n: live.lead || 0, total: live.steps || 0 }), live.finished ? t("host.autoclassMachineDone", { n: live.finished }) : "");
      break;
    case "ask":
    case "speak":
      text = live.everyone ? t("host.autoclassEveryone") : join(t(live.phase === "ask" ? "host.autoclassAnswerPhone" : "host.autoclassSayPhone"), count);
      break;
    default:
      text = live.everyone ? t("host.autoclassEveryone") : count;
  }
  if (solo) text = soloText(live, solo, t);
  // Spelling and machines count words and steps, not answers, so they have no bar.
  const counting = !solo && live.total > 0 && ["mc", "ask", "speak", "poll"].includes(live.phase);
  return (
    <View style={s.strip} testID="lesson-live">
      <LessonIcon name={stripIcon(live, !!solo)} size={26} color={tokens.color.primary} />
      <Text style={s.stripText} numberOfLines={2} accessibilityLiveRegion="polite">
        {text}
      </Text>
      {counting ? (
        <View style={s.track}>
          <GrowingFill share={Math.min(1, live.answered / live.total)} style={s.trackFill} />
        </View>
      ) : (
        <View style={{ flex: 1 }} />
      )}
      {left != null && !live.everyone && (
        <View style={[s.clock, left <= 5 && s.clockUrgent]} testID="lesson-clock">
          <Text style={s.clockText}>{left}</Text>
        </View>
      )}
    </View>
  );
}

function soloText(live: Live, solo: SoloSeat, t: (key: string, vars?: Record<string, string | number>) => string): string {
  if (live.mine === "written") return `✓ ${t("play.written")}`;
  if (live.mine === "right") return `✓ ${t("play.right")}`;
  if (live.mine === "wrong") return t("play.notQuite");
  switch (live.phase) {
    case "talk":
      return t("play.sayThenGo");
    case "together":
      return t("play.sayAloud");
    case "spell":
      return t("play.tapLetters");
    case "poll":
      return t(solo.poll.myVote == null ? "play.tapPoll" : "play.gotIt");
    case "ask":
    case "speak":
    case "marking":
    case "spoken":
      return talkText(solo.talk, t);
    case "heard":
      return t("play.readThenGo");
    case "machine":
      return t("play.writeHere");
    case "timeUp":
      return t("host.autoclassTimeUp");
    case "mc":
      if (live.answered || (solo.chosen && !solo.open && live.endsAt)) return t("play.gotIt");
      return live.endsAt == null && live.total > 0 ? t("host.autoclassTimeUp") : t("play.tapAnswer");
    default:
      return "";
  }
}

// Tommy answering a student's question, over the whole stage: who asked, the question, and the
// answer lighting up as he says it.
function TutorCard({ view }: { view: TutorView }) {
  const { t } = useI18n();
  const { tokens, u } = useStageTokens();
  const s = exerciseStyles(tokens);
  let n = 0;
  // A long answer gets smaller type, so it stays inside the card (a Chinese character is twice as wide).
  const length = [...view.question, ...view.pieces.join("")].reduce((sum, ch) => sum + (ch > "\u2e80" ? 2 : 1), 0);
  const size = length > 480 ? Math.max(17, Math.round(1.6 * u)) : tokens.font.body;
  const tommyW = 28 * u;
  const adult = useAdultLook();
  return (
    <View
      style={{ position: "absolute", inset: 0, justifyContent: "center", backgroundColor: tokens.color.surface, padding: tokens.space.lg, paddingRight: "31%", gap: tokens.space.md }}
      testID="tutor-card"
    >
      <Text style={[s.status, { color: tokens.color.primary, textAlign: "left" }]}>✋ {view.name ? t("host.autoclassAsks", { name: view.name }) : t("host.autoclassAQuestion")}</Text>
      {view.showText && (
        <>
          {!!view.question && <Text style={[s.said, { fontSize: size, fontStyle: "italic" }]}>“{view.question}”</Text>}
          <Text style={{ fontSize: size, fontWeight: "800", lineHeight: Math.round(size * 1.35) }} accessibilityLabel={view.pieces.join("")} testID="tutor-answer">
            {view.pieces.map((piece, index) => {
              if (!/\S/.test(piece)) return piece;
              n += 1;
              return (
                <Text key={index} style={{ color: n <= view.lit ? tokens.color.ink : tokens.color.line }}>
                  {piece}
                </Text>
              );
            })}
          </Text>
        </>
      )}
      {tommyW > 0 && adult && <CastPhoto who="tommy" look="smart-casual" pose="think" size={tommyW} zoom={2} style={{ position: "absolute", right: 0, bottom: 0 }} testID="tutor-tommy" />}
      {tommyW > 0 && !adult && (
        <Image source={TOMMY.happy} style={{ position: "absolute", right: tokens.space.sm, bottom: 0, width: tommyW, height: tommyW * (540 / 504) }} contentFit="contain" autoplay accessibilityIgnoresInvertColors testID="tutor-tommy" />
      )}
    </View>
  );
}

// A poll bar's fill: it grows to its share, and keeps growing as more votes come in.
function GrowingFill({ share, style }: { share: number; style: any }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const anim = Animated.timing(t, { toValue: share, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    anim.start();
    return () => anim.stop();
  }, [t, share]);
  return <Animated.View style={[style, { width: t.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} />;
}

// A poll over the paused video: voting page while open, then a dedicated results page while
// Uncle Tommy speaks out and elaborates on the outcome.
function PollBoard({ poll, onPick }: { poll: PollView; onPick(index: number): void }) {
  const { t } = useI18n();
  const { tokens, u } = useStageTokens();
  const s = exerciseStyles(tokens);
  const [boardH, setBoardH] = useState(0);
  const adult = useAdultLook();
  const bar = { height: Math.max(28, 3 * u), borderRadius: Math.max(14, 1.5 * u) };
  if (poll.phase === "hands") return <HandsBoard poll={poll} onPick={onPick} />;
  const isResult = poll.phase === "result";
  const max = Math.max(0, ...poll.counts);
  const total = poll.voters || poll.counts.reduce((sum, n) => sum + (n || 0), 0);
  const bars = poll.options.map((text, index) => {
    const count = poll.counts[index] || 0;
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    const isTop = isResult && max > 0 && count === max;
    // each bar slides in, grows as votes come in, and the one on top pops on the results page
    const row = (
      <View style={[s.barRow, isTop && { backgroundColor: "rgba(254, 202, 87, 0.22)", borderRadius: tokens.radius.md, paddingHorizontal: tokens.space.xs }]}>
        <Text style={s.barLabel} numberOfLines={2}>
          {text}
        </Text>
        <View style={[s.barTrack, bar]}>
          <GrowingFill share={poll.shares[index] || 0} style={[s.barFill, bar, { backgroundColor: tokens.color.primary }]} />
        </View>
        <Text style={[s.barCount, { width: (isResult ? 13 : 6) * u }]} numberOfLines={1}>{isResult && total > 0 ? `${count} (${pct}%)` : count}</Text>
      </View>
    );
    return (
      <Enter key={index} delay={index * 90} rise={14}>
        {isTop ? (
          <Pop key="top" from={0.94}>
            {row}
          </Pop>
        ) : (
          row
        )}
      </Enter>
    );
  });
  return (
    <View onLayout={(e) => setBoardH(e.nativeEvent.layout.height)} style={{ position: "absolute", inset: 0, backgroundColor: tokens.color.surface, padding: tokens.space.lg, gap: tokens.space.md, justifyContent: "center" }} testID="poll">
      <Text style={[s.status, { color: tokens.color.primary }]}>{isResult ? t("host.autoclassPollResults") : t("host.autoclassPollTag")}</Text>
      {isResult ? (
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: tokens.space.lg }}>
          <View style={{ flex: 1.35, gap: tokens.space.md }}>
            <Text style={[s.question, { maxWidth: 82 * u }, adult && SERIF]} accessibilityRole="header">
              {poll.question}
            </Text>
            {bars}
            <View style={{ marginTop: tokens.space.sm, padding: tokens.space.md, borderRadius: tokens.radius.md, backgroundColor: tokens.color.page }}>
              <Text style={{ color: tokens.color.ink, fontSize: tokens.font.body, fontWeight: "700" }}>{poll.summary ? `💬 ${poll.summary}` : t("host.autoclassPollSharing")}</Text>
            </View>
          </View>
          {boardH > 0 && adult && <CastPhoto who="tommy" look="smart-casual" pose="present" size={boardH * 0.5} zoom={2} testID="poll-tommy" />}
          {boardH > 0 && !adult && (
            <Image source={TOMMY.happy} style={{ width: boardH * 0.5 * (504 / 540), height: boardH * 0.5 }} contentFit="contain" autoplay accessibilityIgnoresInvertColors testID="poll-tommy" />
          )}
        </View>
      ) : (
        <>
          <Text style={[s.question, { maxWidth: 82 * u }, adult && SERIF]} accessibilityRole="header">
              {poll.question}
            </Text>
          {bars}
        </>
      )}
    </View>
  );
}

// A lecture's poll: the options as big buttons. The hall puts hands up, the teacher taps the one with the most,
// and Tommy talks about it. One player taps their own (`waiting`: the room has not opened the vote yet). Sized from the stage, as the scenes are, so every option fits on any screen.
function HandsBoard({ poll, onPick, waiting = false }: { poll: PollView; onPick(index: number): void; waiting?: boolean }) {
  const { t } = useI18n();
  const { tokens, u } = useStageTokens();
  const phone = usePhoneRoom();
  const done = poll.picked != null;
  if (phone)
    return (
      <View style={{ position: "absolute", inset: 0, borderRadius: 16, backgroundColor: tokens.color.surface }} testID="poll-hands">
        <PhoneAsk question={poll.question}>
          <PhoneChoices
            choices={poll.options.map((text, i) => ({ text, mark: String.fromCharCode(65 + i), look: poll.picked == null ? "idle" : poll.picked === i ? "picked" : "dim", testID: `hands-option-${i}` }))}
            open={!done && !waiting}
            onPick={onPick}
          />
        </PhoneAsk>
      </View>
    );
  const height = (poll.options.length > 4 ? 5 : 6) * u;
  return (
    <View style={{ position: "absolute", inset: 0, backgroundColor: tokens.color.surface, padding: 2.5 * u, paddingRight: 17 * u, gap: 1.2 * u, justifyContent: "center" }} testID="poll-hands">
      <Text style={{ fontSize: 1.9 * u, fontWeight: "800", color: tokens.color.primary }}>{t("host.autoclassPollTag")}</Text>
      <Text style={{ fontSize: 3.8 * u, lineHeight: 4.6 * u, fontWeight: "900", color: tokens.color.ink }} numberOfLines={2} accessibilityRole="header">
        {poll.question}
      </Text>
      {poll.options.map((text, index) => {
        const picked = poll.picked === index;
        return (
          <Enter key={index} delay={index * 90} rise={14}>
            <Pressable
              onPress={() => onPick(index)}
              disabled={done || waiting}
              accessibilityRole="button"
              aria-pressed={picked}
              testID={`hands-option-${index}`}
              style={({ pressed, focused }: any) => ({
                height,
                minHeight: tokens.minTouch,
                justifyContent: "center",
                borderRadius: 1.6 * u,
                borderWidth: 3,
                borderColor: picked || pressed || focused ? tokens.color.primary : tokens.color.line,
                backgroundColor: picked ? tokens.color.primary : tokens.color.page,
                paddingHorizontal: 2 * u,
                opacity: done && !picked ? 0.5 : 1,
              })}
            >
              <Text style={{ fontSize: 2.7 * u, fontWeight: "800", color: picked ? tokens.color.onPrimary : tokens.color.ink }} numberOfLines={1}>
                {picked ? "✓ " : ""}
                {text}
              </Text>
            </Pressable>
          </Enter>
        );
      })}
      {done && !!poll.summary && (
        <Text style={{ fontSize: 2.2 * u, fontWeight: "700", color: tokens.color.ink }} numberOfLines={2}>
          💬 {poll.summary}
        </Text>
      )}
    </View>
  );
}

// The results page over the paused video: (1) the question, its answer and a donut of how the
// class answered, (2) who got it right. Tommy stands in the corner: calm while he waits, happy
// while he talks, cheering for a good result.
function ResultPage({ view }: { view: ResultView }) {
  const coach = useCoachPose(view.caption, view.mood === "neutral" ? "present" : "thumbsUp");
  const { t } = useI18n();
  const { tokens, u } = useStageTokens();
  const paper = useStyles().tokens === TOKENS["paper-collage"];
  const s = exerciseStyles(tokens);
  const [boxH, setBoxH] = useState(0);
  const adult = useAdultLook();
  const own: Partial<Record<ResultView["kind"], string[]>> = {
    ask: [`✅ ${t("host.autoclassGot")}`, `👍 ${t("host.autoclassPartly")}`, `💪 ${t("host.autoclassNotYet")}`],
    speak: [`🌟 ${t("host.autoclassGreat")}`, `👍 ${t("host.autoclassAlmost")}`, `💪 ${t("host.autoclassGoodTry")}`],
    spell: [`🏆 ${t("host.autoclassAllWords")}`, `✏️ ${t("host.autoclassSomeWords")}`, `💪 ${t("host.autoclassNoneYet")}`],
  };
  const options = own[view.kind] || view.options;
  const tag = view.kind === "speak" ? t("host.autoclassSpeakTag") : view.kind === "spell" ? t("host.autoclassSpellTag") : view.tag;
  // Speaking has no right answer to show; a race shows the word the class found hardest.
  const answer = !view.answer ? "" : view.kind === "spell" ? t("host.autoclassHardest", { word: view.answer }) : t("openAnswer.answerKey", { answer: view.answer });
  const total = view.summary.total;
  // A slice per option; students who did not answer are a grey slice of their own, not a wrong answer.
  const rows: { text: string; count: number; color: string; right?: boolean; silent?: boolean }[] = options.map((text, index) => ({
    text: own[view.kind] ? text : `${String.fromCharCode(65 + index)}. ${text}`,
    count: view.summary.counts[index] || 0,
    color: paper ? tokens.options[index % tokens.options.length].bg : Autoclass.OPTION_COLORS[index % Autoclass.OPTION_COLORS.length],
    right: view.kind !== "speak" && index === view.correctIndex,
  }));
  if (view.summary.silent > 0) rows.push({ text: t("host.autoclassNoAnswer"), count: view.summary.silent, color: Autoclass.SILENT_COLOR, silent: true });
  const headline =
    view.kind === "speak"
      ? `${t("host.autoclassGreatSpeaking")} · ${t("host.autoclassHadGo", { n: view.summary.answered, total })}`
      : view.kind === "spell"
        ? `${t("host.autoclassTopSpellers")} · ${view.summary.right} / ${total}`
        : t("host.autoclassRight", { n: view.summary.right, total });
  return (
    <View onLayout={(e) => setBoxH(e.nativeEvent.layout.height)} style={{ position: "absolute", inset: 0, backgroundColor: tokens.color.surface, padding: tokens.space.lg, gap: tokens.space.md, justifyContent: "center" }} testID={`result-page-${view.page}`}>
      {!!tag && <Text style={[s.status, { color: tokens.color.primary }]}>{tag}</Text>}
      {view.kind === "warm" ? (
        <>
          <Text style={s.topic} accessibilityRole="header">
            {view.question}
          </Text>
        </>
      ) : view.page === 1 ? (
        <>
          <Text style={[s.question, { maxWidth: 82 * u }, adult && SERIF]} accessibilityRole="header">
            {view.question || t("host.autoclassClass")}
          </Text>
          {!!answer && <Text style={s.key}>{answer}</Text>}
          <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.lg, paddingRight: "22%" }}>
            <Donut rows={rows} total={view.summary.answered} label={t("mcq.totalResponses")} size={Math.max(180, 21 * u)} />
            <View style={{ flex: 1, gap: tokens.space.xs }} testID="result-legend">
              {rows.map((row, index) => (
                <View key={index} style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.sm, opacity: row.silent ? 0.75 : 1 }}>
                  <View style={{ width: 1.6 * u, height: 1.6 * u, borderRadius: 0.8 * u, backgroundColor: row.color }} />
                  <Text style={[s.barLabel, { width: undefined, flex: 1 }, row.right && s.barLabelCorrect]} numberOfLines={2}>
                    {row.right ? "✓ " : ""}
                    {row.text}
                  </Text>
                  <Text style={[s.barLabel, { width: undefined, fontWeight: "900" }]}>{t(row.count === 1 ? "mcq.responseCountOne" : "mcq.responseCount", { n: row.count })}</Text>
                </View>
              ))}
            </View>
          </View>
        </>
      ) : (
        <>
          <Text style={[s.correct, { textAlign: "center" }]} accessibilityRole="header">
            {view.names.length ? headline : t("host.autoclassNobody")}
          </Text>
          <View style={[s.names, { justifyContent: "center", paddingHorizontal: 20 * u }]}>
            {view.names.map((name, index) => (
              <View key={`${name}-${index}`} style={s.name}>
                <Text style={[s.nameText, { fontSize: tokens.font.title }]}>{name}</Text>
              </View>
            ))}
          </View>
        </>
      )}
      {!!view.caption && (
        <Text style={[s.status, { color: tokens.color.primary, paddingRight: "22%" }]} accessibilityLiveRegion="polite" testID="tommy-says">
          {view.mood === "excited" && !view.caption.startsWith("💬") ? "🎉 " : ""}
          {view.caption}
        </Text>
      )}
      {boxH > 0 && adult && (
        <CastActor who="tommy" look="smart-casual" flip pose={coach} size={boxH * 0.46} zoom={2} style={{ position: "absolute", right: 0, bottom: 0, zIndex: 2 }} testID={`tommy-${view.mood}`} />
      )}
      {boxH > 0 && !adult && (
        <Image
          source={TOMMY[view.mood]}
          style={{ position: "absolute", right: tokens.space.sm, bottom: 0, height: boxH * 0.42, width: boxH * 0.42 * (504 / 540), zIndex: 2 }}
          contentFit="contain"
          autoplay
          accessibilityIgnoresInvertColors
          testID={`tommy-${view.mood}`}
        />
      )}
    </View>
  );
}

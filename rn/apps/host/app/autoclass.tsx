// An autoclass lesson on the big screen (public/autoclass.html): the lesson played from its script
// (LiveScene), its questions, polls and spelling races, Tommy answering the students' own
// questions, the results pages and the class's points at the end. The frame around it, with the
// teacher's settings (music, phones, background), is src/LessonShell.tsx.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { Animated, Easing, Text, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Autoclass, courseItemOf, formatRoomCode, type LeaderboardRow, type Participant, type RoomSocket } from "@lango/core";
import { QrCode, ThemeProvider, TOKENS, useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { FAMILY } from "../src/family.ts";
import { C, T, useUpright } from "../src/stage/kit.tsx";
import { web } from "../src/stage/css.ts";
import { Clock, CREAM } from "../src/stage/show.tsx";
import { PollPage, ResultPage, TutorPage } from "../src/stage/LessonPages.tsx";
import { LessonEnd } from "../src/stage/LessonEnd.tsx";
import { useKeepAwake } from "../src/useKeepAwake.ts";
import { useJoinUrl } from "../src/useJoinUrl.ts";
import { Body, Button, Card, Field, Screen, useStyles } from "../src/kit.tsx";
import { exerciseStyles, useSecondsLeft } from "../src/exerciseKit.tsx";
import { LessonButton, LessonCaption, LessonIcon, LessonSettings, LessonShell, LessonSwitch, shellStyles, useBarStyles, useStageTokens, type LessonIconName } from "../src/LessonShell.tsx";
import { PhoneAsk, PhoneChoices, PhoneLine, RailButton, RailClock, RailRecord, talkVerdict } from "../src/SoloPhone.tsx";
import { usePhoneScreen } from "../src/phone.ts";
import { useAutoclass, type GroupView, type Live, type PollView } from "../src/useAutoclass.ts";
import { useLessonLook } from "../src/useLessonLook.ts";
import { useLiveBgm, useLiveCaption, useLiveLessonPlayer, useLiveSceneNumber, useLiveSpeaker } from "../src/liveLessonPlayer.ts";
import { LiveScene } from "../src/LiveScene.tsx";
import { LessonOpening, OpeningSwap } from "../src/LessonOpening.tsx";
import { SoloHeard, SoloMicCard, SoloTalk, talkText } from "../src/SoloTalk.tsx";
import { SoloWrite } from "../src/SoloWrite.tsx";
import { AdultLook, useAdultLook } from "../src/AdultLesson.tsx";
import { Pop, Reveal } from "../src/motion.tsx";
import { Bump, fillLevel, StripFill } from "../src/StripFill.tsx";
import { SoloSpell } from "../src/SoloSpell.tsx";
import type { SoloSeat } from "../src/useSoloSeat.ts";
import { loadJson, saveJson } from "../src/storage";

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
      <LessonShell title={listed?.name || t("host.autoclass")} look={look} origin={lessonOrigin} scenery="night" onStop={leave} stopBody={solo ? t("play.soloStopBody") : undefined} bottom={null} phone={phone ? { left: null, right: null } : null}>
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
  if (ac.status === "ended") return <LessonEnd title={lesson.title} totals={ac.lecture ? [] : ac.totals} origin={lessonOrigin} onDone={() => void ac.stop().then(onDone)} />;
  const sh = shellStyles(tokens);
  // One player votes on this screen, as a hall does with its hands.
  const poll = ac.poll && (solo ? { poll: { ...ac.poll, picked: solo.poll.myVote ?? undefined }, onPick: solo.poll.vote, waiting: !solo.poll.poll } : { poll: ac.poll, onPick: ac.pickHands });
  // A page of the frame is over the scene (stage/LessonPages.tsx).
  const paged = !phone && !!(ac.poll || ac.result || ac.tutor);
  // The standard look plays under the waiting room's night sky, unless the host picked another background.
  const night = tokens === TOKENS.default && !look.background.id;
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
  if (phone && solo) {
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
  else if (scene > 0) detail = t("host.autoclassScene", { n: scene, total: player.scenes });
  const hands = ac.hands && !ac.tutor ? `✋ ${ac.hands.count === 1 ? t("host.autoclassHand", { name: ac.hands.first || "?" }) : t("host.autoclassHands", { n: ac.hands.count })}` : "";
  const frame = (
    <LessonShell
      title={lesson.title}
      detail={detail}
      note={hands}
      look={look}
      origin={lessonOrigin}
      paper={paper}
      scenery={opening ? "night" : paged && !paper ? "lights" : night ? "night" : null}
      onStop={leave}
      stopBody={solo ? t("play.soloStopBody") : undefined}
      settings={<LessonSettings look={look} origin={lessonOrigin} phones={phones} onPhones={solo ? undefined : choosePhones} places={ac.group && <GroupStatus group={ac.group} onRetry={ac.retryGroup} />} />}
      bottom={bottom}
      phone={rails}
    >
      <>
        <OpeningSwap opening={opening} page={openingPage}>
          {/* The scene waits out of sight while a page of the frame is up. */}
          <Reveal shown={!paged} rise={0} style={{ position: "absolute", inset: 0 }}>
            <LiveScene
              player={player}
              origin={lessonOrigin}
              qaLeft={qaLeft}
              night={night}
              waiting={paged}
              own={solo && { talks: solo.mic === "on", open: solo.open && ac.status === "question" && ac.live?.phase === "mc", chosen: solo.chosen, onPick: solo.answer }}
            />
          </Reveal>
        </OpeningSwap>
        {poll && (phone ? <PhonePoll {...poll} night={night} /> : <PollPage {...poll} />)}
        {solo && ac.status === "question" && ac.live?.phase === "spell" && <SoloSpell room={solo.spell} origin={lessonOrigin} />}
        {solo && ac.status === "question" && ac.live?.phase === "machine" && <SoloWrite room={solo.pad} onFinish={ac.finishWriting} />}
        {solo && ac.status === "question" && !!ac.live && !phone && ["ask", "speak", "marking", "spoken"].includes(ac.live.phase) && <SoloTalk talk={solo.talk} />}
        {solo && ac.status === "question" && ac.live?.phase === "heard" && <SoloHeard talk={solo.talk} />}
        {asksMic && ac.status === "ready" && solo.mic !== "checking" && <SoloMicCard solo={solo} />}
        {ac.result && <ResultPage view={ac.result} />}
        {ac.tutor && <TutorPage view={ac.tutor} />}
        {!solo && !!ac.live?.names.length && (
          <View pointerEvents="none" style={sh.names} testID="lesson-names">
            {ac.live.names.map((name, index) => (
              <Pop key={`${name}-${index}`} style={[s.name, { backgroundColor: tokens.color.primary }, tokens === TOKENS.default && sh.namePop]}>
                <Text style={[s.nameText, { fontSize: tokens.font.title }, tokens === TOKENS.default && sh.namePopText]}>👋 {name}</Text>
              </Pop>
            ))}
          </View>
        )}
        {/* The practice page has a QR code of its own: only one to scan. */}
        {!practiceOpen && !solo && <JoinCorner roomId={roomId} locale={lessonLocale} note={ac.lecture ? t("host.autoclassScanToAsk") : ""} />}
      </>
    </LessonShell>
  );
  return paper ? <ThemeProvider variant="paper-collage">{frame}</ThemeProvider> : frame;
}

// The QR code and room code in the top right for the whole lesson, so someone who comes in late can
// always scan in: the waiting room's ticket, small. It grows with the stage, so the back row can scan it too.
// `note` says what the phone is for in a lecture.
function JoinCorner({ roomId, locale, note }: { roomId: string; locale: string; note?: string }) {
  const { t } = useI18n();
  const { api, origin } = useHostSession();
  const { u } = useStageTokens();
  const adult = useAdultLook();
  const url = useJoinUrl(api, origin, roomId, locale);
  if (!url) return null;
  const size = Math.round(Math.max(104, 8.4 * u));
  const k = size / 104;
  return (
    <View pointerEvents="none" testID="lesson-join-qr" style={[{ position: "absolute", top: 10, right: 10, zIndex: 20, alignItems: "center", paddingTop: 8 * k, paddingHorizontal: 8 * k, paddingBottom: 3 * k, borderRadius: (adult ? 10 : 18) * k, backgroundColor: CREAM }, web({ boxShadow: "0 2px 9px rgba(20,10,50,0.28)" })]}>
      {!!note && (
        <T size={15 * k} color={C.title} style={{ width: size, lineHeight: 19 * k, marginBottom: 4 * k, textAlign: "center" }}>
          {note}
        </T>
      )}
      <QrCode value={url} size={size} label={note || t("waiting.scanToJoin")} />
      <T size={19 * k} color={adult ? "#09695F" : C.primaryDeep} lines={1} style={{ letterSpacing: 1.5 * k, lineHeight: 26 * k }}>
        {formatRoomCode(roomId)}
      </T>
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
  // The answers are in: the strip stays full, in a calm colour, while they are marked or talked about.
  const settled = !solo && live.answered > 0 && ["marking", "spoken", "voted"].includes(live.phase);
  const share = settled ? 1 : counting ? Math.min(1, live.answered / live.total) : 0;
  return (
    <Bump count={counting ? live.answered : 0} style={s.strip} testID="lesson-live">
      {share > 0 && <StripFill share={share} level={settled ? "done" : fillLevel(share)} />}
      <LinearGradient colors={tokens === TOKENS.default ? ["#A1268E", "#743C9B"] : [tokens.color.primary, tokens.color.primary]} style={s.stripIcon}>
        <LessonIcon name={stripIcon(live, !!solo)} size={s.stripIcon.height * 0.56} color="#FFFFFF" />
      </LinearGradient>
      <Text style={[s.stripText, share > 0 && s.stripOnFill]} numberOfLines={2} accessibilityLiveRegion="polite">
        {text}
      </Text>
      <View style={{ flex: 1 }} />
      {left != null && !live.everyone && (
        <View testID="lesson-clock">
          <Clock seconds={left} size={s.stripIcon.height} urgent={5} ink={tokens.color.ink} />
        </View>
      )}
    </Bump>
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

// The poll of one player on a phone on its side: the question beside its answers, in the room between the buttons.
function PhonePoll({ poll, onPick, waiting = false, night = false }: { night?: boolean; poll: PollView; onPick(index: number): void; waiting?: boolean }) {
  const { tokens } = useStageTokens();
  return (
    <View style={{ position: "absolute", inset: 0, borderRadius: 16, backgroundColor: night ? undefined : tokens.color.surface }} testID="poll-hands">
      <PhoneAsk question={poll.question} night={night}>
        <PhoneChoices
          night={night}
          choices={poll.options.map((text, i) => ({ text, mark: String.fromCharCode(65 + i), look: poll.picked == null ? "idle" : poll.picked === i ? "picked" : "dim", testID: `hands-option-${i}` }))}
          open={poll.picked == null && !waiting}
          onPick={onPick}
        />
      </PhoneAsk>
    </View>
  );
}

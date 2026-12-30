// The one entry point Lango 3.0 and the guest web render: the whole student
// side of a class, from the room code to the end of class.
// No router and no native module beyond what Lango 3.0 already ships.
import { useEffect, useMemo, useRef, useState } from "react";
import { createI18n, lookLocale, lookupStudentRoom, normalizePin, pinOf, type Seat } from "@lango/core";
import en from "@lango/core/i18n/en";
import yue from "@lango/core/i18n/yue";
import zhTW from "@lango/core/i18n/zh-TW";
import ja from "@lango/core/i18n/ja";
import zhCN from "@lango/core/i18n/zh-CN";
import elderly from "@lango/core/i18n/hk-elderly";
import familyPhone from "@lango/core/i18n/family-phone";
import { View, useWindowDimensions } from "react-native";
import { I18nProvider, ThemeProvider, defaultOrigin, type Variant } from "@lango/ui";
import { WritingPractice, writingAvailable, writingT } from "@lango/writing";
import { usePlayerRoom } from "./usePlayerRoom.ts";
// No extension: Metro picks recorder.native.ts on iOS and Android.
import { useRecorder as useDefaultRecorder } from "./audio/recorder";
import type { UseRecorder } from "./audio/types.ts";
import { useBuzzIn } from "./activities/useBuzzIn.ts";
import { useOpenAnswer } from "./activities/useOpenAnswer.ts";
import { useAppliance, usePoll, useReactions, useSpell, useTutor } from "./activities/useOverlays.ts";
import { useMicCard } from "./activities/useMicCard.ts";
import { useReward } from "./activities/useReward.ts";
import { useClassReport } from "./report/useClassReport.ts";
import { useReportTicket } from "./report/useReportTicket.ts";
import { ReportCard } from "./screens/ReportCard.tsx";
import { defaultSeatStore, type SeatStore } from "./device/seatStore.ts";
// No extension: Metro picks useKeepAwake.native.ts on iOS and Android.
import { useKeepAwake } from "./device/useKeepAwake";
import { useNoTextSelect } from "./device/useNoTextSelect.ts";
import { BuzzInScreen } from "./screens/BuzzInScreen.tsx";
import { OpenAnswerBar, OpenAnswerScreen, openAnswerCanRecord } from "./screens/OpenAnswerScreen.tsx";
import { AppliancePanel, MicCard, PollPanel, ReactionsButton, SpellPanel, DockButton, type DockRecord } from "./screens/Overlays.tsx";
import { UpNextCard } from "./screens/UpNextCard.tsx";
import { RewardPop, RewardTotalCard } from "./screens/RewardPop.tsx";
import { Button, Card, HintBar, Page } from "./screens/kit.tsx";
import { JoinForm } from "./screens/JoinForm.tsx";
import { ClassStatus, GetAppCard, PracticeCard, SignUpCard, StatusScreen } from "./screens/StatusScreen.tsx";
import { QuestionScreen } from "./screens/QuestionScreen.tsx";
import { ResultScreen } from "./screens/ResultScreen.tsx";
import { FastResultsScreen, FinishedScreen } from "./screens/FinishedScreen.tsx";

const MESSAGES = { en, yue, "zh-TW": zhTW, "zh-CN": zhCN, ja };

// Screens that start at the top of the phone, so the clock and the question do not move about.
const ACTIVITY_SCREENS = new Set(["question", "results", "finished", "fastResults", "activity"]);

export type JoinRoomProps = {
  // From the QR link (?room=) or typed by the student.
  initialPin?: string;
  initialName?: string;
  // Signed-in students (Lango 3.0) join with their id; guests type a name.
  studentId?: string;
  // Forces a look; otherwise the room's (the host picks elderly mode).
  variant?: Variant;
  // The class's look as the QR link gives it ("elderly"), until the room says its own.
  initialTheme?: string;
  // Server origin; the guest web uses its own page origin.
  origin?: string;
  // Used when the room has not said its language yet.
  locale?: string;
  onJoined?: (seat: { roomId: string; userId: string; displayName: string }) => void;
  onEnded?: () => void;
  // The microphone for spoken answers; Lango 3.0 can pass its own recorder.
  useRecorder?: UseRecorder;
  // Where the seat is kept between visits; the web default is localStorage,
  // the app default only memory (Lango 3.0 can pass its own).
  seatStore?: SeatStore;
  // Guests see "Download Lango 3.0" on the class-ended screen when this is set.
  appDownloadUrl?: string;
};

export function JoinRoom({ initialPin = "", initialName = "", studentId = "", variant, initialTheme = "", origin = defaultOrigin(), locale, onJoined, onEnded, useRecorder = useDefaultRecorder, seatStore, appDownloadUrl }: JoinRoomProps) {
  const room = usePlayerRoom({ origin });
  const { state } = room;
  const { height } = useWindowDimensions();
  useNoTextSelect();
  const recorder = useRecorder();
  const buzzIn = useBuzzIn(room.session, state, recorder);
  const openAnswer = useOpenAnswer(room.session, state, recorder, room.serverClock);
  const poll = usePoll(room.session, state);
  const spell = useSpell(room.session, state);
  const appliance = useAppliance(room.session, state);
  const reactions = useReactions(room.session, state);
  const tutor = useTutor(room.session, state, recorder, { onAnswered: openAnswer.apply });
  const mic = useMicCard(recorder, state);
  const reward = useReward(room.session, state);
  const classReport = useClassReport(room.session, state, openAnswer);
  const reportTicket = useReportTicket(room.session, state.seat?.roomId || "");
  const store = useMemo(() => seatStore || defaultSeatStore(), [seatStore]);
  useKeepAwake(!!state.seat && state.screen.name !== "ended");
  const look = state.look;
  const theme = look.theme || (state.seat ? "" : initialTheme);
  const elderlyLook = variant ? variant === "hk-elderly" : theme === "elderly";
  // The room's look (join.js): "standard" is the big screen's night sky, "mist" and elderly the plain
  // light page. A look forced by the app (Lango 3.0) stays plain.
  const night = !variant && theme === "";
  // The lessons for adult learners (Lango IELTS): navy, cream and teal, with the grown-up Tommy.
  const adultLook = variant ? variant === "workplace" : theme === "workplace";
  // Before the room has said its language (the join form) it is the link's `lang`, then the browser's.
  // A room that sent only a look ("mist") has not picked a language, so that does not make it English.
  const roomHasLanguage = !!look.uiLocale || look.theme === "elderly";
  const activeLocale = roomHasLanguage ? lookLocale(look) : locale || (elderlyLook ? "yue" : "en");
  const i18n = useMemo(
    () => createI18n({ locale: activeLocale, messages: MESSAGES, overlays: [elderlyLook ? elderly[activeLocale] : undefined, look.family ? familyPhone[activeLocale] : undefined] }),
    [activeLocale, elderlyLook, look.family]
  );

  // Straight in when the link already says who the student is (join.js initRoomJoin),
  // or back into the seat this device last had in that room (a reload, the app
  // coming back): the same id, so the name is not "already taken".
  const autoJoined = useRef(false);
  const [stored, setStored] = useState<Seat | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    store.load().then(
      (seat) => live && setStored(seat),
      () => live && setStored(null)
    );
    return () => {
      live = false;
    };
  }, [store]);
  // Lango 3.0 opens /join.html?studentId=… with no room code: find the student's open class
  // (join.js initStudentIdJoin), and keep looking every 15s while there is none.
  const sid = studentId.trim();
  const findsRoom = !!sid && !pinOf(initialPin);
  const [lookup, setLookup] = useState<{ status: "idle" | "finding" | "none" | "error"; attempt: number }>({
    status: findsRoom ? "finding" : "idle",
    attempt: 0,
  });
  const findAgain = (show: boolean) => setLookup((prev) => ({ status: show ? "finding" : prev.status, attempt: prev.attempt + 1 }));
  const searching = lookup.status !== "idle";
  const storedTried = useRef(false);
  useEffect(() => {
    if (!findsRoom || !searching || stored === undefined) return;
    const controller = new AbortController();
    const settle = (status: "none" | "error") => {
      if (controller.signal.aborted) return;
      // A reload after the class: back into the seat this device last had.
      if (!storedTried.current && stored && stored.userId.toLowerCase() === sid.toLowerCase()) {
        storedTried.current = true;
        autoJoined.current = true;
        setLookup((prev) => ({ ...prev, status: "idle" }));
        room.join(stored.roomId, initialName.trim() || stored.displayName, stored.userId);
      } else setLookup((prev) => ({ ...prev, status }));
    };
    lookupStudentRoom(origin, sid, { signal: controller.signal }).then(
      (found) => {
        if (controller.signal.aborted) return;
        if (!found) return settle("none");
        autoJoined.current = true;
        setLookup((prev) => ({ ...prev, status: "idle" }));
        room.join(found.roomId, found.displayName || initialName, found.userId);
      },
      () => settle("error")
    );
    return () => controller.abort();
  }, [findsRoom, searching, lookup.attempt, stored, sid, origin, room.join]);
  useEffect(() => {
    if (lookup.status !== "none" && lookup.status !== "error") return;
    const timer = setTimeout(() => findAgain(false), 15000);
    return () => clearTimeout(timer);
  }, [lookup]);

  useEffect(() => {
    if (findsRoom || autoJoined.current || stored === undefined) return;
    const pin = normalizePin(initialPin);
    const sameRoom = !!stored && (!pin || stored.roomId === pin);
    if (studentId && pin.length === 6) {
      autoJoined.current = true;
      room.join(pin, initialName, studentId);
    } else if (sameRoom && stored) {
      autoJoined.current = true;
      room.join(stored.roomId, initialName.trim() || stored.displayName, stored.userId);
    } else if (pin.length === 6 && initialName.trim()) {
      autoJoined.current = true;
      room.join(pin, initialName, "");
    }
  }, [stored, initialPin, initialName, studentId, room.join]);

  const seatKey = state.seat ? `${state.seat.roomId}:${state.seat.userId}:${state.seat.displayName}` : "";
  useEffect(() => {
    if (!state.seat) return;
    store.save(state.seat).catch(() => {});
    onJoined?.(state.seat);
  }, [seatKey]);
  // A finished class, or a seat the room no longer takes: forget it.
  const joinError = state.screen.name === "join" && !!(state.screen.errorKey || state.screen.error);
  useEffect(() => {
    if (state.screen.name === "ended" || joinError) store.clear().catch(() => {});
  }, [state.screen.name, joinError, store]);
  // The writing practice (stroke order), open from the join form and before a class: a student
  // practises on their own phone. A class that starts (the room joins) takes over the page.
  const [practising, setPractising] = useState(false);
  // Chinese writing practice has English and Chinese words only; a Japanese class (the Christmas Japanese +
  // English lesson) does not offer it, nor does a lesson for adults.
  const practice = writingAvailable && !adultLook && !/^ja/i.test(activeLocale) ? () => setPractising(true) : undefined;
  const ended = state.screen.name === "ended";
  useEffect(() => {
    if (ended) onEnded?.();
  }, [ended]);

  const playerId = state.quizPlayerId || state.seat?.userId || "";
  const screen = state.screen;
  // Where the student speaks an answer, the big round button at the bottom records it.
  const dockRecord: DockRecord | null =
    screen.name !== "activity" ? null
    : screen.kind === "openAnswer" && openAnswerCanRecord(openAnswer) ? { ...openAnswer.record, onPress: openAnswer.toggleRecord }
    : screen.kind === "buzzin" && buzzIn.view.kind === "myTurn" ? { ...buzzIn.record, disabled: buzzIn.view.waitingForTommy, onPress: buzzIn.toggleRecord }
    : null;
  const pad = practising && writingAvailable ? <WritingPractice locale={activeLocale} onExit={() => setPractising(false)} maxCanvas={elderlyLook ? 440 : 360} /> : null;
  let body;
  switch (screen.name) {
    case "join":
      if (searching) {
        body = pad || (
          <>
            <StatusScreen
              titleKey="join.classTitle"
              statusKey={lookup.status === "finding" ? "join.findingClass" : lookup.status === "none" ? "join.noClassOpen" : "join.connectFail"}
              action={lookup.status === "finding" ? undefined : { labelKey: "join.retry", onPress: () => findAgain(true) }}
            />
            {!!practice && (
              <Card>
                <Button label={writingT(activeLocale)("entry")} onPress={practice} quiet testID="join-practice" />
              </Card>
            )}
          </>
        );
        break;
      }
      // The form is only hidden while the student practises: the name and room code they typed are still
      // there when they come back.
      body = (
        <>
          <View style={pad ? { display: "none" } : null}>
            <JoinForm
              initialPin={screen.draft?.pin ?? state.seat?.roomId ?? initialPin}
              initialName={screen.draft?.name ?? state.seat?.displayName ?? initialName}
              errorKey={screen.errorKey}
              error={screen.error}
              onJoin={(pin, name) => room.join(pin, name, studentId)}
              origin={origin}
              onPractice={practice}
            />
          </View>
          {pad}
        </>
      );
      break;
    case "joining":
      body = <StatusScreen titleKey="join.joiningTitle" statusKey="join.joiningRoom" />;
      break;
    case "waiting":
    case "watch":
      body = <ClassStatus screen={screen} roomId={state.seat?.roomId || ""} origin={origin} tutor={tutor} name={state.seat?.displayName || ""} />;
      break;
    case "activity":
      if (screen.kind === "buzzin") body = <BuzzInScreen room={buzzIn} title={screen.title} clock={room.serverClock} myName={state.seat?.displayName} />;
      else if (screen.kind === "openAnswer") body = <OpenAnswerScreen room={openAnswer} title={screen.title} />;
      else body = <StatusScreen title={screen.title} titleKey="join.watchTitle" statusKey="join.watchStatus" />;
      break;
    case "question":
      body = (
        <QuestionScreen
          phase={screen.phase}
          question={screen.question}
          answerIndex={screen.answerIndex}
          feedbackKey={screen.feedbackKey}
          secondsLeft={room.secondsLeft}
          asking={tutor.shown}
          origin={origin}
          onAnswer={room.answer}
        />
      );
      break;
    case "results":
      body = (
        <ResultScreen
          question={screen.question}
          correctIndex={screen.correctIndex}
          mine={screen.mine}
          leaderboard={screen.leaderboard}
          playerId={playerId}
          origin={origin}
        />
      );
      break;
    case "fastResults":
      body = <FastResultsScreen answerReview={screen.answerReview} answerHistory={screen.answerHistory} leaderboard={screen.leaderboard} playerId={playerId} />;
      break;
    case "finished":
      // A lesson for adults ranks nobody: with no scores in the class there is no empty board to show.
      if (adultLook && !screen.exerciseLeaderboard.length) {
        body = <ClassStatus screen={{ name: "watch", title: "" }} roomId="" origin={origin} tutor={tutor} name="" />;
        break;
      }
      body = (
        <FinishedScreen
          exerciseLeaderboard={screen.exerciseLeaderboard}
          semesterLeaderboard={screen.semesterLeaderboard}
          accuracyLeaderboard={screen.accuracyLeaderboard}
          totalQuestions={screen.totalQuestions}
          playerId={playerId}
        />
      );
      break;
    case "ended":
      body = (
        <>
          <StatusScreen titleKey="join.endedTitle" statusKey={screen.statusKey} action={{ labelKey: "join.rejoin", onPress: () => { room.leave(); if (findsRoom) findAgain(true); } }} />
          {!!look.practice && <PracticeCard practice={look.practice} />}
          <RewardTotalCard room={reward} />
          <ReportCard data={classReport} name={state.seat?.displayName || ""} corn={reward.total} ticket={reportTicket} origin={origin} practice={look.practice?.title} />
          {!studentId && !!look.signUp && <SignUpCard url={look.signUp} />}
          {/* The practice button already opens the app. */}
          {!studentId && !look.practice && !!appDownloadUrl && <GetAppCard url={appDownloadUrl} />}
        </>
      );
      break;
  }

  // On the big screen now: the phones have the button at once, with no need to scan.
  const practiceNow = !!look.practice?.open && (screen.name === "watch" || screen.name === "waiting" || screen.name === "finished");
  if (practiceNow) {
    const card = <PracticeCard practice={look.practice!} />;
    // Alone on the page, so the round Ask Tommy button never sits on it; under the class's board when there is one.
    body = screen.name === "finished" && screen.exerciseLeaderboard.length ? <>{body}{card}</> : card;
  }

  return (
    <ThemeProvider variant={elderlyLook ? "hk-elderly" : adultLook ? "workplace" : "default"}>
      <I18nProvider i18n={i18n}>
        <Page
          night={night}
          footer={
            !night ? undefined
            : screen.name === "question" && height >= 720 && screen.phase === "open" && screen.answerIndex === null ? <HintBar hintKey="join.barListenHint" />
            : screen.name === "activity" && screen.kind === "openAnswer" ? <OpenAnswerBar room={openAnswer} />
            : undefined
          }
          top={ACTIVITY_SCREENS.has(screen.name)}
          screenKey={`${screen.name} ${screen.name === "question" ? screen.question.questionIndex : ""}`}
          cueBelow={screen.name === "question" && screen.answerIndex === null}
          dock={<DockButton room={tutor} record={dockRecord} inline={ACTIVITY_SCREENS.has(screen.name)} />}
          // The waiting and watch cards sit in the middle, clear of the floating button, except on a short phone.
          reserveBottom={(screen.name === "watch" || screen.name === "waiting") && tutor.shown && height < 720 ? 150 : 0}
          // The waiting card shows the student's face and name itself.
          name={screen.name === "ended" || screen.name === "waiting" ? "" : state.seat?.displayName}
          offline={!!state.seat && !state.connected && screen.name !== "ended"}
          overlay={
            <>
              <SpellPanel room={spell} />
              <AppliancePanel room={appliance} />
              <PollPanel room={poll} />
              <MicCard room={mic} />
              <UpNextCard info={room.upNext} origin={origin} />
              <RewardPop room={reward} />
            </>
          }
        >
          {body}
          {/* Out of the way of the meter while a question to Tommy is being recorded. */}
          {!tutor.busy && <ReactionsButton room={reactions} />}
        </Page>
      </I18nProvider>
    </ThemeProvider>
  );
}

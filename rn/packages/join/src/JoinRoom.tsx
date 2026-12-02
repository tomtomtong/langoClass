// The one entry point Lango 3.0 and the guest web render: the whole student
// side of a class, from the room code to the end of class.
// No router and no native module beyond what Lango 3.0 already ships.
import { useEffect, useMemo, useRef, useState } from "react";
import { createI18n, lookLocale, normalizePin, type Seat } from "@lango/core";
import en from "@lango/core/i18n/en";
import yue from "@lango/core/i18n/yue";
import zhTW from "@lango/core/i18n/zh-TW";
import zhCN from "@lango/core/i18n/zh-CN";
import elderly from "@lango/core/i18n/hk-elderly";
import { I18nProvider, ThemeProvider, defaultOrigin, type Variant } from "@lango/ui";
import { usePlayerRoom } from "./usePlayerRoom.ts";
// No extension: Metro picks recorder.native.ts on iOS and Android.
import { useRecorder as useDefaultRecorder } from "./audio/recorder";
import type { UseRecorder } from "./audio/types.ts";
import { useBuzzIn } from "./activities/useBuzzIn.ts";
import { useOpenAnswer } from "./activities/useOpenAnswer.ts";
import { usePoll, useReactions, useSpell, useTutor } from "./activities/useOverlays.ts";
import { useMicCard } from "./activities/useMicCard.ts";
import { defaultSeatStore, type SeatStore } from "./device/seatStore.ts";
// No extension: Metro picks useKeepAwake.native.ts on iOS and Android.
import { useKeepAwake } from "./device/useKeepAwake";
import { BuzzInScreen } from "./screens/BuzzInScreen.tsx";
import { OpenAnswerBar, OpenAnswerScreen } from "./screens/OpenAnswerScreen.tsx";
import { MicCard, PollPanel, ReactionsButton, SpellPanel, TutorAsk, TutorBar, TutorPanel } from "./screens/Overlays.tsx";
import { UpNextCard } from "./screens/UpNextCard.tsx";
import { ListenBar, Page } from "./screens/kit.tsx";
import { JoinForm } from "./screens/JoinForm.tsx";
import { GetAppCard, StatusScreen } from "./screens/StatusScreen.tsx";
import { QuestionScreen } from "./screens/QuestionScreen.tsx";
import { ResultScreen } from "./screens/ResultScreen.tsx";
import { FastResultsScreen, FinishedScreen } from "./screens/FinishedScreen.tsx";

const MESSAGES = { en, yue, "zh-TW": zhTW, "zh-CN": zhCN };

export type JoinRoomProps = {
  // From the QR link (?room=) or typed by the student.
  initialPin?: string;
  initialName?: string;
  // Signed-in students (Lango 3.0) join with their id; guests type a name.
  studentId?: string;
  // Forces a look; otherwise the room's (the host picks elderly mode).
  variant?: Variant;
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

export function JoinRoom({ initialPin = "", initialName = "", studentId = "", variant, origin = defaultOrigin(), locale, onJoined, onEnded, useRecorder = useDefaultRecorder, seatStore, appDownloadUrl }: JoinRoomProps) {
  const room = usePlayerRoom({ origin });
  const { state } = room;
  const recorder = useRecorder();
  const buzzIn = useBuzzIn(room.session, state, recorder);
  const openAnswer = useOpenAnswer(room.session, state, recorder, room.serverClock);
  const poll = usePoll(room.session, state);
  const spell = useSpell(room.session, state);
  const reactions = useReactions(room.session, state);
  const tutor = useTutor(room.session, state, recorder);
  const mic = useMicCard(recorder, state);
  const store = useMemo(() => seatStore || defaultSeatStore(), [seatStore]);
  useKeepAwake(!!state.seat && state.screen.name !== "ended");
  const look = state.look;
  const elderlyLook = variant ? variant === "hk-elderly" : look.theme === "elderly";
  // The room's look (join.js): "standard" has the photo behind it, "mist" and elderly the plain
  // light-blue page. A look forced by the app (Lango 3.0) stays plain.
  const backdrop = !variant && look.theme === "" ? `${origin.replace(/\/+$/, "")}/assets/BG/${encodeURIComponent("Quick Questions - question.png")}` : "";
  const activeLocale = look.uiLocale || look.theme ? lookLocale(look) : locale || (elderlyLook ? "yue" : "en");
  const i18n = useMemo(
    () => createI18n({ locale: activeLocale, messages: MESSAGES, overlays: elderlyLook ? [elderly[activeLocale]] : [] }),
    [activeLocale, elderlyLook]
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
  useEffect(() => {
    if (autoJoined.current || stored === undefined) return;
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
  const ended = state.screen.name === "ended";
  useEffect(() => {
    if (ended) onEnded?.();
  }, [ended]);

  const playerId = state.quizPlayerId || state.seat?.userId || "";
  const screen = state.screen;
  let body;
  switch (screen.name) {
    case "join":
      body = (
        <JoinForm
          initialPin={state.seat?.roomId || initialPin}
          initialName={state.seat?.displayName || initialName}
          errorKey={screen.errorKey}
          error={screen.error}
          onJoin={(pin, name) => room.join(pin, name, studentId)}
          origin={origin}
        />
      );
      break;
    case "joining":
      body = <StatusScreen titleKey="join.joiningTitle" statusKey="join.joiningRoom" />;
      break;
    case "waiting":
      body = <StatusScreen titleKey="join.waitingTitle" statusKey={screen.statusKey} big />;
      break;
    case "watch":
      body = (
        <>
          <StatusScreen title={screen.title} titleKey="join.watchTitle" statusKey="join.watchStatus" />
          {!backdrop && <TutorAsk room={tutor} />}
        </>
      );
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
          elderly={elderlyLook}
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
          elderly={elderlyLook}
          origin={origin}
        />
      );
      break;
    case "fastResults":
      body = <FastResultsScreen answerReview={screen.answerReview} answerHistory={screen.answerHistory} leaderboard={screen.leaderboard} playerId={playerId} elderly={elderlyLook} />;
      break;
    case "finished":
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
          <StatusScreen titleKey="join.endedTitle" statusKey={screen.statusKey} action={{ labelKey: "join.rejoin", onPress: room.leave }} />
          {!studentId && !!appDownloadUrl && <GetAppCard url={appDownloadUrl} />}
        </>
      );
      break;
  }

  return (
    <ThemeProvider variant={elderlyLook ? "hk-elderly" : "default"}>
      <I18nProvider i18n={i18n}>
        <Page
          backdrop={backdrop}
          footer={!backdrop ? undefined : screen.name === "question" ? <ListenBar /> : screen.name === "activity" && screen.kind === "openAnswer" ? <OpenAnswerBar room={openAnswer} /> : screen.name === "watch" ? <TutorBar room={tutor} /> : undefined}
          top={!!backdrop && (screen.name === "question" || screen.name === "waiting" || screen.name === "finished" || screen.name === "fastResults" || (screen.name === "activity" && (screen.kind === "buzzin" || screen.kind === "openAnswer")))}
          name={screen.name === "ended" ? "" : state.seat?.displayName}
          offline={!!state.seat && !state.connected && screen.name !== "ended"}
          overlay={
            <>
              <ReactionsButton room={reactions} aboveBar={backdrop && screen.name === "watch" && tutor.shown ? 186 : 0} />
              <TutorPanel room={tutor} />
              <SpellPanel room={spell} />
              <PollPanel room={poll} />
              <MicCard room={mic} />
              <UpNextCard info={room.upNext} origin={origin} />
            </>
          }
        >
          {body}
        </Page>
      </I18nProvider>
    </ThemeProvider>
  );
}

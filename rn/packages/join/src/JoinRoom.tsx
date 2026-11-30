// The one entry point Lango 3.0 and the guest web render: the whole student
// side of a class, from the room code to the end of class.
// No router and no native module beyond what Lango 3.0 already ships.
import { useEffect, useMemo, useRef } from "react";
import { createI18n, lookLocale, normalizePin } from "@lango/core";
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
import { BuzzInScreen } from "./screens/BuzzInScreen.tsx";
import { OpenAnswerScreen } from "./screens/OpenAnswerScreen.tsx";
import { PollPanel, ReactionsButton, SpellPanel, TutorAsk, TutorPanel } from "./screens/Overlays.tsx";
import { Page } from "./screens/kit.tsx";
import { JoinForm } from "./screens/JoinForm.tsx";
import { StatusScreen } from "./screens/StatusScreen.tsx";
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
};

export function JoinRoom({ initialPin = "", initialName = "", studentId = "", variant, origin = defaultOrigin(), locale, onJoined, onEnded, useRecorder = useDefaultRecorder }: JoinRoomProps) {
  const room = usePlayerRoom({ origin });
  const { state } = room;
  const recorder = useRecorder();
  const buzzIn = useBuzzIn(room.session, state, recorder);
  const openAnswer = useOpenAnswer(room.session, state, recorder, room.serverClock);
  const poll = usePoll(room.session, state);
  const spell = useSpell(room.session, state);
  const reactions = useReactions(room.session, state);
  const tutor = useTutor(room.session, state, recorder);
  const look = state.look;
  const elderlyLook = variant ? variant === "hk-elderly" : look.theme === "elderly";
  const activeLocale = look.uiLocale || look.theme ? lookLocale(look) : locale || (elderlyLook ? "yue" : "en");
  const i18n = useMemo(
    () => createI18n({ locale: activeLocale, messages: MESSAGES, overlays: elderlyLook ? [elderly[activeLocale]] : [] }),
    [activeLocale, elderlyLook]
  );

  // Straight in when the link already says who the student is (join.js initRoomJoin).
  const autoJoined = useRef(false);
  useEffect(() => {
    if (autoJoined.current) return;
    if (normalizePin(initialPin).length === 6 && (initialName.trim() || studentId)) {
      autoJoined.current = true;
      room.join(initialPin, initialName, studentId);
    }
  }, [initialPin, initialName, studentId, room.join]);

  const seatKey = state.seat ? `${state.seat.roomId}:${state.seat.userId}` : "";
  useEffect(() => {
    if (state.seat) onJoined?.(state.seat);
  }, [seatKey]);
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
        />
      );
      break;
    case "joining":
      body = <StatusScreen titleKey="join.joiningTitle" statusKey="join.joiningRoom" />;
      break;
    case "waiting":
      body = <StatusScreen titleKey="join.waitingTitle" statusKey={screen.statusKey} />;
      break;
    case "watch":
      body = (
        <>
          <StatusScreen title={screen.title} titleKey="join.watchTitle" statusKey="join.watchStatus" />
          <TutorAsk room={tutor} />
        </>
      );
      break;
    case "activity":
      if (screen.kind === "buzzin") body = <BuzzInScreen room={buzzIn} title={screen.title} clock={room.serverClock} />;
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
      body = <StatusScreen titleKey="join.endedTitle" statusKey={screen.statusKey} action={{ labelKey: "join.rejoin", onPress: room.leave }} />;
      break;
  }

  return (
    <ThemeProvider variant={elderlyLook ? "hk-elderly" : "default"}>
      <I18nProvider i18n={i18n}>
        <Page
          name={screen.name === "ended" ? "" : state.seat?.displayName}
          offline={!!state.seat && !state.connected && screen.name !== "ended"}
          overlay={
            <>
              <ReactionsButton room={reactions} />
              <TutorPanel room={tutor} />
              <SpellPanel room={spell} />
              <PollPanel room={poll} />
            </>
          }
        >
          {body}
        </Page>
      </I18nProvider>
    </ThemeProvider>
  );
}

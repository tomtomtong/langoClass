// A lesson at home (app/autoclass.tsx LessonStage), and the page after it: play it again or go on to the next one
// in the same room, so nobody has to scan again. A solo player answers on this page and has no waiting room.
import { useCallback, useState } from "react";
import { Redirect } from "expo-router";
import { Autoclass } from "@lango/core";
import { useI18n } from "@lango/ui";
import { AdultLook } from "../../src/AdultLesson.tsx";
import { useHostSession } from "../../src/HostSession.tsx";
import { savePlace } from "../../src/familyAccount.ts";
import { nextLesson, useFamilyLessons, useLessonInfo, useStartFamily } from "../../src/familyLessons.ts";
import { FamilyEnd } from "../../src/stage/FamilyEnd.tsx";
import { nav } from "../../src/stage/Transition.tsx";
import { useSoloSeat } from "../../src/useSoloSeat.ts";
import { LessonStage } from "../autoclass.tsx";

export default function FamilyLesson() {
  const { t } = useI18n();
  const { api, room, course, origin, phoneLook, run, endRoom, openSolo, lessonFrom, setLessonFrom, finishFamily } = useHostSession();
  const { data: lessons } = useFamilyLessons();
  const { open, start, opening, error } = useStartFamily();
  const { info } = useLessonInfo();
  const [round, setRound] = useState(0);
  const seat = useSoloSeat({ origin, roomId: room.roomId, name: t("play.me"), on: openSolo && room.hosted });
  const home = useCallback(() => void endRoom().then(() => nav.replace("/play")), [endRoom]);
  if (!room.roomId || !course?.lessonId) return <Redirect href="/play" />;
  const next = nextLesson(lessons?.filter((item) => item.lessonId === course.lessonId || info(item).gate === "yes") || null, course);
  const lessonId = course.lessonId;
  const place = (step: { scene: number } | { tally: Autoclass.SoloTally | null }) => {
    const done = "tally" in step;
    setLessonFrom(done ? 0 : step.scene);
    if (done) finishFamily();
    // Stars are for the whole lesson played alone.
    savePlace(api, lessonId, done ? { stars: openSolo && step.tally?.total ? Autoclass.soloStars(step.tally) : 0 } : step);
  };
  return (
    <AdultLook on={Autoclass.isAdultLesson(course.lessonId)}>
      <LessonStage
        key={`${course.lessonId}:${round}`}
        lessonId={course.lessonId}
        lessonLocale={phoneLook.uiLocale}
        groupCode="off"
        hostLook={phoneLook}
        lessonOrigin={process.env.EXPO_PUBLIC_LANGO_LESSON_ORIGIN || origin}
        socket={run.socket}
        roomId={room.roomId}
        participants={room.participants}
        onLeave={openSolo ? home : () => nav.replace("/play/waiting")}
        onDone={openSolo ? home : () => nav.replace("/play/waiting")}
        solo={openSolo ? seat : undefined}
        from={lessonFrom}
        onPlace={place}
        end={({ totals, tally, practice, stop }) => (
          <FamilyEnd
            course={course}
            totals={totals}
            solo={openSolo ? tally : undefined}
            practice={practice}
            next={next}
            busy={opening}
            error={error}
            onAgain={() => void stop().then(() => open(course, true)).then((ok) => ok && setRound((n) => n + 1))}
            onNext={() => next && void stop().then(() => start(next, true))}
            onHome={() => void stop().then(home)}
          />
        )}
      />
    </AdultLook>
  );
}

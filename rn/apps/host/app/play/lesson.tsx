// A lesson at home (app/autoclass.tsx LessonStage), and the page after it: play it again or go on to the next one
// in the same room, so nobody has to scan again.
import { useState } from "react";
import { Redirect } from "expo-router";
import { Autoclass } from "@lango/core";
import { AdultLook } from "../../src/AdultLesson.tsx";
import { useHostSession } from "../../src/HostSession.tsx";
import { nextLesson, useFamilyLessons, useStartFamily } from "../../src/familyLessons.ts";
import { FamilyEnd } from "../../src/stage/FamilyEnd.tsx";
import { nav } from "../../src/stage/Transition.tsx";
import { LessonStage } from "../autoclass.tsx";

export default function FamilyLesson() {
  const { room, course, origin, phoneLook, run, endRoom } = useHostSession();
  const { data: lessons } = useFamilyLessons();
  const { start, opening, error } = useStartFamily();
  const [round, setRound] = useState(0);
  if (!room.roomId || !course?.lessonId) return <Redirect href="/play" />;
  const next = nextLesson(lessons, course);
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
        onLeave={() => nav.replace("/play/waiting")}
        onDone={() => nav.replace("/play/waiting")}
        end={({ totals, practice, stop }) => (
          <FamilyEnd
            course={course}
            totals={totals}
            practice={practice}
            next={next}
            busy={opening}
            error={error}
            onAgain={() => void stop().then(() => setRound((n) => n + 1))}
            onNext={() => next && void stop().then(() => start(next))}
            onHome={() => void stop().then(endRoom).then(() => nav.replace("/play"))}
          />
        )}
      />
    </AdultLook>
  );
}

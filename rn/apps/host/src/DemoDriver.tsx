// Opens the preview's scene (src/demoRoom.ts) once the made-up room is up, under a plain cover so
// the teacher does not see the app walk there.
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { demoExerciseOf, hostSceneOf } from "@lango/core/demo";
import { demoRoom } from "./demoRoom.ts";
import { useHostSession } from "./HostSession.tsx";

export function DemoDriver() {
  const { room, course, startExercise } = useHostSession();
  const [ready, setReady] = useState(false);
  const started = useRef(false);
  const scene = hostSceneOf(demoRoom?.link.scene || "");
  useEffect(() => {
    if (!demoRoom || started.current || (scene !== "home" && !room.hosted)) return;
    started.current = true;
    void (async () => {
      const item = demoExerciseOf(scene, demoRoom.samples);
      if (item) {
        const path = await startExercise(item.exercise, item.sectionId);
        router.replace((path || "/sections") as any);
      } else if (scene !== "home") {
        router.replace(scene === "sections" && course ? "/sections" : "/waiting");
      }
      setTimeout(() => setReady(true), 250);
    })();
  }, [room.hosted]);
  if (!demoRoom || ready) return null;
  return <View style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "#EAF1FF" }} />;
}

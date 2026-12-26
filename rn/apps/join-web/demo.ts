// /join.html?demo=<scene>: the CMS preview (public/preview.html) runs this page in a made-up class.
// Import this before the join screens: it swaps the room socket, /api and localStorage.
import { DEMO_PIN, installDemoRoom, readDemoLink, studentSceneOf, studentScript } from "@lango/core/demo";
import type { Recorder } from "@lango/join";

const link = readDemoLink();
const room = link ? installDemoRoom(link, studentScript) : null;

// A microphone that hears nothing: the teacher can press Record without being asked for theirs.
function demoRecorder(): Recorder {
  let recording = false;
  return {
    start: async () => void (recording = true),
    stop: async () => {
      recording = false;
      return { base64: "UklGRg==", format: "wav", durationMs: 2000 };
    },
    cancel: () => void (recording = false),
    isRecording: () => recording,
    level: () => (recording ? 0.25 + 0.2 * Math.abs(Math.sin(Date.now() / 180)) : 0),
    permission: async () => "granted",
    requestPermission: async () => true,
  };
}
const recorder = demoRecorder();

// The preview's props for JoinRoom, or null on the real page.
export const demo =
  link && room
    ? {
        initialPin: DEMO_PIN,
        // The join form waits for a name; every other scene is already in the class.
        initialName: studentSceneOf(link.scene) === "join" ? "" : room.samples.me,
        initialTheme: link.elderly ? "elderly" : "",
        locale: link.locale,
        useRecorder: () => recorder,
      }
    : null;

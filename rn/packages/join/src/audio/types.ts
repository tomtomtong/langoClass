import type { Recording } from "./wav.ts";

// The microphone, as the join screens use it. JoinRoom takes a hook that makes
// one, so Lango 3.0 can pass its own recorder.
export type Recorder = {
  start(): Promise<void>;
  stop(): Promise<Recording>;
  cancel(): void;
  isRecording(): boolean;
  // Loudness of the latest sound, 0 to about 1.
  level(): number;
};
export type UseRecorder = () => Recorder;

// Native microphone (iOS, Android): raw PCM from expo-audio's stream, made
// into the same 16 kHz WAV as the web, so pronunciation marking works on
// Android too. expo-audio is already in Lango 3.0.
import { useMemo, useRef } from "react";
import { getRecordingPermissionsAsync, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioStream, type AudioStreamBuffer } from "expo-audio";
import type { Recorder } from "./types.ts";
import { rms, toRecording } from "./wav.ts";

export function useRecorder(): Recorder {
  const chunks = useRef<Float32Array[]>([]);
  const recording = useRef(false);
  const lastLevel = useRef(0);
  const rate = useRef(16000);
  const { stream } = useAudioStream({
    sampleRate: 16000,
    channels: 1,
    encoding: "float32",
    onBuffer: (buffer: AudioStreamBuffer) => {
      if (!recording.current) return;
      const samples = new Float32Array(buffer.data);
      const mono =
        buffer.channels > 1 ? samples.filter((_, index) => index % buffer.channels === 0) : samples.slice();
      rate.current = buffer.sampleRate || rate.current;
      chunks.current.push(mono);
      lastLevel.current = rms(mono);
    },
  });

  return useMemo<Recorder>(
    () => ({
      async start() {
        const permission = await requestRecordingPermissionsAsync();
        if (!permission.granted) throw new Error("Microphone access is needed to answer out loud.");
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        chunks.current = [];
        lastLevel.current = 0;
        recording.current = true;
        await stream.start();
      },
      async stop() {
        recording.current = false;
        stream.stop();
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
        const captured = chunks.current;
        chunks.current = [];
        return toRecording(captured, stream.sampleRate || rate.current);
      },
      cancel() {
        recording.current = false;
        chunks.current = [];
        try {
          stream.stop();
        } catch {
          /* not started */
        }
      },
      isRecording: () => recording.current,
      level: () => lastLevel.current,
      async permission() {
        const status = await getRecordingPermissionsAsync();
        if (status.granted) return "granted";
        return status.canAskAgain === false ? "denied" : "prompt";
      },
      async requestPermission() {
        const status = await requestRecordingPermissionsAsync();
        return status.granted;
      },
    }),
    [stream]
  );
}

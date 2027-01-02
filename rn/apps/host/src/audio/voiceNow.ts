// The recording Tommy is speaking now, so that his mouth and hands on screen can follow it (src/stage/TommyActor.tsx).
// Web only: on iPad and Android nobody reports one, and he keeps his pose.
export type Voice = { audio: HTMLAudioElement; text: string } | null;

let now: Voice = null;
const listeners = new Set<(voice: Voice) => void>();

export function setVoice(audio: HTMLAudioElement, text = "") {
  now = { audio, text };
  for (const listener of listeners) listener(now);
}

// Over, unless another recording has already started.
export function clearVoice(audio: HTMLAudioElement) {
  if (now?.audio !== audio) return;
  now = null;
  for (const listener of listeners) listener(now);
}

export function followVoice(listener: (voice: Voice) => void): () => void {
  listeners.add(listener);
  listener(now);
  return () => void listeners.delete(listener);
}

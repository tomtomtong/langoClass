// Lightweight Web Audio sound effects for autoclass countdowns and chimes (safe no-op outside web).
let ctx: AudioContext | null = null;
let unlockWired = false;

export function audioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function wireUnlock(): void {
  if (unlockWired || typeof window === "undefined") return;
  unlockWired = true;
  const unlock = () => {
    audioCtx();
  };
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock, { passive: true });
}
wireUnlock();

function playNotes(notes: [number, number][], decay = 0.45, level = 0.9): void {
  try {
    const c = audioCtx();
    if (!c) return;
    const start = c.currentTime + 0.01;
    for (const [freq, at] of notes) {
      for (const [mult, amp] of [[1, 0.28 * level], [2, 0.08 * level]] as const) {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq * mult, start + at);
        gain.gain.setValueAtTime(0.0001, start + at);
        gain.gain.linearRampToValueAtTime(amp, start + at + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + at + decay);
        osc.connect(gain).connect(c.destination);
        osc.start(start + at);
        osc.stop(start + at + decay + 0.05);
      }
    }
  } catch {
    /* ignore */
  }
}

export function playGoChime(): void {
  playNotes([[587, 0], [880, 0.08]], 0.45, 1.15);
}

export function playHandBell(): void {
  playNotes([[1047, 0], [1319, 0.09]], 0.5, 1.05);
}

// Answering countdown ticks: crisp alternating tick-tock > 5s, punchy rising urgent beeps for 5..1
// (with a double-beep on 3..1), and a clear double-chime gong when the timer reaches 0.
export function playCountdownTick(left: number): void {
  try {
    const c = audioCtx();
    if (!c) return;
    const now = c.currentTime + 0.01;
    if (left === 0) {
      playNotes([[880, 0], [659, 0.12]], 0.7, 1.35);
      return;
    }
    if (left <= 5) {
      const pitches = [1175, 1046, 932, 830, 740];
      const freq = pitches[left - 1] || 880;
      const hits = left <= 3 ? [0, 0.14] : [0];
      for (const offset of hits) {
        for (const [mult, amp, type] of [[1, 0.36, "triangle"], [2, 0.12, "sine"]] as const) {
          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq * mult, now + offset);
          gain.gain.setValueAtTime(0.0001, now + offset);
          gain.gain.linearRampToValueAtTime(amp, now + offset + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.14);
          osc.connect(gain).connect(c.destination);
          osc.start(now + offset);
          osc.stop(now + offset + 0.16);
        }
      }
      return;
    }
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(left % 2 === 0 ? 880 : 660, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  } catch {
    /* ignore */
  }
}

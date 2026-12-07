// Lightweight Web Audio sound effects for autoclass countdowns and chimes (safe no-op outside web).
let ctx: AudioContext | null = null;

function audioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function playNotes(notes: [number, number][], decay = 0.45, level = 0.9): void {
  try {
    const c = audioCtx();
    if (!c) return;
    const start = c.currentTime + 0.01;
    for (const [freq, at] of notes) {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start + at);
      gain.gain.setValueAtTime(0.0001, start + at);
      gain.gain.linearRampToValueAtTime(0.14 * level, start + at + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + at + decay);
      osc.connect(gain).connect(c.destination);
      osc.start(start + at);
      osc.stop(start + at + decay + 0.05);
    }
  } catch {
    /* ignore */
  }
}

export function playGoChime(): void {
  playNotes([[587, 0], [880, 0.08]], 0.42, 0.95);
}

export function playHandBell(): void {
  playNotes([[1047, 0], [1319, 0.09]], 0.5, 0.85);
}

// Answering countdown ticks: gentle alternating tick-tock > 5s, rising urgent beeps for 5..1,
// and a warm double-chime gong when the timer reaches 0.
export function playCountdownTick(left: number): void {
  try {
    const c = audioCtx();
    if (!c) return;
    const now = c.currentTime + 0.01;
    if (left === 0) {
      playNotes([[880, 0], [659, 0.11]], 0.55, 1.0);
      return;
    }
    if (left <= 5) {
      const pitches = [1175, 1046, 932, 830, 740];
      const freq = pitches[left - 1] || 880;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(gain).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.13);
      return;
    }
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(left % 2 === 0 ? 860 : 660, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);
    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  } catch {
    /* ignore */
  }
}

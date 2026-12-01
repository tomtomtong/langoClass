// Question deadlines come in server time; a phone clock can be minutes off.
// (public/common.js noteServerClock / serverTimeToLocal / startDeadlineTimer)

export type ServerClock = {
  note(serverNow: unknown): void;
  toLocal(serverTime: unknown): number;
  // Seconds left until a server-time deadline, or fallbackSeconds from now.
  deadline(endsAt: unknown, fallbackSeconds?: number): number;
};

export function createServerClock(now: () => number = Date.now): ServerClock {
  let offsetMs = 0;
  return {
    note(serverNow) {
      const value = Number(serverNow);
      if (Number.isFinite(value) && value > 0) offsetMs = value - now();
    },
    toLocal(serverTime) {
      return Number(serverTime) - offsetMs;
    },
    deadline(endsAt, fallbackSeconds = 0) {
      const fallback = Math.max(0, Number(fallbackSeconds) || 0);
      return Number(endsAt) ? Number(endsAt) - offsetMs : now() + fallback * 1000;
    },
  };
}

export function secondsLeft(localDeadline: number, now: number = Date.now()): number {
  return Math.max(0, Math.ceil((localDeadline - now) / 1000));
}

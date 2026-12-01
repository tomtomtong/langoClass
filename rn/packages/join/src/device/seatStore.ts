// Where the student's seat is kept, so a reload (or the app coming back)
// takes them straight back into the class with the same id, and their name
// is not "already taken" by their own earlier visit.
// The web uses the same localStorage key as the old page (public/join.js),
// so moving between the old and the new page keeps the seat too.
import type { Seat } from "@lango/core";

export type SeatStore = {
  load(): Promise<Seat | null>;
  save(seat: Seat): Promise<void>;
  clear(): Promise<void>;
};

const KEY = "lango_join_participant";

function storage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

function isSeat(value: any): value is Seat {
  return !!value && typeof value.roomId === "string" && !!value.roomId && typeof value.userId === "string";
}

// In memory only: an app keeps its JS alive through a class, and Lango 3.0
// (signed-in students join with their own id) can pass a store of its own.
export function memorySeatStore(): SeatStore {
  let kept: Seat | null = null;
  return {
    load: async () => kept,
    save: async (seat) => {
      kept = seat;
    },
    clear: async () => {
      kept = null;
    },
  };
}

export function defaultSeatStore(): SeatStore {
  const store = storage();
  if (!store) return memorySeatStore();
  return {
    async load() {
      try {
        const value = JSON.parse(store.getItem(KEY) || "null");
        return isSeat(value) ? { roomId: value.roomId, userId: value.userId, displayName: String(value.displayName || "") } : null;
      } catch {
        return null;
      }
    },
    async save(seat) {
      try {
        store.setItem(KEY, JSON.stringify(seat));
      } catch {
        /* private mode / quota */
      }
    },
    async clear() {
      try {
        store.removeItem(KEY);
      } catch {
        /* ignore */
      }
    },
  };
}

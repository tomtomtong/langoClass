// The preview's class (public/preview.html). The student page and the teacher's big screen run as
// they are, but in a made-up room that lives in the page: the room socket, every /api call and the
// browser's saved data are swapped for ones in memory. A preview never reaches a real class, spends
// nothing on voices or AI, and leaves the teacher's own sign-in and open room alone.
//
// Import the app's demo file before anything that opens a socket or reads localStorage.

import { DEMO_SAMPLES, demoLocaleOf, type DemoLocale, type DemoSamples } from "./samples.ts";

export const DEMO_PIN = "123456";

export type DemoLink = { scene: string; locale: DemoLocale; elderly: boolean };

// Inside the preview's frame the app's own screens drop ?demo from the address, so a frame that
// reloads itself would come back as the real page. The frame's name keeps it.
const FRAME_NAME = "lango-demo:";

export function demoLinkFrom(search: string): DemoLink | null {
  const params = new URLSearchParams(search);
  const scene = params.get("demo");
  if (!scene) return null;
  return { scene, locale: demoLocaleOf(params.get("lang")), elderly: params.get("look") === "elderly" };
}

export function readDemoLink(g: any = globalThis): DemoLink | null {
  if (typeof g.location?.search !== "string") return null;
  const framed = !!g.top && g.top !== g;
  const link = demoLinkFrom(g.location.search);
  if (link) {
    if (framed) g.name = FRAME_NAME + g.location.search;
    return link;
  }
  const name = String(g.name || "");
  return framed && name.startsWith(FRAME_NAME) ? demoLinkFrom(name.slice(FRAME_NAME.length)) : null;
}

export type DemoRoom = {
  link: DemoLink;
  samples: DemoSamples;
  // Sends a room event to the page.
  fire(event: string, data?: unknown): void;
  // Runs `fn` later; the same name replaces what was waiting under it.
  later(name: string, ms: number, fn: () => void): void;
  cancel(name: string): void;
};

export type DemoScript = {
  // The room's answer to what the page sends; { ok: true } when it returns nothing.
  answer(event: string, data: any): Record<string, unknown> | void;
  // The server's answer to an /api call; undefined is a 404.
  api?(path: string, method: string, body: any): unknown;
  // What the browser remembers from "before".
  saved?: Record<string, unknown>;
};

export function memoryStorage(seed: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(seed));
  return {
    get length() {
      return map.size;
    },
    key: (index: number) => [...map.keys()][index] ?? null,
    getItem: (key: string) => map.get(String(key)) ?? null,
    setItem: (key: string, value: string) => void map.set(String(key), String(value)),
    removeItem: (key: string) => void map.delete(String(key)),
    clear: () => map.clear(),
  };
}

export function installDemoRoom(link: DemoLink, build: (room: DemoRoom) => DemoScript, g: any = globalThis): DemoRoom {
  const sockets = new Set<DemoSocket>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const cancel = (name: string) => {
    clearTimeout(timers.get(name));
    timers.delete(name);
  };
  const room: DemoRoom = {
    link,
    samples: DEMO_SAMPLES[link.locale],
    fire: (event, data = {}) => sockets.forEach((socket) => socket.receive({ t: "event", event, data })),
    cancel,
    later: (name, ms, fn) => {
      cancel(name);
      timers.set(
        name,
        setTimeout(() => {
          timers.delete(name);
          fn();
        }, ms)
      );
    },
  };
  const script = build(room);

  class DemoSocket {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSING = 2;
    static CLOSED = 3;
    readyState = 0;
    onopen: ((event?: unknown) => void) | null = null;
    onclose: ((event?: unknown) => void) | null = null;
    onerror: ((event?: unknown) => void) | null = null;
    onmessage: ((event: { data: unknown }) => void) | null = null;
    constructor() {
      setTimeout(() => {
        if (this.readyState !== 0) return;
        this.readyState = 1;
        sockets.add(this);
        this.onopen?.({});
      }, 0);
    }
    receive(message: unknown) {
      this.onmessage?.({ data: typeof message === "string" ? message : JSON.stringify(message) });
    }
    send(raw: string) {
      if (raw === "ping") {
        setTimeout(() => this.receive("pong"), 0);
        return;
      }
      const message = JSON.parse(raw);
      const data = { ok: true, ...(script.answer(message.event, message.data || {}) || {}) };
      setTimeout(() => this.receive({ t: "ack", id: message.id, data }), 60);
    }
    close() {
      this.readyState = 3;
      sockets.delete(this);
    }
  }

  const saved = Object.fromEntries(Object.entries(script.saved || {}).map(([key, value]) => [key, JSON.stringify(value)]));
  for (const [name, storage] of [["localStorage", memoryStorage(saved)], ["sessionStorage", memoryStorage()]] as const) {
    Object.defineProperty(g, name, { value: storage, configurable: true, writable: true });
    // Better no preview than one that writes over the teacher's own sign-in.
    if (g[name] !== storage) throw new Error("The preview could not start in this browser.");
  }
  g.WebSocket = DemoSocket;
  const realFetch = typeof g.fetch === "function" ? g.fetch.bind(g) : null;
  g.fetch = async (input: any, init: any = {}) => {
    const url = new URL(typeof input === "string" ? input : input?.url || String(input), g.location?.href || "http://localhost/");
    if (!url.pathname.startsWith("/api/")) {
      if (!realFetch) throw new Error("No network in the preview.");
      return realFetch(input, init);
    }
    let body: any = null;
    try {
      body = typeof init?.body === "string" ? JSON.parse(init.body) : null;
    } catch {
      /* not JSON */
    }
    const data = script.api?.(url.pathname + url.search, String(init?.method || "GET").toUpperCase(), body);
    return new Response(JSON.stringify(data === undefined ? { error: "Not in the preview." } : data), {
      status: data === undefined ? 404 : 200,
      headers: { "content-type": "application/json" },
    });
  };
  return room;
}

// Rows for a leaderboard, best first. `scores` go to `names` in order.
export function demoBoard(names: string[], scores: number[], idOf: (index: number) => string) {
  return names
    .slice(0, scores.length)
    .map((name, index) => ({ id: idOf(index), playerId: idOf(index), name, score: scores[index] }))
    .sort((a, b) => b.score - a.score);
}

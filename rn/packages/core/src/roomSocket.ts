// Port of public/room-ws.js for the React Native apps (iOS, Android, tvOS, web).
// Same wire format and event names: one WebSocket per room at
// /api/room/:pin/ws, frames {t:"emit"|"ack"|"event"}, and a bare "ping" that
// the room Durable Object answers with "pong" without waking up.
//
// Differences from the browser script, so it runs outside a web page:
// - the server origin is passed in (an app has no window.location);
// - the WebSocket class can be passed in (tests);
// - "wake" (phone unlocked, network back) comes from a WakeSource the app
//   gives: browserWakeSource on web, an AppState one on native.
// - a "pong" event fires after each heartbeat answer, so a screen can show
//   the connection is alive.

import { pinOf } from "./pin.ts";

const HEARTBEAT_MS = 20000;
const PONG_WAIT_MS = 8000;
const RETRY_MIN_MS = 1000;
const RETRY_MAX_MS = 10000;
// iPad Safari on school wifi can leave a handshake pending forever, with no
// open, error or close; give up on it and retry.
const CONNECT_TIMEOUT_MS = 8000;

export type AckResult = { ok?: boolean; errorCode?: string; error?: string; [key: string]: unknown };
export type Listener = (data?: any) => void;
// Calls wake() when the app comes back (foreground, online); returns an unsubscribe.
export type WakeSource = (wake: () => void) => () => void;

type WebSocketLike = {
  readyState: number;
  send(data: string): void;
  close(): void;
  onopen: ((event?: unknown) => void) | null;
  onclose: ((event?: unknown) => void) | null;
  onerror: ((event?: unknown) => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
};
type WebSocketClass = { new (url: string): WebSocketLike; CONNECTING: number; OPEN: number };

export type RoomSocketOptions = {
  // e.g. "https://class.lango.ai"; on web it defaults to the page origin.
  origin?: string;
  WebSocket?: WebSocketClass;
  wakeSource?: WakeSource;
};

export type RoomSocket = {
  readonly connected: boolean;
  readonly roomId: string;
  connect(room?: string): RoomSocket;
  on(event: string, fn: Listener): RoomSocket;
  once(event: string, fn: Listener): RoomSocket;
  off(event: string, fn?: Listener): RoomSocket;
  emit(event: string, data?: Record<string, unknown> | ((res: AckResult) => void), ack?: (res: AckResult) => void): RoomSocket;
  // Checks the socket now instead of waiting for the next heartbeat.
  ping(): void;
  disconnect(): void;
  // Stops listening to the wake source; call when the screen unmounts.
  destroy(): void;
};

type Message = { t: "emit"; id: number; event: string; data: Record<string, unknown> };
type Pending = { fn: (res: AckResult) => void; sent: boolean };

export function roomSocketUrl(origin: string, pin: string): string {
  const url = new URL(`/api/room/${pin}/ws`, origin);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  return url.toString();
}

export function browserWakeSource(wake: () => void): () => void {
  const g = globalThis as any;
  if (typeof g.addEventListener !== "function" || !g.document) return () => {};
  const onVisible = () => {
    if (g.document.visibilityState === "visible") wake();
  };
  g.addEventListener("online", wake);
  g.document.addEventListener("visibilitychange", onVisible);
  return () => {
    g.removeEventListener?.("online", wake);
    g.document.removeEventListener?.("visibilitychange", onVisible);
  };
}

function defaultOrigin(): string {
  const href = (globalThis as any).location?.href;
  if (typeof href === "string" && /^https?:/.test(href)) return href;
  throw new Error("createRoomSocket needs an origin outside a web page.");
}

export function createRoomSocket(options: RoomSocketOptions = {}): RoomSocket {
  const WS: WebSocketClass = options.WebSocket || (globalThis as any).WebSocket;
  const origin = options.origin || defaultOrigin();
  let ws: WebSocketLike | null = null;
  let roomId = "";
  let connected = false;
  let manual = false;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  let connectTimer: ReturnType<typeof setTimeout> | undefined;
  let openedOnce = false;
  let retries = 0;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  let pongTimer: ReturnType<typeof setTimeout> | null = null;
  let pingSentAt = 0;
  let nextId = 1;
  // id -> { fn, sent }. Acks for frames that reached a dead socket never
  // arrive; those fail on close. Queued frames wait for the next socket.
  const pending = new Map<number, Pending>();
  const queue: Message[] = [];
  const listeners = new Map<string, { fn: Listener; once: boolean }[]>();

  function add(event: string, fn: Listener, once: boolean) {
    const list = listeners.get(event) || [];
    list.push({ fn, once });
    listeners.set(event, list);
  }

  function fire(event: string, data?: unknown) {
    const list = listeners.get(event) || [];
    const keep = [];
    for (const item of list) {
      try {
        item.fn(data);
      } catch {
        /* a listener should not break the socket */
      }
      if (!item.once) keep.push(item);
    }
    listeners.set(event, keep);
  }

  function markSent(message: Message) {
    const entry = pending.get(message.id);
    if (entry) entry.sent = true;
  }

  function send(message: Message) {
    if (connected && ws && ws.readyState === WS.OPEN) {
      ws.send(JSON.stringify(message));
      markSent(message);
    } else queue.push(message);
  }

  function flush() {
    while (queue.length && connected && ws) {
      const message = queue.shift()!;
      ws.send(JSON.stringify(message));
      markSent(message);
    }
  }

  function failSentAcks() {
    for (const [id, entry] of pending) {
      if (!entry.sent) continue;
      pending.delete(id);
      try {
        entry.fn({ ok: false, errorCode: "disconnected", error: "Connection lost. Please try again." });
      } catch {
        /* a callback should not break the socket */
      }
    }
  }

  // Moving to another room (the teacher ended one class and opened the
  // next): frames still waiting were meant for the old room, so fail them
  // rather than send them to the new one, and the first open of the new
  // room is a connect, not a reconnect.
  function leaveRoom() {
    queue.length = 0;
    for (const [id, entry] of pending) {
      pending.delete(id);
      try {
        entry.fn({ ok: false, errorCode: "room_changed", error: "Moved to another class." });
      } catch {
        /* a callback should not break the socket */
      }
    }
    openedOnce = false;
    retries = 0;
  }

  function stopHeartbeat() {
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    if (pongTimer) clearTimeout(pongTimer);
    heartbeatTimer = null;
    pongTimer = null;
  }

  function ping() {
    if (!connected || !ws || ws.readyState !== WS.OPEN || pongTimer) return;
    try {
      ws.send("ping");
    } catch {
      return;
    }
    pingSentAt = Date.now();
    pongTimer = setTimeout(() => {
      pongTimer = null;
      dropSocket();
    }, PONG_WAIT_MS);
  }

  // Any frame proves the socket is alive.
  function heard() {
    if (pongTimer) clearTimeout(pongTimer);
    pongTimer = null;
  }

  function scheduleReconnect() {
    if (manual || !roomId) return;
    clearTimeout(reconnectTimer);
    const base = Math.min(RETRY_MAX_MS, RETRY_MIN_MS * 2 ** retries);
    retries += 1;
    // Jitter spreads a whole class reconnecting after a deploy.
    const delay = base / 2 + Math.random() * (base / 2);
    reconnectTimer = setTimeout(() => connect(roomId), delay);
  }

  function handleClosed() {
    const wasConnected = connected;
    connected = false;
    stopHeartbeat();
    failSentAcks();
    if (wasConnected) fire("disconnect");
    scheduleReconnect();
  }

  function detach(socket: WebSocketLike) {
    socket.onopen = socket.onclose = socket.onerror = socket.onmessage = null;
    try {
      socket.close();
    } catch {
      /* already closed */
    }
  }

  // A socket can look open while the network under it is gone (wifi
  // switch, NAT timeout); close() would then wait on a handshake that never
  // comes, so detach it and move on.
  function dropSocket() {
    if (!ws) return;
    detach(ws);
    ws = null;
    handleClosed();
  }

  // Phone unlock or network back: retry now instead of waiting out the
  // backoff, and check a socket that may have died while asleep.
  function wake() {
    if (manual || !roomId) return;
    if (connected) {
      ping();
      return;
    }
    if (ws && ws.readyState === WS.CONNECTING) return;
    clearTimeout(reconnectTimer);
    retries = 0;
    connect(roomId);
  }

  const unsubscribeWake = (options.wakeSource || browserWakeSource)(wake);

  function connect(nextRoom: string) {
    const pin = pinOf(nextRoom);
    if (!pin) {
      fire("connect_error", { message: "Missing room code." });
      return;
    }
    if (ws && roomId === pin && (connected || ws.readyState === WS.CONNECTING)) return;
    if (roomId && roomId !== pin) leaveRoom();
    manual = false;
    roomId = pin;
    clearTimeout(reconnectTimer);
    clearTimeout(connectTimer);
    if (ws) {
      detach(ws);
      if (connected) {
        connected = false;
        stopHeartbeat();
        failSentAcks();
        fire("disconnect");
      }
    }
    const opening = new WS(roomSocketUrl(origin, pin));
    ws = opening;
    connectTimer = setTimeout(() => {
      if (ws !== opening || opening.readyState !== WS.CONNECTING) return;
      fire("connect_error", { message: "Could not connect to class server." });
      dropSocket();
    }, CONNECT_TIMEOUT_MS);
    opening.onopen = () => {
      clearTimeout(connectTimer);
      connected = true;
      retries = 0;
      stopHeartbeat();
      heartbeatTimer = setInterval(ping, HEARTBEAT_MS);
      const again = openedOnce;
      openedOnce = true;
      fire("connect");
      if (again) fire("reconnect");
      flush();
    };
    opening.onerror = () => {
      if (!connected) fire("connect_error", { message: "Could not connect to class server." });
    };
    opening.onclose = () => {
      clearTimeout(connectTimer);
      ws = null;
      handleClosed();
    };
    opening.onmessage = (event) => {
      heard();
      if (event.data === "pong") {
        fire("pong", { rttMs: pingSentAt ? Date.now() - pingSentAt : null });
        return;
      }
      let message: any;
      try {
        message = JSON.parse(String(event.data));
      } catch {
        return;
      }
      if (message.t === "ack") {
        const entry = pending.get(message.id);
        pending.delete(message.id);
        if (entry) entry.fn(message.data);
        return;
      }
      if (message.t === "event") fire(message.event, message.data);
    };
  }

  const socket: RoomSocket = {
    get connected() {
      return connected;
    },
    get roomId() {
      return roomId;
    },
    connect(room) {
      connect(room || roomId);
      return socket;
    },
    on(event, fn) {
      add(event, fn, false);
      return socket;
    },
    once(event, fn) {
      add(event, fn, true);
      return socket;
    },
    off(event, fn) {
      const list = listeners.get(event) || [];
      listeners.set(event, fn ? list.filter((item) => item.fn !== fn) : []);
      return socket;
    },
    emit(event, data, ack) {
      let payload: Record<string, unknown> = {};
      let callback = ack;
      if (typeof data === "function") callback = data;
      else if (data && typeof data === "object") payload = data;
      const target = pinOf(payload.roomId || payload.pin) || roomId;
      // One socket serves one room. A socket left open on a room that has
      // since ended must move, or the event reaches the old room ("Room
      // not found.").
      if (!connected || target !== roomId) connect(target);
      const id = nextId++;
      if (typeof callback === "function") pending.set(id, { fn: callback, sent: false });
      send({ t: "emit", id, event, data: payload });
      return socket;
    },
    ping,
    disconnect() {
      manual = true;
      clearTimeout(reconnectTimer);
      clearTimeout(connectTimer);
      stopHeartbeat();
      connected = false;
      if (ws) ws.close();
    },
    destroy() {
      socket.disconnect();
      unsubscribeWake();
      listeners.clear();
    },
  };
  return socket;
}

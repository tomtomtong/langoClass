// The cases of tests/room-ws.test.js, run against the TypeScript port.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRoomSocket } from "../src/roomSocket.ts";

class FakeWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSED = 3;
  static opened: FakeWebSocket[] = [];
  url: string;
  readyState = FakeWebSocket.CONNECTING;
  sent: string[] = [];
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  constructor(url: string) {
    this.url = url;
    FakeWebSocket.opened.push(this);
  }
  send(data: string) {
    this.sent.push(data);
  }
  close() {
    this.readyState = FakeWebSocket.CLOSED;
  }
  open() {
    this.readyState = FakeWebSocket.OPEN;
    this.onopen?.();
  }
  receive(message: unknown) {
    this.onmessage?.({ data: typeof message === "string" ? message : JSON.stringify(message) });
  }
}

function setup() {
  FakeWebSocket.opened = [];
  const wakes: (() => void)[] = [];
  const socket = createRoomSocket({
    origin: "https://class.lango.ai/host.html",
    WebSocket: FakeWebSocket,
    wakeSource: (wake) => {
      wakes.push(wake);
      return () => {};
    },
  });
  return { socket, sockets: FakeWebSocket.opened, wakes };
}

const roomOf = (ws: FakeWebSocket) => new URL(ws.url).pathname.split("/")[3];
const frames = (ws: FakeWebSocket) => ws.sent.filter((data) => data !== "ping").map((data) => JSON.parse(data));

test("connects with wss to the room's socket path", (t) => {
  t.mock.timers.enable();
  const { socket, sockets } = setup();
  socket.connect("123456");
  assert.equal(sockets[0].url, "wss://class.lango.ai/api/room/123456/ws");
  socket.destroy();
});

test("an emit for another room moves the socket to that room", (t) => {
  t.mock.timers.enable();
  const { socket, sockets } = setup();
  socket.emit("create_room_game", { roomId: "876383" }, () => {});
  sockets[0].open();
  assert.equal(roomOf(sockets[0]), "876383");

  let ack: unknown = null;
  socket.emit("create_room_game", { roomId: "984021" }, (res) => {
    ack = res;
  });
  assert.equal(sockets.length, 2, "opens a socket for the new room");
  assert.equal(roomOf(sockets[1]), "984021");
  assert.equal(sockets[0].readyState, 3, "closes the old room's socket");
  assert.equal(frames(sockets[0]).length, 1, "nothing more goes to the old room");

  sockets[1].open();
  const [frame] = frames(sockets[1]);
  assert.equal(frame.event, "create_room_game");
  assert.equal(frame.data.roomId, "984021");
  sockets[1].receive({ t: "ack", id: frame.id, data: { ok: true } });
  assert.deepEqual(ack, { ok: true });
  socket.destroy();
});

test("emits without a room id go to the room the socket moved to", (t) => {
  t.mock.timers.enable();
  const { socket, sockets } = setup();
  socket.emit("create_room_game", { roomId: "111111" });
  sockets[0].open();
  socket.emit("create_room_game", { roomId: "222222" });
  sockets[1].open();
  socket.emit("next_question");
  assert.deepEqual(frames(sockets[1]).map((f) => f.event), ["create_room_game", "next_question"]);
  socket.destroy();
});

test("moving to another room is not a reconnect", (t) => {
  t.mock.timers.enable();
  const { socket, sockets } = setup();
  let reconnects = 0;
  socket.on("reconnect", () => {
    reconnects += 1;
  });
  socket.connect("111111");
  sockets[0].open();
  socket.emit("host_session", { roomId: "222222" });
  sockets[1].open();
  assert.equal(reconnects, 0);

  sockets[1].onclose?.();
  socket.connect();
  assert.equal(roomOf(sockets[2]), "222222");
  sockets[2].open();
  assert.equal(reconnects, 1);
  socket.destroy();
});

test("frames queued for the old room are not sent to the new one", (t) => {
  t.mock.timers.enable();
  const { socket, sockets } = setup();
  let oldAck: any = null;
  socket.emit("answer", { roomId: "111111" }, (res) => {
    oldAck = res;
  });
  socket.emit("host_session", { roomId: "222222" });
  sockets[1].open();
  assert.deepEqual(frames(sockets[1]).map((f) => f.event), ["host_session"]);
  assert.equal(oldAck?.ok, false);
  socket.destroy();
});

test("an emit for the same room keeps the socket", (t) => {
  t.mock.timers.enable();
  const { socket, sockets } = setup();
  socket.emit("join_session", { roomId: "333333" });
  sockets[0].open();
  socket.emit("submit_answer", { roomId: "333333" });
  assert.equal(sockets.length, 1);
  assert.equal(frames(sockets[0]).length, 2);
  socket.destroy();
});

test("heartbeat pings every 20s, pong fires an event, silence drops the socket", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"] });
  const { socket, sockets } = setup();
  const pongs: unknown[] = [];
  let disconnects = 0;
  socket.on("pong", (data) => pongs.push(data));
  socket.on("disconnect", () => {
    disconnects += 1;
  });
  socket.connect("444444");
  sockets[0].open();
  t.mock.timers.tick(20000);
  assert.deepEqual(sockets[0].sent, ["ping"]);
  t.mock.timers.tick(120);
  sockets[0].receive("pong");
  assert.deepEqual(pongs, [{ rttMs: 120 }]);

  t.mock.timers.tick(20000);
  assert.equal(sockets[0].sent.length, 2);
  t.mock.timers.tick(8000);
  assert.equal(disconnects, 1, "no pong in 8s drops the socket");
  assert.equal(socket.connected, false);
  socket.destroy();
});

test("wake reconnects at once instead of waiting out the backoff", (t) => {
  t.mock.timers.enable();
  const { socket, sockets, wakes } = setup();
  socket.connect("555555");
  sockets[0].open();
  sockets[0].onclose?.();
  assert.equal(sockets.length, 1, "reconnect is scheduled, not immediate");
  wakes[0]();
  assert.equal(sockets.length, 2);
  assert.equal(roomOf(sockets[1]), "555555");
  socket.destroy();
});

test("a handshake that never finishes is retried", (t) => {
  t.mock.timers.enable();
  const { socket, sockets } = setup();
  const errors: unknown[] = [];
  socket.on("connect_error", (e) => errors.push(e));
  socket.connect("666666");
  t.mock.timers.tick(8000);
  assert.equal(errors.length, 1);
  t.mock.timers.tick(1000);
  assert.equal(sockets.length, 2);
  socket.destroy();
});

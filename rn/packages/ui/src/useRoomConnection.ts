// One room socket for a screen, with its state for the UI.
import { useEffect, useMemo, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import { browserWakeSource, createRoomSocket, pinOf, type RoomSocket, type WakeSource } from "@lango/core";

// Native: the app coming back to the foreground is the "wake" (phone unlocked,
// TV woken). Web keeps the browser's online / visibilitychange.
export const appStateWakeSource: WakeSource = (wake) => {
  const sub = AppState.addEventListener("change", (state) => {
    if (state === "active") wake();
  });
  return () => sub.remove();
};

export const platformWakeSource: WakeSource = Platform.OS === "web" ? browserWakeSource : appStateWakeSource;

export type ConnectionStatus = "idle" | "connecting" | "connected" | "reconnecting" | "error";

export function defaultOrigin(): string {
  const fromEnv = process.env.EXPO_PUBLIC_LANGO_ORIGIN;
  if (fromEnv) return fromEnv;
  if (Platform.OS === "web" && typeof window !== "undefined") return window.location.origin;
  return "https://class.lango.ai";
}

export function useRoomConnection(pin: string, { origin = defaultOrigin() }: { origin?: string } = {}) {
  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [lastPongMs, setLastPongMs] = useState<number | null>(null);
  const [error, setError] = useState("");
  const socketRef = useRef<RoomSocket | null>(null);
  const room = pinOf(pin);

  const socket = useMemo(() => {
    socketRef.current?.destroy();
    const next = createRoomSocket({
      origin,
      wakeSource: platformWakeSource,
    });
    socketRef.current = next;
    return next;
  }, [origin]);

  useEffect(() => () => socket.destroy(), [socket]);

  useEffect(() => {
    if (!room) {
      setStatus("idle");
      return;
    }
    let everConnected = false;
    const onConnect = () => {
      everConnected = true;
      setStatus("connected");
      setError("");
      socket.ping();
    };
    const onDisconnect = () => setStatus("reconnecting");
    const onError = (e: { message?: string }) => {
      setError(e?.message || "Connection error");
      setStatus(everConnected ? "reconnecting" : "error");
    };
    const onPong = (data: { rttMs: number | null }) => setLastPongMs(data?.rttMs ?? null);
    socket.on("connect", onConnect).on("disconnect", onDisconnect).on("connect_error", onError).on("pong", onPong);
    setStatus("connecting");
    socket.connect(room);
    return () => {
      socket.off("connect", onConnect).off("disconnect", onDisconnect).off("connect_error", onError).off("pong", onPong);
      socket.disconnect();
    };
  }, [socket, room]);

  return { socket, status, lastPongMs, error, ping: () => socket.ping() };
}

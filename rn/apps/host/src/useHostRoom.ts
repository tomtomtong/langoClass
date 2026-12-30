// The teacher's seat in a class room: one room socket that says
// host_session (public/host-session.js) and follows the lobby. After a drop
// (screen lock, wifi) it says host_session again, so it keeps the host role.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoomSocket, type AckResult, type Participant, type RoomSocket } from "@lango/core";
import { platformWakeSource } from "@lango/ui";

export type HostRoom = {
  roomId: string;
  connected: boolean;
  hosted: boolean;
  status: string;
  participants: Participant[];
  error: string;
  socket: RoomSocket;
  emit(event: string, data?: Record<string, unknown>): Promise<AckResult>;
};

// hostKey: the secret of a room opened with no login (worker/public-autoclass-room.js), which takes host_session
// only with it. It goes on every host_session here, so the lesson's screen need not know about it.
export function useHostRoom({ origin, roomId, hostKey = "", uiLocale, theme }: { origin: string; roomId: string; hostKey?: string; uiLocale: string; theme: string }): HostRoom {
  const key = useRef(hostKey);
  key.current = hostKey;
  const socket = useMemo(() => {
    const made = createRoomSocket({ origin, wakeSource: platformWakeSource });
    const emit = made.emit;
    made.emit = (event, data, ack) => emit(event, event === "host_session" && key.current && typeof data === "object" ? { ...data, hostKey: key.current } : data, ack);
    return made;
  }, [origin]);
  const [connected, setConnected] = useState(false);
  const [hosted, setHosted] = useState(false);
  const [status, setStatus] = useState("");
  const [participants, setParticipants] = useState<Participant[]>([]);
  // The error belongs to the room it came from: after switching rooms, the old room's "ended" must
  // not close the new one (HostSession clears the room on an "ended" error).
  const [failure, setFailure] = useState({ roomId: "", message: "" });
  const error = failure.roomId === roomId ? failure.message : "";
  const look = useRef({ uiLocale, theme });
  look.current = { uiLocale, theme };

  const emit = useCallback(
    (event: string, data: Record<string, unknown> = {}) =>
      new Promise<AckResult>((resolve) => socket.emit(event, { roomId, ...data }, (res: AckResult) => resolve(res))),
    [socket, roomId]
  );

  useEffect(() => {
    if (!roomId) return;
    setParticipants([]);
    setHosted(false);
    const host = () => {
      socket.emit("host_session", { roomId, uiLocale: look.current.uiLocale, theme: look.current.theme }, (res: AckResult) => {
        if (!res?.ok) {
          setFailure({ roomId, message: String(res?.error || "Could not open the room.") });
          return;
        }
        setHosted(true);
        setStatus(String(res.status || ""));
        if (Array.isArray(res.participants)) setParticipants(res.participants as Participant[]);
      });
    };
    const onConnect = () => {
      setConnected(true);
      host();
    };
    const onDisconnect = () => setConnected(false);
    const onLobby = (data: any) => {
      if (data?.roomId && String(data.roomId) !== String(roomId)) return;
      if (Array.isArray(data?.participants)) setParticipants(data.participants);
      if (data?.status) setStatus(String(data.status));
    };
    // "connect" fires again after every reconnect, so host_session is said again then.
    socket.on("connect", onConnect).on("disconnect", onDisconnect).on("session_lobby_update", onLobby);
    socket.connect(roomId);
    return () => {
      socket.off("connect", onConnect).off("disconnect", onDisconnect).off("session_lobby_update", onLobby);
      socket.disconnect();
      setConnected(false);
    };
  }, [socket, roomId]);

  // Language or look changed while the room is open: tell the room.
  useEffect(() => {
    if (!hosted) return;
    socket.emit("host_session", { roomId, uiLocale, theme }, () => {});
  }, [uiLocale, theme]);

  useEffect(() => () => socket.destroy(), [socket]);

  return { roomId, connected, hosted, status, participants, error, socket, emit };
}

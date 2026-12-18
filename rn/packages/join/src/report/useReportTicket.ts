// The ticket a demo-page class gives each phone as it ends ("report_ticket", worker/report-whatsapp.js): with it
// the phone may have its report sent by WhatsApp once. Kept with the room id, so a reload on the class-ended
// screen keeps it and a new class starts without one.
import { useEffect, useState } from "react";
import type { RoomSocket } from "@lango/core";

const KEY = "lango_report_ticket";

function storage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

function load(roomId: string): string {
  try {
    const kept = JSON.parse(storage()?.getItem(KEY) || "null");
    return kept?.roomId === roomId && typeof kept.ticket === "string" ? kept.ticket : "";
  } catch {
    return "";
  }
}

export function useReportTicket(session: RoomSocket, roomId: string): string {
  const [ticket, setTicket] = useState("");
  useEffect(() => {
    setTicket(roomId ? load(roomId) : "");
  }, [roomId]);
  useEffect(() => {
    const onTicket = (frame: unknown) => {
      const value = (frame as { ticket?: unknown } | null)?.ticket;
      if (typeof value !== "string" || !value || !roomId) return;
      setTicket(value);
      try {
        storage()?.setItem(KEY, JSON.stringify({ roomId, ticket: value }));
      } catch {
        // Not kept: a reload on the ended screen loses the WhatsApp button, the download stays.
      }
    };
    session.on("report_ticket", onTicket);
    return () => {
      session.off("report_ticket", onTicket);
    };
  }, [session, roomId]);
  return ticket;
}

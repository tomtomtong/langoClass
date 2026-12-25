// The link in the waiting room's QR code. On the real server it is the
// server's own join page; on a local Worker the phones need the computer's
// LAN address (public/host.js resolveBestStudentJoinUrl).
// EXPO_PUBLIC_LANGO_JOIN_PATH picks the page: /join.html (default) or /join-next/.
import { useEffect, useState } from "react";
import { studentJoinUrl, type HostApi } from "@lango/core";

const JOIN_PATH = process.env.EXPO_PUBLIC_LANGO_JOIN_PATH || "/join.html";

function isLocal(host: string): boolean {
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".localhost");
}

export function useJoinUrl(api: HostApi, origin: string, roomId: string, lang = "", elderly = false): string {
  const theme = elderly ? "elderly" : "";
  const fallback = roomId ? studentJoinUrl(origin, { roomId, path: JOIN_PATH, lang, theme }) : "";
  const [url, setUrl] = useState(fallback);
  useEffect(() => {
    setUrl(fallback);
    if (!roomId) return;
    let host = "";
    try {
      host = new URL(origin).hostname;
    } catch {
      return;
    }
    if (!isLocal(host)) return;
    let live = true;
    api.networkUrls().then(({ port, addresses }) => {
      if (live && addresses?.length) setUrl(studentJoinUrl(`http://${addresses[0]}:${port || new URL(origin).port}`, { roomId, path: JOIN_PATH, lang, theme }));
    });
    return () => {
      live = false;
    };
  }, [api, origin, roomId, lang, theme]);
  return url;
}

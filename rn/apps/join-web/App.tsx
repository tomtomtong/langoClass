// Guest join web: /join-next/?room=123456&name=... (and ?variant=hk-elderly to force the look).
import { demo } from "./demo.ts";
import { parseJoinLink } from "@lango/core";
import { JoinRoom } from "@lango/join";

// Until the store links are ready, "next time use the app" opens the web app, where a student signs in.
const DEFAULT_APP_URL = "https://app.lango.ai";

function linkParams() {
  if (typeof window === "undefined") return { roomId: "", name: "", studentId: "", elderly: false, theme: "", locale: "" };
  const href = window.location.href;
  const link = parseJoinLink(href);
  const params = new URL(href).searchParams;
  return {
    ...link,
    elderly: params.get("variant") === "hk-elderly",
    // The class's own look, put in the QR link by the host (core joinLink.ts); the room can still change it.
    theme: ["elderly", "workplace"].find((look) => look === params.get("theme")) || "",
    locale: params.get("lang") || window.navigator.language || "",
  };
}

export default function App() {
  if (demo) return <JoinRoom {...demo} />;
  const { roomId, name, studentId, elderly, theme, locale } = linkParams();
  return (
    <JoinRoom
      initialPin={roomId}
      initialName={name}
      studentId={studentId}
      variant={elderly ? "hk-elderly" : undefined}
      initialTheme={theme}
      locale={locale}
      appDownloadUrl={process.env.EXPO_PUBLIC_LANGO_APP_URL || DEFAULT_APP_URL}
    />
  );
}

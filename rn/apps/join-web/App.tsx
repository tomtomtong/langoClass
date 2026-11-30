// Guest join web: /join-next/?room=123456&name=... (and ?variant=hk-elderly to force the look).
import { parseJoinLink } from "@lango/core";
import { JoinRoom } from "@lango/join";

function linkParams() {
  if (typeof window === "undefined") return { roomId: "", name: "", studentId: "", elderly: false, locale: "" };
  const href = window.location.href;
  const link = parseJoinLink(href);
  const params = new URL(href).searchParams;
  return {
    ...link,
    elderly: params.get("variant") === "hk-elderly",
    locale: params.get("lang") || window.navigator.language || "",
  };
}

export default function App() {
  const { roomId, name, studentId, elderly, locale } = linkParams();
  return (
    <JoinRoom
      initialPin={roomId}
      initialName={name}
      studentId={studentId}
      variant={elderly ? "hk-elderly" : undefined}
      locale={locale}
      appDownloadUrl={process.env.EXPO_PUBLIC_LANGO_APP_URL || undefined}
    />
  );
}

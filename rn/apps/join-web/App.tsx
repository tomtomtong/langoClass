// Guest join web: /join.html?room=123456 (and ?variant=hk-elderly).
import { parseJoinLink } from "@lango/core";
import { JoinRoom } from "@lango/join";

function linkParams() {
  if (typeof window === "undefined") return { roomId: "", elderly: false };
  const href = window.location.href;
  return {
    roomId: parseJoinLink(href).roomId,
    elderly: new URL(href).searchParams.get("variant") === "hk-elderly",
  };
}

export default function App() {
  const { roomId, elderly } = linkParams();
  return <JoinRoom guest initialPin={roomId} variant={elderly ? "hk-elderly" : "default"} />;
}

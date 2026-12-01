// Test route for the join module on a phone or tablet (native recording):
// langoclass://join?room=123456&name=May. Lango 3.0 renders <JoinRoom /> the same way.
import { useLocalSearchParams } from "expo-router";
import { JoinRoom } from "@lango/join";

export default function JoinTest() {
  const { room, name } = useLocalSearchParams<{ room?: string; name?: string }>();
  return <JoinRoom initialPin={room || ""} initialName={name || ""} />;
}

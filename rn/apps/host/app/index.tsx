// Phase 0: proves the room connection on every target (iPad, Android tablet,
// tvOS, Android TV, web). The real home screen comes in the layout phase.
import { ConnectionCheck } from "@lango/ui";

export default function Home() {
  return <ConnectionCheck title="Lango Class" />;
}

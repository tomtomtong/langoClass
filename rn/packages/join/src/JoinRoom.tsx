// The one entry point Lango 3.0 and the guest web render.
// Phase 0: only proves the room connection; the join screens come in Phase 1.
// No router, no native module beyond what Lango 3.0 already ships.
import { ConnectionCheck, ThemeProvider, type Variant } from "@lango/ui";

export type JoinRoomProps = {
  // From the QR link (?room=) or typed by the student.
  initialPin?: string;
  // Guests type a name; signed-in students come with Lango 3.0's token.
  guest?: boolean;
  authToken?: string;
  variant?: Variant;
  // Server origin; the guest web uses its own page origin.
  origin?: string;
  onExit?: () => void;
};

export function JoinRoom({ initialPin = "", variant = "default", origin }: JoinRoomProps) {
  return (
    <ThemeProvider variant={variant}>
      <ConnectionCheck title="Join class" initialPin={initialPin} origin={origin} />
    </ThemeProvider>
  );
}

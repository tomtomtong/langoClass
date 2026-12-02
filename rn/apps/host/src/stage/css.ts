// CSS the old web host uses that React Native has no prop for (text stroke, layered text shadows,
// inset and stacked box shadows, backdrop blur, gradient text). React Native Web passes these
// through to the page as they are; on iOS and Android they are left out.
import { Platform } from "react-native";

export function web(style: Record<string, unknown>): any {
  return Platform.OS === "web" ? style : null;
}

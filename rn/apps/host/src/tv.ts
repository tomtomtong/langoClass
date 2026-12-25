// What every screen does on a TV: a safe border, and the remote's Back button.
import { useEffect, useRef } from "react";
import * as RN from "react-native";
import { BackHandler, Platform } from "react-native";

// A TV keeps its picture inside a safe border (overscan): about 5% on each side.
export const TV_SAFE = Platform.isTV ? { paddingHorizontal: "5%" as const, paddingVertical: "3%" as const } : null;

// The remote's Back (Android TV) or Menu (Apple TV) button, and Android's own Back, on a screen
// that has somewhere to go back to: `onBack` runs instead of leaving the app. On the Apple TV
// the Menu button is only taken while such a screen is open, so on the first screen it still
// goes home, as Apple requires.
export function useBackButton(onBack: (() => void) | undefined | null) {
  const latest = useRef(onBack);
  latest.current = onBack;
  const active = !!onBack;
  useEffect(() => {
    // The web has no hardware back button (react-native-web's BackHandler only warns).
    if (!active || Platform.OS === "web") return;
    const tv = (RN as any).TVEventControl;
    tv?.enableTVMenuKey?.();
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      latest.current?.();
      return true;
    });
    return () => {
      sub.remove();
      tv?.disableTVMenuKey?.();
    };
  }, [active]);
}

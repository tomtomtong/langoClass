import { Stack } from "expo-router";
import { Platform } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useFonts, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black } from "@expo-google-fonts/nunito";
import { HostSessionProvider } from "../src/HostSession.tsx";

// The web host uses the same Google Fonts Nunito as the old page (public/host.html).
if (Platform.OS === "web" && typeof document !== "undefined" && !document.getElementById("nunito-font")) {
  const link = document.createElement("link");
  link.id = "nunito-font";
  link.rel = "stylesheet";
  link.href = "https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap";
  document.head.appendChild(link);
}

export default function RootLayout() {
  // Nunito, the old web host's type (src/stage/kit.tsx). Screens show at once and switch to it when
  // it has loaded.
  useFonts({ Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black });
  return (
    <HostSessionProvider>
      <StatusBar style="dark" />
      {/* Screens move with replace and their own Back buttons, so leaving a
          room always goes through "End this class?". */}
      <Stack screenOptions={{ headerShown: false, animation: "none", gestureEnabled: false }} />
    </HostSessionProvider>
  );
}

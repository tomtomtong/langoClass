import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { HostSessionProvider } from "../src/HostSession.tsx";

export default function RootLayout() {
  return (
    <HostSessionProvider>
      <StatusBar style="dark" />
      {/* Screens move with replace and their own Back buttons, so leaving a
          room always goes through "End this class?". */}
      <Stack screenOptions={{ headerShown: false, animation: "none", gestureEnabled: false }} />
    </HostSessionProvider>
  );
}

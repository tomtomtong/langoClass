import { demoRoom } from "../src/demoRoom.ts";
import { Stack } from "expo-router";
import { Platform, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useFonts, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black } from "@expo-google-fonts/nunito";
import { DemoDriver } from "../src/DemoDriver.tsx";
import { HostSessionProvider, useHostSession } from "../src/HostSession.tsx";
import { ScreenTransition } from "../src/stage/Transition.tsx";
import { TurnLayer } from "../src/stage/kit.tsx";
import { UpNextLayer } from "../src/stage/UpNext.tsx";
import { TravelKeeper } from "../src/tabs/travel.tsx";
import { useBackgroundMusic } from "../src/sound.ts";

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
      <View style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false, animation: "none", gestureEnabled: false }} />
        <TravelKeeper />
        <UpNextLayer />
        <TransitionLayer />
        <TurnLayer />
        <Music />
        {!!demoRoom && <DemoDriver />}
      </View>
    </HostSessionProvider>
  );
}

// The background music for every screen (src/sound.ts).
function Music() {
  const { origin, prefs } = useHostSession();
  useBackgroundMusic(origin, prefs.audioIsolation, !demoRoom);
  return null;
}

// The old host's swirl between screens, in the standard look only (the elderly look is calm).
function TransitionLayer() {
  const { prefs } = useHostSession();
  return <ScreenTransition enabled={!prefs.elderly} />;
}

// Sign in. On a TV nobody types with a remote: it shows a QR code and the teacher signs in on a
// phone (PairPanel). Elsewhere the username and password form, with pairing a tap away.
import { useState } from "react";
import { Redirect } from "expo-router";
import { nav } from "../src/stage/Transition.tsx";
import { Platform, View } from "react-native";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { LoginForm } from "../src/LoginForm.tsx";
import { PairPanel } from "../src/PairPanel.tsx";
import { Button, Screen } from "../src/kit.tsx";
import { LoginStage } from "../src/stage/LoginStage.tsx";
import { ELDERLY_TABS, TAB_PATHS } from "../src/HomeTabs.tsx";
import { hasLinkClass, hasLinkLesson } from "../src/oldHost.ts";
import { FAMILY } from "../src/family.ts";

export default function Login() {
  const { t } = useI18n();
  const { user, prefs, last } = useHostSession();
  const [pairing, setPairing] = useState(Platform.isTV);
  // Signed in: the tab the app was left on (one the elderly look has, else Home), or Classes when
  // a ?class= link picks one, or Courses when a lesson's own link does.
  const tab = prefs.elderly && !ELDERLY_TABS.includes(last.tab) ? "home" : last.tab;
  const home = hasLinkLesson() ? TAB_PATHS.courses : hasLinkClass() ? TAB_PATHS.classes : TAB_PATHS[tab] || TAB_PATHS.home;
  if (FAMILY) return <Redirect href="/play" />;
  if (user) return <Redirect href={home} />;
  const done = () => nav.replace(home);
  // The web sign-in is the old page's (it has no phone pairing); the elderly look keeps the plain
  // screen, and the app keeps pairing a tap away.
  if (Platform.OS === "web" && !prefs.elderly) return <LoginStage onDone={done} />;

  return (
    <Screen title={t("login.title")}>
      <View style={{ maxWidth: 520, width: "100%", alignSelf: "center", gap: 16 }}>
        {pairing ? <PairPanel onDone={done} /> : <LoginForm onDone={done} />}
        {!Platform.isTV && <Button label={pairing ? t("pair.typeInstead") : t("pair.title")} onPress={() => setPairing(!pairing)} quiet testID="pair-toggle" />}
      </View>
    </Screen>
  );
}

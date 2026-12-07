// The Settings tab (src/HomeTabs.tsx).
import { Redirect } from "expo-router";
import { useHostSession } from "../src/HostSession.tsx";
import { SettingsScreen } from "../src/SettingsScreen.tsx";

export default function Account() {
  const { user } = useHostSession();
  if (!user) return <Redirect href="/" />;
  return <SettingsScreen tab />;
}

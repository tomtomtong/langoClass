// Settings for the family host. ?back=1: opened from a room, so it goes back there and has no tabs.
import { useLocalSearchParams } from "expo-router";
import { SettingsScreen } from "../../src/SettingsScreen.tsx";

export default function FamilySettings() {
  const { back } = useLocalSearchParams<{ back?: string }>();
  return <SettingsScreen tab={!back} />;
}

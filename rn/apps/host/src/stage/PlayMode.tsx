// The family host's two ways to play: together (the big screen and everyone's phones) or alone (this screen only).
// The choice is kept for next time. A lesson that cannot be played alone shows no choice.
import { StyleSheet, View } from "react-native";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../HostSession.tsx";
import { phoneSizes, usePhoneScreen } from "../phone.ts";
import { Press } from "../tabs/elderly.tsx";
import { C, T } from "./kit.tsx";

export function PlayMode() {
  const { t } = useI18n();
  const { prefs, setPrefs } = useHostSession();
  const big = prefs.elderly;
  const phone = usePhoneScreen();
  const z = phoneSizes(big);
  return (
    <View style={s.row} accessibilityRole="radiogroup" accessibilityLabel={t("play.howTitle")}>
      {[false, true].map((solo) => {
        const on = prefs.solo === solo;
        return (
          <Press
            key={String(solo)}
            onPress={() => setPrefs({ solo })}
            accessibilityRole="radio"
            aria-checked={on}
            testID={solo ? "mode-solo" : "mode-together"}
            style={[s.pick, big && s.big, phone && { minHeight: z.touch, borderRadius: 16, borderWidth: 2.5, paddingHorizontal: 4 }, on && s.on]}
          >
            <T size={phone ? z.text : big ? 28 : 27} color={on ? "#FFFFFF" : C.title} lines={1}>
              {`${on ? "✓ " : ""}${t(solo ? "play.modeSolo" : "play.modeTogether")}`}
            </T>
          </Press>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", gap: 12 },
  // On the stage: 44 px on an iPad.
  pick: { flex: 1, minHeight: 84, borderRadius: 24, borderWidth: 3, borderColor: C.primaryDeep, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  // The elderly pages are not a scaled 1920 stage: 72 there is 72 on the screen.
  big: { minHeight: 72 },
  on: { backgroundColor: C.primaryDeep },
});

// Settings in the old host's look (public/host.html #screen-settings): language, the music going
// quiet under videos and speech, the "Up next" card between exercises, and the elderly look.
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { FocusPressable } from "./FocusPressable.tsx";
import { router } from "expo-router";
import { useI18n } from "@lango/ui";
import { HOST_LOCALES, useHostSession } from "./HostSession.tsx";
import { nav } from "./stage/Transition.tsx";
import { Decor, Dock, PillButton, Stage, T, UtilityBar } from "./stage/kit.tsx";
import { Enter } from "./stage/Impact.tsx";
import { web } from "./stage/css.ts";
import { Body, Button, Card as PlainCard, Heading, Screen } from "./kit.tsx";
import { PlainTabBar, StageTabBar } from "./HomeTabs.tsx";

// `tab`: the Settings tab (app/account.tsx), with the tab bar and Log out in place of Back;
// otherwise the screen a class opens from its settings button (app/settings.tsx).
export function SettingsScreen({ tab = false }: { tab?: boolean }) {
  const { t } = useI18n();
  const { prefs, setPrefs, classItem, room, signOut } = useHostSession();
  const [menu, setMenu] = useState(false);
  const current = HOST_LOCALES.find((item) => item.code === prefs.locale) || HOST_LOCALES[0];
  // Back to where Settings was opened; after a reload, to the room or the classes.
  const back = () => (router.canGoBack() ? nav.back() : nav.replace(room.roomId ? "/waiting" : "/home"));
  // The elderly look keeps its language, look and Log out in the screen's header (src/kit.tsx).
  if (tab && prefs.elderly) {
    return (
      <Screen title={t("settings.title")} footer={<PlainTabBar active="account" />}>
        <PlainCard>
          <Heading>{t("settings.audioIsolation.title")}</Heading>
          <Body tone="muted">{t(prefs.audioIsolation ? "settings.audioIsolation.descOn" : "settings.audioIsolation.descOff")}</Body>
          <Button label={prefs.audioIsolation ? t("settings.on") : t("settings.off")} onPress={() => setPrefs({ audioIsolation: !prefs.audioIsolation })} quiet={!prefs.audioIsolation} testID="audio-isolation" />
        </PlainCard>
        <PlainCard>
          <Heading>{t("settings.exerciseTransition.title")}</Heading>
          <Body tone="muted">{t(prefs.upNextCards ? "settings.exerciseTransition.descOn" : "settings.exerciseTransition.descOff")}</Body>
          <Button label={prefs.upNextCards ? t("settings.on") : t("settings.off")} onPress={() => setPrefs({ upNextCards: !prefs.upNextCards })} quiet={!prefs.upNextCards} testID="up-next-cards" />
        </PlainCard>
      </Screen>
    );
  }
  return (
    <Stage background="sky" onBack={tab ? null : back}>
      <Decor />
      <Enter style={[s.panel, web({ boxShadow: "inset 0 0 0 3px rgba(255,255,255,0.55), 0 18px 40px rgba(0,0,0,0.16)" })]} from={{ y: 22 }} duration={550} ease="expo">
        <T w={800} size={42} color="#1F2937" style={{ lineHeight: 46 }} accessibilityRole="header">
          {t("settings.title")}
        </T>
        <T w={700} size={18} color="#64748B" style={{ lineHeight: 26, marginTop: 10 }}>
          {t("settings.subtitle")}
        </T>
        <View style={s.cards}>
          <Card title={t("settings.language.title")} desc={t("settings.language.desc")} wide>
            <View style={{ zIndex: 5 }}>
              <FocusPressable onPress={() => setMenu((v) => !v)} accessibilityRole="button" accessibilityLabel={`${t("settings.language.title")}: ${current.label}`} accessibilityState={{ expanded: menu }} testID="language" style={s.trigger}>
                <T w={800} size={17} color="#1F2937">
                  {current.label}
                </T>
                <T w={800} size={16} color="#7C3AED">
                  ▾
                </T>
              </FocusPressable>
              {menu && (
                <View style={[s.menu, web({ boxShadow: "0 12px 28px rgba(52,67,86,0.2)" })]}>
                  {HOST_LOCALES.map((item) => (
                    <FocusPressable
                      key={item.code}
                      onPress={() => {
                        setMenu(false);
                        setPrefs({ locale: item.code });
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: item.code === current.code }}
                      testID={`lang-${item.code}`}
                      style={[s.option, item.code === current.code && s.optionOn]}
                    >
                      <T w={800} size={17} color={item.code === current.code ? "#7C3AED" : "#1F2937"}>
                        {item.label}
                      </T>
                    </FocusPressable>
                  ))}
                </View>
              )}
            </View>
          </Card>
          <Card title={t("settings.audioIsolation.title")} desc={t(prefs.audioIsolation ? "settings.audioIsolation.descOn" : "settings.audioIsolation.descOff")}>
            <Toggle on={prefs.audioIsolation} label={t("settings.audioIsolation.title")} onPress={() => setPrefs({ audioIsolation: !prefs.audioIsolation })} testID="audio-isolation" />
          </Card>
          <Card title={t("settings.exerciseTransition.title")} desc={t(prefs.upNextCards ? "settings.exerciseTransition.descOn" : "settings.exerciseTransition.descOff")}>
            <Toggle on={prefs.upNextCards} label={t("settings.exerciseTransition.title")} onPress={() => setPrefs({ upNextCards: !prefs.upNextCards })} testID="up-next-cards" />
          </Card>
          <Card title={t("settings.theme.title")} desc={t("settings.theme.desc")}>
            <Toggle on={prefs.elderly} label={t("settings.theme.title")} onPress={() => setPrefs({ elderly: !prefs.elderly })} testID="elderly" />
          </Card>
        </View>
      </Enter>
      <UtilityBar className={tab ? undefined : classItem?.name} onSettings />
      <Dock>
        {tab ? (
          <PillButton label={t("common.logout")} onPress={() => void signOut()} tone="ghost" back testID="logout" />
        ) : (
          <PillButton label={t("common.back")} onPress={back} tone="ghost" back testID="settings-back" />
        )}
      </Dock>
      {tab && <StageTabBar active="account" />}
    </Stage>
  );
}

function Card({ title, desc, wide, children }: { title: string; desc: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <View style={[s.card, wide && { zIndex: 5 }]}>
      <View style={{ width: wide ? 456 : 566, gap: 8 }}>
        <T w={800} size={26} color="#1F2937" style={{ lineHeight: 31 }}>
          {title}
        </T>
        <T w={700} size={16} color="#64748B" style={{ lineHeight: 23 }}>
          {desc}
        </T>
      </View>
      {children}
    </View>
  );
}

function Toggle({ on, label, onPress, testID }: { on: boolean; label: string; onPress: () => void; testID: string }) {
  const { t } = useI18n();
  return (
    <FocusPressable onPress={onPress} accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on }} testID={testID} style={[s.toggle, { backgroundColor: on ? "rgba(16,185,129,0.16)" : "rgba(148,163,184,0.16)" }]}>
      <View style={[s.track, { backgroundColor: on ? "#10B981" : "#64748B" }, web({ backgroundImage: on ? "linear-gradient(#34D399,#10B981)" : "linear-gradient(#94A3B8,#64748B)" })]}>
        <View style={[s.thumb, { left: on ? 34 : 4 }, web({ boxShadow: "0 2px 6px rgba(0,0,0,0.2)" })]} />
      </View>
      <T w={800} size={16} color={on ? "#047857" : "#334155"} style={{ width: 36, textAlign: "center" }}>
        {on ? t("settings.on") : t("settings.off")}
      </T>
    </FocusPressable>
  );
}

const s = StyleSheet.create({
  panel: { position: "absolute", left: 530, top: 175, width: 860, minHeight: 706, paddingTop: 36, paddingHorizontal: 40, paddingBottom: 40, borderRadius: 32, borderWidth: 4, borderColor: "rgba(162,89,255,0.35)", backgroundColor: "rgba(255,255,255,0.94)" },
  cards: { marginTop: 27, gap: 17 },
  card: { minHeight: 110, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 24, paddingVertical: 22, borderRadius: 22, borderWidth: 2, borderColor: "rgba(236,72,153,0.12)", backgroundColor: "rgba(236,72,153,0.07)" },
  trigger: { width: 240, height: 52, borderRadius: 18, borderWidth: 2, borderColor: "rgba(162,89,255,0.28)", backgroundColor: "#FFFFFF", flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18 },
  menu: { position: "absolute", top: 58, left: 0, width: 240, borderRadius: 18, borderWidth: 2, borderColor: "rgba(162,89,255,0.28)", backgroundColor: "#FFFFFF", padding: 6, gap: 2 },
  option: { height: 46, borderRadius: 12, justifyContent: "center", paddingHorizontal: 12 },
  optionOn: { backgroundColor: "rgba(162,89,255,0.1)" },
  toggle: { width: 130, height: 50, borderRadius: 999, flexDirection: "row", alignItems: "center", paddingHorizontal: 8, gap: 12 },
  track: { width: 64, height: 34, borderRadius: 999 },
  thumb: { position: "absolute", top: 4, width: 26, height: 26, borderRadius: 13, backgroundColor: "#FFFFFF" },
});

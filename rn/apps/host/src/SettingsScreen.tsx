// Settings: language, the music going quiet under videos and speech, the "Up next" card between
// exercises, and the elderly look. Each switch has a small picture that shows what it does, and the
// picture changes with the switch.
import { useEffect, useRef, type ReactNode } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { teacherDisplayName } from "@lango/core";
import { useAccountCard, usePrivacy } from "./accountCard.ts";
import { FAMILY } from "./family.ts";
import { usePhoneScreen } from "./phone.ts";
import { FocusPressable } from "./FocusPressable.tsx";
import { router } from "expo-router";
import { useI18n } from "@lango/ui";
import { HOST_LOCALES, useHostSession } from "./HostSession.tsx";
import { nav } from "./stage/Transition.tsx";
import { C, Dock, PillButton, Stage, T, UtilityBar } from "./stage/kit.tsx";
import { PhoneSettings } from "./stage/PhonePages.tsx";
import { prefersReducedMotion } from "./stage/Impact.tsx";
import { web } from "./stage/css.ts";
import { StageTabBar } from "./HomeTabs.tsx";
import { Big, Choice, E, ElderlyPage, ElderlyTab, Fit, H as Head, OnOff, P, Panel, useFit } from "./tabs/elderly.tsx";
import { Slide, TabStage } from "./tabs/travel.tsx";
import { LILAC, LILAC_DEEP, PANEL_SHADOW, panel } from "./tabs/parts.tsx";

// `tab`: the Settings tab (app/account.tsx), with the tab bar and Log out in place of Back;
// otherwise the screen a class opens from its settings button (app/settings.tsx).
export function SettingsScreen({ tab = false }: { tab?: boolean }) {
  const { t } = useI18n();
  const { prefs, setPrefs, classItem, room, signOut, user } = useHostSession();
  const columns = useFit(460, 2);
  const phone = usePhoneScreen();
  const account = useAccountCard();
  const privacy = usePrivacy();
  // Back to where Settings was opened; after a reload, to the room or the classes.
  const back = () => (router.canGoBack() ? nav.back() : nav.replace(FAMILY ? (room.roomId ? "/play/waiting" : "/play") : room.roomId ? "/waiting" : "/home"));
  if (phone) return <PhoneSettings onBack={tab ? undefined : back} />;
  if (prefs.elderly) {
    const cards = [
      { key: "audio-isolation", on: prefs.audioIsolation, title: t("settings.audioIsolation.title"), desc: t(prefs.audioIsolation ? "settings.audioIsolation.descOn" : "settings.audioIsolation.descOff"), press: () => setPrefs({ audioIsolation: !prefs.audioIsolation }) },
      { key: "up-next-cards", on: prefs.upNextCards, title: t("settings.exerciseTransition.title"), desc: t(prefs.upNextCards ? "settings.exerciseTransition.descOn" : "settings.exerciseTransition.descOff"), press: () => setPrefs({ upNextCards: !prefs.upNextCards }) },
      { key: "elderly", on: prefs.elderly, title: t("settings.theme.title"), desc: t("settings.theme.desc"), press: () => setPrefs({ elderly: !prefs.elderly }) },
      // The family host has lessons only: no exercises to go between.
    ].filter((card) => !FAMILY || card.key !== "up-next-cards");
    const choices = (
      <Fit columns={columns}>
        {[
          <Panel key="language" style={{ flexGrow: 1 }}>
            <Head>{t("settings.language.title")}</Head>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }} accessibilityRole="radiogroup">
              {HOST_LOCALES.map((item) => (
                <Choice key={item.code} label={item.label} on={item.code === prefs.locale} onPress={() => setPrefs({ locale: item.code })} testID={`lang-${item.code}`} style={{ flexGrow: 1, flexBasis: 200 }} />
              ))}
            </View>
          </Panel>,
          account && (
            <Panel key="account" style={{ flexGrow: 1 }}>
              <Head>{account.title}</Head>
              <P>{account.line}</P>
              <View style={{ flexGrow: 1 }} />
              <Big label={account.button} onPress={account.press} quiet testID="account" style={{ alignSelf: "flex-start" }} />
            </Panel>
          ),
          ...cards.map((card) => (
            <Panel key={card.key} style={{ flexGrow: 1 }}>
              <Head>{card.title}</Head>
              <P>{card.desc}</P>
              <View style={{ flexGrow: 1 }} />
              <OnOff on={card.on} label={card.title} onPress={card.press} testID={card.key} />
            </Panel>
          )),
        ].filter(Boolean)}
      </Fit>
    );
    if (!tab)
      return (
        <ElderlyPage title={t("settings.title")} onBack={back}>
          {choices}
        </ElderlyPage>
      );
    return (
      <ElderlyTab tab="account" title={t("settings.title")}>
        {choices}
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <P color={E.ink}>{user ? `${t("class.loggedInPrefix")} ${teacherDisplayName(user)}` : ""}</P>
          {!FAMILY && <Big label={t("common.logout")} onPress={() => void signOut()} quiet testID="logout" />}
          {privacy && <Big label={t("play.privacy")} onPress={privacy} quiet testID="privacy" />}
        </View>
      </ElderlyTab>
    );
  }
  const tiles = (
    <>
      <Slide style={[s.tile, s.tile1, PANEL_SHADOW]}>
        <Words title={t("settings.language.title")} desc={t("settings.language.desc")} />
        <View style={s.languages} accessibilityRole="radiogroup">
          {HOST_LOCALES.map((item) => {
            const on = item.code === prefs.locale;
            return (
              <FocusPressable
                key={item.code}
                onPress={() => setPrefs({ locale: item.code })}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                testID={`lang-${item.code}`}
                style={({ hovered }: any) => [s.language, hovered && { backgroundColor: LILAC_DEEP }, on && { backgroundColor: C.primaryDeep }]}
              >
                <T size={25} color={on ? "#FFFFFF" : C.title}>
                  {item.label}
                </T>
              </FocusPressable>
            );
          })}
        </View>
      </Slide>
      <Slide depth={0.6} style={[s.tile, s.tile2, PANEL_SHADOW]}>
        <Words title={t("settings.audioIsolation.title")} desc={t(prefs.audioIsolation ? "settings.audioIsolation.descOn" : "settings.audioIsolation.descOff")}>
          <Toggle on={prefs.audioIsolation} label={t("settings.audioIsolation.title")} onPress={() => setPrefs({ audioIsolation: !prefs.audioIsolation })} testID="audio-isolation" />
        </Words>
        <QuietMusic on={prefs.audioIsolation} />
      </Slide>
      {!FAMILY && <Slide depth={0.3} style={[s.tile, s.tile3, PANEL_SHADOW]}>
        <Words title={t("settings.exerciseTransition.title")} desc={t(prefs.upNextCards ? "settings.exerciseTransition.descOn" : "settings.exerciseTransition.descOff")}>
          <Toggle on={prefs.upNextCards} label={t("settings.exerciseTransition.title")} onPress={() => setPrefs({ upNextCards: !prefs.upNextCards })} testID="up-next-cards" />
        </Words>
        <NextCard on={prefs.upNextCards} />
      </Slide>}
      {account && (
        <Slide depth={0.3} style={[s.tile, s.tile3, PANEL_SHADOW]}>
          <Words title={account.title} desc={account.line}>
            <PillButton label={account.button} onPress={account.press} tone={account.signedIn ? "ghost" : "purple"} height={66} size={26} width={200} testID="account" />
          </Words>
          <View style={s.picture} accessible={false}>
            <Image source={TOMMY} style={{ width: 230, height: 246 }} contentFit="contain" />
          </View>
        </Slide>
      )}
      <Slide depth={0.9} style={[s.tile, s.tile4, FAMILY && !account && s.tileWide, PANEL_SHADOW]}>
        <Words title={t("settings.theme.title")} desc={t("settings.theme.desc")}>
          <Toggle on={prefs.elderly} label={t("settings.theme.title")} onPress={() => setPrefs({ elderly: !prefs.elderly })} testID="elderly" />
        </Words>
        <BigLetters />
      </Slide>
    </>
  );
  const title = (
    <Slide style={s.head} pointerEvents="box-none">
      <T size={66} color={C.title} style={{ letterSpacing: -1.4, lineHeight: 80 }} accessibilityRole="header">
        {t("settings.title")}
      </T>
      {tab && user && (
        <T w={800} size={24} color={C.inkStrong} lines={1}>
          {`${t("class.loggedInPrefix")} ${teacherDisplayName(user)}`}
        </T>
      )}
    </Slide>
  );

  if (tab)
    return (
      <TabStage tab="account">
        {title}
        {tiles}
        {!FAMILY && <Slide depth={0.6} style={s.logout}>
          <PillButton label={t("common.logout")} onPress={() => void signOut()} tone="ghost" height={62} size={25} width={200} testID="logout" />
        </Slide>}
        {privacy && <Slide depth={0.6} style={s.logout}>
          <PillButton label={t("play.privacy")} onPress={privacy} tone="ghost" height={62} size={25} testID="privacy" />
        </Slide>}
        <UtilityBar onSettings still />
        <StageTabBar active="account" />
      </TabStage>
    );
  return (
    <Stage background="sky" onBack={back}>
      {title}
      {tiles}
      <UtilityBar className={classItem?.name} onSettings />
      <Dock>
        <PillButton label={t("common.back")} onPress={back} tone="ghost" back testID="settings-back" />
      </Dock>
    </Stage>
  );
}

function Words({ title, desc, children }: { title: string; desc: string; children?: ReactNode }) {
  return (
    <View style={s.words}>
      <T size={34} color={C.title} lines={2} style={{ lineHeight: 44 }} accessibilityRole="header">
        {title}
      </T>
      <T w={700} size={22} color={C.ink} lines={4} style={{ lineHeight: 32, marginTop: 8 }}>
        {desc}
      </T>
      <View style={{ flex: 1 }} />
      {children}
    </View>
  );
}

const GLIDE = Easing.bezier(0.22, 1, 0.36, 1);
// 0 off, 1 on, and the way between the two when the switch is pressed.
function useSwitch(on: boolean, duration = 460): Animated.Value {
  const v = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: on ? 1 : 0, duration: prefersReducedMotion() ? 0 : duration, easing: GLIDE, useNativeDriver: false }).start();
  }, [on]);
  return v;
}
const between = (v: Animated.Value, off: number, on: number) => v.interpolate({ inputRange: [0, 1], outputRange: [off, on] });

// Tommy talks; the music beside him goes down when the switch is on.
const MUSIC = [54, 96, 140, 84, 122, 62, 108];
function QuietMusic({ on }: { on: boolean }) {
  const v = useSwitch(on);
  return (
    <View style={s.picture} accessible={false}>
      <Image source={TOMMY} style={{ position: "absolute", left: 4, bottom: -14, width: 170, height: 182 }} contentFit="contain" />
      <View style={s.bars}>
        {MUSIC.map((height, index) => (
          <Animated.View key={index} style={{ width: 12, borderRadius: 6, height: between(v, height, 12 + height * 0.1), backgroundColor: C.primary, opacity: between(v, 1, 0.45) }} />
        ))}
      </View>
    </View>
  );
}

// Two exercises, with the "Up next" card between them when the switch is on.
function NextCard({ on }: { on: boolean }) {
  const v = useSwitch(on);
  const sheet = (style: object) => (
    <Animated.View style={[s.sheet, style]}>
      <View style={[s.line, { width: "70%" }]} />
      <View style={s.line} />
      <View style={[s.line, { width: "45%" }]} />
    </Animated.View>
  );
  return (
    <View style={s.picture} accessible={false}>
      {sheet({ transform: [{ translateX: between(v, -58, -96) }, { rotate: "-4deg" }] })}
      {sheet({ transform: [{ translateX: between(v, 58, 96) }, { rotate: "4deg" }] })}
      <Animated.View style={[s.nextCard, { opacity: v, transform: [{ translateY: between(v, 70, 0) }, { scale: between(v, 0.7, 1) }] }]}>
        <Image source={TOMMY} style={{ width: 104, height: 112 }} contentFit="contain" />
      </Animated.View>
    </View>
  );
}

// The same letter as the standard look and as the elderly look draw it.
function BigLetters() {
  return (
    <View style={[s.picture, { flexDirection: "row", alignItems: "flex-end", gap: 22, paddingBottom: 52 }]} accessible={false}>
      <T size={48} color={C.primaryDeep} style={{ lineHeight: 62 }}>
        字
      </T>
      <T size={138} color={C.primaryDeep} style={{ lineHeight: 160 }}>
        字
      </T>
    </View>
  );
}

function Toggle({ on, label, onPress, testID }: { on: boolean; label: string; onPress: () => void; testID: string }) {
  const { t } = useI18n();
  const v = useSwitch(on, 260);
  return (
    <FocusPressable onPress={onPress} accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on }} testID={testID} style={s.toggle}>
      <Animated.View style={[s.track, { backgroundColor: v.interpolate({ inputRange: [0, 1], outputRange: ["#7C8798", C.teal] }) }]}>
        <Animated.View style={[s.thumb, { transform: [{ translateX: between(v, 0, 42) }] }, web({ boxShadow: "0 2px 6px rgba(0,0,0,0.24)" })]} />
      </Animated.View>
      <T size={24} color={C.title}>
        {on ? t("settings.on") : t("settings.off")}
      </T>
    </FocusPressable>
  );
}

const TOMMY = require("../assets/tommy/tommy-happy.webp");
const W = 846;
const H = 338;
const X = [100, 974] as const;
const Y = [212, 578] as const;

const s = StyleSheet.create({
  head: { position: "absolute", left: 100, right: 560, top: 60 },
  logout: { position: "absolute", top: 118, right: 100 },
  tile: { ...panel, position: "absolute", width: W, height: H, overflow: "hidden", flexDirection: "row" },
  tile1: { left: X[0], top: Y[0], flexDirection: "column" },
  tile2: { left: X[1], top: Y[0] },
  tile3: { left: X[0], top: Y[1] },
  tile4: { left: X[1], top: Y[1] },
  tileWide: { left: X[0], width: X[1] + W - X[0] },
  words: { flex: 1, padding: 34 },
  languages: { flexDirection: "row", flexWrap: "wrap", gap: 14, paddingHorizontal: 34, paddingBottom: 34 },
  language: { width: 382, height: 70, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: LILAC, ...web({ transition: "background-color 160ms" }) },
  picture: { width: 330, height: H, alignItems: "center", justifyContent: "center", backgroundColor: LILAC, overflow: "hidden" },
  bars: { position: "absolute", right: 26, top: 0, bottom: 0, flexDirection: "row", alignItems: "center", gap: 7 },
  sheet: { position: "absolute", width: 134, height: 176, borderRadius: 18, padding: 18, gap: 12, backgroundColor: "#FFFFFF", ...web({ boxShadow: "0 8px 20px rgba(43,38,96,0.14)" }) },
  line: { height: 12, borderRadius: 6, backgroundColor: LILAC_DEEP },
  nextCard: { width: 156, height: 156, borderRadius: 40, alignItems: "center", justifyContent: "center", backgroundColor: C.primary, ...web({ boxShadow: "0 14px 30px rgba(116,60,155,0.4)" }) },
  toggle: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 16, borderRadius: 999, paddingRight: 14 },
  track: { width: 94, height: 52, borderRadius: 26, padding: 6 },
  thumb: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#FFFFFF" },
});

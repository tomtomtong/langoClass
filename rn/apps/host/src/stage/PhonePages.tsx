// The family host's pages on a phone on its side (src/phone.ts): the tabs down the left, one thing on the page beside
// them, at the phone's own size (the other pages are a 1920 stage scaled down, which leaves a phone 8 px type). The
// elderly look has the same pages with its own colours, larger type and larger buttons.
import { useEffect, type ReactNode } from "react";
import { Linking, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { courseKey, type CourseSummary } from "@lango/core";
import { useI18n } from "@lango/ui";
import { Icon, LABELS } from "../HomeTabs.tsx";
import { HOST_LOCALES, useHostSession, type HomeTab } from "../HostSession.tsx";
import { phoneSizes } from "../phone.ts";
import { setSound, useSound } from "../sound.ts";
import { E, Press, SHADOW } from "../tabs/elderly.tsx";
import { TAB_ORDER, TAB_PATHS } from "../tabs/travel.tsx";
import { useBackButton } from "../tv.ts";
import { useAccountCard, usePrivacy } from "../accountCard.ts";
import { PlayMode } from "./PlayMode.tsx";
import { Poster } from "./Poster.tsx";
import { BACKGROUNDS, C, T } from "./kit.tsx";

function usePhoneLook() {
  const big = useHostSession().prefs.elderly;
  return { big, z: phoneSizes(big), ink: big ? E.ink : C.title, main: big ? E.purple : C.primaryDeep };
}

// The page: the tabs (or Back) on the left, the content on the right, which scrolls if it has to.
export function PhonePage({ tab, onBack, title, children, scroll = true }: { tab: HomeTab; onBack?: () => void; title?: string; children: ReactNode; scroll?: boolean }) {
  const { t } = useI18n();
  const { setLastTab } = useHostSession();
  const { big, z, ink, main } = usePhoneLook();
  const sound = useSound();
  const quiet = !sound.bgmOn && !sound.effectsOn;
  useBackButton(onBack);
  useEffect(() => setLastTab(tab), [tab, setLastTab]);
  const body = (
    <>
      {!!title && (
        <T size={z.title} color={ink} lines={1} accessibilityRole="header">
          {title}
        </T>
      )}
      {children}
    </>
  );
  return (
    <View style={s.page}>
      <Image source={BACKGROUNDS.sky} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
      {big && <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(234,243,255,0.74)" }]} pointerEvents="none" />}
      <View style={[s.rail, SHADOW, { width: z.rail }]}>
        {onBack ? (
          <RailItem icon={<Glyph d={BACK} color={main} />} label={t("common.back")} color={main} onPress={onBack} testID="back" />
        ) : (
          <View style={s.tabs} accessibilityRole="tablist">
            {TAB_ORDER.map((item) => {
              const on = item === tab;
              return <RailItem key={item} role="tab" on={on} icon={<Icon tab={item} color={on ? "#FFFFFF" : main} playing={false} />} label={t(LABELS[item])} color={on ? "#FFFFFF" : main} onPress={() => !on && router.replace(TAB_PATHS[item])} testID={`tab-${item}`} />;
            })}
          </View>
        )}
        <View style={{ flex: 1 }} />
        {!big && <RailItem icon={<Glyph d={quiet ? SOUND_OFF : SOUND_ON} color={main} />} label={t("sound.btnLabel")} pressed={!quiet} color={main} onPress={() => setSound({ bgmOn: quiet, effectsOn: quiet })} testID="sound" />}
      </View>
      {scroll ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={s.body}>
          {body}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, s.body, { paddingRight: 0 }]}>{body}</View>
      )}
    </View>
  );
}

const BACK = "M15.5 4 7.5 12l8 8";
const SOUND_ON = "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11";
const SOUND_OFF = "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5";
function Glyph({ d, color, size = 26 }: { d: string; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={d} stroke={color} strokeWidth={2.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function RailItem({ icon, label, color, on, pressed, role = "button", onPress, testID }: { icon: ReactNode; label: string; color: string; on?: boolean; pressed?: boolean; role?: "button" | "tab"; onPress: () => void; testID: string }) {
  const { big, z } = usePhoneLook();
  return (
    <Press onPress={onPress} accessibilityRole={role} accessibilityLabel={label} aria-selected={role === "tab" ? !!on : undefined} aria-pressed={pressed} testID={testID} style={[s.item, { minHeight: z.touch + 8 }, on && { backgroundColor: big ? E.purple : C.primaryDeep }]}>
      {icon}
      <T size={z.note} color={color} lines={1}>
        {label}
      </T>
    </Press>
  );
}

// The page's one main button is gold in the elderly look and orange in the other; the rest are outlined.
export function PhoneButton({ label, onPress, quiet, disabled, testID, style }: { label: string; onPress: () => void; quiet?: boolean; disabled?: boolean; testID?: string; style?: StyleProp<ViewStyle> }) {
  const { big, z, main } = usePhoneLook();
  return (
    <Press onPress={onPress} disabled={disabled} accessibilityRole="button" aria-disabled={!!disabled} testID={testID} style={[s.button, { minHeight: z.touch + (quiet ? 0 : 6) }, quiet ? { backgroundColor: "#FFFFFF", borderWidth: 2.5, borderColor: main } : s.gold, disabled && { opacity: 0.5 }, style]}>
      <T size={quiet ? z.button - 2 : z.button} color={quiet ? main : "#2A1238"} lines={1}>
        {label}
      </T>
      {!quiet && <Glyph d="M8.5 4l8 8-8 8" color="#2A1238" size={big ? 24 : 20} />}
    </Press>
  );
}

// One lesson, ready to start: Home, and a lesson opened from the list.
export function PhoneLesson({ course, label, start, opening, onStart, onRestart, error }: { course: CourseSummary; label: string; start: string; opening: boolean; onStart: () => void; onRestart?: () => void; error: string }) {
  const { t } = useI18n();
  const { big, z, ink, main } = usePhoneLook();
  const solo = useHostSession().prefs.solo && !!course.solo;
  return (
    <View style={[s.lesson, SHADOW]}>
      <Poster course={course} height={200} style={s.cover} />
      <View style={s.words}>
        <T w={800} size={z.note} color={main} lines={1}>
          {label}
        </T>
        <T size={z.title - 2} color={ink} lines={2} style={{ lineHeight: Math.round((z.title - 2) * 1.25) }} accessibilityRole="header">
          {course.name}
        </T>
        {!!course.solo && <PlayMode />}
        {/* The elderly look's larger type leaves room for this only when something is wrong. */}
        {(!big || !!error) && (
          <T w={700} size={z.note} color={error ? E.wrong : ink} lines={2} style={{ lineHeight: Math.round(z.note * 1.35) }} accessibilityLiveRegion="polite">
            {error || t(solo ? "play.solo1" : "play.how1")}
          </T>
        )}
        <View style={{ flexDirection: "row", gap: 8 }}>
          <PhoneButton label={start} onPress={onStart} disabled={opening} testID="play-start" style={{ flex: 1.3 }} />
          {onRestart && <PhoneButton label={t("play.fromStart")} onPress={onRestart} disabled={opening} quiet testID="play-restart" style={{ flex: 1, paddingHorizontal: 8 }} />}
        </View>
      </View>
    </View>
  );
}

// Every lesson in one row to swipe along: a cover is always whole on the page.
export function PhoneCourses({ lessons, note, badge, onOpen }: { lessons: CourseSummary[]; note: (course: CourseSummary) => string; badge: (course: CourseSummary) => string; onOpen: (course: CourseSummary) => void }) {
  const { z, ink } = usePhoneLook();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={s.row}>
      {lessons.map((course) => (
        <Press key={courseKey(course)} onPress={() => onOpen(course)} accessibilityRole="button" accessibilityLabel={course.name} testID={`play-course-${course.lessonId}`} style={[s.card, SHADOW]}>
          <Poster course={course} height={135} style={{ width: "100%", height: "auto", aspectRatio: 16 / 9, borderRadius: 14 }} />
          <T size={z.text + 1} color={ink} lines={2} style={{ lineHeight: Math.round((z.text + 1) * 1.28) }}>
            {course.name}
          </T>
          <T w={700} size={z.note} color={C.ink} lines={1}>
            {note(course)}
          </T>
          {!!badge(course) && (
            <View style={s.badge}>
              <T w={800} size={14} color="#2A1238" lines={1}>
                {badge(course)}
              </T>
            </View>
          )}
        </Press>
      ))}
    </ScrollView>
  );
}

// While the list loads, when it cannot be loaded, and when there is nothing on it.
export function PhoneNote({ text, retry }: { text: string; retry?: () => void }) {
  const { t } = useI18n();
  const { z, ink } = usePhoneLook();
  return (
    <View style={[s.panel, SHADOW, { alignItems: "center", gap: 14 }]}>
      <T size={z.text + 2} color={ink} style={{ textAlign: "center" }} accessibilityLiveRegion="polite">
        {text}
      </T>
      {retry && <PhoneButton label={t("host.retry")} onPress={retry} quiet />}
    </View>
  );
}

export function PhoneSettings({ onBack }: { onBack?: () => void }) {
  const { t } = useI18n();
  const { prefs, setPrefs } = useHostSession();
  const { z, ink, main } = usePhoneLook();
  const choice = (key: string, label: string, on: boolean, press: () => void) => (
    <Press key={key} onPress={press} accessibilityRole="radio" aria-checked={on} testID={key} style={[s.choice, { minHeight: z.touch, borderColor: main }, on && { backgroundColor: main }]}>
      <T size={z.text} color={on ? "#FFFFFF" : ink} lines={1}>
        {on ? "✓ " : ""}
        {label}
      </T>
    </Press>
  );
  const onOff = (key: string, title: string, on: boolean, set: (value: boolean) => void) => (
    <View key={key} style={[s.panel, SHADOW, s.setting]}>
      <T size={z.text + 1} color={ink} style={{ flex: 1 }}>
        {title}
      </T>
      <Press onPress={() => set(!on)} accessibilityRole="switch" accessibilityLabel={title} aria-checked={on} testID={key} style={[s.choice, { flexGrow: 0, flexBasis: 96, minHeight: z.touch, borderColor: main }, on && { backgroundColor: main }]}>
        <T size={z.text} color={on ? "#FFFFFF" : ink} lines={1}>
          {on ? "✓ " : ""}
          {t(on ? "settings.on" : "settings.off")}
        </T>
      </Press>
    </View>
  );
  const account = useAccountCard();
  const privacy = usePrivacy();
  return (
    <PhonePage tab="account" title={t("settings.title")} onBack={onBack}>
      {account && (
        <View style={[s.panel, SHADOW, s.setting]}>
          <View style={{ flex: 1, gap: 2 }}>
            <T size={z.text + 1} color={ink} lines={1}>
              {account.title}
            </T>
            <T w={700} size={z.note} color={ink} lines={2}>
              {account.line}
            </T>
          </View>
          <PhoneButton label={account.button} onPress={account.press} quiet testID="account" />
        </View>
      )}
      <View style={[s.panel, SHADOW]}>
        <T size={z.text + 1} color={ink}>
          {t("settings.language.title")}
        </T>
        <View style={s.choices} accessibilityRole="radiogroup">
          {HOST_LOCALES.map((item) => choice(`lang-${item.code}`, item.label, item.code === prefs.locale, () => setPrefs({ locale: item.code })))}
        </View>
      </View>
      {onOff("elderly", t("settings.theme.title"), prefs.elderly, (elderly) => setPrefs({ elderly }))}
      {onOff("audio-isolation", t("settings.audioIsolation.title"), prefs.audioIsolation, (audioIsolation) => setPrefs({ audioIsolation }))}
      {privacy && <PhoneButton label={t("play.privacy")} onPress={privacy} quiet testID="privacy" />}
    </PhonePage>
  );
}

// After the lesson: how it went on the left, what next on the right.
export function PhoneEnd({ stars, line, points, practice, next, busy, error, onAgain, onNext, onHome }: { stars: ReactNode; line: string; points: string; practice: string; next: boolean; busy: boolean; error: string; onAgain: () => void; onNext: () => void; onHome: () => void }) {
  const { t } = useI18n();
  const { big, z, ink, main } = usePhoneLook();
  useBackButton(onHome);
  return (
    <View style={s.page}>
      {big ? <Image source={BACKGROUNDS.sky} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} /> : <LinearGradient colors={["#B02A9B", "#46178F"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={s.end}>
        <View style={[s.result, SHADOW]}>
          <T size={z.title + 4} color={main} style={{ textAlign: "center" }} accessibilityRole="header">
            {t("play.doneTitle")}
          </T>
          {stars}
          <T size={z.text + 4} color={ink} style={{ textAlign: "center", lineHeight: Math.round((z.text + 4) * 1.35) }}>
            {line}
          </T>
          {!!points && (
            <T size={z.title} color={main}>
              {points}
            </T>
          )}
        </View>
        <View style={s.nexts}>
          {!!error && (
            <T size={z.text} color={big ? E.wrong : "#FFFFFF"} accessibilityLiveRegion="polite">
              {error}
            </T>
          )}
          {next && <PhoneButton label={t("play.next")} onPress={onNext} disabled={busy} testID="play-next" />}
          <PhoneButton label={t("play.again")} onPress={onAgain} quiet={next} disabled={busy} testID="play-again" />
          {!!practice && <PhoneButton label={t("join.practiceButton")} onPress={() => void Linking.openURL(practice)} quiet testID="play-practice" />}
          <PhoneButton label={t("common.dashboard")} onPress={onHome} quiet testID="play-home" />
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, flexDirection: "row", backgroundColor: "#D6E8FB", overflow: "hidden" },
  rail: { margin: 8, marginRight: 0, padding: 4, borderRadius: 22, backgroundColor: "rgba(255,253,248,0.94)" },
  tabs: { gap: 4 },
  item: { alignItems: "center", justifyContent: "center", gap: 1, borderRadius: 18 },
  body: { flexGrow: 1, justifyContent: "center", gap: 10, padding: 12 },
  button: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, borderRadius: 999, paddingHorizontal: 20 },
  gold: { backgroundColor: "#FFC94F", borderBottomWidth: 4, borderBottomColor: "#A86400" },
  lesson: { flexDirection: "row", alignItems: "center", gap: 16, padding: 12, borderRadius: 24, backgroundColor: "#FFFDF8" },
  cover: { flex: 1, height: "auto" as any, aspectRatio: 16 / 9, borderRadius: 16 },
  words: { flex: 1, gap: 8, minWidth: 0 },
  row: { gap: 12, paddingRight: 12, paddingBottom: 6, alignItems: "flex-start" },
  card: { width: 236, padding: 8, paddingBottom: 10, gap: 5, borderRadius: 20, backgroundColor: "#FFFDF8" },
  badge: { position: "absolute", left: 14, top: 14, maxWidth: 208, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: C.yellow },
  panel: { gap: 10, padding: 14, borderRadius: 20, backgroundColor: "#FFFDF8" },
  setting: { flexDirection: "row", alignItems: "center", paddingVertical: 8 },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: { flexGrow: 1, flexBasis: 120, borderRadius: 16, borderWidth: 2.5, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  end: { flexGrow: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 20, padding: 14 },
  result: { flex: 1.25, maxWidth: 440, minHeight: 230, alignItems: "center", justifyContent: "center", gap: 10, padding: 16, borderRadius: 26, backgroundColor: "#FFFDF8" },
  nexts: { flex: 1, maxWidth: 300, gap: 10 },
});

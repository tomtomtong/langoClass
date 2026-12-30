// A page of the family host that waits for a parent, who does something in the parent app: the QR code that opens it
// there, the steps, and one button (on this same device the parent app opens in its place). Signing in and unlocking a
// lesson are both one of these (app/play/sign-in.tsx, unlock.tsx), in the three looks.
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { CourseSummary } from "@lango/core";
import { QrCode, useI18n } from "@lango/ui";
import { useHostSession } from "../HostSession.tsx";
import { phoneSizes, usePhoneScreen } from "../phone.ts";
import { Big, Cover, E, ElderlyPage, H, P, Panel, useFit } from "../tabs/elderly.tsx";
import { LEFT, LILAC, PANEL_SHADOW, RIGHT, TOP, panel } from "../tabs/parts.tsx";
import { PhoneButton, PhonePage } from "./PhonePages.tsx";
import { Poster } from "./Poster.tsx";
import { C, Dock, PillButton, Stage, T, UtilityBar } from "./kit.tsx";

const LANGS: Record<string, string> = { yue: "zh-Hant", "zh-TW": "zh-Hant", "zh-CN": "zh-Hans" };
// The parent app's name for this screen's language.
export const parentLang = (locale: string) => LANGS[locale] || "en";

export type ParentPageProps = {
  // Names the page in its test ids.
  id: string;
  title: string;
  onBack: () => void;
  // The address in the QR code; empty while there is none.
  url: string;
  code?: string;
  // This lesson's cover in place of the QR code.
  cover?: CourseSummary | null;
  text: string;
  wrong?: boolean;
  steps: string[];
  button: { label: string; onPress: () => void; disabled?: boolean; testID: string };
  // The button is what the page is for, and not only the other way to do it.
  main?: boolean;
};

export function ParentPage({ id, title, onBack, url, code = "", cover, text, wrong, steps, button, main }: ParentPageProps) {
  const { t } = useI18n();
  const { prefs } = useHostSession();
  const phone = usePhoneScreen();
  const wide = useFit(420, 2) > 1;
  const qr = (size: number): ReactNode => (url ? <QrCode value={url} size={size} label={t("play.signIn1")} /> : <View style={{ width: size, height: size, borderRadius: 24, backgroundColor: LILAC }} />);

  if (phone) {
    const z = phoneSizes(prefs.elderly);
    const ink = prefs.elderly ? E.ink : C.title;
    return (
      <PhonePage tab="account" onBack={onBack}>
        <View style={[s.card, PANEL_SHADOW]}>
          <T size={z.title - 2} color={ink} lines={1} accessibilityRole="header">
            {title}
          </T>
          <T w={700} size={z.text} color={wrong ? E.wrong : ink} lines={4} style={{ lineHeight: Math.round(z.text * 1.4) }} accessibilityLiveRegion="polite">
            {text}
          </T>
          <PhoneButton label={button.label} onPress={button.onPress} disabled={button.disabled} testID={button.testID} />
          {!!code && (
            <T w={800} size={z.note} color={ink} lines={1}>
              {t("play.signInCode", { code })}
            </T>
          )}
        </View>
      </PhonePage>
    );
  }

  if (prefs.elderly)
    return (
      <ElderlyPage title={title} onBack={onBack} footer={<Big label={button.label} onPress={button.onPress} disabled={button.disabled} preferred={main} quiet={!main} testID={button.testID} />}>
        <View style={[{ gap: 20 }, wide && { flexDirection: "row", alignItems: "flex-start" }]}>
          {cover ? (
            <View style={wide && { flex: 1 }}>
              <Cover course={cover} style={{ borderRadius: 32 }} />
            </View>
          ) : (
            <Panel style={{ alignItems: "center" }}>
              {qr(300)}
              {!!code && (
                <T size={44} color={E.purple} style={{ lineHeight: 56, letterSpacing: 3 }} testID={`${id}-code`}>
                  {code}
                </T>
              )}
            </Panel>
          )}
          <Panel style={wide && { flex: 1 }}>
            {wrong ? (
              <P color={E.wrong} live>
                {text}
              </P>
            ) : (
              <>
                <H>{text}</H>
                {steps.map((step, index) => (
                  <P key={step}>{`${index + 1}. ${step}`}</P>
                ))}
              </>
            )}
          </Panel>
        </View>
      </ElderlyPage>
    );

  return (
    <Stage background="sky" onBack={onBack}>
      <View style={s.head}>
        <T size={66} color={C.title} style={{ letterSpacing: -1.4, lineHeight: 80 }} accessibilityRole="header">
          {title}
        </T>
      </View>
      <View style={[s.panel, PANEL_SHADOW]}>
        {cover ? (
          <Poster course={cover} height={430} style={{ width: 764, borderRadius: 32 }} />
        ) : (
          <View style={s.qr}>
            {qr(430)}
            {!!code && (
              <T size={56} color={C.primaryDeep} style={{ lineHeight: 72, letterSpacing: 6 }} testID={`${id}-code`}>
                {code}
              </T>
            )}
          </View>
        )}
        <View style={{ flex: 1, gap: 22 }}>
          <T size={38} color={wrong ? "#B92D4F" : C.title} style={{ lineHeight: 54 }} accessibilityLiveRegion="polite">
            {text}
          </T>
          {steps.map((step, index) => (
            <View key={step} style={s.step}>
              <View style={s.number}>
                <T size={26} color="#FFFFFF">
                  {index + 1}
                </T>
              </View>
              <T w={800} size={28} color={C.title} style={{ flex: 1, lineHeight: 40 }}>
                {step}
              </T>
            </View>
          ))}
          <PillButton label={button.label} onPress={button.onPress} disabled={button.disabled} {...(main ? { tone: "orange", height: 84, size: 32, width: 420, preferred: true } : { tone: "ghost", height: 72, size: 27 })} testID={button.testID} />
        </View>
      </View>
      <UtilityBar onSettings />
      <Dock>
        <PillButton label={t("common.back")} onPress={onBack} tone="ghost" back testID={`${id}-back`} />
      </Dock>
    </Stage>
  );
}

const s = StyleSheet.create({
  card: { gap: 12, padding: 18, borderRadius: 24, backgroundColor: "#FFFDF8" },
  head: { position: "absolute", left: LEFT, right: 320, top: 60 },
  panel: { ...panel, position: "absolute", left: LEFT, top: TOP, width: RIGHT - LEFT, minHeight: 640, padding: 56, flexDirection: "row", alignItems: "center", gap: 72 },
  qr: { width: 460, alignItems: "center", gap: 18 },
  step: { flexDirection: "row", alignItems: "center", gap: 20, padding: 18, borderRadius: 24, backgroundColor: LILAC },
  number: { width: 52, height: 52, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: C.primaryDeep },
});

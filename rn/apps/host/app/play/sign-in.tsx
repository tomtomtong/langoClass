// Signing a family in with their Lango parent account: this screen shows a QR code, a parent opens it on a phone, signs
// in to the parent app there and says yes, and this screen signs in by itself (worker/family.js). On one device the
// parent app opens here instead and comes back. ?to=<lesson>: the lesson it was for, opened again afterwards.
import { useEffect, useRef, useState } from "react";
import { Redirect, useLocalSearchParams } from "expo-router";
import { StyleSheet, View } from "react-native";
import { formatPairCode } from "@lango/core";
import { QrCode, useI18n } from "@lango/ui";
import { useHostSession } from "../../src/HostSession.tsx";
import { loadAccount, useFamilyAccount } from "../../src/familyAccount.ts";
import { setLinkLesson } from "../../src/oldHost.ts";
import { phoneSizes, usePhoneScreen } from "../../src/phone.ts";
import { loadJson, removeKey, saveJson } from "../../src/storage";
import { PhoneButton, PhonePage } from "../../src/stage/PhonePages.tsx";
import { nav } from "../../src/stage/Transition.tsx";
import { C, Dock, PillButton, Stage, T, UtilityBar } from "../../src/stage/kit.tsx";
import { Big, E, ElderlyPage, H, P, Panel, useFit } from "../../src/tabs/elderly.tsx";
import { LEFT, LILAC, PANEL_SHADOW, RIGHT, TOP, panel } from "../../src/tabs/parts.tsx";

const CLAIM_EVERY_MS = 2000;
// The code this screen waits on, kept while this same device is away in the parent app.
const WAITING_KEY = "lango_play_sign_in";
type Waiting = { code: string; claimId: string; url: string; ends: number; to: string };
const LANGS: Record<string, string> = { yue: "zh-Hant", "zh-TW": "zh-Hant", "zh-CN": "zh-Hans" };

export default function FamilySignIn() {
  const { t } = useI18n();
  const { api, prefs } = useHostSession();
  const { to = "" } = useLocalSearchParams<{ to?: string }>();
  const account = useFamilyAccount();
  const phone = usePhoneScreen();
  const wide = useFit(420, 2) > 1;
  const [waiting, setWaiting] = useState<Waiting | null>(null);
  const [state, setState] = useState<"loading" | "waiting" | "expired" | "error">("loading");
  const [round, setRound] = useState(0);
  const lesson = useRef(to);

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    setState("loading");
    const wait = (sign: Waiting) => {
      setWaiting(sign);
      setState("waiting");
      const ask = async () => {
        if (!alive) return;
        if (Date.now() >= sign.ends) return over();
        const status = await api.familySignInClaim(sign.claimId).catch(() => "waiting" as const);
        if (!alive) return;
        if (status === "done") {
          removeKey(WAITING_KEY);
          return void loadAccount(api);
        }
        if (status === "expired") return over();
        timer = setTimeout(ask, CLAIM_EVERY_MS);
      };
      void ask();
    };
    const over = () => {
      removeKey(WAITING_KEY);
      setState("expired");
    };
    const kept = loadJson<Waiting | null>(WAITING_KEY, null);
    if (kept && kept.ends > Date.now() && !round) {
      lesson.current ||= kept.to;
      wait(kept);
    } else {
      api
        .familySignInStart()
        .then((made) => {
          const sign = { code: made.code, claimId: made.claimId, url: made.url, ends: Date.now() + made.expiresIn * 1000, to: lesson.current };
          if (alive) wait(sign);
        })
        .catch(() => alive && setState("error"));
    }
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, [api, round]);

  // Signed in, now or before: on to the lesson, or home.
  if (account.signedIn) {
    setLinkLesson(lesson.current);
    return <Redirect href={lesson.current ? "/play/courses" : "/play"} />;
  }

  const back = () => {
    removeKey(WAITING_KEY);
    setLinkLesson(lesson.current);
    nav.replace(lesson.current ? "/play/courses" : "/play");
  };
  const url = waiting ? `${waiting.url}&lang=${LANGS[prefs.locale] || "en"}` : "";
  const here = () => {
    if (!waiting) return;
    saveJson(WAITING_KEY, { ...waiting, to: lesson.current });
    window.location.assign(`${url}&back=1`);
  };
  const again = () => setRound((n) => n + 1);
  const code = waiting ? formatPairCode(waiting.code) : "";
  const problem = state === "expired" ? t("play.codeOver") : state === "error" ? t("play.openFailed") : "";
  const steps = [t("play.signIn1"), t("play.signIn2"), t("play.signIn3")];

  if (phone) {
    const z = phoneSizes(prefs.elderly);
    const ink = prefs.elderly ? E.ink : C.title;
    return (
      <PhonePage tab="account" onBack={back}>
        <View style={[s.card, PANEL_SHADOW]}>
          <T size={z.title - 2} color={ink} lines={1} accessibilityRole="header">
            {t("play.signInTitle")}
          </T>
          <T w={700} size={z.text} color={problem ? E.wrong : ink} lines={3} style={{ lineHeight: Math.round(z.text * 1.4) }} accessibilityLiveRegion="polite">
            {problem || t("play.signInBody")}
          </T>
          {problem ? <PhoneButton label={t("play.newCode")} onPress={again} testID="sign-in-again" /> : <PhoneButton label={t("play.signInHere")} onPress={here} disabled={!waiting} testID="sign-in-here" />}
          {!problem && (
            <T w={800} size={z.note} color={ink} lines={1}>
              {t("play.signInCode", { code })}
            </T>
          )}
        </View>
      </PhonePage>
    );
  }

  const qr = (size: number) => (problem || !waiting ? <View style={{ width: size, height: size, borderRadius: 24, backgroundColor: LILAC }} /> : <QrCode value={url} size={size} label={t("play.signIn1")} />);

  if (prefs.elderly)
    return (
      <ElderlyPage
        title={t("play.signInTitle")}
        onBack={back}
        footer={problem ? <Big label={t("play.newCode")} onPress={again} preferred testID="sign-in-again" /> : <Big label={t("play.signInHere")} onPress={here} disabled={!waiting} quiet testID="sign-in-here" />}
      >
        <View style={[{ gap: 20 }, wide && { flexDirection: "row", alignItems: "flex-start" }]}>
          <Panel style={{ alignItems: "center" }}>
            {qr(300)}
            <T size={44} color={E.purple} style={{ lineHeight: 56, letterSpacing: 3 }} testID="sign-in-code">
              {problem ? "" : code}
            </T>
          </Panel>
          <Panel style={wide && { flex: 1 }}>
            {problem ? (
              <P color={E.wrong} live>
                {problem}
              </P>
            ) : (
              <>
                <H>{t("play.signInBody")}</H>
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
    <Stage background="sky" onBack={back}>
      <View style={s.head}>
        <T size={66} color={C.title} style={{ letterSpacing: -1.4, lineHeight: 80 }} accessibilityRole="header">
          {t("play.signInTitle")}
        </T>
      </View>
      <View style={[s.panel, PANEL_SHADOW]}>
        <View style={s.qr}>
          {qr(430)}
          <T size={56} color={C.primaryDeep} style={{ lineHeight: 72, letterSpacing: 6 }} testID="sign-in-code">
            {problem ? "" : code}
          </T>
        </View>
        <View style={{ flex: 1, gap: 22 }}>
          <T size={38} color={problem ? "#B92D4F" : C.title} style={{ lineHeight: 54 }} accessibilityLiveRegion="polite">
            {problem || t("play.signInBody")}
          </T>
          {!problem &&
            steps.map((step, index) => (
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
          {problem ? (
            <PillButton label={t("play.newCode")} onPress={again} tone="orange" height={84} size={32} width={420} preferred testID="sign-in-again" />
          ) : (
            <PillButton label={t("play.signInHere")} onPress={here} disabled={!waiting} tone="ghost" height={72} size={27} testID="sign-in-here" />
          )}
        </View>
      </View>
      <UtilityBar onSettings />
      <Dock>
        <PillButton label={t("common.back")} onPress={back} tone="ghost" back testID="sign-in-back" />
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

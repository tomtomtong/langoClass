// Sign in, in the old host's look (public/host.html #screen-login, style.css .login-*,
// host-lango3-theme.css): the looping cartoon sky video, the Lango Class parrot sitting on a white
// card with a purple edge, "Lango School Login", three rounded boxes and the big purple LOGIN
// button that draws a fingerprint while it signs in. Settings and Sound sit top right, as on every
// old screen; the language and the elderly look are in Settings there too.
import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useI18n } from "@lango/ui";
import { useLogin } from "../LoginForm.tsx";
import { C, Stage, T, UtilityBar, nunito } from "./kit.tsx";
import { Enter } from "./Impact.tsx";
import { web } from "./css.ts";
import { FINGERPRINT_CSS, FINGERPRINT_MARKUP } from "./loginFingerprint.ts";

const LOGO = require("../../assets/login/logo.webp");
const VIDEO = "/assets/login/BG_Video.mp4"; // the old page's own file, on the same site
const SCAN_CYCLE_MS = 3600; // public/host.js LOGIN_SCAN_CYCLE_MS
const WEB = Platform.OS === "web";

function useLoginCss() {
  useEffect(() => {
    if (!WEB || document.getElementById("lango-login-css")) return;
    const tag = document.createElement("style");
    tag.id = "lango-login-css";
    tag.textContent = FINGERPRINT_CSS;
    document.head.appendChild(tag);
  }, []);
}

// The old page's background video, behind everything; the still picture shows until it plays
// (and in the app, which has no video here).
function SkyVideo() {
  const box = useRef<any>(null);
  useEffect(() => {
    const node = box.current as HTMLElement | null;
    if (!WEB || !node) return;
    const video = document.createElement("video");
    Object.assign(video, { autoplay: true, muted: true, loop: true, playsInline: true, src: VIDEO });
    video.setAttribute("aria-hidden", "true");
    Object.assign(video.style, { position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" });
    node.appendChild(video);
    void video.play().catch(() => {});
    return () => video.remove();
  }, []);
  return <View ref={box} style={StyleSheet.absoluteFill} pointerEvents="none" accessible={false} />;
}

function Box(props: TextInputProps & { testID: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      {...props}
      placeholderTextColor="#B8BABF"
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[s.input, focused && s.inputFocus, web({ outlineStyle: focused ? "solid" : "none", outlineWidth: 3, outlineColor: "#DCEFFF", outlineOffset: 1 })]}
    />
  );
}

// The LOGIN button. On the web it carries the old page's classes, so the old CSS runs the
// fingerprint while signing in (is-scanning), and the red bounce when it fails (is-fail).
function LoginButton({ label, busy, result, failures, onPress }: { label: string; busy: boolean; result: "" | "success" | "fail"; failures: number; onPress: () => void }) {
  const button = useRef<any>(null);
  const text = useRef<any>(null);
  const prints = useRef<any>(null);
  useEffect(() => {
    if (!WEB) return;
    (text.current as HTMLElement | null)?.classList.add("login-btn-text");
    if (prints.current) (prints.current as HTMLElement).innerHTML = FINGERPRINT_MARKUP;
  }, []);
  useEffect(() => {
    const node = button.current as HTMLElement | null;
    if (!WEB || !node) return;
    node.classList.add("login-btn");
    node.classList.toggle("is-scanning", busy);
    node.classList.toggle("is-success", !busy && result === "success");
    node.classList.remove("is-fail");
    if (!busy && result === "fail") {
      void node.offsetWidth; // start the bounce again on every failed try
      node.classList.add("is-fail");
    }
  }, [busy, result, failures]);
  const failed = !busy && result === "fail";
  return (
    <Pressable ref={button} onPress={onPress} disabled={busy} accessibilityRole="button" accessibilityLabel={label} testID="login" style={({ pressed }: any) => [s.button, web({ boxShadow: failed ? FAIL_SHADOW : pressed ? PRESSED_SHADOW : BUTTON_SHADOW, transform: pressed ? "translateY(3px)" : undefined, cursor: busy ? "default" : "pointer" })]}>
      <LinearGradient colors={failed ? ["#FF6B6B", "#EE3F46"] : ["#A1268E", "#743C9B"]} start={failed ? { x: 0.5, y: 0 } : { x: 0, y: 0.5 }} end={failed ? { x: 0.5, y: 1 } : { x: 1, y: 0.5 }} style={[StyleSheet.absoluteFill, { borderRadius: 49 }]} />
      <View style={s.buttonRing} pointerEvents="none" />
      <View ref={text} style={s.buttonText} pointerEvents="none">
        <T size={25.6} color="#FFFFFF" style={{ letterSpacing: 0.48, textTransform: "uppercase", paddingBottom: 7 }}>
          {!WEB && busy ? "…" : label}
        </T>
      </View>
      {WEB && <View ref={prints} style={StyleSheet.absoluteFill} pointerEvents="none" />}
    </Pressable>
  );
}

export function LoginStage({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  useLoginCss();
  const login = useLogin(onDone, { scanCycleMs: WEB ? SCAN_CYCLE_MS : 0 });
  const label = login.result === "success" ? t("login.success") : login.result === "fail" && !login.busy ? t("login.fail") : t("login.button");
  return (
    <Stage background="login" backdrop={<SkyVideo />}>
      <View style={s.scene}>
        <Enter from={{ y: 24, scale: 0.96 }} duration={520}>
          <LinearGradient colors={["#A1268E", "#743C9B"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={s.edge}>
            <View style={s.panel}>
              <T size={28.8} color={C.ink} accessibilityRole="header" style={s.title}>
                {t("login.title")}
              </T>
              <View style={s.form}>
                <Box value={login.schoolCode} onChangeText={login.setSchoolCode} placeholder={t("login.schoolCodePlaceholder")} autoCapitalize="characters" autoCorrect={false} autoComplete="off" onSubmitEditing={login.submit} testID="school" />
                <Box value={login.username} onChangeText={login.setUsername} placeholder={t("login.usernamePlaceholder")} autoCapitalize="none" autoCorrect={false} autoComplete="username" textContentType="username" onSubmitEditing={login.submit} testID="username" />
                <Box value={login.password} onChangeText={login.setPassword} placeholder={t("login.passwordPlaceholder")} secureTextEntry autoComplete="password" textContentType="password" onSubmitEditing={login.submit} testID="password" />
                <LoginButton label={label} busy={login.busy} result={login.result} failures={login.failures} onPress={login.submit} />
              </View>
              <T w={800} size={14.4} color="#DC2626" style={s.error} accessibilityLiveRegion="polite">
                {login.error}
              </T>
            </View>
          </LinearGradient>
          <Image source={LOGO} style={s.logo} contentFit="contain" accessibilityLabel="Lango Class" />
        </Enter>
      </View>
      <UtilityBar />
    </Stage>
  );
}

const BUTTON_SHADOW = "inset 0 -2px 0 rgba(0,0,0,0.12), 0 8px 0 rgba(116,60,155,0.45), 0 12px 22px rgba(116,60,155,0.22)";
const PRESSED_SHADOW = "inset 0 -1px 0 rgba(0,0,0,0.1), 0 4px 0 rgba(116,60,155,0.4), 0 8px 16px rgba(116,60,155,0.18)";
const FAIL_SHADOW = "0 10px 0 rgba(141,35,44,0.34), inset 0 -2px 2px rgba(0,0,0,0.12)";

const s = StyleSheet.create({
  scene: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  edge: { width: 720, borderRadius: 32, padding: 3, ...({ boxShadow: "0 10px 20px rgba(52,67,86,0.14)" } as object) },
  panel: { borderRadius: 29, backgroundColor: C.surface, paddingTop: 157, paddingHorizontal: 40, paddingBottom: 60, gap: 20, alignItems: "stretch" },
  logo: { position: "absolute", top: -181, left: 190, width: 340, height: 340 },
  title: { textAlign: "center", letterSpacing: -0.58, lineHeight: 32 },
  form: { gap: 21.6 },
  input: {
    height: 71,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: C.line,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 28.8,
    fontSize: 20,
    color: C.ink,
    ...(Platform.OS === "web" ? { fontFamily: nunito(700).fontFamily, fontWeight: "400" as const } : { fontFamily: nunito(700).fontFamily }),
  },
  inputFocus: { borderColor: "#2D73B5" },
  button: { alignSelf: "center", width: "100%", height: 98, marginTop: 4, borderRadius: 49, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  buttonRing: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: 49, borderWidth: 3, borderColor: "rgba(255,255,255,0.5)" },
  buttonText: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  error: { minHeight: 20, marginTop: 4, textAlign: "center" },
});

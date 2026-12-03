// Sign in (public/host.js handleLogin): username, password, school code. Used by the sign-in page
// and by the phone's pairing page.
import { useState } from "react";
import { useI18n } from "@lango/ui";
import { useHostSession } from "./HostSession.tsx";
import { Body, Button, Card, Field } from "./kit.tsx";
import { playEffect } from "./sound.ts";

// The sign-in itself, shared by this form and the old-look sign-in page (stage/LoginStage.tsx).
// scanCycleMs: the answer waits for the end of the button's fingerprint cycle, like the old page
// (public/host.js waitForLoginScanCycle).
export function useLogin(onDone?: () => void, { scanCycleMs = 0 }: { scanCycleMs?: number } = {}) {
  const { t } = useI18n();
  const { api, signIn, prefs, setPrefs } = useHostSession();
  const [username, setUsername] = useState(prefs.username);
  const [password, setPassword] = useState("");
  const [schoolCode, setSchoolCode] = useState(prefs.schoolCode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Bumped on each failed try, so the page can play its "wrong" bounce again.
  const [failures, setFailures] = useState(0);
  const [result, setResult] = useState<"" | "success" | "fail">("");
  const cycleEnd = (startedAt: number) => {
    if (!scanCycleMs) return Promise.resolve();
    const remaining = scanCycleMs - ((Date.now() - startedAt) % scanCycleMs);
    return new Promise((resolve) => setTimeout(resolve, Math.max(180, remaining)));
  };

  const submit = async () => {
    if (busy) return;
    if (!username.trim() || !password) {
      setError(t("login.enterCredentials"));
      setResult("");
      return;
    }
    setBusy(true);
    setError("");
    setResult("");
    const startedAt = Date.now();
    try {
      const teacher = await api.login({ username, password, schoolCode });
      await cycleEnd(startedAt);
      setResult("success");
      setPrefs({ username: username.trim().toLowerCase(), schoolCode: schoolCode.trim() });
      playEffect("loginSuccess");
      signIn(teacher);
      onDone?.();
    } catch (err: any) {
      await cycleEnd(startedAt);
      setResult("fail");
      playEffect("loginFail");
      setError(String(err?.message || t("login.fail")));
      setFailures((n) => n + 1);
    } finally {
      setBusy(false);
    }
  };
  return { username, setUsername, password, setPassword, schoolCode, setSchoolCode, busy, error, failures, result, submit };
}

export function LoginForm({ onDone }: { onDone?: () => void }) {
  const { t } = useI18n();
  const { username, setUsername, password, setPassword, schoolCode, setSchoolCode, busy, error, submit } = useLogin(onDone);

  return (
    <Card>
      <Field label={t("login.usernamePlaceholder")} value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} autoComplete="username" textContentType="username" testID="username" />
      <Field label={t("login.passwordPlaceholder")} value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" textContentType="password" onSubmitEditing={submit} testID="password" />
      <Field label={t("login.schoolCodePlaceholder")} value={schoolCode} onChangeText={setSchoolCode} autoCapitalize="none" autoCorrect={false} onSubmitEditing={submit} testID="school" />
      {!!error && (
        <Body tone="wrong" live>
          {error}
        </Body>
      )}
      <Button label={busy ? "…" : t("login.button")} onPress={submit} disabled={busy} testID="login" />
    </Card>
  );
}

// Sign in (public/host.js handleLogin): username, password, school code. Used by the sign-in page
// and by the phone's pairing page.
import { useState } from "react";
import { useI18n } from "@lango/ui";
import { useHostSession } from "./HostSession.tsx";
import { Body, Button, Card, Field } from "./kit.tsx";
import { playEffect } from "./sound.ts";

export function LoginForm({ onDone }: { onDone?: () => void }) {
  const { t } = useI18n();
  const { api, signIn, prefs, setPrefs } = useHostSession();
  const [username, setUsername] = useState(prefs.username);
  const [password, setPassword] = useState("");
  const [schoolCode, setSchoolCode] = useState(prefs.schoolCode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (busy) return;
    if (!username.trim() || !password) {
      setError(t("login.enterCredentials"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const teacher = await api.login({ username, password, schoolCode });
      setPrefs({ username: username.trim().toLowerCase(), schoolCode: schoolCode.trim() });
      playEffect("loginSuccess");
      signIn(teacher);
      onDone?.();
    } catch (err: any) {
      playEffect("loginFail");
      setError(String(err?.message || t("login.fail")));
    } finally {
      setBusy(false);
    }
  };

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

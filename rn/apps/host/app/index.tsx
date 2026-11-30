// Sign in (public/host.js handleLogin): username, password, school code.
import { useState } from "react";
import { Redirect, router } from "expo-router";
import { View } from "react-native";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { Body, Button, Card, Field, Screen } from "../src/kit.tsx";

export default function Login() {
  const { t } = useI18n();
  const { api, user, signIn, prefs, setPrefs } = useHostSession();
  const [username, setUsername] = useState(prefs.username);
  const [password, setPassword] = useState("");
  const [schoolCode, setSchoolCode] = useState(prefs.schoolCode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (user) return <Redirect href="/classes" />;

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
      signIn(teacher);
      router.replace("/classes");
    } catch (err: any) {
      setError(String(err?.message || t("login.fail")));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title={t("login.title")}>
      <View style={{ maxWidth: 520, width: "100%", alignSelf: "center" }}>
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
      </View>
    </Screen>
  );
}

// The phone's side of signing a TV in (worker/pairing.js): opened from the TV's QR code
// (/host-next/pair?code=…). Sign in here if needed, check the code is still waiting, and confirm.
import { useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";
import { teacherDisplayName } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { LoginForm } from "../src/LoginForm.tsx";
import { Body, Button, Card, Field, Screen, useStyles } from "../src/kit.tsx";

export default function Pair() {
  const { t } = useI18n();
  const { s } = useStyles();
  const params = useLocalSearchParams<{ code?: string }>();
  const { api, user } = useHostSession();
  const [code, setCode] = useState(String(params.code || "").toUpperCase());
  const [state, setState] = useState<"idle" | "checking" | "waiting" | "expired" | "bad" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const clean = code.replace(/[^A-Za-z0-9]/g, "").toUpperCase();

  useEffect(() => {
    if (clean.length !== 8) {
      setState("idle");
      return;
    }
    let alive = true;
    setState("checking");
    api
      .pairCheck(clean)
      .then((status) => alive && setState(status === "waiting" ? "waiting" : status === "done" ? "done" : "expired"))
      .catch(() => alive && setState("bad"));
    return () => {
      alive = false;
    };
  }, [clean, api]);

  const confirm = async () => {
    setState("sending");
    setError("");
    try {
      await api.pairConfirm(clean);
      setState("done");
    } catch (err: any) {
      setError(String(err?.message || err));
      setState("waiting");
    }
  };

  return (
    <Screen title={t("pair.useTv")}>
      <View style={{ maxWidth: 520, width: "100%", alignSelf: "center", gap: 16 }}>
        <Card>
          <Field label={t("pair.codeLabel")} value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} maxLength={9} testID="pair-input" />
          {state === "expired" && <Body tone="wrong" live>{t("pair.expired")}</Body>}
          {state === "bad" && <Body tone="wrong" live>{t("pair.badCode")}</Body>}
        </Card>
        {state === "done" ? (
          <Card>
            <Text style={s.heading} accessibilityLiveRegion="polite" testID="pair-done">
              ✓ {t("pair.done")}
            </Text>
          </Card>
        ) : !user ? (
          <>
            <Body tone="muted">{t("pair.signInFirst")}</Body>
            <LoginForm />
          </>
        ) : (
          (state === "waiting" || state === "sending") && (
            <Card>
              <Text style={s.heading}>{t("pair.confirmTitle")}</Text>
              <Body>{t("pair.confirmBody", { name: teacherDisplayName(user) })}</Body>
              {!!error && <Body tone="wrong" live>{error}</Body>}
              <Button label={state === "sending" ? "…" : t("pair.confirm")} onPress={confirm} disabled={state === "sending"} testID="pair-confirm" />
            </Card>
          )
        )}
      </View>
    </Screen>
  );
}

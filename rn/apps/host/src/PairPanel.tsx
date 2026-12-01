// The TV's sign-in (worker/pairing.js): a QR code and a short code; a teacher scans it with a
// phone, signs in there and confirms, and the TV signs in by itself. Nobody types with a remote.
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { formatPairCode, pairPageUrl } from "@lango/core";
import { QrCode, useI18n } from "@lango/ui";
import { useHostSession } from "./HostSession.tsx";
import { Body, Button, Card, useStyles } from "./kit.tsx";

const CLAIM_EVERY_MS = 2000;

export function PairPanel({ onDone }: { onDone(): void }) {
  const { t } = useI18n();
  const { tokens, s } = useStyles();
  const { api, origin, signIn } = useHostSession();
  const [pair, setPair] = useState<{ code: string; pairId: string } | null>(null);
  const [state, setState] = useState<"loading" | "waiting" | "expired" | "error">("loading");
  const [error, setError] = useState("");
  const [round, setRound] = useState(0);

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    setState("loading");
    setPair(null);
    api
      .pairStart()
      .then((started) => {
        if (!alive) return;
        setPair(started);
        setState("waiting");
        const ends = Date.now() + started.expiresIn * 1000;
        const poll = async () => {
          if (!alive) return;
          if (Date.now() >= ends) return setState("expired");
          try {
            const res = await api.pairClaim(started.pairId);
            if (!alive) return;
            if (res.status === "done" && res.user) {
              signIn(res.user);
              onDone();
              return;
            }
            if (res.status === "expired") return setState("expired");
          } catch {
            /* the network came and went: keep asking */
          }
          timer = setTimeout(poll, CLAIM_EVERY_MS);
        };
        timer = setTimeout(poll, CLAIM_EVERY_MS);
      })
      .catch((err) => {
        if (!alive) return;
        setError(String(err?.message || err));
        setState("error");
      });
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const url = pair ? pairPageUrl(origin, pair.code) : "";
  const shortUrl = `${origin.replace(/^https?:\/\//, "").replace(/\/+$/, "")}/host-next/pair`;
  return (
    <Card>
      <View style={{ alignItems: "center", gap: tokens.space.md }}>
        <Text style={s.heading}>{t("pair.title")}</Text>
        {state === "waiting" && pair ? (
          <>
            <Body tone="muted">{t("pair.scan")}</Body>
            <QrCode value={url} size={260} label={url} />
            <Body tone="muted">{t("pair.code", { url: shortUrl })}</Body>
            <Text style={{ fontSize: tokens.font.display * 1.2, fontWeight: "900", color: tokens.color.ink, letterSpacing: 6 }} selectable testID="pair-code">
              {formatPairCode(pair.code)}
            </Text>
          </>
        ) : state === "loading" ? (
          <Body tone="muted" live>
            …
          </Body>
        ) : (
          <>
            <Body tone="wrong" live>
              {state === "expired" ? t("pair.expired") : error}
            </Body>
            <Button label={t("pair.newCode")} onPress={() => setRound((n) => n + 1)} preferred testID="pair-new" />
          </>
        )}
      </View>
    </Card>
  );
}

// "Download my report (PDF)" under "class has ended": what this student did in the class, made on
// the phone (report/pdf.ts). Web only, and only when there is something to put in it. Free to download:
// it used to ask for a RedNote or Instagram follow first (dropped 2026-12-18).
//
// A demo-page class also gives the phone a ticket (report/useReportTicket.ts): then the card asks for a phone
// number and the student's consent, and the site sends the report to that number by WhatsApp
// (worker/report-whatsapp.js), as a link to download the PDF. The download card is then left out: the
// WhatsApp link is how they get it. The number is not kept on the phone or the server.
import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { hasReport, type ClassReportData } from "@lango/core";
import { useI18n } from "@lango/ui";
import { Body, Button, Card, Field, Title, useGlass, useStyles } from "./kit.tsx";
import { canMakeReportPdf, downloadReportPdf, makeReportPdf } from "../report/pdf.ts";

type ReportProps = { data: ClassReportData; name: string; corn: number; ticket?: string; origin?: string };

export function ReportCard({ data, name, corn, ticket = "", origin = "" }: ReportProps) {
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);
  if (Platform.OS !== "web" || !canMakeReportPdf() || !hasReport(data)) return null;
  const info = () => ({ t, name: name || "", corn, dateText: new Date().toLocaleDateString() });
  const make = async () => {
    try {
      setFailed(false);
      await downloadReportPdf(data, info());
    } catch {
      setFailed(true);
    }
  };
  if (ticket) return <WhatsAppReport ticket={ticket} origin={origin} makePdf={() => makeReportPdf(data, info())} />;
  return (
    <Card>
      <Title>{t("report.cardTitle")}</Title>
      <Body>{t("report.cardBody")}</Body>
      <Button label={`📄 ${t("report.button")}`} onPress={make} testID="report-download" />
      {failed && <Body live>{t("report.failed")}</Body>}
    </Card>
  );
}

// Same rule as the worker's whatsAppNumber: 8 digits is a Hong Kong mobile (starting 4 to 9), else a full
// international number of 10 to 15 digits.
export function phoneOk(value: string): boolean {
  const digits = value.replace(/[\s()+-]/g, "");
  if (!/^\d+$/.test(digits)) return false;
  const full = digits.length === 8 ? `852${digits}` : digits;
  if (full.length < 10 || full.length > 15) return false;
  return !full.startsWith("852") || (full.length === 11 && /^[4-9]/.test(full.slice(3)));
}

type SendState = "idle" | "sending" | "waiting" | "sent" | "dry" | "phone" | "refused" | "ticket" | "already" | "failed";
const RETRY_MS = 20000;
const RETRIES = 6;

function WhatsAppReport({ ticket, origin, makePdf }: { ticket: string; origin: string; makePdf: () => Promise<Blob> }) {
  const { t } = useI18n();
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<SendState>("idle");
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const valid = phoneOk(phone);
  const busy = state === "sending" || state === "waiting";
  const done = state === "sent" || state === "dry" || state === "already" || state === "ticket";

  const send = async () => {
    if (!valid || !consent || busy) return;
    setState("sending");
    let pdf: Blob;
    try {
      pdf = await makePdf();
    } catch {
      setState("failed");
      return;
    }
    // The WhatsApp line takes a few messages a minute: when it is busy or offline, try again by itself.
    for (let attempt = 0; attempt <= RETRIES && alive.current; attempt++) {
      const form = new FormData();
      form.append("ticket", ticket);
      form.append("phone", phone);
      form.append("consent", "1");
      form.append("pdf", pdf, "report.pdf");
      let status = 0;
      let body: { sent?: boolean; dryRun?: boolean; retry?: boolean; code?: string } = {};
      try {
        const res = await fetch(`${origin.replace(/\/+$/, "")}/api/autoclass/report/whatsapp`, { method: "POST", body: form });
        status = res.status;
        body = await res.json().catch(() => ({}));
      } catch {
        body = { retry: true };
      }
      if (!alive.current) return;
      if (body.sent) return setState("sent");
      if (body.dryRun) return setState("dry");
      if (status === 409) return setState("already");
      if (body.code === "ticket") return setState("ticket");
      if (body.code === "phone") return setState("phone");
      if (body.code === "refused") return setState("refused");
      if (!body.retry) return setState("failed");
      setState("waiting");
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    }
    if (alive.current) setState("failed");
  };

  const note: Partial<Record<SendState, string>> = {
    sending: t("report.waSending"),
    waiting: t("report.waWaiting"),
    sent: t("report.waSent"),
    dry: t("report.waDry"),
    phone: t("report.waPhoneBad"),
    refused: t("report.waRefused"),
    ticket: t("report.waExpired"),
    already: t("report.waAlready"),
    failed: t("report.waFailed"),
  };
  const good = state === "sent" || state === "dry" || state === "already";
  // Once it is sent: a big thank you, then the one thing left to do (reply once, so the link works).
  if (state === "sent" || state === "already") return <ThankYou step={t("report.waReplyStep")} />;
  return (
    <Card>
      <Title>{t("report.waTitle")}</Title>
      {!done && (
        <>
          <Body>{t("report.waBody")}</Body>
          <Field
            label={t("report.waPhone")}
            value={phone}
            onChangeText={(value) => {
              setPhone(value);
              if (state === "phone" || state === "refused" || state === "failed") setState("idle");
            }}
            keyboardType="phone-pad"
            inputMode="tel"
            autoComplete="tel"
            maxLength={20}
            editable={!busy}
            invalid={state === "phone" || (phone.replace(/\D/g, "").length >= 8 && !valid)}
            testID="report-wa-phone"
          />
          <Check label={t("report.waConsent")} checked={consent} onPress={() => setConsent((c) => !c)} disabled={busy} testID="report-wa-consent" />
          <Body tone="muted">{t("report.waPrivacy")}</Body>
          <Button label={`💬 ${t("report.waSend")}`} onPress={send} disabled={!valid || !consent || busy} prominent testID="report-wa-send" />
        </>
      )}
      {!!note[state] && (
        <Body live tone={good ? "correct" : state === "sending" || state === "waiting" ? "muted" : "wrong"}>
          {note[state]}
        </Body>
      )}
    </Card>
  );
}

function ThankYou({ step }: { step: string }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const glass = useGlass();
  const ink = glass ? "#FFFFFF" : tokens.color.primary;
  const body = glass ? "#FFFFFF" : tokens.color.ink;
  return (
    <Card>
      <View style={{ alignItems: "center", gap: tokens.space.sm, paddingVertical: tokens.space.md }} testID="report-wa-thanks">
        <Text style={{ fontSize: Math.round(tokens.font.display * 1.6), lineHeight: Math.round(tokens.font.display * 2) }} accessibilityElementsHidden importantForAccessibility="no">
          🎉
        </Text>
        <Text style={{ fontSize: Math.round(tokens.font.display * 1.15), fontWeight: "900", color: ink, textAlign: "center" }} accessibilityRole="header" accessibilityLiveRegion="polite">
          {t("report.waThanks")}
        </Text>
        <Text style={{ fontSize: Math.round(tokens.font.body * 1.15), lineHeight: Math.round(tokens.font.body * 1.6), fontWeight: "700", color: body, textAlign: "center" }}>
          {t("report.waThanksBody")}
        </Text>
        <View
          style={{
            marginTop: tokens.space.sm,
            borderRadius: tokens.radius.md,
            paddingVertical: tokens.space.md,
            paddingHorizontal: tokens.space.md,
            backgroundColor: glass ? "rgba(255,255,255,0.18)" : "#E7F8EE",
            borderWidth: 2,
            borderColor: glass ? "rgba(255,255,255,0.6)" : "#25D366",
          }}
        >
          <Text style={{ fontSize: tokens.font.body, lineHeight: Math.round(tokens.font.body * 1.5), fontWeight: "800", color: glass ? "#FFFFFF" : "#126C3A", textAlign: "center" }}>
            👉 {step}
          </Text>
        </View>
      </View>
    </Card>
  );
}

// The consent tick: a big square box with the words beside it, the whole row one target (at least 64px for the
// elderly look), white on the standard look's glass card.
function Check({ label, checked, onPress, disabled, testID }: { label: string; checked: boolean; onPress: () => void; disabled?: boolean; testID?: string }) {
  const { tokens } = useStyles();
  const glass = useGlass();
  const ink = tokens.color.ink;
  const accent = tokens.color.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled: !!disabled }}
      aria-checked={checked}
      accessibilityLabel={label}
      testID={testID}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        minHeight: Math.max(64, tokens.minTouch),
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderRadius: 18,
        borderWidth: 3,
        borderColor: checked ? accent : glass ? "rgba(255,255,255,0.7)" : tokens.color.line,
        backgroundColor: glass ? "rgba(255,255,255,0.94)" : "#FFFFFF",
        opacity: disabled ? 0.6 : 1,
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 9,
          borderWidth: 3,
          borderColor: accent,
          backgroundColor: checked ? accent : "#FFFFFF",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {checked && <Text style={{ color: "#FFFFFF", fontSize: 24, fontWeight: "900", lineHeight: 28 }}>✓</Text>}
      </View>
      <Text style={{ flex: 1, color: ink, fontSize: Math.max(tokens.font.body, 17), fontWeight: "800", lineHeight: Math.round(Math.max(tokens.font.body, 17) * 1.35) }}>{label}</Text>
    </Pressable>
  );
}

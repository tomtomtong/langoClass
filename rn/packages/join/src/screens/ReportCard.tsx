// "Download my report (PDF)" under "class has ended": what this student did in the class, made on
// the phone (report/pdf.ts). Web only, and only when there is something to put in it. Free to download:
// it used to ask for a RedNote or Instagram follow first (dropped 2026-12-18).
import { useState } from "react";
import { Platform } from "react-native";
import { hasReport, type ClassReportData } from "@lango/core";
import { useI18n } from "@lango/ui";
import { Body, Button, Card, Title } from "./kit.tsx";
import { canMakeReportPdf, downloadReportPdf } from "../report/pdf.ts";

export function ReportCard({ data, name, corn }: { data: ClassReportData; name: string; corn: number }) {
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);
  if (Platform.OS !== "web" || !canMakeReportPdf() || !hasReport(data)) return null;
  const make = async () => {
    try {
      setFailed(false);
      await downloadReportPdf(data, { t, name: name || "", corn, dateText: new Date().toLocaleDateString() });
    } catch {
      setFailed(true);
    }
  };
  return (
    <Card>
      <Title>{t("report.cardTitle")}</Title>
      <Body>{t("report.cardBody")}</Body>
      <Button label={`📄 ${t("report.button")}`} onPress={make} testID="report-download" />
      {failed && <Body live>{t("report.failed")}</Body>}
    </Card>
  );
}

// "Download my report (PDF)" under "class has ended": what this student did in the class, made on
// the phone (report/pdf.ts). Web only, and only when there is something to put in it.
import { useState } from "react";
import { Linking, Platform } from "react-native";
import { hasReport, type ClassReportData } from "@lango/core";
import { useI18n } from "@lango/ui";
import { Body, Button, Card, Title } from "./kit.tsx";
import { canMakeReportPdf, downloadReportPdf } from "../report/pdf.ts";

// Following our RedNote or Instagram account (either one) unlocks the report. RedNote has no public way to check a follow, so
// it is on trust: "go follow" opens a profile, "I have followed" unlocks, and a phone remembers it.
const REDNOTE_URL = "https://www.rednote.com/user/profile/6921129e0000000037033f15?xsec_token=ABNjRUVfGVqRjUUjnSbgbPYWaQTd3Ds7QEgSn-SqDH_8c%3D&xsec_source=pc_user";
const INSTAGRAM_URL = "https://www.instagram.com/lango_learning/";
const FOLLOWED_KEY = "lango_rednote_followed";

function readFollowed(): boolean {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(FOLLOWED_KEY) === "1";
  } catch {
    return false;
  }
}

function keepFollowed() {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(FOLLOWED_KEY, "1");
  } catch {
    // Not kept: the card just asks again next class.
  }
}

export function ReportCard({ data, name, corn }: { data: ClassReportData; name: string; corn: number }) {
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);
  const [followed, setFollowed] = useState(readFollowed);
  const [opened, setOpened] = useState(false);
  if (Platform.OS !== "web" || !canMakeReportPdf() || !hasReport(data)) return null;
  const make = async () => {
    try {
      setFailed(false);
      await downloadReportPdf(data, { t, name: name || "", corn, dateText: new Date().toLocaleDateString() });
    } catch {
      setFailed(true);
    }
  };
  if (!followed) {
    return (
      <Card>
        <Title>{t("report.followTitle")}</Title>
        <Body>{t("report.followBody")}</Body>
        <Button
          label={`📕 ${t("report.followGo")}`}
          onPress={() => {
            setOpened(true);
            Linking.openURL(REDNOTE_URL).catch(() => {});
          }}
          testID="report-follow-go"
        />
        <Button
          label={`📷 ${t("report.followGoIg")}`}
          onPress={() => {
            setOpened(true);
            Linking.openURL(INSTAGRAM_URL).catch(() => {});
          }}
          testID="report-follow-ig"
        />
        {opened && <Body>{t("report.followBack")}</Body>}
        <Button
          label={`✅ ${t("report.followDone")}`}
          quiet={!opened}
          onPress={() => {
            keepFollowed();
            setFollowed(true);
          }}
          testID="report-follow-done"
        />
      </Card>
    );
  }
  return (
    <Card>
      <Title>{t("report.cardTitle")}</Title>
      <Body>{t("report.cardBody")}</Body>
      <Button label={`📄 ${t("report.button")}`} onPress={make} testID="report-download" />
      {failed && <Body live>{t("report.failed")}</Body>}
    </Card>
  );
}

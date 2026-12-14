// Screens that only say what is happening: joining, waiting, watching, ended,
// and the guests' "get the app" card.
import { Image, Linking, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { formatRoomCode, type PlayerScreen } from "@lango/core";
import { useI18n, useTokens } from "@lango/ui";
import type { TutorRoom } from "../activities/useOverlays.ts";
import { Body, Button, Card, ClassCard, Title, css } from "./kit.tsx";

export function StatusScreen({ titleKey, title, statusKey, action }: { titleKey?: string; title?: string; statusKey: string; action?: { labelKey: string; onPress: () => void } }) {
  const { t } = useI18n();
  return (
    <Card>
      <Title>{title || (titleKey ? t(titleKey) : "")}</Title>
      <Body live>{t(statusKey)}</Body>
      {action && <Button label={t(action.labelKey)} onPress={action.onPress} testID="status-action" />}
    </Card>
  );
}

// Between activities the next action comes from the room. The teacher can
// open or close questions without starting a new video.
export function ClassStatus({ screen, roomId, origin, tutor }: {
  screen: Extract<PlayerScreen, { name: "waiting" | "watch" }>;
  roomId: string;
  origin: string;
  tutor: TutorRoom;
}) {
  const { t } = useI18n();
  const tokens = useTokens();
  const { height } = useWindowDimensions();
  const watching = screen.name === "watch";
  const asking = watching && tutor.shown;
  const heading = watching ? (asking && !tutor.locked ? "join.askNow" : "join.lookUp") : "join.joined";
  const hint = asking ? (tutor.locked ? "join.barWaitHint" : "join.askSteps")
    : !watching && screen.statusKey !== "join.inClassWaiting" ? screen.statusKey : "join.waitForActivity";
  const detail = watching ? screen.title : `${t("join.roomCode")}  ${formatRoomCode(roomId)}`;
  const base = origin.replace(/\/+$/, "");
  const size = height < 640 ? 92 : 146;
  return (
    <ClassCard>
      {!!base && (
        <View style={[styles.scene, { height: size }, css({ backgroundImage: "linear-gradient(135deg, #DDE9FF, #D8F7F2)" })]} accessible={false}>
          <Text style={styles.starLeft} accessible={false} aria-hidden>✦</Text>
          <Text style={styles.starRight} accessible={false} aria-hidden>✦</Text>
          <Image source={{ uri: `${base}/assets/transitions/user_uncletommy_1.png` }} resizeMode="contain"
            style={{ width: size * 1.55, height: size * 1.55 }} accessible={false} />
        </View>
      )}
      {!!detail && (
        <Text style={[styles.detail, { color: tokens.color.primary, fontSize: tokens.font.body }]} numberOfLines={2}>
          {detail}
        </Text>
      )}
      <View style={styles.message} accessibilityLiveRegion="polite">
        <Title>{t(heading)}</Title>
        <Body>{t(hint)}</Body>
      </View>
      {asking && (
        <Button label={t(tutor.locked ? "join.barWait" : "join.askButton")} onPress={tutor.openPanel} disabled={tutor.locked} testID="ask-tommy" prominent />
      )}
    </ClassCard>
  );
}

const styles = StyleSheet.create({
  scene: { marginHorizontal: -16, marginTop: -16, borderRadius: 21, overflow: "hidden", alignItems: "center", backgroundColor: "#E4F1FF" },
  starLeft: { position: "absolute", color: "#F9B545", fontSize: 32, top: "25%", left: "14%" },
  starRight: { position: "absolute", color: "#54ADF4", fontSize: 24, top: "16%", right: "18%" },
  detail: { fontWeight: "800", textAlign: "center", fontVariant: ["tabular-nums"] },
  message: { gap: 8, paddingBottom: 4 },
});

// Guests only, under "class has ended": the app keeps their scores next time.
export function GetAppCard({ url }: { url: string }) {
  const { t } = useI18n();
  return (
    <Card>
      <Title>{t("join.getAppTitle")}</Title>
      <Body>{t("join.getAppBody")}</Body>
      <Button label={`📲 ${t("join.getAppButton")}`} onPress={() => Linking.openURL(url).catch(() => {})} testID="get-app" />
    </Card>
  );
}

// Guests only, under "class has ended": opens the page where they make a Lango App account. The link
// is the lesson's own (its school's sign-up invite), so only a course that has one shows this card.
export function SignUpCard({ url }: { url: string }) {
  const { t } = useI18n();
  return (
    <Card>
      <Title>{t("join.signUpTitle")}</Title>
      <Body>{t("join.signUpBody")}</Body>
      <Button label={`📝 ${t("join.signUpButton")}`} onPress={() => Linking.openURL(url).catch(() => {})} testID="sign-up" />
    </Card>
  );
}

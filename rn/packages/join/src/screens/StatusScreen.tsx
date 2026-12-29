// Screens that only say what is happening: joining, waiting, watching, ended,
// and the guests' "get the app" card.
import { Image, Linking, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { formatRoomCode, type PlayerScreen, type RoomPractice } from "@lango/core";
import { useI18n } from "@lango/ui";
import type { TutorRoom } from "../activities/useOverlays.ts";
import { AdultTommy, Avatar, Body, Button, Card, ClassCard, MINT, NAVY, Pop, Title, css, useStyles } from "./kit.tsx";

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

// Between activities the next action comes from the room. The teacher can open or close questions
// without starting a new video. Waiting shows the student their own face, the one that has just
// popped up on the big screen, so they know they are in; watching shows Uncle Tommy.
export function ClassStatus({ screen, roomId, origin, tutor, name }: {
  screen: Extract<PlayerScreen, { name: "waiting" | "watch" }>;
  roomId: string;
  origin: string;
  tutor: TutorRoom;
  name: string;
}) {
  const { t } = useI18n();
  const { tokens, big, adult } = useStyles();
  const { height } = useWindowDimensions();
  const watching = screen.name === "watch";
  const asking = watching && tutor.shown;
  const heading = watching ? (asking && !tutor.locked ? "join.askNow" : "join.lookUp") : "join.joined";
  const hint = asking ? (tutor.locked ? "join.barWaitHint" : "join.askSteps")
    : !watching && screen.statusKey !== "join.inClassWaiting" ? screen.statusKey : "join.waitForActivity";
  const base = origin.replace(/\/+$/, "");
  const short = height < 640;
  const size = short ? 92 : 146;
  const face = !watching && !!name;
  return (
    <ClassCard>
      {(face || !!base) && (
        <View style={[styles.scene, { height: face ? size + 54 : size, justifyContent: face ? "center" : "flex-start" }, adult ? { backgroundColor: face ? NAVY : MINT } : css({ backgroundImage: "linear-gradient(135deg, #2A1F63, #6B3FA0)" })]}>
          {!adult && <Text style={styles.starLeft} accessible={false} aria-hidden>✦</Text>}
          {!adult && <Text style={styles.starRight} accessible={false} aria-hidden>✦</Text>}
          {face ? (
            <Pop>
              <Avatar name={name} size={short ? 96 : 128} dot />
            </Pop>
          ) : adult ? (
            <AdultTommy origin={base} pose="present" size={size} zoom={1.7} />
          ) : (
            <Image source={{ uri: `${base}/assets/transitions/user_uncletommy_1.png` }} resizeMode="contain"
              style={{ width: size * 1.55, height: size * 1.55 }} accessible={false} />
          )}
        </View>
      )}
      {face && (
        <Text style={{ fontSize: Math.round(tokens.font.title * (big ? 1.1 : 1.2)), fontWeight: "900", color: tokens.color.ink, textAlign: "center" }} numberOfLines={2} testID="waiting-name">
          {name}
        </Text>
      )}
      {watching && !!screen.title && (
        <Text style={[styles.detail, { color: tokens.color.primary, fontSize: tokens.font.body }]} numberOfLines={2}>
          {screen.title}
        </Text>
      )}
      <View style={styles.message} accessibilityLiveRegion="polite">
        <Title>{t(heading)}</Title>
        <Body>{t(hint)}</Body>
      </View>
      {!watching && !!roomId && (
        <Text style={[styles.detail, { color: tokens.color.muted, fontSize: tokens.font.body }]}>{`${t("join.roomCode")}  ${formatRoomCode(roomId)}`}</Text>
      )}
    </ClassCard>
  );
}

const styles = StyleSheet.create({
  scene: { marginHorizontal: -16, marginTop: -16, borderRadius: 21, overflow: "hidden", alignItems: "center", backgroundColor: "#4A2F82" },
  starLeft: { position: "absolute", color: "#FECA57", fontSize: 32, top: "25%", left: "12%" },
  starRight: { position: "absolute", color: "#7FD8F5", fontSize: 24, top: "16%", right: "14%" },
  detail: { fontWeight: "800", textAlign: "center", fontVariant: ["tabular-nums"] },
  message: { gap: 8 },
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

// The lesson's own practice in the Lango app: from the moment the big screen shows it, and after the class.
export function PracticeCard({ practice }: { practice: RoomPractice }) {
  const { t } = useI18n();
  return (
    <ClassCard>
      <Body tone="muted">{t("join.practiceTitle")}</Body>
      <Title>{practice.title}</Title>
      {!!practice.note && <Body>{practice.note}</Body>}
      <Button prominent label={t("join.practiceButton")} onPress={() => Linking.openURL(practice.url).catch(() => {})} testID="practice" />
    </ClassCard>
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

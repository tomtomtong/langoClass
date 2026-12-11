// Screens that only say what is happening: joining, waiting, watching, ended,
// and the guests' "get the app" card.
import { Linking, Text, View, useWindowDimensions } from "react-native";
import { useI18n } from "@lango/ui";
import { Body, Button, Card, Title, useGlass } from "./kit.tsx";

export function StatusScreen({ titleKey, title, statusKey, action, big }: { titleKey?: string; title?: string; statusKey: string; action?: { labelKey: string; onPress: () => void }; big?: boolean }) {
  const { t } = useI18n();
  const glass = useGlass();
  const { height } = useWindowDimensions();
  // The old waiting room (general-waiting-ui): the title over a tall card with the message in big type.
  if (big && glass && !action)
    return (
      <View style={{ marginTop: -22, minHeight: Math.max(560, height - 104) }}>
        <Title>{title || (titleKey ? t(titleKey) : "")}</Title>
        <View style={{ flex: 1, justifyContent: "center", paddingTop: 89, paddingBottom: 8 }}>
        <Card tall>
          <Text style={{ color: "#FFFFFF", fontSize: 30, lineHeight: 43, fontWeight: "900", textAlign: "center" }} accessibilityLiveRegion="polite">
            {t(statusKey)}
          </Text>
        </Card>
        </View>
      </View>
    );
  return (
    <Card>
      <Title>{title || (titleKey ? t(titleKey) : "")}</Title>
      <Body live>{t(statusKey)}</Body>
      {action && <Button label={t(action.labelKey)} onPress={action.onPress} testID="status-action" />}
    </Card>
  );
}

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

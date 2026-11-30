// Screens that only say what is happening: joining, waiting, watching, ended.
import { useI18n } from "@lango/ui";
import { Body, Button, Card, Title } from "./kit.tsx";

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

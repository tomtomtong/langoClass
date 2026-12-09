import { useState } from "react";
import { Image, Platform, StyleSheet } from "react-native";
import { formatRoomCode, normalizePin } from "@lango/core";
import { useI18n } from "@lango/ui";
import { writingT } from "@lango/writing";
import { Body, Button, Card, Field, Title, useGlass } from "./kit.tsx";

const RANDOM_NAME_PARTS = {
  zh: {
    adj: ["快樂", "勇敢", "聰明", "可愛", "閃亮", "機靈", "安靜", "活潑", "幸運", "友善"],
    noun: ["小貓", "小狗", "熊貓", "老虎", "兔仔", "企鵝", "海豚", "獅子", "小鳥", "狐狸"],
    sep: "",
  },
  en: {
    adj: ["Happy", "Brave", "Clever", "Swift", "Lucky", "Bright", "Calm", "Jolly", "Kind", "Witty"],
    noun: ["Panda", "Tiger", "Fox", "Dolphin", "Koala", "Eagle", "Rabbit", "Otter", "Lion", "Penguin"],
    sep: " ",
  },
};

// join.js generateRandomName: two digits keep names apart in one room.
export function randomName(locale: string): string {
  const parts = /^(zh|yue)/i.test(locale) ? RANDOM_NAME_PARTS.zh : RANDOM_NAME_PARTS.en;
  const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];
  return `${pick(parts.adj)}${parts.sep}${pick(parts.noun)}${parts.sep}${Math.floor(Math.random() * 90) + 10}`.slice(0, 40);
}

export function JoinForm({
  initialPin,
  initialName,
  errorKey,
  error,
  onJoin,
  origin = "",
  onPractice,
}: {
  initialPin: string;
  initialName: string;
  errorKey?: string;
  error?: string;
  onJoin: (pin: string, name: string) => void;
  origin?: string;
  // Opens the writing practice (stroke order); omitted when this build cannot draw it.
  onPractice?: () => void;
}) {
  const glass = useGlass();
  const { t, locale } = useI18n();
  const [pin, setPin] = useState(normalizePin(initialPin));
  // Scanned the QR code with no name: suggest one; the student can keep it or type their own.
  const [suggested] = useState(() => (!initialName && normalizePin(initialPin).length === 6 ? randomName(locale) : ""));
  const [name, setName] = useState(initialName || suggested);
  const [localError, setLocalError] = useState("");

  const submit = () => {
    if (pin.length !== 6) return setLocalError(t("join.invalidRoomCode"));
    if (!name.trim()) return setLocalError(t("join.enterNickname"));
    setLocalError("");
    onJoin(pin, name.trim().slice(0, 40));
  };
  const message = localError || error || (errorKey ? t(errorKey) : "") || (suggested && name === suggested ? t("join.nameSuggested") : "");

  // The Lango Class parrot over the card's top edge, as on the old join page (#screen-join::before).
  const logo = glass && !!origin ? (
    <Image
      source={{ uri: `${origin.replace(/\/+$/, "")}/assets/login/${Platform.OS === "web" ? "langoclass_logo.svg" : "logo.png"}` }}
      style={styles.logo}
      resizeMode="contain"
      accessibilityLabel="Lango Class"
    />
  ) : undefined;
  return (
    <Card top={logo}>
      <Title>{t("join.classTitle")}</Title>
      <Body tone="muted">{t("join.enterNameToJoin")}</Body>
      <Field
        label={t("join.roomCode")}
        value={formatRoomCode(pin)}
        onChangeText={(text) => setPin(normalizePin(text))}
        placeholder={t("join.roomCodePlaceholder")}
        keyboardType="number-pad"
        inputMode="numeric"
        maxLength={7}
        autoComplete="one-time-code"
        returnKeyType="next"
        testID="join-room-code"
        style={glass ? styles.code : undefined}
      />
      <Field
        label={t("join.nickname")}
        value={name}
        onChangeText={setName}
        placeholder={t("join.nicknamePlaceholder")}
        maxLength={40}
        autoComplete="name"
        returnKeyType="go"
        onSubmitEditing={submit}
        testID="join-name"
      />
      <Button label={t("join.button")} onPress={submit} testID="join-submit" />
      {!!message && <Body tone={localError || error || errorKey ? "wrong" : "muted"} live>{message}</Body>}
      {!!onPractice && <Button label={writingT(locale)("entry")} onPress={onPractice} quiet testID="join-practice" />}
    </Card>
  );
}

const styles = StyleSheet.create({
  logo: { position: "absolute", top: -92, left: "50%", marginLeft: -115, width: 230, height: 230 },
  code: { textAlign: "center", letterSpacing: 3 },
});

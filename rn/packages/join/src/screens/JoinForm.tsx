import { useRef, useState } from "react";
import { Image, Platform, Pressable, StyleSheet, Text, View, type TextInput } from "react-native";
import { formatRoomCode, normalizePin } from "@lango/core";
import { useI18n } from "@lango/ui";
import { writingT } from "@lango/writing";
import { Body, Button, ClassCard, Field, Title, useStyles } from "./kit.tsx";

const RANDOM_NAME_PARTS = {
  zh: {
    adj: ["快樂", "勇敢", "聰明", "可愛", "閃亮", "機靈", "安靜", "活潑", "幸運", "友善"],
    noun: ["小貓", "小狗", "熊貓", "老虎", "兔仔", "企鵝", "海豚", "獅子", "小鳥", "狐狸"],
    sep: "",
  },
  ja: {
    adj: ["げんきな", "ゆうかんな", "かしこい", "かわいい", "きらきら", "すばやい", "やさしい", "たのしい", "ラッキーな", "にこにこ"],
    noun: ["パンダ", "トラ", "キツネ", "イルカ", "コアラ", "ワシ", "ウサギ", "カワウソ", "ライオン", "ペンギン"],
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
  const parts = /^(zh|yue)/i.test(locale) ? RANDOM_NAME_PARTS.zh : /^ja/i.test(locale) ? RANDOM_NAME_PARTS.ja : RANDOM_NAME_PARTS.en;
  const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];
  return `${pick(parts.adj)}${parts.sep}${pick(parts.noun)}${parts.sep}${Math.floor(Math.random() * 90) + 10}`.slice(0, 40);
}

function guestName(): string {
  return `Guest ${Math.floor(Math.random() * 900) + 100}`;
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
  const { t, locale } = useI18n();
  const [pin, setPin] = useState(normalizePin(initialPin));
  // Scanned the QR code with no name: suggest one; the student can keep it or type their own.
  // An adult class gets no "Happy Panda".
  const { tokens, adult } = useStyles();
  const [suggested] = useState(() => (initialName || normalizePin(initialPin).length !== 6 ? "" : adult ? guestName() : randomName(locale)));
  const [name, setName] = useState(initialName || suggested);
  const pinRef = useRef<TextInput>(null);
  const nameRef = useRef<TextInput>(null);
  const [editRoom, setEditRoom] = useState(pin.length !== 6 || !!error || !!errorKey);
  const [issue, setIssue] = useState(errorKey || "");
  const [serverMessage, setServerMessage] = useState(error || "");
  const clearError = () => {
    setIssue("");
    setServerMessage("");
  };
  const submit = () => {
    if (pin.length !== 6) {
      setIssue("join.invalidRoomCode");
      pinRef.current?.focus();
      return;
    }
    if (!name.trim()) {
      setIssue("join.enterNickname");
      nameRef.current?.focus();
      return;
    }
    onJoin(pin, name.trim().slice(0, 40));
  };
  const message = issue ? t(issue) : serverMessage;
  const taken = issue === "join.nameInUse";
  return (
    <ClassCard>
      <View style={styles.header}>
        {!!origin && (
          <Image
            source={{ uri: `${origin.replace(/\/+$/, "")}/assets/login/${Platform.OS === "web" ? "langoclass_logo.svg" : "logo.png"}` }}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="Lango Class"
          />
        )}
        <Title>{t("join.classTitle")}</Title>
      </View>
      {editRoom ? (
        <Field
          label={t("join.roomCode")}
          inputRef={pinRef}
          value={formatRoomCode(pin)}
          onChangeText={(text) => { clearError(); setPin(normalizePin(text)); }}
          placeholder={t("join.roomCodePlaceholder")}
          keyboardType="number-pad"
          inputMode="numeric"
          maxLength={7}
          autoComplete="one-time-code"
          selectTextOnFocus
          autoFocus={!error && !errorKey && normalizePin(initialPin).length === 6}
          invalid={issue === "join.invalidRoomCode" || issue === "join.checkRoom"}
          returnKeyType="next"
          onSubmitEditing={() => nameRef.current?.focus()}
          testID="join-room-code"
          style={styles.code}
        />
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => setEditRoom(true)}
          testID="join-edit-room"
          style={({ pressed }) => [styles.room, { minHeight: tokens.minTouch, backgroundColor: tokens.color.page }, pressed && { opacity: 0.8 }]}
        >
          <Text style={{ color: tokens.color.ink, fontSize: tokens.font.body }}>{t("join.roomCode")}</Text>
          <Text style={[styles.code, { color: tokens.color.ink, fontSize: tokens.font.body + 3 }]}>{formatRoomCode(pin)}</Text>
          <Text style={[styles.edit, { color: tokens.color.primary, fontSize: tokens.font.body }]}>{t("join.editRoom")}</Text>
        </Pressable>
      )}
      <View style={styles.name}>
        <Field
          label={t("join.nickname")}
          inputRef={nameRef}
          value={name}
          onChangeText={(text) => { clearError(); setName(text); }}
          placeholder={t("join.nicknamePlaceholder")}
          maxLength={40}
          autoComplete="name"
          selectTextOnFocus={taken || (!!suggested && name === suggested)}
          invalid={taken || issue === "join.enterNickname"}
          returnKeyType="go"
          onSubmitEditing={submit}
          testID="join-name"
        />
        {!!suggested && name === suggested && !message && <Body tone="muted">{t("join.nameSuggested")}</Body>}
      </View>
      {!!message && <Body tone="wrong" live>{message}</Body>}
      <Button label={t("join.button")} onPress={submit} prominent testID="join-submit" />
      {!!onPractice && (
        <Pressable accessibilityRole="button" onPress={onPractice} testID="join-practice"
          style={({ pressed }) => [styles.practice, { minHeight: tokens.minTouch }, pressed && { opacity: 0.7 }]}>
          <Text style={{ color: tokens.color.primary, fontWeight: "800", fontSize: tokens.font.body }}>{writingT(locale)("entry")}</Text>
        </Pressable>
      )}
    </ClassCard>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", gap: 4 },
  logo: { width: 128, height: 114, marginTop: -12 },
  code: { textAlign: "center", letterSpacing: 2, fontWeight: "900", fontVariant: ["tabular-nums"] },
  room: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 8, padding: 10, borderRadius: 14 },
  edit: { fontWeight: "800", textDecorationLine: "underline" },
  name: { gap: 8 },
  practice: { alignSelf: "center", justifyContent: "center", paddingHorizontal: 12, marginBottom: -10 },
});

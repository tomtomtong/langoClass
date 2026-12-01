// The waiting room (public/host.js showWaitingRoom): a big QR code and room
// code for the students, and who has joined. Start goes on to the course.
import { useState } from "react";
import { Redirect, router } from "expo-router";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useKeepAwake } from "../src/useKeepAwake.ts";
import { formatRoomCode, lobbyRows } from "@lango/core";
import { QrCode, useI18n, type Tokens } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { useJoinUrl } from "../src/useJoinUrl.ts";
import { Body, Button, Card, Confirm, Heading, Screen, useStyles } from "../src/kit.tsx";

export default function Waiting() {
  useKeepAwake();
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  const { width, height } = useWindowDimensions();
  const { api, origin, user, room, classItem, course, endRoom } = useHostSession();
  const joinUrl = useJoinUrl(api, origin, room.roomId);
  const [confirmEnd, setConfirmEnd] = useState(false);
  if (!user) return <Redirect href="/" />;
  if (!room.roomId) return <Redirect href="/classes" />;

  const lobby = lobbyRows(classItem?.studentList || [], room.participants);
  const wide = width >= 900;
  // The room code must stay on screen under the QR code on an iPad in landscape.
  const qrSize = Math.max(200, Math.min(wide ? 360 : 300, width - 96, height - 580));
  const shortUrl = joinUrl.replace(/^https?:\/\//, "").replace(/\?.*$/, "");

  const end = async () => {
    setConfirmEnd(false);
    await endRoom();
    router.replace("/classes");
  };

  return (
    <Screen
      kicker={classItem?.name ? t("course.classDash", { name: classItem.name }) : undefined}
      title={t("waiting.title")}
      onBack={() => setConfirmEnd(true)}
      wide
      footer={
        <View style={s.footerRow}>
          <Body tone={room.connected ? "muted" : "wrong"} live>
            {room.error || (room.connected ? t("waiting.studentsSubtitle") : t("join.reconnecting"))}
          </Body>
          <View style={{ minWidth: 200 }}>
            <Button label={t("host.autoclass")} onPress={() => router.push("/autoclass")} quiet testID="autoclass" />
          </View>
          <View style={{ minWidth: 220 }}>
            <Button label={`${t("common.start")} ›`} onPress={() => router.replace(course ? "/sections" : "/courses")} testID="start" />
          </View>
        </View>
      }
    >
      <View style={[s.split, wide && s.splitWide]}>
        <Card>
          <View style={s.join}>
            <Text style={s.label}>{t("waiting.scanToJoin")}</Text>
            {!!joinUrl && <QrCode value={joinUrl} size={qrSize} label={joinUrl} />}
            <Text style={s.label}>{t("waiting.roomCode")}</Text>
            <Text style={s.code} selectable testID="room-code">
              {formatRoomCode(room.roomId)}
            </Text>
            <Body tone="muted">{t("host.scanOrType", { url: shortUrl })}</Body>
          </View>
        </Card>
        <View style={{ flex: 1, gap: tokens.space.md }}>
          <Card>
            <Heading>{t("waiting.studentsTitle")}</Heading>
            <Body live>
              {lobby.rosterTotal
                ? t("host.joined", { joined: lobby.rosterJoined, total: lobby.rosterTotal }) +
                  (lobby.guests ? ` · ${t(lobby.guests === 1 ? "waiting.guestsOnline" : "waiting.guestsOnlinePlural", { n: lobby.guests })}` : "")
                : lobby.online
                  ? `${t("waiting.onlinePrefix")} ${lobby.online}`
                  : t("waiting.forStudents")}
            </Body>
            <View style={s.names}>
              {lobby.rows.map((row) => (
                <View key={row.key} style={[s.name, row.joined ? s.nameJoined : s.nameAway]} accessibilityLabel={row.name}>
                  <Text style={[s.nameText, row.joined && s.nameTextJoined]} numberOfLines={1}>
                    {row.joined ? "● " : ""}
                    {row.name}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        </View>
      </View>
      <Confirm
        open={confirmEnd}
        title={t("host.endTitle")}
        body={t("host.endBody")}
        confirmLabel={t("host.endConfirm")}
        cancelLabel={t("host.stay")}
        onConfirm={end}
        onCancel={() => setConfirmEnd(false)}
      />
    </Screen>
  );
}

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    split: { gap: t.space.md },
    splitWide: { flexDirection: "row", alignItems: "flex-start" },
    join: { alignItems: "center", gap: t.space.md },
    label: { fontSize: t.font.body, fontWeight: "800", color: t.color.muted, textTransform: "uppercase" },
    code: { fontSize: t.font.display * 1.2, fontWeight: "900", color: t.color.ink, letterSpacing: 4 },
    names: { flexDirection: "row", flexWrap: "wrap", gap: t.space.sm },
    name: { borderRadius: 999, paddingHorizontal: t.space.md, paddingVertical: t.space.sm, borderWidth: 2, maxWidth: 260 },
    nameJoined: { backgroundColor: t.color.correct, borderColor: t.color.correct },
    nameAway: { backgroundColor: t.color.surface, borderColor: t.color.line, borderStyle: "dashed" },
    nameText: { fontSize: t.font.body, fontWeight: "700", color: t.color.muted },
    nameTextJoined: { color: "#FFFFFF" },
    footerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: t.space.md, flexWrap: "wrap", maxWidth: 1400, width: "100%", alignSelf: "center" },
  });
}

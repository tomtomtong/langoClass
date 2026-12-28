// The class screens in the elderly look: the waiting room, the courses and sections, and every
// exercise. The page itself, its cards and buttons are src/tabs/elderly.tsx's.
import { Children, useRef, useState, type ReactNode } from "react";
import { Modal, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import Svg, { Circle } from "react-native-svg";
import { formatRoomCode } from "@lango/core";
import { QrCode, useI18n } from "@lango/ui";
import { useHostSession } from "./HostSession.tsx";
import { Big, E, H, P, Panel, Press, SHADOW, Tick } from "./tabs/elderly.tsx";
import { T } from "./stage/kit.tsx";
import { nav } from "./stage/Transition.tsx";
import { useJoinUrl } from "./useJoinUrl.ts";

// The class and its room code, for someone who comes in late: pressing it shows the QR code.
// `settings`: with the Settings button, on the screens between exercises; `code` off where the page
// itself shows the code (a phone has no room for both).
export function RoomTag({ settings, code = true }: { settings?: boolean; code?: boolean }) {
  const { t } = useI18n();
  const { room, classItem } = useHostSession();
  const [open, setOpen] = useState(false);
  const { width } = useWindowDimensions();
  const narrow = width < 900;
  if (!room.roomId) return null;
  return (
    <View style={s.tag}>
      {code && !(settings && width < 600) && (
        <Press onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${t("waiting.roomCode")} ${formatRoomCode(room.roomId)}. ${t("waiting.qrHint")}`} testID="room-code-pill" style={[s.code, SHADOW]}>
          {!narrow && !!classItem?.name && (
            <T size={26} color={E.ink}>
              {classItem.name}
            </T>
          )}
          {!narrow && (
            <T w={700} size={24} color={E.soft}>
              {t("waiting.roomCode")}
            </T>
          )}
          <T size={30} color={E.purple} style={{ letterSpacing: 2 }}>
            {formatRoomCode(room.roomId)}
          </T>
        </Press>
      )}
      {settings && <Big label={t("settings.btnLabel")} onPress={() => nav.push("/settings")} quiet testID="settings" />}
      <JoinSheet open={open} onClose={() => setOpen(false)} />
    </View>
  );
}

function JoinSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const { api, origin, room, phoneLook } = useHostSession();
  const { width, height } = useWindowDimensions();
  const url = useJoinUrl(api, origin, open ? room.roomId : "", phoneLook.uiLocale, phoneLook.theme);
  return (
    <Dialog open={open} onClose={onClose}>
      <View style={{ alignItems: "center", gap: 14 }}>
        <H>{t("waiting.scanToJoin")}</H>
        {!!url && <QrCode value={url} size={Math.max(200, Math.min(420, width - 120, height - 330))} label={url} />}
        <T size={56} color={E.purple} style={{ letterSpacing: 6 }}>
          {formatRoomCode(room.roomId)}
        </T>
        <Big label={t("join.askClose")} onPress={onClose} quiet preferred testID="qr-close" />
      </View>
    </Dialog>
  );
}

export function Dialog({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <View style={{ width: "100%", maxWidth: 640 }} accessibilityViewIsModal>
          <Panel>{children}</Panel>
        </View>
      </View>
    </Modal>
  );
}

// The seconds left, in a ring that runs down.
export function Clock({ seconds, urgent = 3, size = 132 }: { seconds: number; urgent?: number; size?: number }) {
  const total = useRef(Math.max(1, seconds));
  if (seconds > total.current) total.current = seconds;
  const color = seconds <= urgent ? E.wrong : E.purple;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }} accessibilityLabel={`${seconds}`} testID="countdown">
      <Ring share={seconds / total.current} color={color} size={size} />
      <T size={Math.round(size * 0.45)} color={color} style={{ fontVariant: ["tabular-nums"] }}>
        {seconds}
      </T>
    </View>
  );
}
export function Ring({ share, color = E.purple, size, stroke = 12 }: { share: number; color?: string; size: number; stroke?: number }) {
  const r = (size - stroke) / 2;
  const round = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke="#E4D9EE" strokeWidth={stroke} fill="none" />
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeDasharray={`${round} ${round}`} strokeDashoffset={round * (1 - Math.max(0, Math.min(1, share)))} />
    </Svg>
  );
}

// What is happening now, in words, with how much of the class has answered as a bar.
export function Now({ children, share, testID }: { children: ReactNode; share?: number; testID?: string }) {
  return (
    <View style={s.now}>
      <T w={800} size={30} color={E.ink} style={{ lineHeight: 42, flexShrink: 1 }} accessibilityLiveRegion="polite" testID={testID}>
        {children}
      </T>
      {share != null && <Bar share={share} style={{ flex: 1, minWidth: 120 }} />}
    </View>
  );
}
export function Bar({ share, color = E.purple, height = 22, style }: { share: number; color?: string; height?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ height, borderRadius: height / 2, backgroundColor: "#E4D9EE", overflow: "hidden" }, style]}>
      <View style={{ width: `${Math.round(Math.max(0, Math.min(1, share)) * 100)}%`, height, borderRadius: height / 2, backgroundColor: color }} />
    </View>
  );
}

// Words at the left of a page's bottom bar, beside its buttons; without any, the room they take.
export function Foot({ children, tone, live, testID }: { children?: ReactNode; tone?: "wrong"; live?: boolean; testID?: string }) {
  // On a phone they get a line of their own above the buttons.
  const phone = useWindowDimensions().width < 600;
  if (phone && !children) return null;
  return (
    <View style={phone ? { width: "100%", paddingHorizontal: 14, paddingTop: 6 } : { flex: 1, minWidth: 180, paddingLeft: 18 }} testID={testID}>
      {!!children && (
        <P color={tone === "wrong" ? E.wrong : E.soft} live={live}>
          {children}
        </P>
      )}
    </View>
  );
}

// An answer to choose from, with its letter.
export function Option({ index, color, children }: { index: number; color: string; children: string }) {
  return (
    <View style={[s.option, { backgroundColor: color }]}>
      <View style={s.letter}>
        <T size={30} color={color}>
          {"ABCDEFGH"[index] || index + 1}
        </T>
      </View>
      <T size={34} color="#FFFFFF" style={{ lineHeight: 44, flex: 1 }}>
        {children}
      </T>
    </View>
  );
}

// How many chose one answer: its words, a bar and the number on one line when there is room.
export function Share({ index, text, right, share, count }: { index: number; text: string; right: boolean; share: number; count: number }) {
  const narrow = useWindowDimensions().width < 700;
  const color = right ? E.good : E.ink;
  return (
    <View style={{ minHeight: 52, flexDirection: "row", flexWrap: narrow ? "wrap" : "nowrap", alignItems: "center", columnGap: 16, rowGap: 4 }}>
      <View style={{ width: narrow ? "100%" : "38%", flexDirection: "row", alignItems: "center", gap: 12 }}>
        <T size={28} color={color} style={{ lineHeight: 38, flexShrink: 1 }}>
          {`${"ABCDEFGH"[index] || index + 1}  ${text}`}
        </T>
        {right && <Tick color={E.good} size={32} />}
      </View>
      <Bar share={share} color={right ? E.good : E.line} height={28} style={{ flex: 1 }} />
      <T size={32} color={color} style={{ minWidth: 44, textAlign: "right" }}>
        {count}
      </T>
    </View>
  );
}

export function Picture({ uri, height = 260, style }: { uri: string; height?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ height, borderRadius: 24, backgroundColor: "#FFFFFF", overflow: "hidden" }, style]}>
      <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="contain" accessibilityIgnoresInvertColors />
    </View>
  );
}

// A question or a topic, as large as its length allows, with the seconds left beside it (above it on
// a phone).
export function Question({ children, seconds, urgent, center, testID }: { children: string; seconds?: number | null; urgent?: number; center?: boolean; testID?: string }) {
  const phone = useWindowDimensions().width < 600;
  const long = [...children].reduce((sum, ch) => sum + (ch > "\u2e80" ? 2 : 1), 0);
  const size = phone ? (long > 60 ? 30 : 38) : long > 120 ? 36 : long > 60 ? 44 : 54;
  const words = (
    <T size={size} color={E.ink} style={{ lineHeight: Math.round(size * 1.3), textAlign: center ? "center" : "left", ...(phone ? {} : { flex: 1 }) }} accessibilityRole="header" testID={testID}>
      {children}
    </T>
  );
  if (phone)
    return (
      <View style={{ gap: 12 }}>
        {seconds != null && <Clock seconds={seconds} urgent={urgent} size={96} />}
        {words}
      </View>
    );
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 24 }}>
      {words}
      {seconds != null && <Clock seconds={seconds} urgent={urgent} />}
    </View>
  );
}

// The right answer: a tick as well as the colour.
export function Answer({ label, children, testID }: { label: string; children?: string; testID?: string }) {
  return (
    <View style={s.answer} testID={testID}>
      <Tick size={38} />
      <T size={36} color="#FFFFFF" style={{ lineHeight: 48, flexShrink: 1 }}>
        {children ? `${label} ${children}` : label}
      </T>
    </View>
  );
}

// A student's name; a joined or right one is filled and has a tick.
export function Name({ children, on = true }: { children: string; on?: boolean }) {
  return (
    <View style={[s.name, on ? { backgroundColor: E.good, borderColor: E.good } : { borderStyle: "dashed" }]}>
      {on && <Tick size={22} />}
      <T w={800} size={24} color={on ? "#FFFFFF" : E.soft} lines={1} style={{ flexShrink: 1 }}>
        {children}
      </T>
    </View>
  );
}
export const Names = ({ children }: { children: ReactNode }) => <View style={s.names}>{children}</View>;

// How an answer was marked.
export function Mark({ children, tone }: { children: string; tone: "good" | "part" | "wrong" | "wait" }) {
  const back = { good: E.good, part: "#6B3F00", wrong: E.wrong, wait: "#E4D9EE" }[tone];
  return (
    <View style={[s.mark, { backgroundColor: back }]}>
      <T w={800} size={24} color={tone === "wait" ? E.ink : "#FFFFFF"}>
        {children}
      </T>
    </View>
  );
}

// Places and scores, the first three on gold, silver and bronze (`none`: no points yet, so no medal).
export type ScoreRow = { id: string; name: string; value: string; none?: boolean };
const MEDALS = ["#FFC94F", "#D5DAE3", "#E9B48A"];
export function ScoreBoard({ title, rows }: { title: string; rows: ScoreRow[] }) {
  const { t } = useI18n();
  const phone = useWindowDimensions().width < 600;
  return (
    <Panel style={{ gap: 10 }}>
      <H>{title}</H>
      {rows.length ? (
        rows.slice(0, 10).map((row, index) => (
          <View key={row.id || index} style={s.score}>
            <View style={[s.place, { backgroundColor: (!row.none && MEDALS[index]) || E.lilac }]}>
              <T size={26} color={E.ink}>
                {index + 1}
              </T>
            </View>
            {/* On a phone the points go under the name, which would have no room beside them. */}
            <View style={phone ? { flex: 1 } : { flex: 1, flexDirection: "row", alignItems: "center", gap: 14 }}>
              <T w={800} size={28} color={E.ink} lines={phone ? 2 : 1} style={phone ? undefined : { flex: 1 }}>
                {row.name}
              </T>
              <T size={26} color={E.purple}>
                {row.value}
              </T>
            </View>
          </View>
        ))
      ) : (
        <P>{t("leaderboard.noScores")}</P>
      )}
    </Panel>
  );
}

// Things side by side, each as wide as the others, when there is room.
export function Pair({ children }: { children: ReactNode }) {
  const wide = useWindowDimensions().width >= 900;
  return (
    <View style={[{ gap: 16 }, wide && { flexDirection: "row", alignItems: "flex-start" }]}>
      {Children.toArray(children).map((child, index) => (
        <View key={index} style={wide && { flex: 1 }}>
          {child}
        </View>
      ))}
    </View>
  );
}

// How wide a 16:9 picture can be with the page's top, its buttons and `extra` still on the screen.
export function usePictureWidth(extra = 0): number {
  const { width, height } = useWindowDimensions();
  return Math.max(320, Math.min(width - 48, ((height - 250 - extra) * 16) / 9));
}

const s = StyleSheet.create({
  tag: { flexDirection: "row", alignItems: "center", gap: 12 },
  code: { minHeight: 68, borderRadius: 999, backgroundColor: E.cream, paddingHorizontal: 26, flexDirection: "row", alignItems: "center", gap: 14 },
  backdrop: { flex: 1, backgroundColor: "rgba(20,12,40,0.6)", alignItems: "center", justifyContent: "center", padding: 24 },
  now: { minHeight: 72, borderRadius: 24, backgroundColor: E.lilac, paddingHorizontal: 24, paddingVertical: 12, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 20 },
  option: { minHeight: 76, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 18 },
  letter: { width: 52, height: 52, borderRadius: 26, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  answer: { minHeight: 80, borderRadius: 24, backgroundColor: E.good, paddingHorizontal: 24, paddingVertical: 12, flexDirection: "row", alignItems: "center", gap: 16 },
  names: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  name: { maxWidth: 320, minHeight: 52, borderRadius: 999, borderWidth: 2, borderColor: E.line, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", gap: 8 },
  mark: { borderRadius: 999, paddingHorizontal: 18, paddingVertical: 6 },
  score: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 60 },
  place: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
});

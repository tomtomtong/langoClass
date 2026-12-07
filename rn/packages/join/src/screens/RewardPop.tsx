// "+3 corn" over any screen (useReward), and the class total under "class has ended". The card sits
// in the top half, clear of the bottom bar and the name strip, and takes no taps.
import { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, StyleSheet, Text, View } from "react-native";
import { useI18n } from "@lango/ui";
import type { RewardRoom } from "../activities/useReward.ts";
import { Card } from "./kit.tsx";

export function RewardPop({ room }: { room: RewardRoom }) {
  const { t } = useI18n();
  const grow = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const quick = useRef(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled?.().then((on) => (quick.current = on), () => {});
  }, []);
  useEffect(() => {
    if (!room.pop) return;
    grow.setValue(quick.current ? 1 : 0);
    fade.setValue(quick.current ? 1 : 0);
    if (quick.current) return;
    // Solid within a moment; the bounce is only in the size.
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 160, useNativeDriver: true }),
      Animated.spring(grow, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }),
    ]).start();
  }, [room.pop?.key]);
  if (!room.pop) return null;
  const scale = grow.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });
  const lift = grow.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });
  return (
    <View style={s.layer} pointerEvents="none">
      <Animated.View style={[s.pill, { opacity: fade, transform: [{ translateY: lift }, { scale }] }]} accessibilityRole="alert" accessibilityLiveRegion="polite" testID="reward-pop">
        <Text style={s.icon} accessible={false}>🌽</Text>
        <Text style={s.text}>{t("join.rewardCorn", { n: room.pop.corn })}</Text>
      </Animated.View>
    </View>
  );
}

export function RewardTotalCard({ room }: { room: RewardRoom }) {
  const { t } = useI18n();
  if (room.total <= 0) return null;
  return (
    <Card>
      <View style={s.total} testID="reward-total">
        <Text style={s.totalText}>🌽 {t("join.rewardTotal", { n: room.total })}</Text>
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  layer: { position: "absolute", left: 0, right: 0, top: "18%", alignItems: "center", zIndex: 800 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    maxWidth: "92%",
    paddingVertical: 16,
    paddingHorizontal: 28,
    borderRadius: 999,
    backgroundColor: "#FFFDF8",
    borderWidth: 3,
    borderColor: "#F2B705",
    shadowColor: "#785000",
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
  icon: { fontSize: 44, lineHeight: 52 },
  text: { color: "#5A3D00", fontSize: 34, lineHeight: 42, fontWeight: "900" },
  total: { borderRadius: 16, backgroundColor: "#FFF6D6", paddingVertical: 12, paddingHorizontal: 16 },
  totalText: { color: "#5A3D00", fontSize: 22, lineHeight: 30, fontWeight: "900", textAlign: "center" },
});

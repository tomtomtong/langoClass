// The look of the lessons for adult learners (Autoclass.isAdultLesson) on the big screen: navy, cream and teal,
// all in English, with the grown-up cast in place of the cartoon Uncle Tommy (public/autoclass-ielts.css is the
// same look on the web page).
import type { ReactNode } from "react";
import { Image, Platform, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Autoclass } from "@lango/core";
import { I18nProvider, ThemeProvider, TOKENS, useTokens } from "@lango/ui";
import { ENGLISH, useHostSession } from "./HostSession.tsx";

export const NAVY = "#142E40";
export const MINT = "#B6D3CE";
export const SERIF: TextStyle = { fontFamily: Platform.select({ web: 'Georgia, "Times New Roman", serif', ios: "Georgia", default: "serif" }), fontWeight: "400" };

export function AdultLook({ on, children }: { on: boolean; children: ReactNode }) {
  if (!on) return <>{children}</>;
  return (
    <ThemeProvider variant="workplace">
      <I18nProvider i18n={ENGLISH}>{children}</I18nProvider>
    </ThemeProvider>
  );
}

export function useAdultLook(): boolean {
  return useTokens() === TOKENS.workplace;
}

// One of the cast in a square `size` wide. `zoom` is how close the shot is: 1 shows the whole figure, 2 the head
// to the waist.
export function CastPhoto({ who, look, pose, size, zoom = 1, origin, style, testID }: { who: Autoclass.CastName; look: Autoclass.CastLook; pose: Autoclass.CastPose; size: number; zoom?: number; origin?: string; style?: StyleProp<ViewStyle>; testID?: string }) {
  const session = useHostSession();
  const base = origin || process.env.EXPO_PUBLIC_LANGO_LESSON_ORIGIN || session.origin;
  const left = -((Autoclass.CAST_POSES[pose] + 0.5) * zoom - 0.5) * size;
  return (
    <View pointerEvents="none" accessible={false} style={[{ width: size, height: size, overflow: "hidden" }, style]} testID={testID}>
      <Image
        source={{ uri: Autoclass.lessonMediaUrl(base, Autoclass.castArt(who, look)) }}
        style={{ position: "absolute", left, top: 0, width: 6 * zoom * size, height: zoom * size }}
        resizeMode="stretch"
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

// The two people in a listening clip, side by side with their names, across a `width`.
export function CastPair({ cast, width, origin }: { cast: Autoclass.CastShot[]; width: number; origin: string }) {
  const each = width / Math.max(1, cast.length);
  return (
    <View style={{ width, flexDirection: "row", borderRadius: width * 0.03, overflow: "hidden", backgroundColor: MINT }} testID="live-pair">
      {cast.map(({ name, who, look, pose }) => (
        <View key={who} style={{ width: each }}>
          <CastPhoto who={who} look={look} pose={pose} size={each} zoom={1.9} origin={origin} />
          <Text style={{ backgroundColor: NAVY, color: "#fff", fontWeight: "700", fontSize: each * 0.09, lineHeight: each * 0.16, textAlign: "center" }}>{name}</Text>
        </View>
      ))}
    </View>
  );
}

// The waiting room's backdrop before such a lesson: a plain navy evening.
export function Evening() {
  return <LinearGradient colors={["#0E2230", NAVY, "#1D4A55"]} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} pointerEvents="none" />;
}

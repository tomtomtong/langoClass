// A course's poster on the course lists: its banner picture, or (with none) its emoji or its name in
// big letters on a colour that stays the same for that name.
import { useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import type { CourseSummary } from "@lango/core";
import { useHostSession } from "../HostSession.tsx";
import { mediaUrl } from "../mediaUrl.ts";
import { T } from "./kit.tsx";

const COLOURS = [
  ["#7C3AED", "#DB2777"],
  ["#0F766E", "#0369A1"],
  ["#C2410C", "#BE123C"],
  ["#1D4ED8", "#6D28D9"],
] as const;
const WAITING = ["#26304F", "#1A2140"] as const;
const LIGHT_SHADE = ["rgba(10,14,34,0.08)", "rgba(10,14,34,0.12)", "rgba(10,14,34,0.58)", "rgba(10,14,34,0.7)"] as const;
export const colourOf = (name: string) => COLOURS[[...name].reduce((sum, letter) => sum + (letter.codePointAt(0) || 0), 0) % COLOURS.length]!;

export function Poster({ course, height, style }: { course: CourseSummary; height: number; style?: StyleProp<ViewStyle> }) {
  const { origin } = useHostSession();
  const picture = mediaUrl(origin, course.banner);
  // The picture that would not load; until then a picture on its way shows a quiet dark frame.
  const [failed, setFailed] = useState("");
  const shown = picture && failed !== picture ? picture : "";
  return (
    <View style={[s.frame, { height }, style]} accessible={false}>
      <LinearGradient colors={shown ? WAITING : colourOf(course.name || "")} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, s.colour]} />
      {/* Each layer has its place, so the web draws them in this order: colour, mark, picture. */}
      <View style={s.mark}>
        {shown ? null : course.emoji ? (
          <T size={Math.round(height * 0.42)} style={{ lineHeight: Math.round(height * 0.55) }}>
            {course.emoji}
          </T>
        ) : course.name ? (
          <T size={Math.round(height * 0.2)} color="#FFFFFF" lines={2} style={[s.name, { lineHeight: Math.round(height * 0.26) }]}>
            {course.name}
          </T>
        ) : (
          <Svg width={Math.round(height * 0.36)} height={Math.round(height * 0.36)} viewBox="0 0 64 64" fill="none">
            <Path stroke="#fff" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" d="M32 14C26 10 16 9 8 11v35c8-2 18-1 24 3 6-4 16-5 24-3V11c-8-2-18-1-24 3z" />
            <Path stroke="#fff" strokeWidth={3.5} strokeLinecap="round" d="M32 14v35" />
          </Svg>
        )}
      </View>
      {!!shown && <Image source={{ uri: shown }} style={[StyleSheet.absoluteFill, s.picture]} contentFit="cover" transition={200} onError={() => setFailed(shown)} accessible={false} />}
    </View>
  );
}

// The colours of a course's poster as a backdrop: its picture blurred and darkened, for white text.
// light: inside a card, where the picture runs on into it: clear at the top, dark under the words.
// With no picture it is the poster's own colour.
export function PosterGlow({ course, style, light = false }: { course: CourseSummary; style?: StyleProp<ViewStyle>; light?: boolean }) {
  const { origin } = useHostSession();
  const picture = mediaUrl(origin, course.banner);
  return (
    <View style={[{ overflow: "hidden" }, style]} accessible={false}>
      {light && !picture && <LinearGradient colors={colourOf(course.name || "")} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
      {!!picture && <Image source={{ uri: picture }} style={s.glow} contentFit="cover" blurRadius={40} accessible={false} />}
      {light ? <LinearGradient colors={LIGHT_SHADE} locations={[0, 0.5, 0.74, 1]} style={[StyleSheet.absoluteFill, { zIndex: 1 }]} /> : <View style={[StyleSheet.absoluteFill, s.shade]} />}
    </View>
  );
}

const s = StyleSheet.create({
  frame: { borderRadius: 20, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  colour: { zIndex: 0 },
  mark: { zIndex: 1, alignItems: "center", justifyContent: "center" },
  name: { textAlign: "center", paddingHorizontal: 28 },
  picture: { zIndex: 2 },
  // Past the frame on every side, so the blur's soft edge is never seen.
  glow: { position: "absolute", top: -80, right: -80, bottom: -80, left: -80, zIndex: 0 },
  shade: { zIndex: 1, backgroundColor: "rgba(10,14,34,0.62)" },
});

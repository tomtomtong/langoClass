// A course's poster on the course lists: its banner picture, or (with none) its emoji or a book on
// a colour, teal for an autoclass lesson and purple for a course.
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import type { CourseSummary } from "@lango/core";
import { useHostSession } from "../HostSession.tsx";
import { mediaUrl } from "../exerciseKit.tsx";
import { T } from "./kit.tsx";

export function Poster({ course, height, style }: { course: CourseSummary; height: number; style?: StyleProp<ViewStyle> }) {
  const { origin } = useHostSession();
  const picture = mediaUrl(origin, course.banner);
  const lesson = !!course.lessonId;
  return (
    <View style={[s.frame, { height }, style]} accessible={false}>
      <LinearGradient colors={lesson ? ["#34D3C5", "#0EA5E9"] : ["#D184FF", "#FF91C7"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, s.colour]} />
      {/* Each layer has its place, so the web draws them in this order: colour, mark, picture. */}
      <View style={s.mark}>
        {course.emoji ? (
          <T size={Math.round(height * 0.42)} style={{ lineHeight: Math.round(height * 0.55) }}>
            {course.emoji}
          </T>
        ) : (
          <Svg width={Math.round(height * 0.36)} height={Math.round(height * 0.36)} viewBox="0 0 64 64" fill="none">
            <Path stroke="#fff" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" d="M32 14C26 10 16 9 8 11v35c8-2 18-1 24 3 6-4 16-5 24-3V11c-8-2-18-1-24 3z" />
            <Path stroke="#fff" strokeWidth={3.5} strokeLinecap="round" d="M32 14v35" />
          </Svg>
        )}
      </View>
      {/* The picture covers the colour once it loads; a missing picture leaves the colour. */}
      {!!picture && <Image source={{ uri: picture }} style={[StyleSheet.absoluteFill, s.picture]} contentFit="cover" accessible={false} />}
    </View>
  );
}

const s = StyleSheet.create({
  frame: { borderRadius: 20, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  colour: { zIndex: 0 },
  mark: { zIndex: 1, alignItems: "center", justifyContent: "center" },
  picture: { zIndex: 2 },
});

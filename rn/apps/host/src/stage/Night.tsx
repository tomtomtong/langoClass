// The night sky behind the course picker and the waiting room: the same as on the Courses tab
// (src/tabs/travel.tsx World).
import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { BACKGROUNDS } from "./kit.tsx";

export function Night() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image source={BACKGROUNDS.sky} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
      <LinearGradient colors={["#0B1030", "#171A44", "#35205F"]} style={[StyleSheet.absoluteFill, { opacity: 0.95 }]} />
    </View>
  );
}

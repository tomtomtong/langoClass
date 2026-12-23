// A Pressable that shows a ring when a TV remote is on it, for buttons that draw no focus of their
// own: without one the teacher cannot see what OK would press. An outline takes no room, so
// nothing moves. Everywhere else this is React Native's own Pressable, unchanged.
import { Platform, Pressable, type PressableProps, type PressableStateCallbackType } from "react-native";

const RING = { outlineWidth: 5, outlineColor: "#2D73B5", outlineStyle: "solid", outlineOffset: 3 } as const;

function TvPressable({ style, ...props }: PressableProps) {
  return <Pressable {...props} style={(state: PressableStateCallbackType & { focused?: boolean }) => [typeof style === "function" ? style(state) : style, state.focused && RING]} />;
}

export const FocusPressable: typeof Pressable = Platform.isTV ? (TvPressable as unknown as typeof Pressable) : Pressable;

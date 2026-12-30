// The family host on a phone on its side (core host/phoneLayout.ts): the sizes its pages and its lesson share.
import { useWindowDimensions } from "react-native";
import { isPhoneOnItsSide } from "@lango/core";
import { FAMILY } from "./family.ts";

export function usePhoneScreen(): boolean {
  const { width, height } = useWindowDimensions();
  return FAMILY && isPhoneOnItsSide(width, height);
}

// `big`: the elderly look. Nothing here is under 14, nor a button under 48 (64 in the elderly look).
export const phoneSizes = (big: boolean) =>
  big
    ? { rail: 100, touch: 64, note: 18, text: 20, button: 24, title: 26, gap: 10 }
    : { rail: 84, touch: 48, note: 14, text: 16, button: 20, title: 24, gap: 10 };

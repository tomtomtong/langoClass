// react-native-svg on iOS and Android. It is an optional peer: @lango/join runs inside Lango 3.0,
// which may not ship it, and a missing native module must not stop the whole join module from
// loading. `svgAvailable` is false then, and the screens hide the writing entry.
import type { ComponentType } from "react";

let lib: Record<string, ComponentType<any>> | null = null;
try {
  lib = require("react-native-svg");
} catch {
  lib = null;
}

const none: ComponentType<any> = () => null;

export const svgAvailable = !!lib;
export const Svg = lib?.Svg ?? none;
export const G = lib?.G ?? none;
export const Line = lib?.Line ?? none;
export const Path = lib?.Path ?? none;
export const Polyline = lib?.Polyline ?? none;

// The SVG parts the canvas draws with. On the web (react-native-web) they are the DOM's own
// <svg> elements, so the guest join page needs nothing extra. Native builds use svg.native.ts.
import type { ComponentType } from "react";

const tag = (name: string) => name as unknown as ComponentType<any>;

export const svgAvailable = true;
export const Svg = tag("svg");
export const G = tag("g");
export const Line = tag("line");
export const Path = tag("path");
export const Polyline = tag("polyline");

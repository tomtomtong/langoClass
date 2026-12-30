// The family host: this app opened at /host-next/play, with no login, class or progress. It is
// one or the other for as long as the page is open, so a teacher's own screens never change.
import { Platform } from "react-native";
import { isFamilyPath } from "@lango/core";

export const FAMILY = Platform.OS === "web" && typeof window !== "undefined" && isFamilyPath(window.location.pathname);

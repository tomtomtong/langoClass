// /host.html?demo=<scene>: the CMS preview (public/preview.html) runs this app in a made-up class.
// Import this before anything that reads localStorage or opens a socket: it swaps both.
import { Platform } from "react-native";
import { hostScript, installDemoRoom, readDemoLink } from "@lango/core/demo";

const link = Platform.OS === "web" ? readDemoLink() : null;

export const demoRoom = link ? installDemoRoom(link, hostScript) : null;

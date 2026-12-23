// A lecture plays in the web page that has its player (lecture.html); on the iPad, in a web view.
// Its voice may start without a tap, as on the big screen it is the teacher who opened it.
import { Platform } from "react-native";
import type { WebView as WebViewType } from "react-native-webview";

// The Apple TV has no web view, and its build leaves the native code out (react-native.config.js),
// so the module must not even be loaded there. app/lecture.tsx says so to the class.
export const canPlayLecture = !(Platform.OS === "ios" && Platform.isTV);
const WebView: typeof WebViewType | null = canPlayLecture ? require("react-native-webview").WebView : null;

export function LectureView({ url, title }: { url: string; title: string }) {
  if (!WebView) return null;
  return (
    <WebView
      source={{ uri: url }}
      accessibilityLabel={title}
      mediaPlaybackRequiresUserAction={false}
      allowsInlineMediaPlayback
      allowsFullscreenVideo
      style={{ flex: 1, backgroundColor: "#f3eefa" }}
      testID="lecture-frame"
    />
  );
}

// A lecture plays in the web page that has its player (lecture.html); on the iPad, in a web view.
// Its voice may start without a tap, as on the big screen it is the teacher who opened it.
import { WebView } from "react-native-webview";

export function LectureView({ url, title }: { url: string; title: string }) {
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

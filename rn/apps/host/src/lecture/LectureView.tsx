// A lecture plays in the web page that has its player (lecture.html); on the web, in a frame.
import { createElement } from "react";

export const canPlayLecture = true;

export function LectureView({ url, title }: { url: string; title: string }) {
  return createElement("iframe", {
    src: url,
    title,
    allow: "autoplay; fullscreen",
    style: { width: "100%", height: "100%", border: 0, background: "#f3eefa" },
    "data-testid": "lecture-frame",
  });
}

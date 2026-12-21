// On a phone's web browser a long press (an older learner resting a finger on a button) selects the
// words under it and pops up the copy menu. The join page has nothing to copy, so text is not
// selectable and the long-press menu is off, except in the boxes a student types into.
import { useEffect } from "react";
import { Platform } from "react-native";

const CSS = `
html, body, body * {
  -webkit-user-select: none !important;
  user-select: none !important;
  -webkit-touch-callout: none !important;
  -webkit-tap-highlight-color: transparent;
}
input, textarea, [contenteditable="true"], [contenteditable="true"] * {
  -webkit-user-select: text !important;
  user-select: text !important;
  -webkit-touch-callout: default !important;
}
`;

export function useNoTextSelect() {
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    const style = document.createElement("style");
    style.setAttribute("data-lango", "no-text-select");
    style.textContent = CSS;
    document.head.appendChild(style);
    // A long press on a picture (or anywhere outside a text box) opens no menu either.
    const menu = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest?.("input, textarea, [contenteditable='true']")) event.preventDefault();
    };
    document.addEventListener("contextmenu", menu);
    return () => {
      style.remove();
      document.removeEventListener("contextmenu", menu);
    };
  }, []);
}

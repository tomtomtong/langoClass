// UI strings for the apps. The dictionaries in ./messages are generated from
// public/i18n*.js by scripts/sync-i18n.mjs; do not edit them by hand.
// An app imports only the locales it ships, e.g.
//   createI18n({ locale: "yue", messages: { en, yue }, overlays: [elderly.yue] })
import en from "./messages/en.ts";
import locales from "./messages/locales.ts";

export type Messages = Record<string, string>;
export type I18n = {
  readonly locale: string;
  t(key: string, vars?: Record<string, string | number>): string;
  isRtl: boolean;
};

export const LOCALES: { code: string; label: string }[] = locales;
export const EN_MESSAGES: Messages = en;
const RTL = new Set(["ar"]);

// Same mapping as LangoI18n.normalizeLocale in public/i18n.js.
export function normalizeLocale(code: unknown): string {
  if (!code || typeof code !== "string") return "en";
  const trimmed = code.trim();
  if (LOCALES.some((item) => item.code === trimmed)) return trimmed;
  const lower = trimmed.toLowerCase();
  if (lower === "zh-tw" || lower === "zh_hant" || lower === "zh-hant") return "zh-TW";
  if (lower === "zh-cn" || lower === "zh_hans" || lower === "zh-hans" || lower === "zh") return "zh-CN";
  if (lower === "yue" || lower === "zh-hk" || lower === "zh_hk" || lower.startsWith("yue")) return "yue";
  if (lower.startsWith("zh")) return "zh-TW";
  const short = lower.split(/[-_]/)[0];
  return LOCALES.some((item) => item.code === short) ? short : "en";
}

export function createI18n({
  locale,
  messages = {},
  overlays = [],
}: {
  locale?: string;
  messages?: Record<string, Messages>;
  overlays?: (Messages | undefined)[];
}): I18n {
  const code = normalizeLocale(locale);
  const table: Messages = Object.assign({}, en, messages[code], ...overlays.filter(Boolean));
  return {
    locale: code,
    isRtl: RTL.has(code),
    t(key, vars) {
      let text = table[key] ?? key;
      if (vars) {
        for (const name of Object.keys(vars)) text = text.split(`{${name}}`).join(String(vars[name]));
      }
      return text;
    },
  };
}

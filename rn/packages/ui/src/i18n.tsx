import { createContext, useContext, type ReactNode } from "react";
import { createI18n, type I18n } from "@lango/core";

const I18nContext = createContext<I18n>(createI18n({ locale: "en" }));

export function I18nProvider({ i18n, children }: { i18n: I18n; children: ReactNode }) {
  return <I18nContext.Provider value={i18n}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  return useContext(I18nContext);
}

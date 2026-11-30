import { createContext, useContext, type ReactNode } from "react";
import { TOKENS, type Tokens, type Variant } from "./tokens.ts";

const ThemeContext = createContext<Tokens>(TOKENS.default);

export function ThemeProvider({ variant = "default", children }: { variant?: Variant; children: ReactNode }) {
  return <ThemeContext.Provider value={TOKENS[variant]}>{children}</ThemeContext.Provider>;
}

export function useTokens(): Tokens {
  return useContext(ThemeContext);
}

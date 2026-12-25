// What the tab pages share: the page's title in the top-left corner and the cream panels under it.
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { C, T } from "../stage/kit.tsx";
import { web } from "../stage/css.ts";
import { Slide } from "./travel.tsx";

// The panels' place on the stage: under the title, above the tab bar.
export const TOP = 212;
export const BOTTOM = 916;
export const TALL = BOTTOM - TOP;
export const LEFT = 100;
export const RIGHT = 1820;

export type Fact = { value: string | number; label: string };
export function PageHead({ title, facts = [], children }: { title: string; facts?: Fact[]; children?: ReactNode }) {
  return (
    <Slide style={s.head} pointerEvents="box-none">
      <T size={66} color={C.title} lines={1} style={{ letterSpacing: -1.4, lineHeight: 80 }} accessibilityRole="header">
        {title}
      </T>
      {facts.length > 0 && (
        <View style={s.facts}>
          {facts.map((fact) => (
            <View key={fact.label} style={s.fact}>
              <T size={30} color={C.title}>
                {fact.value}
              </T>
              <T w={800} size={22} color={C.inkStrong}>
                {fact.label}
              </T>
            </View>
          ))}
        </View>
      )}
      {children}
    </Slide>
  );
}

export const PANEL_SHADOW = web({ boxShadow: "inset 0 1px 0 #FFFFFF, 0 2px 6px rgba(43,38,96,0.1), 0 26px 60px rgba(43,38,96,0.24)" });
// The tint of rows and headers on a panel.
export const LILAC = "#F7EFFA";
export const LILAC_DEEP = "#EFE1F5";
export const panel = { backgroundColor: "#FFFDF8", borderRadius: 36 } as const;

const s = StyleSheet.create({
  head: { position: "absolute", left: LEFT, right: 320, top: 60 },
  facts: { flexDirection: "row", gap: 32, marginTop: 2 },
  fact: { flexDirection: "row", alignItems: "baseline", gap: 9 },
});

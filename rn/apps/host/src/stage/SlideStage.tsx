// Slides on the big screen: one cream 16:9 screen, the lines coming in one by one. Next brings the next
// slide in from the right, Back from the left; the marks at the bottom show where the deck is and jump
// to a slide.
import { useRef } from "react";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import { slideIsCard, type Slide } from "@lango/core";
import { useI18n } from "@lango/ui";
import { FocusPressable } from "../FocusPressable.tsx";
import { C, T } from "./kit.tsx";
import { Enter } from "./Impact.tsx";
import { CREAM, GOLD, SCREEN, fitText } from "./show.tsx";

const PAD = 72;

export function SlideStage({ slide, index, shown, picture, onForward }: { slide: Slide | undefined; index: number; shown: number; picture: string; onForward: () => void }) {
  const { t } = useI18n();
  const before = useRef(index);
  const dir = useRef(1);
  if (before.current !== index) {
    dir.current = index > before.current ? 1 : -1;
    before.current = index;
  }
  return (
    <FocusPressable onPress={onForward} accessibilityRole="button" accessibilityLabel={t("slides.next")} style={s.screen} testID="slides-stage">
      {!!slide && (
        <Enter key={index} style={{ flex: 1 }} from={{ x: 260 * dir.current }} duration={560} ease="expo">
          {slideIsCard(slide) ? <Card title={slide.title} /> : <Page slide={slide} shown={shown} picture={picture} />}
        </Enter>
      )}
    </FocusPressable>
  );
}

function Card({ title }: { title: string }) {
  return (
    <View style={s.card}>
      <T size={fitText(title, SCREEN.width - 240, SCREEN.height - 200, 104)} color={C.primaryDeep} style={{ textAlign: "center", letterSpacing: -1 }} accessibilityRole="header" testID="slide-title">
        {title}
      </T>
    </View>
  );
}

function Page({ slide, shown, picture }: { slide: Slide; shown: number; picture: string }) {
  const full = SCREEN.width - PAD * 2;
  const titleSize = slide.title ? fitText(slide.title, full, 170, 80) : 0;
  const width = picture ? 580 : full;
  const room = SCREEN.height - PAD * 2 - (slide.title ? 190 : 0);
  // One size for all the lines, so the ones to come fit too.
  const size = Math.min(...slide.bullets.map((line) => fitText(line, width - 60, Math.max(60, room / Math.max(1, slide.bullets.length) - 22), 54)), 54);
  return (
    <View style={s.page}>
      {!!slide.title && (
        <T size={titleSize} color={C.title} style={{ lineHeight: titleSize * 1.24, letterSpacing: -titleSize * 0.01, marginBottom: 34 }} accessibilityRole="header" testID="slide-title">
          {slide.title}
        </T>
      )}
      <View style={{ flex: 1, flexDirection: "row", gap: 56 }}>
        {slide.bullets.length > 0 && (
          <View style={{ width, gap: 24 }}>
            {slide.bullets.slice(0, shown).map((line, i) => (
              <Enter key={i} style={{ flexDirection: "row", gap: 28 }} from={{ x: 70 }} delay={60} duration={520} ease="expo" testID="slide-bullet">
                <View style={[s.dot, { marginTop: size * 0.62 - 12 }]} />
                <T w={800} size={size} color={C.inkStrong} style={{ flex: 1, lineHeight: size * 1.24 }}>
                  {line}
                </T>
              </Enter>
            ))}
          </View>
        )}
        {!!picture && <Image source={{ uri: picture }} style={{ flex: 1, height: "100%", borderRadius: 28 }} contentFit="contain" accessibilityIgnoresInvertColors />}
      </View>
    </View>
  );
}

const MARKS_MAX = 14;
export function SlideMarks({ index, total, onGo }: { index: number; total: number; onGo: (index: number) => void }) {
  const { t } = useI18n();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 22 }}>
      {total <= MARKS_MAX && (
        <View style={{ flexDirection: "row" }}>
          {Array.from({ length: total }, (_, i) => (
            <FocusPressable key={i} onPress={() => onGo(i)} accessibilityRole="button" accessibilityLabel={t("slides.goTo", { n: i + 1 })} style={s.markHit}>
              <View style={{ width: i === index ? 40 : 18, height: 18, borderRadius: 9, backgroundColor: i <= index ? GOLD : "rgba(255,255,255,0.34)" }} />
            </FocusPressable>
          ))}
        </View>
      )}
      <T w={800} size={30} color="#FFFFFF" lines={1} accessibilityLiveRegion="polite" testID="slides-progress">
        {t("slides.progress", { n: index + 1, total })}
      </T>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { position: "absolute", ...SCREEN, borderRadius: 40, overflow: "hidden", backgroundColor: CREAM },
  card: { flex: 1, alignItems: "center", justifyContent: "center" },
  page: { flex: 1, padding: PAD, paddingBottom: 56 },
  dot: { width: 24, height: 24, borderRadius: 12, backgroundColor: C.primary },
  markHit: { height: 64, paddingHorizontal: 6, justifyContent: "center" },
});

// A spelling race on this screen, for one player (the phones have their own: packages/join Overlays.tsx SpellPanel):
// the word's picture and hint on the left, its boxes and the letters to tap on the right. A keyboard types too.
import { useEffect, useRef } from "react";
import { Image, Platform, Pressable, Text, View } from "react-native";
import { Autoclass, spellAllSolved } from "@lango/core";
import type { SpellRoom } from "@lango/join";
import { useI18n } from "@lango/ui";
import { LessonButton, useStageTokens } from "./LessonShell.tsx";

const COLUMN = 52; // the boxes' side of the stage, in hundredths of its width

export function SoloSpell({ room, origin }: { room: SpellRoom; origin: string }) {
  const { t } = useI18n();
  const { tokens, u } = useStageTokens();
  const { spell, flash } = room;
  const race = spell.race;
  const puzzle = race?.puzzles[spell.current];
  const done = spellAllSolved(spell);
  const playing = !!puzzle && !spell.answers && !done;

  const keys = useRef({ room, playing });
  keys.current = { room, playing };
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const onKey = (e: KeyboardEvent) => {
      const { room, playing } = keys.current;
      if (!playing || e.ctrlKey || e.metaKey || e.altKey) return;
      const { spell } = room;
      if (e.key === "Backspace") {
        if (spell.filled.length) room.slot(spell.filled.length - 1);
        return;
      }
      const letters = spell.race?.puzzles[spell.current]?.letters || [];
      const tile = letters.findIndex((letter, i) => letter.toLowerCase() === e.key.toLowerCase() && !spell.filled.includes(i));
      if (tile >= 0) room.tile(tile);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  if (!race || !puzzle) return null;
  const n = puzzle.letters.length;
  const gap = 1.1 * u;
  const size = Math.max(tokens.minTouch, Math.min(8 * u, (COLUMN * u - gap * (n - 1)) / n));
  const edge = flash === "right" ? tokens.color.correct : flash === "wrong" ? tokens.color.wrong : tokens.color.primary;
  const box = { width: size, height: size, borderRadius: 1.4 * u, alignItems: "center" as const, justifyContent: "center" as const };
  const letter = { fontSize: size * 0.52, fontWeight: "900" as const };
  const row = { flexDirection: "row" as const, flexWrap: "wrap" as const, gap, justifyContent: "center" as const };
  const picture = String(puzzle.emoji || "❓");
  return (
    <View style={{ position: "absolute", inset: 0, backgroundColor: tokens.color.surface, flexDirection: "row", alignItems: "center", paddingHorizontal: 4 * u, gap: 4 * u }} testID="solo-spell">
      <View style={{ flex: 1, alignItems: "center", gap: 1.6 * u }}>
        {/^(\/|https?:)/.test(picture) ? (
          <Image source={{ uri: Autoclass.lessonMediaUrl(origin, picture) }} style={{ width: 24 * u, height: 24 * u, borderRadius: 1.6 * u }} resizeMode="contain" />
        ) : (
          <Text style={{ fontSize: 14 * u, lineHeight: 17 * u }}>{picture}</Text>
        )}
        <Text style={{ fontSize: 2.8 * u, lineHeight: 3.7 * u, fontWeight: "800", color: tokens.color.ink, textAlign: "center" }}>{puzzle.hint || t("join.spellHint")}</Text>
      </View>
      <View style={{ width: COLUMN * u, alignItems: "center", gap: 2.6 * u }}>
        <Text style={{ fontSize: 2.2 * u, fontWeight: "800", color: tokens.color.primary }}>{t("join.spellCount", { n: spell.solved.length, total: race.puzzles.length })}</Text>
        {playing ? (
          <>
            <View style={row}>
              {puzzle.letters.map((_, slot) => {
                const tile = spell.filled[slot];
                const text = tile === undefined ? "" : puzzle.letters[tile]!;
                return (
                  <Pressable
                    key={slot}
                    onPress={() => room.slot(slot)}
                    disabled={!text || spell.busy}
                    accessibilityRole="button"
                    accessibilityLabel={text || t("join.spellEmptyBox")}
                    testID={`solo-slot-${slot}`}
                    style={[box, { borderWidth: 3, borderStyle: text ? "solid" : "dashed", borderColor: text ? edge : tokens.color.muted, backgroundColor: tokens.color.page }]}
                  >
                    <Text style={[letter, { color: tokens.color.ink }]}>{text}</Text>
                  </Pressable>
                );
              })}
            </View>
            {/* Its place is kept, so the letters do not move when it speaks. */}
            <Text style={{ fontSize: 2.4 * u, lineHeight: 3.2 * u, fontWeight: "900", color: flash === "wrong" ? tokens.color.wrong : tokens.color.correct }} accessibilityLiveRegion="polite">
              {flash === "right" ? `✓ ${t("play.right")}` : flash === "wrong" ? t("play.tryAgain") : " "}
            </Text>
            <View style={row}>
              {puzzle.letters.map((text, tile) => {
                const used = spell.filled.includes(tile);
                return (
                  <Pressable
                    key={tile}
                    onPress={() => room.tile(tile)}
                    disabled={used || spell.busy}
                    accessibilityRole="button"
                    accessibilityLabel={text}
                    testID={`solo-tile-${tile}`}
                    style={({ pressed }) => [box, { backgroundColor: tokens.color.primary, opacity: used ? 0.2 : 1 }, pressed && { transform: [{ scale: 0.94 }] }]}
                  >
                    <Text style={[letter, { color: tokens.color.onPrimary }]}>{text}</Text>
                  </Pressable>
                );
              })}
            </View>
            {race.puzzles.length - spell.solved.length > 1 && <LessonButton label={t("join.spellSkip")} onPress={room.skip} testID="solo-spell-skip" />}
          </>
        ) : (
          <Text style={{ fontSize: 4 * u, lineHeight: 5.4 * u, fontWeight: "900", color: tokens.color.correct, textAlign: "center" }} accessibilityLiveRegion="polite">
            {done ? `✓ ${t("play.spelledAll")}` : t("host.autoclassTimeUp")}
          </Text>
        )}
      </View>
    </View>
  );
}

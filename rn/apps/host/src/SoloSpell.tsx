// A spelling race on this screen, for one player (the phones have their own: packages/join Overlays.tsx SpellPanel):
// the word's picture and hint on the left, its boxes and the letters to tap on the right. A keyboard types too.
import { useEffect, useRef } from "react";
import { Image, Platform, Pressable, Text, View } from "react-native";
import { Autoclass, spellAllSolved } from "@lango/core";
import type { SpellRoom } from "@lango/join";
import { useI18n } from "@lango/ui";
import { LessonButton, usePhoneRoom, useStageTokens } from "./LessonShell.tsx";

const COLUMN = 52; // the boxes' side of the stage, in hundredths of its width

export function SoloSpell({ room, origin }: { room: SpellRoom; origin: string }) {
  const { t } = useI18n();
  const { tokens, u } = useStageTokens();
  const phone = usePhoneRoom();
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
  // On a phone the picture is small, so the letters get the rest of the room; the boxes, which nobody has to press,
  // may then be smaller than the letters.
  const pictureW = phone ? Math.min(150, phone.width * 0.24) : 24 * u;
  const column = phone ? phone.width - pictureW - 7 * u : COLUMN * u;
  const fits = (column - gap * (n - 1)) / n;
  const size = Math.max(tokens.minTouch, Math.min(phone ? 64 : 8 * u, fits));
  const slot = phone ? Math.max(34, Math.min(48, fits)) : size;
  const edge = flash === "right" ? tokens.color.correct : flash === "wrong" ? tokens.color.wrong : tokens.color.primary;
  const small = phone ? Math.max(15, 2.4 * u) : 2.4 * u;
  const box = { width: size, height: size, borderRadius: 1.4 * u, alignItems: "center" as const, justifyContent: "center" as const };
  const letter = { fontSize: size * 0.52, fontWeight: "900" as const };
  const row = { flexDirection: "row" as const, flexWrap: "wrap" as const, gap, justifyContent: "center" as const };
  const picture = String(puzzle.emoji || "❓");
  return (
    <View style={{ position: "absolute", inset: 0, backgroundColor: tokens.color.surface, flexDirection: "row", alignItems: "center", paddingHorizontal: (phone ? 2 : 4) * u, gap: (phone ? 3 : 4) * u }} testID="solo-spell">
      <View style={[{ alignItems: "center", gap: 1.6 * u }, phone ? { width: pictureW } : { flex: 1 }]}>
        {/^(\/|https?:)/.test(picture) ? (
          <Image source={{ uri: Autoclass.lessonMediaUrl(origin, picture) }} style={{ width: pictureW, height: pictureW, borderRadius: 1.6 * u }} resizeMode="contain" />
        ) : (
          <Text style={{ fontSize: 14 * u, lineHeight: 17 * u }}>{picture}</Text>
        )}
        <Text style={{ fontSize: Math.max(small, 2.8 * u), lineHeight: Math.max(small, 2.8 * u) * 1.3, fontWeight: "800", color: tokens.color.ink, textAlign: "center" }}>{puzzle.hint || t("join.spellHint")}</Text>
      </View>
      <View style={{ width: column, alignItems: "center", gap: phone ? 6 : 2.6 * u }}>
        <Text style={{ fontSize: phone ? small : 2.2 * u, fontWeight: "800", color: tokens.color.primary }}>{t("join.spellCount", { n: spell.solved.length, total: race.puzzles.length })}</Text>
        {playing ? (
          <>
            <View style={row}>
              {puzzle.letters.map((_, at) => {
                const tile = spell.filled[at];
                const text = tile === undefined ? "" : puzzle.letters[tile]!;
                return (
                  <Pressable
                    key={at}
                    onPress={() => room.slot(at)}
                    disabled={!text || spell.busy}
                    accessibilityRole="button"
                    accessibilityLabel={text || t("join.spellEmptyBox")}
                    testID={`solo-slot-${at}`}
                    style={[box, { width: slot, height: slot, borderWidth: 3, borderStyle: text ? "solid" : "dashed", borderColor: text ? edge : tokens.color.muted, backgroundColor: tokens.color.page }]}
                  >
                    <Text style={[letter, { fontSize: slot * 0.52, color: tokens.color.ink }]}>{text}</Text>
                  </Pressable>
                );
              })}
            </View>
            {/* Its place is kept, so the letters do not move when it speaks. */}
            <Text style={{ fontSize: small, lineHeight: small * 1.33, fontWeight: "900", color: flash === "wrong" ? tokens.color.wrong : tokens.color.correct }} accessibilityLiveRegion="polite">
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

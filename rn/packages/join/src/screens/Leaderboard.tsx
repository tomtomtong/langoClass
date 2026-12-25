// A board on the phone: the top of it plus the student's own row, so they always see themself.
// `near` (standard look): the rows around the student instead, once they are below third place.
import { StyleSheet, Text, View } from "react-native";
import type { LeaderboardRow } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import { Avatar, useStyles } from "./kit.tsx";

export const placeOf = (rows: LeaderboardRow[], id: string) => rows.findIndex((row) => row.id === id || row.playerId === id) + 1;

// "第 5 名", "5位", "5th".
export function placeText(locale: string, rank: number): string {
  if (/^(zh|yue)/i.test(locale)) return `第 ${rank} 名`;
  if (/^ja/i.test(locale)) return `${rank}位`;
  if (!/^en/i.test(locale)) return `${rank}`;
  const teen = rank % 100 >= 11 && rank % 100 <= 13;
  return `${rank}${teen ? "th" : ["th", "st", "nd", "rd"][rank % 10] || "th"}`;
}

export function Leaderboard({ rows, highlightId, top = 5, near }: { rows: LeaderboardRow[]; highlightId: string; top?: number; near?: boolean }) {
  const { t } = useI18n();
  const { tokens, big } = useStyles();
  const s = makeStyles(tokens);
  if (!rows.length) return <Text style={s.empty}>{t("leaderboard.noScores")}</Text>;
  const place = placeOf(rows, highlightId);
  const ranked = rows.map((row, index) => ({ row, rank: index + 1 }));
  let shown = ranked.slice(0, top);
  if (near && place > 3) shown = ranked.slice(place - 2, place + 1);
  else if (near) shown = ranked.slice(0, 3);
  else if (place > top) shown.push(ranked[place - 1]!);
  return (
    <View style={s.list} accessibilityRole="list">
      {shown.map(({ row, rank }) => {
        const mine = rank === place;
        return (
          <View key={`${rank}-${row.id}`} style={[s.row, mine && s.mine]}>
            <Text style={[s.rank, mine && s.mineText]}>{rank}</Text>
            {!big && <Avatar name={row.name} size={34} />}
            <Text style={[s.name, mine && s.mineText]} numberOfLines={1}>
              {row.name}
            </Text>
            <Text style={[s.score, mine && s.mineText]}>{t("leaderboard.pts", { n: Number(row.score).toLocaleString() })}</Text>
          </View>
        );
      })}
    </View>
  );
}

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    list: { gap: t.space.sm },
    row: { flexDirection: "row", alignItems: "center", gap: t.space.sm, minHeight: 52, paddingHorizontal: t.space.sm, paddingVertical: t.space.xs, borderRadius: t.radius.md, backgroundColor: t.color.page },
    mine: { backgroundColor: t.color.primary },
    rank: { minWidth: 30, fontSize: t.font.body, fontWeight: "900", color: t.color.ink, textAlign: "center", fontVariant: ["tabular-nums"] },
    name: { flex: 1, fontSize: t.font.body, fontWeight: "700", color: t.color.ink },
    score: { fontSize: t.font.body, fontWeight: "800", color: t.color.ink, fontVariant: ["tabular-nums"] },
    mineText: { color: t.color.onPrimary },
    empty: { fontSize: t.font.body, color: t.color.muted, textAlign: "center" },
  });
}

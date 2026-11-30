// The top of the board plus the student's own row, so they always see themself.
import { StyleSheet, Text, View } from "react-native";
import type { LeaderboardRow } from "@lango/core";
import { useI18n, type Tokens } from "@lango/ui";
import { useStyles } from "./kit.tsx";

export function Leaderboard({ rows, highlightId, top = 5, scoreText }: { rows: LeaderboardRow[]; highlightId: string; top?: number; scoreText?: (row: LeaderboardRow) => string }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = makeStyles(tokens);
  if (!rows.length) return <Text style={s.empty}>{t("leaderboard.noScores")}</Text>;
  const mineAt = rows.findIndex((row) => row.id === highlightId || row.playerId === highlightId);
  const shown = rows.slice(0, top).map((row, index) => ({ row, rank: index + 1 }));
  if (mineAt >= top) shown.push({ row: rows[mineAt], rank: mineAt + 1 });
  return (
    <View style={s.list} accessibilityRole="list">
      {shown.map(({ row, rank }) => {
        const mine = rank - 1 === mineAt;
        return (
          <View key={`${rank}-${row.id}`} style={[s.row, mine && s.mine]}>
            <Text style={[s.rank, mine && s.mineText]}>{rank}</Text>
            <Text style={[s.name, mine && s.mineText]} numberOfLines={1}>
              {row.name}
            </Text>
            <Text style={[s.score, mine && s.mineText]}>{scoreText ? scoreText(row) : t("leaderboard.pts", { n: row.score })}</Text>
          </View>
        );
      })}
    </View>
  );
}

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    list: { gap: t.space.xs },
    row: { flexDirection: "row", alignItems: "center", gap: t.space.sm, minHeight: t.minTouch * 0.8, paddingHorizontal: t.space.sm, borderRadius: t.radius.md, backgroundColor: t.color.page },
    mine: { backgroundColor: t.color.primary },
    rank: { width: 32, fontSize: t.font.body, fontWeight: "800", color: t.color.ink, textAlign: "center" },
    name: { flex: 1, fontSize: t.font.body, color: t.color.ink },
    score: { fontSize: t.font.body, fontWeight: "700", color: t.color.ink },
    mineText: { color: t.color.onPrimary },
    empty: { fontSize: t.font.body, color: t.color.muted, textAlign: "center" },
  });
}

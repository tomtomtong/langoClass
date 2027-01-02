// The last page of an autoclass lesson in a class: the top three on their plinths and everyone else beside them, on the
// same stage as the end of an exercise (Podium.tsx). A lecture, and a class with no points, gets Tommy's thank-you.
// The room claps as the winner lands; the lesson's music plays on underneath (useLessonLook).
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { Autoclass, type LeaderboardRow } from "@lango/core";
import { useI18n } from "@lango/ui";
import { playEffect } from "../audio/playSpeech";
import { CastPhoto, Evening, SERIF, useAdultLook } from "../AdultLesson.tsx";
import { Enter } from "./Impact.tsx";
import { PillButton, Stage, T } from "./kit.tsx";
import { TommyActor } from "./TommyActor.tsx";
import { Arena, WINNER_LANDS_MS, toPodiumRows } from "./Podium.tsx";
import { GOLD, Lights, SHOW } from "./show.tsx";

export function LessonEnd({ title, totals, origin, onDone }: { title: string; totals: LeaderboardRow[]; origin: string; onDone: () => void }) {
  const { t } = useI18n();
  const adult = useAdultLook();
  const rows = toPodiumRows(totals);
  const scored = rows.filter((row) => row.score > 0);
  const podium = scored.length > 0;
  useEffect(() => {
    const clap = setTimeout(
      () => Autoclass.resultSounds(podium ? "podium" : "thanks").forEach((sound) => playEffect(Autoclass.lessonMediaUrl(origin, sound.src), sound.volume)),
      podium ? WINNER_LANDS_MS : 300,
    );
    return () => clearTimeout(clap);
  }, [podium, origin]);
  const facts = scored.length
    ? [
        { value: String(scored.length), label: t("leaderboard.playersScored") },
        { value: scored.reduce((sum, row) => sum + row.score, 0).toLocaleString(), label: t("leaderboard.classPts") },
      ]
    : [];
  return (
    <Stage backdrop={adult ? <Evening /> : <Lights />} onBack={onDone}>
      <Enter style={s.head} from={{ y: -14 }} duration={480} ease="expo" pointerEvents="none">
        <T size={58} color="#FFFFFF" lines={1} style={[{ lineHeight: 76, letterSpacing: -0.8 }, adult && SERIF]} accessibilityRole="header">
          {t("host.autoclassEnded")}
        </T>
        {facts.map((fact) => (
          <View key={fact.label} style={s.fact}>
            <T size={42} color={GOLD}>
              {fact.value}
            </T>
            <T w={800} size={28} color="#FFFFFF">
              {fact.label}
            </T>
          </View>
        ))}
      </Enter>
      {scored.length ? (
        <Arena rows={rows} text={(n) => t("mcq.pts", { n })} accent={adult ? "#09695F" : undefined} host={adult ? <CastPhoto who="tommy" look="suit" pose="thumbsUp" size={330} zoom={1.3} origin={origin} testID="final-tommy" /> : <TommyActor pose="clap" width={300} origin={origin} testID="final-tommy" />} />
      ) : (
        <Enter style={s.thanks} from={{ y: 60 }} duration={620} ease="back" pointerEvents="none">
          {adult ? <CastPhoto who="tommy" look="suit" pose="thumbsUp" size={620} zoom={1.2} origin={origin} testID="final-tommy" /> : <TommyActor pose="bye" width={520} origin={origin} testID="final-tommy" />}
          <T size={96} color="#FFFFFF" style={[{ maxWidth: 900, lineHeight: 122 }, adult && SERIF]}>
            {t("leaderboard.tommyCheer")}
          </T>
        </Enter>
      )}
      <View style={s.foot} pointerEvents="box-none">
        <T w={800} size={30} color="#FFFFFF" lines={1} style={{ flex: 1, lineHeight: 42 }}>
          {title}
        </T>
        <PillButton label={t("host.backToSections")} onPress={onDone} tone="gold" height={84} size={34} next preferred testID="lesson-back" />
      </View>
    </Stage>
  );
}

const s = StyleSheet.create({
  head: { position: "absolute", left: SHOW.left, top: 26, width: SHOW.width, height: 84, flexDirection: "row", alignItems: "center", gap: 44 },
  fact: { flexDirection: "row", alignItems: "baseline", gap: 12 },
  thanks: { position: "absolute", left: SHOW.left, width: SHOW.width, top: SHOW.top, height: SHOW.bottom - SHOW.top, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 70 },
  foot: { position: "absolute", left: SHOW.left, top: 940, width: SHOW.width, height: 92, flexDirection: "row", alignItems: "center", gap: 32 },
});

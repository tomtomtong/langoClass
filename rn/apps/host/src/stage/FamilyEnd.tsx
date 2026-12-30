// After a lesson at home: who scored what this time (nothing is kept), then play again or the next lesson. With one
// player there is no ranking, only what they got; with no points at all it is a thank-you.
import { StyleSheet, View } from "react-native";
import type { CourseSummary, LeaderboardRow } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../HostSession.tsx";
import { ScoreBoard } from "../elderlyRoom.tsx";
import { Big, E, ElderlyPage, H, P, Panel, Wrong } from "../tabs/elderly.tsx";
import { Enter } from "./Impact.tsx";
import { Arena, toPodiumRows } from "./Podium.tsx";
import { C, PillButton, T, Toast, TommySprite } from "./kit.tsx";
import { Board, CountUp, Face, SHOW, ShowStage } from "./show.tsx";

export function FamilyEnd({ course, totals, practice, next, busy, error, onAgain, onNext, onHome }: {
  course: CourseSummary;
  totals: LeaderboardRow[];
  // The lesson has more practice in the Lango app; the button for it is on the phones.
  practice: boolean;
  next: CourseSummary | null;
  busy: boolean;
  error: string;
  onAgain: () => void;
  onNext: () => void;
  onHome: () => void;
}) {
  const { t } = useI18n();
  const { prefs } = useHostSession();
  const rows = toPodiumRows(totals);
  const scored = rows.some((row) => row.score > 0);
  const only = rows.length === 1 ? rows[0]! : null;

  if (prefs.elderly) {
    return (
      <ElderlyPage
        title={t("play.doneTitle")}
        onBack={onHome}
        center
        footer={
          <>
            <Big label={t("play.again")} onPress={onAgain} quiet={!!next} disabled={busy} preferred={!next} testID="play-again" />
            {next && <Big label={t("play.next")} onPress={onNext} disabled={busy} preferred testID="play-next" />}
          </>
        }
      >
        {!!error && <Wrong>{error}</Wrong>}
        {!scored ? (
          <Panel style={{ alignItems: "center" }}>
            <H>{t("play.noScore")}</H>
          </Panel>
        ) : only ? (
          <Panel style={{ alignItems: "center" }}>
            <H>{only.name}</H>
            <P>{t("play.yourScore")}</P>
            <T size={72} color={E.purple} style={{ lineHeight: 92 }}>
              {t("leaderboard.pts", { n: only.score })}
            </T>
          </Panel>
        ) : (
          <ScoreBoard title={course.name} rows={rows.map((row) => ({ id: row.id, name: row.name, value: t("leaderboard.pts", { n: row.score }), none: !row.score }))} />
        )}
        {practice && <P>{t("play.practice")}</P>}
      </ElderlyPage>
    );
  }

  return (
    <ShowStage
      title={t("play.doneTitle")}
      onBack={onHome}
      home={<PillButton label={t("common.dashboard")} onPress={onHome} tone="ghost" height={76} size={30} back testID="play-home" />}
      status={
        practice && (
          <T w={800} size={26} color="#FFFFFF" lines={1}>
            {t("play.practice")}
          </T>
        )
      }
      actions={
        <>
          <PillButton label={t("play.again")} onPress={onAgain} disabled={busy} tone={next ? "ghost" : "gold"} height={76} size={30} preferred={!next} testID="play-again" />
          {next && <PillButton label={t("play.next")} onPress={onNext} disabled={busy} tone="gold" height={76} size={30} next preferred testID="play-next" />}
        </>
      }
    >
      {scored && !only ? (
        <Arena rows={rows} text={(n) => t("leaderboard.pts", { n })} />
      ) : (
        <Board height={620} top={SHOW.top + 80} style={{ left: 460, width: 1000 }}>
          <View style={s.middle}>
            {scored && only ? (
              <>
                <Face name={only.name} size={170} />
                <T size={52} color={C.title} lines={1} style={{ lineHeight: 68 }}>
                  {only.name}
                </T>
                <T w={800} size={30} color={C.ink}>
                  {t("play.yourScore")}
                </T>
                <CountUp value={only.score} size={110} color={C.primaryDeep} text={(n) => t("leaderboard.pts", { n })} />
              </>
            ) : (
              <>
                <Enter from={{ y: 40 }} duration={620} ease="back">
                  <TommySprite width={230} />
                </Enter>
                <T size={52} color={C.title} style={{ lineHeight: 70, textAlign: "center" }}>
                  {t("play.noScore")}
                </T>
              </>
            )}
          </View>
        </Board>
      )}
      {!!error && <Toast text={error} tone="wrong" />}
    </ShowStage>
  );
}

const s = StyleSheet.create({
  middle: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, padding: 40 },
});

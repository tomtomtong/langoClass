// After a lesson at home: who scored what this time (nothing is kept), then play again or the next lesson. With one
// player there is no ranking, only what they got; with no points at all it is a thank-you. A solo player gets stars
// for how much they got right.
import { Linking, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Autoclass, type CourseSummary, type LeaderboardRow } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../HostSession.tsx";
import { usePhoneScreen } from "../phone.ts";
import { ScoreBoard } from "../elderlyRoom.tsx";
import { Big, E, ElderlyPage, H, P, Panel, Wrong } from "../tabs/elderly.tsx";
import { Enter } from "./Impact.tsx";
import { PhoneEnd } from "./PhonePages.tsx";
import { Arena, toPodiumRows } from "./Podium.tsx";
import { C, PillButton, T, Toast, TommySprite } from "./kit.tsx";
import { Board, CountUp, Face, SHOW, ShowStage } from "./show.tsx";

export function FamilyEnd({ course, totals, solo, practice, next, busy, error, onAgain, onNext, onHome }: {
  course: CourseSummary;
  totals: LeaderboardRow[];
  // One player, alone on this screen: what they got right.
  solo?: Autoclass.SoloTally;
  // The link to more practice in the Lango app, if the lesson has one. Its button is on the phones, or here for a
  // solo player.
  practice: string;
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
  const stars = solo && solo.total > 0 ? Autoclass.soloStars(solo) : 0;
  const starsLine = solo ? t("play.soloRight", { right: solo.right, total: solo.total }) : "";
  const phone = usePhoneScreen();
  const goPractice = () => void Linking.openURL(practice);

  // On a phone a solo player has a page of its own; a room with other phones in it is on a big screen.
  if (phone && solo)
    return (
      <PhoneEnd
        stars={stars ? <Stars count={stars} size={72} /> : <TommySprite width={92} />}
        line={stars ? starsLine : t("play.soloThanks")}
        points={!prefs.elderly && only?.score ? t("leaderboard.pts", { n: only.score }) : ""}
        practice={practice}
        next={!!next}
        busy={busy}
        error={error}
        onAgain={onAgain}
        onNext={onNext}
        onHome={onHome}
      />
    );

  if (prefs.elderly) {
    return (
      <ElderlyPage
        title={t("play.doneTitle")}
        onBack={onHome}
        center
        footer={
          <>
            {!!solo && !!practice && <Big label={t("join.practiceButton")} onPress={goPractice} quiet testID="play-practice" />}
            <Big label={t("play.again")} onPress={onAgain} quiet={!!next} disabled={busy} preferred={!next} testID="play-again" />
            {next && <Big label={t("play.next")} onPress={onNext} disabled={busy} preferred testID="play-next" />}
          </>
        }
      >
        {!!error && <Wrong>{error}</Wrong>}
        {stars ? (
          <Panel style={{ alignItems: "center" }}>
            <Stars count={stars} size={110} />
            <T size={48} color={E.purple} style={{ lineHeight: 66, textAlign: "center" }}>
              {starsLine}
            </T>
          </Panel>
        ) : solo ? (
          <Panel style={{ alignItems: "center" }}>
            <H>{t("play.soloThanks")}</H>
          </Panel>
        ) : !scored ? (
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
        {!!practice && !solo && <P>{t("play.practice")}</P>}
      </ElderlyPage>
    );
  }

  return (
    <ShowStage
      title={t("play.doneTitle")}
      onBack={onHome}
      home={<PillButton label={t("common.dashboard")} onPress={onHome} tone="ghost" height={76} size={30} back testID="play-home" />}
      status={
        !!practice && !solo && (
          <T w={800} size={26} color="#FFFFFF" lines={1}>
            {t("play.practice")}
          </T>
        )
      }
      actions={
        <>
          {!!solo && !!practice && <PillButton label={t("join.practiceButton")} onPress={goPractice} tone="ghost" height={76} size={30} testID="play-practice" />}
          <PillButton label={t("play.again")} onPress={onAgain} disabled={busy} tone={next ? "ghost" : "gold"} height={76} size={30} preferred={!next} testID="play-again" />
          {next && <PillButton label={t("play.next")} onPress={onNext} disabled={busy} tone="gold" height={76} size={30} next preferred testID="play-next" />}
        </>
      }
    >
      {scored && !only && !solo ? (
        <Arena rows={rows} text={(n) => t("leaderboard.pts", { n })} />
      ) : (
        <Board height={620} top={SHOW.top + 80} style={{ left: 460, width: 1000 }}>
          <View style={s.middle}>
            {stars ? (
              <>
                <Stars count={stars} size={170} />
                <T size={60} color={C.title} style={{ lineHeight: 80, textAlign: "center" }}>
                  {starsLine}
                </T>
                {!!only?.score && <CountUp value={only.score} size={84} color={C.primaryDeep} text={(n) => t("leaderboard.pts", { n })} />}
              </>
            ) : scored && only ? (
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
                  {t(solo ? "play.soloThanks" : "play.noScore")}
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

// Three stars, the ones earned filled in; they pop in one after another.
function Stars({ count, size }: { count: number; size: number }) {
  return (
    <View style={{ flexDirection: "row", gap: size * 0.12 }} accessibilityRole="image" accessibilityLabel={`${count} / 3`} testID={`stars-${count}`}>
      {[1, 2, 3].map((n) => (
        <Enter key={n} from={{ y: 30 }} duration={420 + n * 160} ease="back">
          <Svg width={size} height={size} viewBox="0 0 24 24">
            <Path
              d="M12 2.6l2.9 5.9 6.5.95-4.7 4.58 1.1 6.47L12 17.45 6.2 20.5l1.1-6.47L2.6 9.45l6.5-.95z"
              fill={n <= count ? "#FECA57" : "#EFE1F5"}
              stroke={n <= count ? "#B7791F" : "#8A7A9E"}
              strokeWidth={1.1}
              strokeLinejoin="round"
            />
          </Svg>
        </Enter>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  middle: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, padding: 40 },
});

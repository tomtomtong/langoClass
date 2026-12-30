// The family host's Home: one lesson ready to start (the room that is still open, the one played last, or today's
// pick), and how to play beside it.
import { Redirect } from "expo-router";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { formatRoomCode } from "@lango/core";
import { useI18n } from "@lango/ui";
import { StageTabBar } from "../../src/HomeTabs.tsx";
import { useHostSession } from "../../src/HostSession.tsx";
import { todaysLesson, useFamilyLessons, useStartFamily } from "../../src/familyLessons.ts";
import { hasLinkLesson } from "../../src/oldHost.ts";
import { HowTo } from "../../src/stage/CourseDetail.tsx";
import { Poster } from "../../src/stage/Poster.tsx";
import { nav } from "../../src/stage/Transition.tsx";
import { PillButton, T, Toast, UtilityBar } from "../../src/stage/kit.tsx";
import { Big, Cover, E, ElderlyTab, H, P, Panel, Wrong, useFit } from "../../src/tabs/elderly.tsx";
import { LEFT, PANEL_SHADOW, PageHead, RIGHT, TALL, TOP, panel } from "../../src/tabs/parts.tsx";
import { Slide, TabStage } from "../../src/tabs/travel.tsx";

export default function FamilyHome() {
  const { t } = useI18n();
  const { prefs, room, course, last } = useHostSession();
  const { data: lessons, error: loadError, reload } = useFamilyLessons();
  const { start, opening, error: startError } = useStartFamily();
  const wide = useFit(420, 2) > 1;
  if (hasLinkLesson()) return <Redirect href="/play/courses" />;

  const openRoom = room.roomId && course ? room.roomId : "";
  // One that has gone off the list is not offered again.
  const again = lessons?.find((item) => item.lessonId === last.course?.lessonId) || null;
  const hero = openRoom ? course : again || todaysLesson(lessons);
  const steps = [t("play.how1"), t("play.how2"), t("play.how3")];
  const label = openRoom ? t("waiting.roomCode") + " " + formatRoomCode(openRoom) : again ? t("home.continue") : t("library.pick");
  const button = openRoom ? t("play.resume") : opening ? t("class.creating") : t("play.start");
  const press = () => (openRoom ? nav.replace("/play/waiting") : hero && void start(hero));
  const problem = startError || (loadError && !lessons ? t("play.openFailed") : "");
  const none = lessons && !lessons.length ? t("library.none") : t("course.loading");

  if (prefs.elderly)
    return (
      <ElderlyTab tab="home" title={t("play.title")}>
        {!!problem && <Wrong>{problem}</Wrong>}
        {!!loadError && !lessons && <Big label={t("host.retry")} onPress={reload} quiet />}
        {hero ? (
          <View style={[s.bigHero, wide && { flexDirection: "row", alignItems: "center" }]}>
            <View style={wide ? { flex: 1 } : null}>
              <Cover course={hero} />
            </View>
            <View style={[{ gap: 12 }, wide && { flex: 1 }]}>
              <P color="#FFFFFF">{label}</P>
              <T size={44} color="#FFFFFF" lines={3} style={{ lineHeight: 58 }}>
                {hero.name}
              </T>
              <Big label={button} onPress={press} disabled={opening} preferred testID="play-start" />
            </View>
          </View>
        ) : (
          !problem && <P>{none}</P>
        )}
        <Panel>
          <H>{t("play.howTitle")}</H>
          {steps.map((step, index) => (
            <P key={step}>{`${index + 1}. ${step}`}</P>
          ))}
        </Panel>
      </ElderlyTab>
    );

  return (
    <TabStage tab="home">
      <PageHead title={t("play.title")} />
      <Slide style={[s.hero, PANEL_SHADOW]}>
        {hero ? (
          <>
            <Poster course={hero} height={HERO_PICTURE} style={s.poster} />
            <LinearGradient colors={["rgba(31,22,74,0)", "rgba(31,22,74,0.92)", "#1F164A"]} locations={[0, 0.4, 0.62]} style={s.shade} />
            <View style={s.words}>
              <View style={{ flex: 1 }}>
                <T w={800} size={24} color="#FECA57" lines={1} style={{ lineHeight: 34 }}>
                  {label}
                </T>
                <T size={40} color="#FFFFFF" lines={2} style={{ lineHeight: 52 }}>
                  {hero.name}
                </T>
              </View>
              <PillButton label={button} onPress={press} disabled={opening} tone="orange" height={88} size={34} next preferred testID="play-start" />
            </View>
          </>
        ) : (
          <View style={s.empty}>
            <T size={36} color="#FFFFFF" style={{ textAlign: "center", lineHeight: 50 }}>
              {problem || none}
            </T>
            {!!loadError && !lessons && <PillButton label={t("host.retry")} onPress={reload} tone="ghost" width={260} />}
          </View>
        )}
      </Slide>
      <Slide depth={1} style={[s.side, PANEL_SHADOW]}>
        <HowTo steps={steps} />
      </Slide>
      {!!startError && (
        <View style={{ position: "absolute", top: 20, left: 0, right: 0 }}>
          <Toast text={startError} tone="wrong" />
        </View>
      )}
      <UtilityBar onSettings still />
      <StageTabBar active="home" />
    </TabStage>
  );
}

const HERO_W = 1040;
const HERO_PICTURE = Math.round((HERO_W * 9) / 16);
const s = StyleSheet.create({
  bigHero: { borderRadius: 36, padding: 24, gap: 28, backgroundColor: E.night },
  hero: { ...panel, position: "absolute", left: LEFT, top: TOP, width: HERO_W, height: TALL, overflow: "hidden", backgroundColor: "#1F164A" },
  poster: { position: "absolute", top: 0, left: 0, width: HERO_W, borderRadius: 0 },
  shade: { position: "absolute", left: 0, right: 0, top: 330, bottom: 0 },
  words: { position: "absolute", left: 44, right: 44, bottom: 40, flexDirection: "row", alignItems: "flex-end", gap: 28 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 24, padding: 60 },
  side: { ...panel, position: "absolute", left: LEFT + HERO_W + 32, top: TOP, width: RIGHT - LEFT - HERO_W - 32, height: TALL, padding: 34, gap: 18 },
});

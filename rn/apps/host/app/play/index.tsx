// The family host's Home: one lesson ready to start (the room that is still open, one left halfway, one that is free
// now, the one played last, or today's pick), and how to play beside it.
import { Redirect } from "expo-router";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { firstLesson, formatRoomCode, freeLesson } from "@lango/core";
import { useI18n } from "@lango/ui";
import { StageTabBar } from "../../src/HomeTabs.tsx";
import { useHostSession } from "../../src/HostSession.tsx";
import { todaysLesson, useFamilyLessons, useLessonInfo, usePlaysSolo, useStartFamily } from "../../src/familyLessons.ts";
import { hasLinkLesson } from "../../src/oldHost.ts";
import { usePhoneScreen } from "../../src/phone.ts";
import { HowTo } from "../../src/stage/CourseDetail.tsx";
import { PhoneLesson, PhoneNote, PhonePage } from "../../src/stage/PhonePages.tsx";
import { PlayMode } from "../../src/stage/PlayMode.tsx";
import { Poster } from "../../src/stage/Poster.tsx";
import { nav } from "../../src/stage/Transition.tsx";
import { C, PillButton, T, Toast, UtilityBar } from "../../src/stage/kit.tsx";
import { Big, Cover, E, ElderlyTab, H, P, Panel, Wrong, useFit } from "../../src/tabs/elderly.tsx";
import { LEFT, LILAC, PANEL_SHADOW, PageHead, RIGHT, TALL, TOP, panel } from "../../src/tabs/parts.tsx";
import { Slide, TabStage } from "../../src/tabs/travel.tsx";
import { FocusPressable } from "../../src/FocusPressable.tsx";

export default function FamilyHome() {
  const { t } = useI18n();
  const { prefs, room, course, last, openSolo } = useHostSession();
  const { data: lessons, error: loadError, reload } = useFamilyLessons();
  const { start, opening, error: startError } = useStartFamily();
  const wide = useFit(420, 2) > 1;
  const phone = usePhoneScreen();
  const openCourse = room.roomId ? course : null;
  // One that has gone off the list is not offered again.
  const { info, account, now } = useLessonInfo();
  const again = lessons?.find((item) => item.lessonId === last.course?.lessonId && info(item).gate === "yes") || null;
  const first = lessons && firstLesson(lessons, account, now, (playable) => (playable.includes(again!) ? again : todaysLesson(playable)));
  const hero = openCourse || first?.course || null;
  const about = hero && info(hero);
  // A free lesson is worth a word of its own when Home is showing another one.
  const free = lessons && freeLesson(lessons, account, now);
  const other = free && free.lessonId !== hero?.lessonId ? free : null;
  const solo = usePlaysSolo(hero);
  const resume = !!about?.resume && (!openCourse || solo);
  if (hasLinkLesson()) return <Redirect href="/play/courses" />;

  // A room left open is gone back to, unless the other way to play is chosen now.
  const openRoom = openCourse && openSolo === solo ? room.roomId : "";
  const steps = solo ? [t("play.solo1"), t("play.solo2"), t("play.solo3")] : [t("play.how1"), t("play.how2"), t("play.how3")];
  const label = openRoom && !solo ? t("waiting.roomCode") + " " + formatRoomCode(openRoom) : resume ? `${t("home.continue")} · ${about!.line}` : openRoom ? t("home.continue") : about?.badge || t(hero && hero === again ? "play.played" : "library.pick");
  // An open room goes on, also when the lesson's free time is over by now.
  const button = openRoom && !solo ? t("play.resume") : opening ? t("class.creating") : openRoom ? t(resume ? "play.goOn" : "play.start") : about?.start || t("play.start");
  const press = () => (openRoom ? nav.replace(solo ? "/play/lesson" : "/play/waiting") : hero && void start(hero));
  const restart = resume && about?.gate === "yes" ? () => void start(hero!, true) : undefined;
  const problem = startError || (loadError && !lessons ? t("play.openFailed") : "");
  const none = lessons && !lessons.length ? t("library.none") : t("course.loading");

  if (phone)
    return (
      <PhonePage tab="home">
        {hero ? <PhoneLesson course={hero} label={label} start={button} opening={opening} onStart={press} onRestart={restart} error={problem} /> : <PhoneNote text={problem || none} retry={loadError && !lessons ? reload : undefined} />}
      </PhonePage>
    );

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
              {/* With the start button: below the card it is under the tab bar on a 720 px high screen. */}
              {hero.solo && <PlayMode />}
              <Big label={button} onPress={press} disabled={opening} preferred testID="play-start" />
              {restart && <Big label={t("play.fromStart")} onPress={restart} disabled={opening} quiet testID="play-restart" />}
            </View>
          </View>
        ) : (
          !problem && <P>{none}</P>
        )}
        {other && (
          <Panel>
            <P color={E.purple}>{info(other).badge}</P>
            <H>{other.name}</H>
            <Big label={info(other).start} onPress={() => void start(other)} disabled={opening} quiet testID="play-free" />
          </Panel>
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
              <View style={{ gap: 16 }}>
                {restart && <PillButton label={t("play.fromStart")} onPress={restart} disabled={opening} tone="ghost" height={60} size={25} testID="play-restart" />}
                <PillButton label={button} onPress={press} disabled={opening} tone="orange" height={88} size={34} next preferred testID="play-start" />
              </View>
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
        <HowTo steps={steps} mode={hero?.solo && <PlayMode />} />
        {other && (
          <FocusPressable onPress={() => void start(other)} disabled={opening} accessibilityRole="button" testID="play-free" style={({ hovered }: any) => [s.free, hovered && { backgroundColor: LILAC }]}>
            <Poster course={other} height={90} style={{ width: 160, borderRadius: 16 }} />
            <View style={{ flex: 1, gap: 4 }}>
              <T w={800} size={21} color={C.primaryDeep} lines={1}>
                {info(other).badge}
              </T>
              <T size={24} color={C.title} lines={2} style={{ lineHeight: 32 }}>
                {other.name}
              </T>
            </View>
          </FocusPressable>
        )}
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
  free: { flexDirection: "row", alignItems: "center", gap: 18, padding: 14, borderRadius: 24, borderWidth: 3, borderColor: "#FF9F43", backgroundColor: "#FFFFFF" },
  side: { ...panel, position: "absolute", left: LEFT + HERO_W + 32, top: TOP, width: RIGHT - LEFT - HERO_W - 32, height: TALL, padding: 34, gap: 18 },
});

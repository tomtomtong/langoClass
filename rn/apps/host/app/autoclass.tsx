// An autoclass lesson on the big screen (public/autoclass.html): the lesson played from its script
// (LiveScene), its questions, polls and spelling races, Tommy answering the students' own
// questions, the results pages and the class's points at the end. Background music plays while the
// lesson is paused, and the stage has a background of the teacher's choice.
import { useEffect, useRef, useState } from "react";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { Animated, Easing, Image as RNImage, Text, View } from "react-native";
import { Image } from "expo-image";
import Svg, { Circle } from "react-native-svg";
import { Autoclass, formatRoomCode, type Participant, type RoomSocket } from "@lango/core";
import { QrCode, ThemeProvider, TOKENS, useI18n } from "@lango/ui";
import { useHostSession } from "../src/HostSession.tsx";
import { useKeepAwake } from "../src/useKeepAwake.ts";
import { useJoinUrl } from "../src/useJoinUrl.ts";
import { Body, Button, Card, Chip, Field, Heading, Screen, useStyles } from "../src/kit.tsx";
import { Board, ExerciseFrame, exerciseStyles, useSecondsLeft } from "../src/exerciseKit.tsx";
import { useAutoclass, type GroupView, type Live, type PollView, type ResultView, type TutorView } from "../src/useAutoclass.ts";
import { useLessonLook } from "../src/useLessonLook.ts";
import { useLiveBgm, useLiveLessonPlayer } from "../src/liveLessonPlayer.ts";
import { LiveScene } from "../src/LiveScene.tsx";
import { Enter, Pop } from "../src/motion.tsx";
import { loadJson, saveJson } from "../src/storage";

const TOMMY = {
  neutral: require("../assets/tommy/tommy-neutral.webp"),
  happy: require("../assets/tommy/tommy-happy.webp"),
  excited: require("../assets/tommy/tommy-excited.webp"),
};
const PHONES_KEY = "lango_host_autoclass_phones";

// Rendered lessons live on the server that rendered them; a dev build can point elsewhere.
const LESSON_ORIGIN = process.env.EXPO_PUBLIC_LANGO_LESSON_ORIGIN || "";
const LESSON_ID = process.env.EXPO_PUBLIC_LANGO_LESSON_ID || "";

export default function AutoclassScreen() {
  const { t } = useI18n();
  const { user, room, origin, run, prefs } = useHostSession();
  // A course section's autoclass item brings its lesson (sections.tsx); a dev build may set one.
  // go=1: the class's course is this lesson (waiting room Start); it plays at once and leaving it
  // goes back to the waiting room. Without it, the form below picks the lesson (dev builds).
  const { lesson, group, go: goNow } = useLocalSearchParams<{ lesson?: string; group?: string; go?: string }>();
  const direct = goNow === "1" && !!lesson;
  const [lessonId, setLessonId] = useState(String(lesson || LESSON_ID));
  const [chosen, setChosen] = useState(direct ? String(lesson) : "");
  const [groupCode, setGroupCode] = useState(String(group || ""));
  if (!user) return <Redirect href="/" />;
  if (!room.roomId) return <Redirect href="/classes" />;

  if (chosen) return <Stage lessonId={chosen} groupCode={groupCode.trim()} hostLook={{ uiLocale: prefs.locale, theme: prefs.elderly ? "elderly" : "" }} lessonOrigin={LESSON_ORIGIN || origin} socket={run.socket} roomId={room.roomId} participants={room.participants} onLeave={() => (direct ? router.replace("/waiting") : setChosen(""))} />;

  const go = () => {
    const id = lessonId.trim();
    if (id && Autoclass.groupInputOk(groupCode)) setChosen(id);
  };
  const groupOk = Autoclass.groupInputOk(groupCode);
  return (
    <Screen
      title={t("host.autoclass")}
      onBack={() => router.replace("/waiting")}
      footer={<Button label={`${t("common.start")} ›`} onPress={go} disabled={!lessonId.trim() || !groupOk} testID="lesson-go" />}
    >
      <Card>
        <Field label={t("host.autoclassLesson")} value={lessonId} onChangeText={setLessonId} autoCapitalize="none" autoCorrect={false} onSubmitEditing={go} testID="lesson-id" />
        <Field
          label={t("host.autoclassGroupCode")}
          value={groupCode}
          onChangeText={setGroupCode}
          placeholder="1234"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={4}
          onSubmitEditing={go}
          testID="lesson-group"
        />
        <Body tone={groupOk ? "muted" : "wrong"}>{t("host.autoclassGroupHint")}</Body>
      </Card>
    </Screen>
  );
}

function Stage({
  lessonId,
  groupCode,
  hostLook,
  lessonOrigin,
  socket,
  roomId,
  participants,
  onLeave,
}: {
  lessonId: string;
  groupCode: string;
  // The room's look outside the lesson, put back when the lesson closes.
  hostLook: { uiLocale: string; theme: string };
  lessonOrigin: string;
  socket: RoomSocket;
  roomId: string;
  participants: Participant[];
  onLeave(): void;
}) {
  useKeepAwake();
  const { t } = useI18n();
  const { tokens: hostTokens } = useStyles();
  const player = useLiveLessonPlayer();
  const [isPlaying, setIsPlaying] = useState(false);
  useEffect(() => {
    const sub = player.addListener("playingChange", (e: { isPlaying: boolean }) => setIsPlaying(e.isPlaying));
    return () => {
      sub.remove();
    };
  }, [player]);
  const ac = useAutoclass({ socket, roomId, lessonOrigin, lessonId, player, participants, groupCode });
  const left = useSecondsLeft(ac.live?.endsAt ?? null);
  const lessonBgm = useLiveBgm(player);
  const look = useLessonLook({
    origin: lessonOrigin,
    active: ac.status !== "loading" && ac.status !== "error",
    ended: ac.status === "ended",
    // A live lesson has no soundtrack in a video, so the music stays on and ducks while it plays.
    // A rendered video would pass videoPlaying and go quiet, because that file already has music.
    videoPlaying: false,
    talking: isPlaying || ac.status === "result" || ac.status === "tutor",
    bgm: lessonBgm,
  });

  // ---- The students' phones: the teacher's choice, else the lesson's own look; they follow at once ----
  const [phones, setPhones] = useState<string>(() => loadJson<string>(PHONES_KEY, ""));
  const lessonTheme = ac.lesson?.theme;
  const paper = ac.lesson?.visualStyle === "paper-collage" && ac.status !== "ready";
  const tokens = paper ? TOKENS["paper-collage"] : hostTokens;
  const s = exerciseStyles(tokens);
  useEffect(() => {
    if (!ac.lesson) return;
    const say = () => socket.emit("host_session", { roomId, uiLocale: hostLook.uiLocale, theme: Autoclass.phonesTheme(phones, lessonTheme) }, () => {});
    say();
    // After a reconnect the room hears the teacher's usual look first; the lesson's look goes after it.
    let again: ReturnType<typeof setTimeout> | null = null;
    const onConnect = () => {
      if (again) clearTimeout(again);
      again = setTimeout(say, 800);
    };
    socket.on("connect", onConnect);
    return () => {
      socket.off("connect", onConnect);
      if (again) clearTimeout(again);
    };
  }, [ac.lesson, phones, lessonTheme, socket, roomId, hostLook.uiLocale]);
  useEffect(
    () => () => {
      socket.emit("host_session", { roomId, uiLocale: hostLook.uiLocale, theme: hostLook.theme }, () => {});
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [socket, roomId]
  );
  const choosePhones = (value: string) => {
    saveJson(PHONES_KEY, value);
    setPhones(value);
  };

  const leave = async () => {
    await ac.stop();
    onLeave();
  };

  if (ac.status === "loading" || ac.status === "error") {
    return (
      <Screen title={t("host.autoclass")} onBack={onLeave}>
        <Body tone={ac.status === "error" ? "wrong" : "muted"} live>
          {ac.status === "error" ? ac.error : t("host.autoclassLoading")}
        </Body>
      </Screen>
    );
  }

  const lesson = ac.lesson!;
  const counts = Autoclass.lessonCounts(lesson);
  const ended = ac.status === "ended";
  const backgrounds = true; // the scenes are see-through
  const music = <Button label={look.muted ? t("host.autoclassMusicOff") : t("host.autoclassMusic")} onPress={look.toggleMusic} quiet testID="lesson-music" />;
  let footer = null;
  if (ac.status === "ready")
    footer = (
      <View style={s.footerRow}>
        <View style={{ flex: 1 }}>{music}</View>
        <View style={{ flex: 2 }}>
          <Button
            label={ac.prepare == null ? `▶ ${t("host.autoclassStart")}` : t("host.autoclassPreparing", { pct: ac.prepare })}
            onPress={ac.start}
            disabled={ac.prepare != null}
            preferred
            testID="lesson-start"
          />
        </View>
      </View>
    );
  else if (ended) footer = <Button label={t("host.backToSections")} onPress={() => leave().then(() => router.replace("/waiting"))} testID="lesson-back" />;
  else
    footer = (
      <View style={s.footerRow}>
        <View style={{ flex: 1 }}>
          <Button label={isPlaying ? `❚❚ ${t("host.autoclassPause")}` : `▶ ${t("host.autoclassResume")}`} onPress={ac.togglePause} disabled={ac.status !== "playing"} quiet testID="lesson-pause" />
        </View>
        <View style={{ flex: 1 }}>{music}</View>
        <View style={{ flex: 1 }}>
          <Button label={`${t("host.autoclassSkip")} ›`} onPress={ac.skip} disabled={ac.status !== "question" && ac.status !== "result" && ac.status !== "tutor"} quiet testID="lesson-skip" />
        </View>
      </View>
    );

  const meta = ended ? "" : ac.status === "ready" ? t("host.autoclassCounts", { questions: counts.questions }) : lesson.title;
  const frame = (
    <ExerciseFrame meta={meta} canStop={!ended} onStop={leave} footer={footer} plain>
      {ended ? (
        <View style={{ gap: tokens.space.lg }}>
          <Text style={s.big} accessibilityRole="header">
            {t("host.autoclassEnded")}
          </Text>
          <Board title={lesson.title} rows={ac.totals.map((row) => ({ id: row.id, name: row.name, value: t("mcq.pts", { n: row.score }) }))} />
        </View>
      ) : (
        <View style={{ gap: tokens.space.md }}>
          {ac.status === "ready" && (
            <Text style={s.topic} accessibilityRole="header">
              {lesson.title}
            </Text>
          )}
          <View style={[s.video, backgrounds && { backgroundColor: look.background.color || tokens.color.page }]}>
            {paper && !look.background.color && !look.background.photo && (
              <View pointerEvents="none" style={{ position: "absolute", inset: 0, overflow: "hidden", backgroundColor: "#f6ead8" }}>
                <View style={{ position: "absolute", left: "-6%", top: "-22%", width: "40%", height: "38%", backgroundColor: "#d9aa91", transform: [{ rotate: "-14deg" }] }} />
                <View style={{ position: "absolute", right: "-10%", bottom: "-23%", width: "68%", height: "31%", backgroundColor: "#bbc5aa", transform: [{ rotate: "-7deg" }] }} />
              </View>
            )}
            {backgrounds && !!look.background.photo && (
              <>
                <RNImage source={{ uri: Autoclass.lessonMediaUrl(lessonOrigin, look.background.photo) }} style={{ position: "absolute", inset: 0 }} resizeMode="cover" blurRadius={look.blur} />
                <View style={{ position: "absolute", inset: 0, backgroundColor: "rgba(255,255,255,0.3)" }} />
              </>
            )}
            {/* Positioned like the background layers, so it paints above them. */}
            <LiveScene player={player} origin={lessonOrigin} />
            {ac.poll && <PollBoard poll={ac.poll} />}
            {ac.result && <ResultPage view={ac.result} />}
            {ac.tutor && <TutorCard view={ac.tutor} />}
            <JoinCorner roomId={roomId} />
          </View>
          {ac.hands && !ac.tutor && (
            <Text style={[s.status, { color: tokens.color.primary }]} accessibilityLiveRegion="polite" testID="lesson-hands">
              ✋ {ac.hands.count === 1 ? t("host.autoclassHand", { name: ac.hands.first || "?" }) : t("host.autoclassHands", { n: ac.hands.count })}
            </Text>
          )}
          {ac.group && (ac.status === "ready" || ac.status === "playing") && <GroupChip group={ac.group} onRetry={ac.retryGroup} />}
          {ac.live && <LiveStrip live={ac.live} left={left} />}
          {(ac.status === "ready" || ac.status === "playing") && <PhonesPicker value={phones} onChange={choosePhones} />}
          {backgrounds && (ac.status === "ready" || ac.status === "playing") && <BackgroundPicker look={look} />}
        </View>
      )}
    </ExerciseFrame>
  );
  return paper ? <ThemeProvider variant="paper-collage">{frame}</ThemeProvider> : frame;
}

// The QR code and room code in the top right for the whole lesson, so someone who comes in late can
// always scan in (public/autoclass.html .roomcard).
function JoinCorner({ roomId }: { roomId: string }) {
  const { t } = useI18n();
  const { api, origin, prefs } = useHostSession();
  const url = useJoinUrl(api, origin, roomId, prefs.locale);
  if (!url) return null;
  return (
    <View pointerEvents="none" testID="lesson-join-qr" style={{ position: "absolute", top: 10, right: 10, zIndex: 20, alignItems: "center", gap: 4, padding: 6, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.94)" }}>
      <QrCode value={url} size={104} label={t("waiting.scanToJoin")} />
      <Text style={{ fontSize: 16, fontWeight: "900", letterSpacing: 2, color: "#EA580C" }}>{formatRoomCode(roomId)}</Text>
    </View>
  );
}

// "Linked: 3 places · group 1234", so a teacher can check every place is in the same group.
function GroupChip({ group, onRetry }: { group: GroupView; onRetry(): void }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  if ("error" in group)
    return (
      <View style={[s.footerRow, { alignItems: "center" }]} testID="lesson-group-chip">
        <Text style={[s.status, { flex: 2, color: tokens.color.muted }]}>{t("host.autoclassGroupFailed", { error: group.error })}</Text>
        <View style={{ flex: 1 }}>
          <Button label={t("host.autoclassGroupRetry")} onPress={onRetry} quiet testID="lesson-group-retry" />
        </View>
      </View>
    );
  return (
    <Text style={[s.status, { color: tokens.color.muted }]} testID="lesson-group-chip">
      🔗 {t("host.autoclassGroup", { n: group.members, code: group.code })}
    </Text>
  );
}

// How the students' phones look: the lesson's default, standard (with its photo), light blue, or
// big type for older learners.
function PhonesPicker({ value, onChange }: { value: string; onChange(value: string): void }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const label: Record<Autoclass.PhoneLook, string> = {
    "": t("host.autoclassPhonesLesson"),
    standard: t("host.autoclassPhonesStandard"),
    mist: t("host.autoclassPhonesMist"),
    elderly: t("host.autoclassPhonesElderly"),
  };
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: tokens.space.sm }} testID="lesson-phones">
      <Text style={[s.status, { color: tokens.color.muted }]}>{t("host.autoclassPhones")}</Text>
      {Autoclass.PHONE_LOOKS.map((id) => (
        <Chip key={id || "lesson"} label={label[id]} active={value === id} onPress={() => onChange(id)} testID={`phones-${id || "lesson"}`} />
      ))}
    </View>
  );
}

// Background choices for a lesson with a see-through video: colours, photos and how blurred.
function BackgroundPicker({ look }: { look: ReturnType<typeof useLessonLook> }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const names: Record<string, string> = {
    "": "host.autoclassBg",
    cream: "host.autoclassBgCream",
    mint: "host.autoclassBgMint",
    rose: "host.autoclassBgRose",
    lavender: "host.autoclassBgLavender",
    sunny: "host.autoclassBgSunny",
    classroom: "host.autoclassBgClassroom",
    meadow: "host.autoclassBgMeadow",
  };
  const blurNames = ["host.autoclassBlurNone", "host.autoclassBlurLight", "host.autoclassBlurStrong"];
  return (
    <View style={{ gap: tokens.space.sm }} testID="lesson-backgrounds">
      <Body tone="muted">{t("host.autoclassBackground")}</Body>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: tokens.space.sm }}>
        {Autoclass.BACKGROUNDS.map((b) => (
          <Chip key={b.id || "default"} label={t(names[b.id])} active={look.background.id === b.id} onPress={() => look.setBackground(b.id)} testID={`bg-${b.id || "default"}`} />
        ))}
      </View>
      {!!look.background.photo && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: tokens.space.sm, alignItems: "center" }}>
          <Body tone="muted">{t("host.autoclassBlur")}</Body>
          {Autoclass.BLUR_LEVELS.map((level, index) => (
            <Chip key={level} label={t(blurNames[index])} active={look.blur === level} onPress={() => look.setBlur(level)} testID={`blur-${level}`} />
          ))}
        </View>
      )}
    </View>
  );
}

// How the class answered: a ring with a slice per option, the count of answers in the middle.
function Donut({ rows, total, label, size = 200 }: { rows: { count: number; color: string }[]; total: number; label: string; size?: number }) {
  const { tokens } = useStyles();
  const stroke = size * 0.16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }} accessibilityLabel={`${label}: ${total}`}>
      <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        {Autoclass.donutSlices(rows).map((slice, index) => (
          <Circle
            key={index}
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={slice.color}
            strokeWidth={stroke}
            strokeDasharray={`${(slice.end - slice.start) * c} ${c}`}
            strokeDashoffset={-slice.start * c}
          />
        ))}
      </Svg>
      <Text style={{ fontSize: size * 0.24, fontWeight: "900", color: tokens.color.ink }}>{total}</Text>
      <Text style={{ fontSize: Math.max(12, size * 0.07), fontWeight: "700", color: tokens.color.muted, textAlign: "center", maxWidth: size * 0.6 }}>{label}</Text>
    </View>
  );
}

// While the class answers: how many are in, the clock, and for a warm-up the names as they speak.
function LiveStrip({ live, left }: { live: Live; left: number | null }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const count = live.total ? t("host.answeredOf", { answered: live.answered, total: live.total }) : "";
  const join = (...parts: string[]) => parts.filter(Boolean).join(" · ");
  let text = count;
  switch (live.phase) {
    case "marking":
      text = t("host.autoclassMarking");
      break;
    case "spoken":
      text = t("host.autoclassSpoken");
      break;
    case "voted":
      text = live.answered ? t("host.autoclassVoteThanks") : t("host.autoclassNoVotes");
      break;
    case "timeUp":
      text = t("host.autoclassTimeUp");
      break;
    case "qa":
      text = t("host.autoclassQaPhone");
      break;
    case "poll":
      text = join(t("host.autoclassVotePhone"), live.total ? t("host.autoclassVoted", { n: live.answered, total: live.total }) : "");
      break;
    case "spell":
      text = join(
        t("host.autoclassSpellPhone"),
        t("host.autoclassSpelled", { n: live.spelled || 0 }),
        live.finished ? t("host.autoclassSpelledAll", { n: live.finished }) : ""
      );
      break;
    case "machine":
      text = join(t("host.autoclassMachinePhone"), t("host.autoclassMachineStep", { n: live.lead || 0, total: live.steps || 0 }), live.finished ? t("host.autoclassMachineDone", { n: live.finished }) : "");
      break;
    case "ask":
    case "speak":
      text = live.everyone ? t("host.autoclassEveryone") : join(t(live.phase === "ask" ? "host.autoclassAnswerPhone" : "host.autoclassSayPhone"), count);
      break;
    default:
      text = live.everyone ? t("host.autoclassEveryone") : count;
  }
  return (
    <View style={{ gap: tokens.space.sm }} testID="lesson-live">
      <View style={s.footerRow}>
        <Text style={[s.status, { flex: 1 }]} accessibilityLiveRegion="polite">
          {text}
        </Text>
        {left != null && !live.everyone && (
          <View style={[s.timer, { width: 72, height: 72 }, left <= 5 && s.timerUrgent]}>
            <Text style={[s.timerText, { fontSize: 32 }]}>{left}</Text>
          </View>
        )}
      </View>
      {live.names.length > 0 && (
        <View style={[s.names, { justifyContent: "center" }]} testID="lesson-names">
          {live.names.map((name, index) => (
            <View key={`${name}-${index}`} style={[s.name, { backgroundColor: tokens.color.primary }]}>
              <Text style={[s.nameText, { fontSize: tokens.font.title }]}>👋 {name}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

// Tommy answering a student's question, over the paused video: who asked, the question, and the
// answer lighting up as he says it.
function TutorCard({ view }: { view: TutorView }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const [cardW, setCardW] = useState(0);
  let n = 0;
  const tommyW = cardW * 0.34;
  return (
    <View
      onLayout={(e) => setCardW(e.nativeEvent.layout.width)}
      style={{ position: "absolute", right: tokens.space.md, top: tokens.space.md, bottom: tokens.space.md, width: "62%", overflow: "hidden", backgroundColor: tokens.color.surface, borderRadius: tokens.radius.lg, padding: tokens.space.lg, paddingRight: "36%", gap: tokens.space.sm, borderWidth: 2, borderColor: tokens.color.primary }}
      testID="tutor-card"
    >
      <Text style={[s.status, { color: tokens.color.primary, textAlign: "left" }]}>🐻 {view.name ? t("host.autoclassAsks", { name: view.name }) : t("host.autoclassAQuestion")}</Text>
      {view.showText && (
        <>
          {!!view.question && <Text style={[s.said, { fontStyle: "italic" }]}>“{view.question}”</Text>}
          <Text style={{ fontSize: tokens.font.body, fontWeight: "800", lineHeight: Math.round(tokens.font.body * 1.35) }} accessibilityLabel={view.pieces.join("")} testID="tutor-answer">
            {view.pieces.map((piece, index) => {
              if (!/\S/.test(piece)) return piece;
              n += 1;
              return (
                <Text key={index} style={{ color: n <= view.lit ? tokens.color.ink : tokens.color.line }}>
                  {piece}
                </Text>
              );
            })}
          </Text>
        </>
      )}
      {tommyW > 0 && (
        <Image source={TOMMY.happy} style={{ position: "absolute", right: 0, bottom: 0, width: tommyW, height: tommyW * (540 / 504) }} contentFit="contain" autoplay accessibilityIgnoresInvertColors testID="tutor-tommy" />
      )}
    </View>
  );
}

// A poll bar's fill: it grows to its share, and keeps growing as more votes come in.
function GrowingFill({ share, style }: { share: number; style: any }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const anim = Animated.timing(t, { toValue: share, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    anim.start();
    return () => anim.stop();
  }, [t, share]);
  return <Animated.View style={[style, { width: t.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} />;
}

// A poll over the paused video: voting page while open, then a dedicated results page while
// Uncle Tommy speaks out and elaborates on the outcome.
function PollBoard({ poll }: { poll: PollView }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const [boardH, setBoardH] = useState(0);
  const isResult = poll.phase === "result";
  const max = Math.max(0, ...poll.counts);
  const total = poll.voters || poll.counts.reduce((sum, n) => sum + (n || 0), 0);
  const bars = poll.options.map((text, index) => {
    const count = poll.counts[index] || 0;
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    const isTop = isResult && max > 0 && count === max;
    // each bar slides in, grows as votes come in, and the one on top pops on the results page
    const row = (
      <View style={[s.barRow, isTop && { backgroundColor: "rgba(254, 202, 87, 0.22)", borderRadius: tokens.radius.md, paddingHorizontal: tokens.space.xs }]}>
        <Text style={s.barLabel} numberOfLines={2}>
          {text}
        </Text>
        <View style={s.barTrack}>
          <GrowingFill share={poll.shares[index] || 0} style={[s.barFill, { backgroundColor: tokens.color.primary }]} />
        </View>
        <Text style={s.barCount}>{isResult && total > 0 ? `${count} (${pct}%)` : count}</Text>
      </View>
    );
    return (
      <Enter key={index} delay={index * 90} rise={14}>
        {isTop ? (
          <Pop key="top" from={0.94}>
            {row}
          </Pop>
        ) : (
          row
        )}
      </Enter>
    );
  });
  return (
    <View onLayout={(e) => setBoardH(e.nativeEvent.layout.height)} style={{ position: "absolute", inset: 0, backgroundColor: tokens.color.surface, padding: tokens.space.lg, gap: tokens.space.md, justifyContent: "center" }} testID="poll">
      <Text style={[s.status, { color: tokens.color.primary }]}>{isResult ? t("host.autoclassPollResults") : t("host.autoclassPollTag")}</Text>
      {isResult ? (
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: tokens.space.lg }}>
          <View style={{ flex: 1.35, gap: tokens.space.md }}>
            <Heading>{poll.question}</Heading>
            {bars}
            <View style={{ marginTop: tokens.space.sm, padding: tokens.space.md, borderRadius: tokens.radius.md, backgroundColor: tokens.color.page }}>
              <Text style={{ color: tokens.color.ink, fontSize: 18, fontWeight: "700" }}>{poll.summary ? `💬 ${poll.summary}` : t("host.autoclassPollSharing")}</Text>
            </View>
          </View>
          {boardH > 0 && (
            <Image source={TOMMY.happy} style={{ width: boardH * 0.5 * (504 / 540), height: boardH * 0.5 }} contentFit="contain" autoplay accessibilityIgnoresInvertColors testID="poll-tommy" />
          )}
        </View>
      ) : (
        <>
          <Heading>{poll.question}</Heading>
          {bars}
        </>
      )}
    </View>
  );
}

// The results page over the paused video: (1) the question, its answer and a donut of how the
// class answered, (2) who got it right. Tommy stands in the corner: calm while he waits, happy
// while he talks, cheering for a good result.
function ResultPage({ view }: { view: ResultView }) {
  const { t } = useI18n();
  const { tokens } = useStyles();
  const s = exerciseStyles(tokens);
  const [boxH, setBoxH] = useState(0);
  const own: Partial<Record<ResultView["kind"], string[]>> = {
    ask: [`✅ ${t("host.autoclassGot")}`, `👍 ${t("host.autoclassPartly")}`, `💪 ${t("host.autoclassNotYet")}`],
    speak: [`🌟 ${t("host.autoclassGreat")}`, `👍 ${t("host.autoclassAlmost")}`, `💪 ${t("host.autoclassGoodTry")}`],
    spell: [`🏆 ${t("host.autoclassAllWords")}`, `✏️ ${t("host.autoclassSomeWords")}`, `💪 ${t("host.autoclassNoneYet")}`],
  };
  const options = own[view.kind] || view.options;
  const tag = view.kind === "speak" ? t("host.autoclassSpeakTag") : view.kind === "spell" ? t("host.autoclassSpellTag") : view.tag;
  // Speaking has no right answer to show; a race shows the word the class found hardest.
  const answer = !view.answer ? "" : view.kind === "spell" ? t("host.autoclassHardest", { word: view.answer }) : t("openAnswer.answerKey", { answer: view.answer });
  const total = view.summary.total;
  // A slice per option; students who did not answer are a grey slice of their own, not a wrong answer.
  const rows: { text: string; count: number; color: string; right?: boolean; silent?: boolean }[] = options.map((text, index) => ({
    text: own[view.kind] ? text : `${String.fromCharCode(65 + index)}. ${text}`,
    count: view.summary.counts[index] || 0,
    color: tokens === TOKENS["paper-collage"] ? tokens.options[index % tokens.options.length].bg : Autoclass.OPTION_COLORS[index % Autoclass.OPTION_COLORS.length],
    right: view.kind !== "speak" && index === view.correctIndex,
  }));
  if (view.summary.silent > 0) rows.push({ text: t("host.autoclassNoAnswer"), count: view.summary.silent, color: Autoclass.SILENT_COLOR, silent: true });
  const headline =
    view.kind === "speak"
      ? `${t("host.autoclassGreatSpeaking")} · ${t("host.autoclassHadGo", { n: view.summary.answered, total })}`
      : view.kind === "spell"
        ? `${t("host.autoclassTopSpellers")} · ${view.summary.right} / ${total}`
        : t("host.autoclassRight", { n: view.summary.right, total });
  return (
    <View onLayout={(e) => setBoxH(e.nativeEvent.layout.height)} style={{ position: "absolute", inset: 0, backgroundColor: tokens.color.surface, padding: tokens.space.lg, gap: tokens.space.md, justifyContent: "center" }} testID={`result-page-${view.page}`}>
      {!!tag && <Text style={[s.status, { color: tokens.color.primary }]}>{tag}</Text>}
      {view.kind === "warm" ? (
        <>
          <Text style={s.topic} accessibilityRole="header">
            {view.question}
          </Text>
        </>
      ) : view.page === 1 ? (
        <>
          <Heading>{view.question || t("host.autoclassClass")}</Heading>
          {!!answer && <Text style={s.key}>{answer}</Text>}
          <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.lg, paddingRight: "22%" }}>
            <Donut rows={rows} total={view.summary.answered} label={t("mcq.totalResponses")} size={180} />
            <View style={{ flex: 1, gap: tokens.space.xs }} testID="result-legend">
              {rows.map((row, index) => (
                <View key={index} style={{ flexDirection: "row", alignItems: "center", gap: tokens.space.sm, opacity: row.silent ? 0.75 : 1 }}>
                  <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: row.color }} />
                  <Text style={[s.barLabel, { width: undefined, flex: 1 }, row.right && s.barLabelCorrect]} numberOfLines={2}>
                    {row.right ? "✓ " : ""}
                    {row.text}
                  </Text>
                  <Text style={[s.barLabel, { width: undefined, fontWeight: "900" }]}>{t(row.count === 1 ? "mcq.responseCountOne" : "mcq.responseCount", { n: row.count })}</Text>
                </View>
              ))}
            </View>
          </View>
        </>
      ) : (
        <>
          <Text style={s.correct} accessibilityRole="header">
            {view.names.length ? headline : t("host.autoclassNobody")}
          </Text>
          <View style={[s.names, { justifyContent: "center" }]}>
            {view.names.map((name, index) => (
              <View key={`${name}-${index}`} style={s.name}>
                <Text style={[s.nameText, { fontSize: tokens.font.title }]}>{name}</Text>
              </View>
            ))}
          </View>
        </>
      )}
      {!!view.caption && (
        <Text style={[s.status, { color: tokens.color.primary, paddingRight: "22%" }]} accessibilityLiveRegion="polite" testID="tommy-says">
          {view.mood === "excited" && !view.caption.startsWith("💬") ? "🎉 " : ""}
          {view.caption}
        </Text>
      )}
      {boxH > 0 && (
        <Image
          source={TOMMY[view.mood]}
          style={{ position: "absolute", right: tokens.space.sm, bottom: 0, height: boxH * 0.42, width: boxH * 0.42 * (504 / 540), zIndex: 2 }}
          contentFit="contain"
          autoplay
          accessibilityIgnoresInvertColors
          testID={`tommy-${view.mood}`}
        />
      )}
    </View>
  );
}

// A course opened from the Courses tab, in the standard look: the picture pressed in the rows flies
// up and becomes the big one here, and flies back on Back. Beside it: what is inside the course,
// which class takes it, and Start.
import type { ReactNode } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from "react-native";
import { exerciseSubtitleKey, sectionExercises, type ClassItem, type CmsSection, type CourseSummary } from "@lango/core";
import { useI18n } from "@lango/ui";
import { FocusPressable } from "../FocusPressable.tsx";
import { LILAC, LILAC_DEEP, panel } from "../tabs/parts.tsx";
import type { Box } from "./CourseRows.tsx";
import { C, Dock, PillButton, STAGE_H, STAGE_W, T } from "./kit.tsx";
import { Poster, PosterGlow } from "./Poster.tsx";
import { web } from "./css.ts";

const NO_GROUP = { code: "", ok: true, shown: false, onCode: () => {}, onToggle: () => {} };
const PICTURE = { x: 100, y: 112, width: 960, height: 540 };

export function CourseDetail({
  course,
  meta,
  from,
  open,
  sections = null,
  choices = [],
  classId = "",
  onClass = () => {},
  group = NO_GROUP,
  steps,
  mode,
  startLabel,
  opening,
  canStart,
  onStart,
  onRestart,
  onBack,
}: {
  course: CourseSummary;
  meta: string;
  // Where the picture comes from, in the window; null: it grows in place.
  from: Box | null;
  // 0 in the rows, 1 here.
  open: Animated.Value;
  sections?: CmsSection[] | null;
  choices?: ClassItem[];
  classId?: string;
  onClass?: (id: string) => void;
  // An autoclass lesson's group code, behind "Advanced".
  group?: { code: string; ok: boolean; shown: boolean; onCode: (code: string) => void; onToggle: () => void };
  // How to play, in place of the class and the group (the family host has neither).
  steps?: string[];
  // The choice above the steps: together or alone (PlayMode.tsx).
  mode?: ReactNode;
  startLabel?: string;
  opening: boolean;
  canStart: boolean;
  onStart: () => void;
  // Start goes on from where the family left it; this plays it from its beginning.
  onRestart?: () => void;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const { width, height } = useWindowDimensions();
  const isLesson = !!course.lessonId;
  // The window's place, on the 1920 x 1080 stage (src/stage/kit.tsx Stage).
  const zoom = Math.min(width / STAGE_W, height / STAGE_H);
  const box = from
    ? { x: (from.x - (width - STAGE_W * zoom) / 2) / zoom, y: (from.y - (height - STAGE_H * zoom) / 2) / zoom, width: from.width / zoom, height: from.height / zoom }
    : { x: PICTURE.x + 60, y: PICTURE.y + 50, width: PICTURE.width - 120, height: PICTURE.height - 68 };
  const run = (a: number, b: number) => open.interpolate({ inputRange: [0, 1], outputRange: [a, b] });
  const fly = {
    opacity: from ? 1 : run(0, 1),
    transform: [
      { translateX: run(box.x + box.width / 2 - (PICTURE.x + PICTURE.width / 2), 0) },
      { translateY: run(box.y + box.height / 2 - (PICTURE.y + PICTURE.height / 2), 0) },
      { scale: run(box.width / PICTURE.width, 1) },
    ],
  };
  const shown = open.interpolate({ inputRange: [0.35, 1], outputRange: [0, 1], extrapolate: "clamp" });
  const exerciseLabel = (exercise: Parameters<typeof exerciseSubtitleKey>[0]) => {
    const sub = exerciseSubtitleKey(exercise);
    return sub.text || (sub.key ? t(sub.key) : "");
  };
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* The picture's own colours, all round it, under the Courses tab's night. */}
      <Animated.View style={[s.glow, { opacity: open }]} pointerEvents="none">
        <PosterGlow course={course} style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, s.night]} />
      </Animated.View>

      <Animated.View style={[s.panel, isLesson ? s.short : s.tall, SHADOW, { opacity: shown, transform: [{ translateX: run(140, 0) }] }]}>
        {!isLesson && (
          <>
            <T size={30} color={C.title} accessibilityRole="header">
              {t("library.preview")}
            </T>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 10, paddingBottom: 4 }} showsVerticalScrollIndicator={false}>
              {!sections && (
                <T w={700} size={22} color={C.ink}>
                  {t("section.loading")}
                </T>
              )}
              {sections && !sections.length && (
                <T w={700} size={22} color={C.ink}>
                  {t("section.none")}
                </T>
              )}
              {sections?.map((section, index) => (
                <View key={section.id} style={s.unit}>
                  <View style={s.number}>
                    <T size={24} color="#FFFFFF">
                      {index + 1}
                    </T>
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <T size={26} color={C.title} lines={1}>
                      {section.title || ""}
                    </T>
                    <T w={700} size={20} color={C.ink} lines={2} style={{ lineHeight: 28 }}>
                      {sectionExercises(section)
                        .map((exercise) => exercise.title || exerciseLabel(exercise))
                        .filter(Boolean)
                        .join("、")}
                    </T>
                  </View>
                </View>
              ))}
            </ScrollView>
          </>
        )}
        {steps ? (
          <HowTo steps={steps} mode={mode} />
        ) : (
          <>
            <T size={30} color={C.title} accessibilityRole="header">
              {t("library.pickClass")}
            </T>
            <ScrollView style={{ flexGrow: 0, maxHeight: isLesson ? 274 : 178 }} contentContainerStyle={s.classes} showsVerticalScrollIndicator={false}>
              {!choices.length && (
                <T w={700} size={22} color={C.ink} style={{ lineHeight: 32 }}>
                  {t("library.noClass")}
                </T>
              )}
              {choices.map((item) => {
                const on = String(item.id) === classId;
                return (
                  <Pressable
                    key={String(item.id)}
                    onPress={() => onClass(String(item.id))}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={item.name}
                    testID={`pick-class-${item.id}`}
                    style={({ pressed, focused, hovered }: any) => [s.classRow, hovered && { backgroundColor: LILAC_DEEP }, on && { backgroundColor: C.primaryDeep }, (pressed || focused) && { borderColor: "#2D73B5" }]}
                  >
                    <T size={28} color={on ? "#FFFFFF" : C.title} lines={1}>
                      {item.name}
                    </T>
                  </Pressable>
                );
              })}
            </ScrollView>
            {isLesson && <View style={{ flex: 1 }} />}
            {/* The group code is rarely needed: rooms on the same lesson today join on their own. */}
            {isLesson && (
              <View style={{ gap: 8 }}>
                <FocusPressable onPress={group.onToggle} accessibilityRole="button" accessibilityState={{ expanded: group.shown }} testID="library-advanced" style={{ alignSelf: "flex-start", paddingVertical: 8 }}>
                  <T w={800} size={21} color={C.primaryDeep}>
                    {`${group.shown ? "▾" : "▸"} ${t("library.advanced")}`}
                  </T>
                </FocusPressable>
                {group.shown && (
                  <>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 18 }}>
                      <T w={800} size={22} color={C.title}>
                        {t("host.autoclassGroupCode")}
                      </T>
                      <TextInput
                        value={group.code}
                        onChangeText={group.onCode}
                        placeholder="1234"
                        autoCapitalize="none"
                        autoCorrect={false}
                        maxLength={4}
                        accessibilityLabel={t("host.autoclassGroupCode")}
                        testID="library-group"
                        style={[s.input, !group.ok && { borderColor: "#B92D4F" }]}
                      />
                    </View>
                    <T w={700} size={19} color={group.ok ? C.ink : "#B92D4F"} style={{ lineHeight: 27 }}>
                      {t("host.autoclassGroupHint")}
                    </T>
                  </>
                )}
              </View>
            )}
          </>
        )}
        <PillButton label={opening ? t("class.creating") : startLabel || t("class.start")} onPress={onStart} disabled={!canStart || opening} tone="orange" height={88} size={34} next preferred testID="library-start" />
        {onRestart && <PillButton label={t("play.fromStart")} onPress={onRestart} disabled={opening} tone="ghost" height={60} size={25} testID="play-restart" />}
      </Animated.View>

      <Animated.View style={[s.words, { opacity: shown, transform: [{ translateY: run(60, 0) }] }]} pointerEvents="none">
        <T size={50} color="#FFFFFF" lines={2} style={{ lineHeight: 64 }} accessibilityRole="header">
          {course.name || t("common.course")}
        </T>
        <T w={800} size={24} color="rgba(255,255,255,0.86)" lines={1}>
          {meta}
        </T>
        {!!course.description && (
          <T w={700} size={22} color="rgba(255,255,255,0.86)" lines={1} style={{ lineHeight: 32 }}>
            {course.description}
          </T>
        )}
      </Animated.View>

      <Animated.View style={[s.picture, SHADOW, fly]} pointerEvents="none">
        <Poster course={course} height={PICTURE.height} style={{ borderRadius: 32 }} />
      </Animated.View>

      <Dock>
        <PillButton label={t("common.back")} onPress={onBack} tone="ghost" back testID="library-back" />
      </Dock>
    </View>
  );
}

// The steps of "How to play", numbered.
export function HowTo({ steps, mode }: { steps: string[]; mode?: ReactNode }) {
  const { t } = useI18n();
  return (
    <>
      <T size={34} color={C.title} style={{ lineHeight: 46 }} accessibilityRole="header">
        {t("play.howTitle")}
      </T>
      {mode}
      <View style={{ flex: 1, gap: 14 }}>
        {steps.map((step, index) => (
          <View key={step} style={[s.unit, { flexGrow: 1, alignItems: "center" }]}>
            <View style={s.number}>
              <T size={24} color="#FFFFFF">
                {index + 1}
              </T>
            </View>
            <T w={800} size={25} color={C.title} style={{ flex: 1, lineHeight: 35 }}>
              {step}
            </T>
          </View>
        ))}
      </View>
    </>
  );
}

const SHADOW = web({ boxShadow: "0 30px 70px rgba(0,0,0,0.45)" });

const s = StyleSheet.create({
  // Past the stage on every side, for windows that are not 16:9.
  glow: { position: "absolute", top: -700, right: -700, bottom: -700, left: -700 },
  night: { backgroundColor: "rgba(52,30,128,0.5)" },
  picture: { position: "absolute", left: PICTURE.x, top: PICTURE.y, width: PICTURE.width, height: PICTURE.height, borderRadius: 32 },
  words: { position: "absolute", left: 104, top: PICTURE.y + PICTURE.height + 28, width: PICTURE.width - 8, gap: 6 },
  panel: { ...panel, position: "absolute", left: 1108, top: PICTURE.y, width: 712, padding: 36, gap: 18 },
  tall: { height: 904 },
  // A lesson has no units to list: level with the picture, and taller with "Advanced" open.
  short: { minHeight: PICTURE.height },
  unit: { flexDirection: "row", gap: 18, paddingVertical: 14, paddingHorizontal: 18, borderRadius: 24, backgroundColor: LILAC },
  number: { width: 48, height: 48, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: C.primaryDeep },
  classes: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  classRow: { width: 313, height: 82, paddingHorizontal: 24, borderRadius: 24, borderWidth: 4, borderColor: "transparent", backgroundColor: LILAC, justifyContent: "center" },
  input: { height: 58, width: 170, borderRadius: 18, borderWidth: 2, borderColor: C.line, backgroundColor: "#FFFFFF", paddingHorizontal: 18, fontSize: 26, color: C.title },
});

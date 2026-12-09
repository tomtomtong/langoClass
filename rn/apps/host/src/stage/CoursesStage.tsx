// Pick the course, in the old host's look (public/host.html #screen-course): the classroom,
// "Step 2 · Pick your course", and big cards with a picture, the name and an orange Select button.
import { ScrollView, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { courseKey, type CourseSummary } from "@lango/core";
import { useI18n } from "@lango/ui";
import { C, Decor, Dock, PillButton, Stage, StepTitle, T, Toast, TopChip, UtilityBar } from "./kit.tsx";
import { Enter } from "./Impact.tsx";

export function CoursesStage({
  className,
  roomCode,
  courses,
  error,
  activeId,
  online,
  onPick,
  onRetry,
  onBack,
}: {
  className: string;
  roomCode: string;
  courses: CourseSummary[] | null;
  error: string;
  activeId?: number | string;
  online?: { joined: number; total: number };
  onPick: (course: CourseSummary) => void;
  onRetry: () => void;
  onBack: () => void;
}) {
  const { t } = useI18n();
  return (
    <Stage background="classroomBlur" onBack={onBack}>
      <Decor />
      <TopChip label={t("course.classPrefix")} value={className} />
      <StepTitle step={t("course.step")} title={t("course.title")} />
      <ScrollView style={s.scroll} contentContainerStyle={s.grid}>
        {!courses && !error && <T size={28}>{t("course.loading")}</T>}
        {courses?.map((course, index) => {
          const key = courseKey(course);
          const active = activeId != null && String(activeId) === key;
          return (
            <Enter key={key} style={[s.card, active && s.cardActive]} from={{ y: 16, scale: 0.94 }} delay={120 + index * 70} duration={450}>
              {active && (
                <View style={s.badge}>
                  <T size={20} color="#FFFFFF">
                    {t("course.lastUsed")}
                  </T>
                </View>
              )}
              <View style={s.inner}>
                <LinearGradient colors={course.lessonId ? ["#34D3C5", "#0EA5E9"] : ["#D184FF", "#FF91C7"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.thumb}>
                  <Svg width={64} height={64} viewBox="0 0 64 64" fill="none">
                    <Path stroke="#fff" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" d="M32 14C26 10 16 9 8 11v35c8-2 18-1 24 3 6-4 16-5 24-3V11c-8-2-18-1-24 3z" />
                    <Path stroke="#fff" strokeWidth={3.5} strokeLinecap="round" d="M32 14v35" />
                  </Svg>
                </LinearGradient>
                <View style={s.body}>
                  <T size={28} color={C.inkStrong} lines={2} style={s.center}>
                    {course.name || t("common.course")}
                  </T>
                  <T w={800} size={20} color={C.inkStrong} lines={2} style={s.center}>
                    {course.lessonId ? `${t("host.autoclass")} · ${t("library.scenes", { n: course.sceneCount || 0 })}` : course.description || t("course.chooseHint")}
                  </T>
                </View>
                <PillButton label={t("class.select")} tone="orange" onPress={() => onPick(course)} testID={`course-${key}`} />
              </View>
            </Enter>
          );
        })}
      </ScrollView>
      {!!error && (
        <>
          <Toast text={error} tone="wrong" />
          <View style={s.retry}>
            <PillButton label={t("host.retry")} onPress={onRetry} tone="ghost" width={260} />
          </View>
        </>
      )}
      {/* The old course step shows the class only, with Settings and Sound named. */}
      <UtilityBar className={className} />
      <Dock>
        <PillButton label={t("common.dashboard")} onPress={onBack} tone="ghost" back testID="back" />
      </Dock>
    </Stage>
  );
}

const s = StyleSheet.create({
  // public/style.css .course-grid: three 500px cards across x 30 to 1861, spread to the edges.
  scroll: { position: "absolute", top: 394, left: 30, right: 59, bottom: 130 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 45, paddingBottom: 40 },
  card: {
    width: 500,
    height: 500,
    padding: 8,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: C.line,
    backgroundColor: "#FFFFFF",
    shadowColor: "#344356",
    shadowOpacity: 0.14,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  cardActive: { borderColor: C.primary, shadowColor: C.primary, shadowOpacity: 0.25 },
  badge: { position: "absolute", top: -12, right: 18, zIndex: 2, backgroundColor: "#FF7EB6", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 4 },
  inner: { flex: 1, backgroundColor: C.surface, borderRadius: 22, paddingBottom: 12, gap: 14 },
  thumb: { height: 220, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  body: { flex: 1, paddingHorizontal: 18, gap: 6, justifyContent: "flex-start", paddingTop: 4 },
  center: { textAlign: "center" },
  retry: { position: "absolute", top: 200, left: 830 },
});

// Pick the course for the class that is in the room, in the standard look: the Courses tab's night
// sky and rows of covers (src/stage/CourseRows.tsx). The course this class used last is the big one
// up top, so carrying on is one press; the bar on a cover is how far this class got in it.
import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { courseKey, type CourseProgress, type CourseSummary } from "@lango/core";
import { useI18n } from "@lango/ui";
import { CourseRows, type CourseRow, type CourseShare } from "./CourseRows.tsx";
import { BACKGROUNDS, C, PillButton, RoomBar, Stage, T, Toast } from "./kit.tsx";
import { Enter } from "./Impact.tsx";
import { SHOW } from "./show.tsx";

export function CoursesStage({
  className,
  courses,
  progress,
  error,
  activeKey,
  recentKeys,
  onPick,
  onRetry,
  onBack,
}: {
  className: string;
  courses: CourseSummary[] | null;
  progress: CourseProgress[];
  error: string;
  // The course chosen in this room already, and the ones this teacher used lately (courseKey()s).
  activeKey: string;
  recentKeys: string[];
  onPick: (course: CourseSummary) => void;
  onRetry: () => void;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const list = courses || [];
  const byKey = new Map(list.map((course) => [courseKey(course), course] as const));
  const progressOf = (course: CourseSummary) => (course.lessonId ? undefined : progress.find((item) => Number(item.courseId) === Number(course.id)));
  const shareOf = (course: CourseSummary): CourseShare | null => {
    const far = progressOf(course);
    if (!far || !far.completedCount || !far.totalExercises) return null;
    return { share: Math.min(1, far.completedCount / far.totalExercises), line: t("progress.done", { done: far.completedCount, total: far.totalExercises }) };
  };
  const recent = recentKeys.map((key) => byKey.get(key)).filter((course): course is CourseSummary => !!course);
  // What this class did last, whoever taught it.
  const latest = list.filter((course) => progressOf(course)?.updatedAt).sort((a, b) => (progressOf(a)!.updatedAt! < progressOf(b)!.updatedAt! ? 1 : -1))[0];
  const used = byKey.get(activeKey) || latest || recent[0];
  const hero = used || list[0] || null;
  // The big one is not repeated as the only card of "recently used".
  const others = recent.filter((course) => course !== hero);
  const rows: CourseRow[] = [
    { key: "recent", title: t("library.recent"), courses: others },
    { key: "mine", title: t("library.myCourses"), courses: list.filter((course) => !course.lessonId) },
    { key: "autoclass", title: t("host.autoclass"), courses: list.filter((course) => !!course.lessonId) },
  ].filter((row) => row.courses.length);
  // A course can be in two rows; its first card has the plain id.
  const firstRow = new Map<string, string>();
  for (const row of rows) for (const course of row.courses) if (!firstRow.has(courseKey(course))) firstRow.set(courseKey(course), row.key);
  const countLine = (course: CourseSummary) =>
    course.lessonId ? t("library.scenes", { n: course.sceneCount || 0 }) : `${t("library.sections", { n: course.sectionCount })} · ${t("library.exercises", { n: course.exerciseCount })}`;

  return (
    <Stage backdrop={<Night />} onBack={onBack}>
      {!!hero && (
        <CourseRows
          hero={hero}
          heroLabel={used ? t("home.continue") : ""}
          rows={rows}
          countLine={countLine}
          shareOf={shareOf}
          onOpen={onPick}
          action={{ label: t("common.start"), testID: "course-hero" }}
          top={SHOW.top - 8}
          bottom={48}
          tabBar={false}
          cardId={(row, key) => (firstRow.get(key) === row ? `course-${key}` : `course-${row}-${key}`)}
        />
      )}
      <Enter style={s.head} from={{ y: -14 }} duration={480} ease="expo" pointerEvents="none">
        <T size={54} color="#FFFFFF" lines={1} style={{ letterSpacing: -0.8, lineHeight: 72 }} accessibilityRole="header">
          {t("course.title")}
        </T>
        <T size={36} color={C.yellow} lines={1}>
          {className}
        </T>
      </Enter>
      {!hero && !error && (
        <View style={s.message}>
          <T size={36} color="#FFFFFF" accessibilityLiveRegion="polite">
            {t(courses ? "library.none" : "course.loading")}
          </T>
        </View>
      )}
      {!!error && (
        <View style={s.error}>
          <Toast text={error} tone="wrong" />
          <View style={{ marginTop: 220 }}>
            <PillButton label={t("host.retry")} onPress={onRetry} tone="ghost" width={260} height={76} size={30} testID="retry" />
          </View>
        </View>
      )}
      <View style={s.foot} pointerEvents="box-none">
        <PillButton label={t("common.waitingRoom")} onPress={onBack} tone="ghost" height={76} size={30} back testID="back" />
      </View>
      <RoomBar />
    </Stage>
  );
}

// The same night as the Courses tab (src/tabs/travel.tsx World).
function Night() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image source={BACKGROUNDS.sky} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
      <LinearGradient colors={["#0B1030", "#171A44", "#35205F"]} style={[StyleSheet.absoluteFill, { opacity: 0.95 }]} />
    </View>
  );
}

const s = StyleSheet.create({
  head: { position: "absolute", left: SHOW.left, top: 24, height: 80, width: 1240, flexDirection: "row", alignItems: "center", gap: 28 },
  message: { position: "absolute", top: 440, left: 0, right: 0, alignItems: "center" },
  error: { position: "absolute", top: 200, left: 0, right: 0, alignItems: "center" },
  foot: { position: "absolute", left: SHOW.left, top: SHOW.foot + 8 },
});

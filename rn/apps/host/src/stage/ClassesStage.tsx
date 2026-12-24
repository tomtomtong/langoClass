// The Classes tab in the standard look: the teacher's classes in a list on the left and the chosen
// class on the right: how far it got, its last lesson and its students as seats, with the "Start
// class" button that opens the room.
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { absentFrom, lessonsFrom, overallProgress, studentName, type ClassItem } from "@lango/core";
import { useI18n } from "@lango/ui";
import { C, PillButton, T, Toast, UtilityBar } from "./kit.tsx";
import { Enter } from "./Impact.tsx";
import { Ring, Seat } from "./charts.tsx";
import { web } from "./css.ts";
import { Slide, TabStage } from "../tabs/travel.tsx";
import { LEFT, LILAC, LILAC_DEEP, PANEL_SHADOW, PageHead, RIGHT, TALL, TOP, panel } from "../tabs/parts.tsx";
import type { ClassData } from "../tabs/data.ts";

export function ClassesStage({
  classes,
  selected,
  data,
  opening,
  error,
  studentCount,
  onPick,
  onStart,
  onRetry,
  children,
}: {
  classes: ClassItem[] | null;
  // The class shown on the right, and its courses and scores once they are in.
  selected: ClassItem | null;
  data: ClassData | null;
  opening: string;
  error: string;
  studentCount: (item: ClassItem) => number | null;
  onPick: (item: ClassItem) => void;
  onStart: (item: ClassItem) => void;
  onRetry: () => void;
  // The tab bar.
  children?: ReactNode;
}) {
  const { t, locale } = useI18n();
  const count = (item: ClassItem) => {
    const n = studentCount(item);
    return n == null ? String(item.level || "") : n === 1 ? t("class.studentCountOne") : t("class.studentCount", { n });
  };
  const selectedId = selected ? String(selected.id) : "";
  const roster = selected?.studentList || [];
  const overall = overallProgress(data?.courses || []);
  const lesson = data ? lessonsFrom(data.scores)[0] : undefined;
  const absent = absentFrom(roster, lesson, data?.scores || []);
  const lessonDay = lesson && !Number.isNaN(Date.parse(lesson.at)) ? new Date(lesson.at).toLocaleDateString(locale, { month: "short", day: "numeric" }) : "";
  return (
    <TabStage tab="classes">
      <PageHead title={t("home.myClasses")} facts={classes?.length ? [{ value: classes.length, label: t("tabs.classes") }, { value: classes.reduce((sum, item) => sum + (studentCount(item) || 0), 0), label: t("class.students") }] : []} />

      <Slide style={[s.list, PANEL_SHADOW]}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 12, padding: 24 }} showsVerticalScrollIndicator={false}>
          {!classes && !error && (
            <T w={700} size={24} color={C.ink}>
              {t("class.loading")}
            </T>
          )}
          {classes && !classes.length && (
            <T w={700} size={24} color={C.ink} style={{ lineHeight: 34 }}>
              {t("class.none")}
            </T>
          )}
          {classes?.map((item) => {
            const id = String(item.id);
            const on = id === selectedId;
            return (
              <Pressable
                key={id}
                onPress={() => onPick(item)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={item.name}
                testID={`class-${id}`}
                style={({ pressed, focused, hovered }: any) => [s.row, EASE, hovered && s.rowHover, on && s.rowOn, (pressed || focused) && s.rowFocus]}
              >
                <T size={36} color={on ? "#FFFFFF" : C.title} lines={1} style={{ flex: 1, lineHeight: 46 }}>
                  {item.name}
                </T>
                <T w={800} size={21} color={on ? "#FFFFFF" : C.ink}>
                  {count(item)}
                </T>
              </Pressable>
            );
          })}
        </ScrollView>
      </Slide>

      <Slide depth={1} style={[s.detail, PANEL_SHADOW]}>
        {selected ? (
          <Enter key={selectedId} from={{ x: 36 }} duration={420} ease="expo" style={{ flex: 1 }}>
            <View style={s.head}>
              <Ring percent={overall.percent} size={156} band={17} number={44} label={t("progress.overall")} />
              <View style={{ flex: 1, gap: 2 }}>
                <T size={72} color={C.title} lines={1} style={{ lineHeight: 86, letterSpacing: -1.4 }}>
                  {selected.name}
                </T>
                <T w={800} size={23} color={C.inkStrong} lines={1}>
                  {lesson ? `${t("progress.lastLesson")} ${lessonDay} · ${t("progress.came", { n: roster.length - absent.size, total: roster.length })}` : count(selected)}
                </T>
              </View>
              <PillButton label={opening === selectedId ? t("class.creating") : t("class.start")} onPress={() => onStart(selected)} disabled={!!opening} tone="orange" height={88} size={34} width={340} next preferred testID="class-start" />
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={s.students} showsVerticalScrollIndicator={false}>
              {roster.length ? (
                roster.map((student, index) => <Seat key={index} name={studentName(student)} absent={absent.has(index)} size={76} named />)
              ) : (
                <T w={700} size={24} color={C.ink}>
                  {t("class.noStudents")}
                </T>
              )}
            </ScrollView>
            {absent.size > 0 && (
              <View style={s.key}>
                <View style={s.keySeat} />
                <T w={800} size={20} color={C.inkStrong}>
                  {t("progress.absentKey")}
                </T>
              </View>
            )}
          </Enter>
        ) : null}
      </Slide>

      {!!error && (
        <View style={s.error}>
          <Toast text={error} tone="wrong" />
          <View style={{ position: "absolute", top: 200, left: 0, right: 0, alignItems: "center" }}>
            <PillButton label={t("host.retry")} onPress={onRetry} tone="ghost" width={260} />
          </View>
        </View>
      )}
      <UtilityBar onSettings still />
      {children}
    </TabStage>
  );
}

const EASE = web({ transition: "background-color 160ms" });
const LIST = 500;

const s = StyleSheet.create({
  list: { ...panel, position: "absolute", left: LEFT, top: TOP, width: LIST, height: TALL, overflow: "hidden" },
  detail: { ...panel, position: "absolute", left: LEFT + LIST + 28, top: TOP, width: RIGHT - LEFT - LIST - 28, height: TALL, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 20, paddingHorizontal: 26, borderRadius: 26, borderWidth: 4, borderColor: "transparent", backgroundColor: LILAC },
  rowHover: { backgroundColor: LILAC_DEEP },
  rowOn: { backgroundColor: C.primaryDeep },
  rowFocus: { borderColor: "#2D73B5" },
  head: { flexDirection: "row", alignItems: "center", gap: 32, paddingHorizontal: 40, paddingVertical: 30, backgroundColor: LILAC },
  students: { flexDirection: "row", flexWrap: "wrap", rowGap: 18, columnGap: 12, paddingHorizontal: 32, paddingVertical: 26 },
  key: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 44, paddingTop: 14, paddingBottom: 26 },
  keySeat: { width: 26, height: 26, borderRadius: 9, borderWidth: 3, borderColor: "#A99BB6", borderStyle: "dashed" },
  error: { position: "absolute", top: 300, left: 0, right: 0 },
});

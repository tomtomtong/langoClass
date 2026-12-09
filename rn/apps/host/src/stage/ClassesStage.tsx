// The Classes tab in the standard look: the teacher's classes in a list on the left and the chosen
// class on the right, with its students and the "Start class" button that opens the room. It
// matches the Home tab's two panels, so nothing floats in an empty sky and nothing pops up.
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import type { ClassItem } from "@lango/core";
import { useI18n } from "@lango/ui";
import { C, Decor, PillButton, Stage, StepTitle, T, Toast, TopChip, UtilityBar } from "./kit.tsx";
import { Enter } from "./Impact.tsx";
import { web } from "./css.ts";

export function ClassesStage({
  teacher,
  classes,
  selected,
  students,
  opening,
  error,
  activeId,
  studentCount,
  onPick,
  onStart,
  onRetry,
  children,
}: {
  teacher: string;
  classes: ClassItem[] | null;
  // The class shown on the right, and its students' names.
  selected: ClassItem | null;
  students: string[];
  opening: string;
  error: string;
  // The class the teacher last opened, marked in the list.
  activeId?: string;
  studentCount: (item: ClassItem) => number | null;
  onPick: (item: ClassItem) => void;
  onStart: (item: ClassItem) => void;
  onRetry: () => void;
  // The tab bar.
  children?: ReactNode;
}) {
  const { t } = useI18n();
  const count = (item: ClassItem) => {
    const n = studentCount(item);
    return n == null ? String(item.level || "") : n === 1 ? t("class.studentCountOne") : t("class.studentCount", { n });
  };
  const selectedId = selected ? String(selected.id) : "";
  return (
    <Stage background="sky">
      <Decor />
      <TopChip label={t("class.loggedInPrefix")} value={teacher} />
      <StepTitle step={t("tabs.classes")} title={t("home.myClasses")} />

      <Enter style={[s.panel, s.list, PANEL_SHADOW]} from={{ y: 22 }} duration={550} ease="expo">
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 12, paddingVertical: 4 }}>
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
                style={({ pressed, focused }: any) => [s.row, on && s.rowOn, (pressed || focused) && s.rowFocus]}
              >
                <View style={{ flex: 1 }}>
                  <T size={30} color={on ? "#FFFFFF" : C.ink} lines={1}>
                    {item.name}
                  </T>
                  <T w={800} size={20} color={on ? "rgba(255,255,255,0.9)" : C.inkStrong}>
                    {count(item)}
                  </T>
                </View>
                {activeId === id && (
                  <View style={[s.lastBadge, on && { backgroundColor: "rgba(255,255,255,0.22)" }]}>
                    <T w={800} size={16} color={on ? "#FFFFFF" : C.primary}>
                      {t("home.continue")}
                    </T>
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </Enter>

      <Enter style={[s.panel, s.detail, PANEL_SHADOW]} from={{ y: 22 }} delay={120} duration={550} ease="expo">
        {selected ? (
          <>
            <T size={60} color={C.title} lines={1} style={{ lineHeight: 68 }}>
              {selected.name}
            </T>
            <T w={800} size={26} color={C.teal}>
              {t("class.students")} · {students.length}
            </T>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={s.students}>
              {students.length ? (
                students.map((name, index) => (
                  <View key={index} style={s.student}>
                    <T w={800} size={22} color={C.ink} lines={1}>
                      {name}
                    </T>
                  </View>
                ))
              ) : (
                <T w={700} size={24} color={C.ink}>
                  {t("class.noStudents")}
                </T>
              )}
            </ScrollView>
            <PillButton
              label={opening === selectedId ? t("class.creating") : t("class.start")}
              onPress={() => onStart(selected)}
              disabled={!!opening}
              tone="orange"
              height={80}
              size={32}
              next
              preferred
              testID="class-start"
            />
          </>
        ) : null}
      </Enter>

      {!!error && (
        <View style={s.error}>
          <Toast text={error} tone="wrong" />
          <View style={{ position: "absolute", top: 200, left: 0, right: 0, alignItems: "center" }}>
            <PillButton label={t("host.retry")} onPress={onRetry} tone="ghost" width={260} />
          </View>
        </View>
      )}
      <UtilityBar onSettings />
      {children}
    </Stage>
  );
}

const PANEL_SHADOW = web({ boxShadow: "inset 0 0 0 3px rgba(255,255,255,0.55), 0 18px 40px rgba(0,0,0,0.16)" });

const s = StyleSheet.create({
  // The same panels as the Home tab (app/home.tsx).
  panel: { position: "absolute", top: 360, height: 560, padding: 32, gap: 14, borderRadius: 32, borderWidth: 4, backgroundColor: "rgba(255,255,255,0.94)" },
  list: { left: 200, width: 600, borderColor: "rgba(0,127,120,0.3)" },
  detail: { left: 840, width: 880, padding: 40, borderColor: "rgba(162,89,255,0.35)" },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 16, paddingHorizontal: 22, borderRadius: 22, borderWidth: 2, borderColor: C.teal, backgroundColor: C.tealSoft },
  rowOn: { borderColor: C.primaryDeep, backgroundColor: C.primaryDeep },
  rowFocus: { borderColor: "#2D73B5", borderWidth: 4, transform: [{ scale: 1.02 }] },
  lastBadge: { paddingHorizontal: 14, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(162,89,255,0.12)" },
  students: { flexDirection: "row", flexWrap: "wrap", gap: 12, paddingVertical: 6 },
  student: { maxWidth: 380, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 999, backgroundColor: C.tealSoft, borderWidth: 2, borderColor: "rgba(0,127,120,0.25)" },
  error: { position: "absolute", top: 300, left: 0, right: 0 },
});

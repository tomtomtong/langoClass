// Pick the class, in the old host's look (public/host.html #screen-class): the rainbow sky,
// "Step 1 · Pick your class", and a row of small cards, each with its own Select button.
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { ClassItem } from "@lango/core";
import { useI18n } from "@lango/ui";
import { C, Decor, Dock, PillButton, Stage, StepTitle, T, Toast, TopChip, UtilityBar } from "./kit.tsx";
import { Enter } from "./Impact.tsx";

export function ClassesStage({
  teacher,
  classes,
  opening,
  error,
  activeId,
  studentCount,
  onPick,
  onRetry,
  onBack,
  children,
}: {
  teacher: string;
  classes: ClassItem[] | null;
  opening: string;
  error: string;
  activeId?: string;
  studentCount: (item: ClassItem) => number | null;
  onPick: (item: ClassItem) => void;
  onRetry: () => void;
  // With the tabs (app/classes.tsx) there is no Back; the bar and the class sheet come as children.
  onBack?: () => void;
  children?: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <Stage background="sky">
      <Decor />
      <TopChip label={t("class.loggedInPrefix")} value={teacher} />
      <StepTitle step={t("class.step")} title={t("class.title")} />
      <ScrollView style={s.scroll} contentContainerStyle={s.grid}>
        {!classes && !error && <T size={28} color={C.ink}>{t("class.loading")}</T>}
        {classes && !classes.length && <T size={28} color={C.ink}>{t("class.none")}</T>}
        {classes?.map((item, index) => {
          const n = studentCount(item);
          const id = String(item.id);
          return (
            <Enter key={id} from={{ y: 16, scale: 0.94 }} delay={120 + index * 70} duration={450}>
            <Pressable
              onPress={() => onPick(item)}
              disabled={!!opening}
              accessibilityRole="button"
              accessibilityLabel={`${item.name} ${t("class.select")}`}
              testID={`class-${id}`}
              style={({ pressed, focused }: any) => [s.card, activeId === id && s.cardActive, (pressed || focused) && s.cardPressed, !!opening && opening !== id && { opacity: 0.6 }]}
            >
              <View style={s.inner}>
                <T size={29.6} color={C.ink} lines={1} style={{ lineHeight: 33 }}>
                  {item.name}
                </T>
                <T w={800} size={17.6} color={C.inkStrong} style={{ lineHeight: 25 }}>
                  {opening === id ? t("class.creating") : n == null ? String(item.level || "") : n === 1 ? t("class.studentCountOne") : t("class.studentCount", { n })}
                </T>
                <LinearGradient colors={["#A1268E", "#743C9B"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={s.select}>
                  <T size={17} color="#FFFFFF">
                    {t("class.select")}
                  </T>
                </LinearGradient>
              </View>
            </Pressable>
            </Enter>
          );
        })}
      </ScrollView>
      {!!error && (
        <View style={s.error}>
          <Toast text={error} tone="wrong" />
          <View style={{ position: "absolute", top: 200, left: 0, right: 0, alignItems: "center" }}>
            <PillButton label={t("host.retry")} onPress={onRetry} tone="ghost" width={260} />
          </View>
        </View>
      )}
      <UtilityBar onSettings={!onBack} />
      {onBack && (
        <Dock>
          <PillButton label={t("common.login")} onPress={onBack} tone="ghost" back testID="back" />
        </Dock>
      )}
      {children}
    </Stage>
  );
}

const s = StyleSheet.create({
  scroll: { position: "absolute", top: 374, left: 63, right: 63, height: 561 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 22, paddingVertical: 20, paddingHorizontal: 200 },
  card: {
    width: 285,
    padding: 8,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: C.teal,
    backgroundColor: C.tealSoft,
    shadowColor: "#344356",
    shadowOpacity: 0.14,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  cardActive: { borderColor: C.primary, borderWidth: 3 },
  cardPressed: { transform: [{ translateY: -4 }, { scale: 1.02 }], borderColor: "#2D73B5" },
  inner: { backgroundColor: C.surface, borderRadius: 20, height: 200, paddingTop: 41, paddingHorizontal: 18, alignItems: "center", gap: 6 },
  select: { alignSelf: "stretch", marginTop: 5, height: 47, borderRadius: 19, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "rgba(255,255,255,0.35)" },
  error: { position: "absolute", top: 300, left: 0, right: 0 },
});

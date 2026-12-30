// A writing scene on this screen, for one player: the pad the phones have (@lango/writing), over the drawing that has
// just shown the stroke order. The room counts each character as it does for a phone.
import { useState } from "react";
import { View } from "react-native";
import type { ApplianceRoom } from "@lango/join";
import { useI18n } from "@lango/ui";
import { WritingPractice, writingAvailable } from "@lango/writing";
import { usePhoneRoom, useStageTokens } from "./LessonShell.tsx";

export function SoloWrite({ room, onFinish }: { room: ApplianceRoom; onFinish(): void }) {
  const { locale } = useI18n();
  const { tokens, u } = useStageTokens();
  const phone = usePhoneRoom();
  const [height, setHeight] = useState(0);
  const { run } = room;
  if (!run || run.figure !== "write" || !writingAvailable) return null;
  return (
    <View
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
      style={{ position: "absolute", inset: 0, zIndex: 6, alignItems: "center", justifyContent: "center", padding: phone ? 0 : 1.6 * u, backgroundColor: tokens.color.surface }}
      testID="solo-write"
    >
      {height > 0 && (
        <View style={{ width: "100%", maxWidth: Math.max(720, 84 * u) }}>
          <WritingPractice
            key={`${run.id}@${run.startedAt}`}
            fixed
            tight={!!phone}
            locale={locale}
            initialWord={run.steps.map((step) => step.text).join("")}
            startIndex={Math.min(run.done, run.steps.length - 1)}
            onGraded={({ index }) => room.finish(index)}
            onFinish={onFinish}
            maxCanvas={Math.floor(phone ? height - 2 * tokens.space.sm : height - 3.2 * u - 2 * tokens.space.md)}
          />
        </View>
      )}
    </View>
  );
}

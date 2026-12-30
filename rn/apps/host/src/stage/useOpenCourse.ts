// Opening a course from the rows (CourseRows) and closing it again: its picture flies between its card and
// the course's page (CourseDetail).
import { useCallback, useRef, useState } from "react";
import { Animated, Easing, Platform } from "react-native";
import type { CourseSummary } from "@lango/core";
import type { Box } from "./CourseRows.tsx";
import { prefersReducedMotion } from "./Impact.tsx";
import { web } from "./css.ts";

export function useOpenCourse(onClose: () => void) {
  const [picked, setPicked] = useState<CourseSummary | null>(null);
  // 0 on the rows, 1 on the opened course.
  const open = useRef(new Animated.Value(0)).current;
  const [from, setFrom] = useState<Box | null>(null);
  // The rows are out of the way (kept, so they are where they were on the way back).
  const [away, setAway] = useState(false);
  const glide = (toValue: number, duration: number, then?: () => void) =>
    Animated.timing(open, { toValue, duration: prefersReducedMotion() ? 0 : duration, easing: Easing.bezier(0.22, 1, 0.36, 1), useNativeDriver: false }).start(({ finished }) => finished && then?.());
  const openCourse = (course: CourseSummary, box: Box | null) => {
    setFrom(box);
    setPicked(course);
    open.setValue(0);
    glide(1, 640, () => setAway(true));
  };
  // At once, for a lesson's own link.
  const showCourse = useCallback(
    (course: CourseSummary) => {
      setFrom(null);
      setPicked(course);
      open.setValue(1);
      setAway(true);
    },
    [open]
  );
  const closeCourse = () => {
    onClose();
    setAway(false);
    glide(0, 440, () => setPicked(null));
  };
  return { picked, setPicked, open, from, away, openCourse, showCourse, closeCourse };
}

// Out of reach of the remote and the keyboard too; on the web the rows keep their scroll places.
export const HIDDEN = Platform.OS === "web" ? web({ visibility: "hidden" }) : ({ display: "none" } as const);

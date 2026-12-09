// Starting a class from the tabs (home, classes): open the room, then the waiting room.
import { useCallback, useState } from "react";
import { studentName, type ClassItem } from "@lango/core";
import { useHostSession } from "./HostSession.tsx";
import { nav } from "./stage/Transition.tsx";

export function studentCount(item: ClassItem): number | null {
  if (item.studentCount != null && Number.isFinite(Number(item.studentCount))) return Number(item.studentCount);
  return Array.isArray(item.studentList) ? item.studentList.length : null;
}

export function studentNames(item: ClassItem): string[] {
  return (item.studentList || []).map(studentName).filter(Boolean);
}

// Opens the class's room (ending any other) and goes to its waiting room, or to `to` (an autoclass
// lesson started from the Courses tab).
export function useStartClass() {
  const { openRoom, room, classItem } = useHostSession();
  const [opening, setOpening] = useState("");
  const [error, setError] = useState("");
  const start = useCallback(
    async (item: ClassItem, then?: () => void, to: string = "/waiting") => {
      if (opening) return;
      setError("");
      // The class's room is still open (after a reload): go back to it.
      if (room.roomId && String(classItem?.id) === String(item.id)) {
        then?.();
        nav.replace(to as any);
        return;
      }
      setOpening(String(item.id));
      try {
        await openRoom(item);
        then?.();
        nav.replace(to as any);
      } catch (err: any) {
        setError(String(err?.message || err));
      } finally {
        setOpening("");
      }
    },
    [opening, openRoom, room.roomId, classItem]
  );
  return { start, opening, error, setError };
}

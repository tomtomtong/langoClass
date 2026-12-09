// Lango 3.0 corn (docs/rewards-integration-design.md §5.5; the old page's join-reward.js): when an
// exercise earns this student corn, the room sends "reward_earned" { exerciseId, corn, sessionCorn }
// to them alone. A "+3 corn" card pops up for a few seconds, and the class total (also in the join
// ack as rewardCorn, for a phone that joins again) shows when the class ends. Nothing shows when
// nothing was earned: never a "+0".
import { useEffect, useRef, useState } from "react";
import type { PlayerState, RoomSocket } from "@lango/core";

const SHOW_MS = 5000;

export type RewardRoom = {
  // The card on screen now; key changes for each new one so it pops again.
  pop: { corn: number; key: number } | null;
  // Corn earned this class.
  total: number;
};

export function useReward(session: RoomSocket, state: PlayerState): RewardRoom {
  const [pop, setPop] = useState<RewardRoom["pop"]>(null);
  const [total, setTotal] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onReward = (data: any) => {
      const corn = Number(data?.corn) || 0;
      if (corn <= 0) return;
      setTotal((prev) => Number(data?.sessionCorn) || prev + corn);
      setPop({ corn, key: Date.now() });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setPop(null), SHOW_MS);
    };
    session.on("reward_earned", onReward);
    return () => {
      session.off("reward_earned", onReward);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [session]);

  useEffect(() => {
    if (state.joinAck) setTotal(Number(state.joinAck.rewardCorn) || 0);
  }, [state.joinAck]);

  return { pop, total };
}

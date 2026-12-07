// Corn on the join page (docs/rewards-integration-design.md §5.5): when an exercise earns a student
// Lango 3.0 corn, the room sends "reward_earned" { exerciseId, corn, sessionCorn } to that student
// alone, and a "+3 corn" card pops up for a few seconds. The class-ended screen shows the class
// total. Nothing shows when nothing was earned: never a "+0".
//
// join.js calls:  LangoJoinReward.attach(socket)  when the session socket is made
//                 LangoJoinReward.apply(ack)      after join_session succeeds (ack.rewardCorn)
//                 LangoJoinReward.ended()         when the class ends
(function () {
  "use strict";

  const SHOW_MS = 5000;
  let total = 0;
  let card = null;
  let hideTimer = null;

  function t(key, vars) {
    return window.LangoI18n?.t?.(key, vars) ?? key;
  }

  function attach(socket) {
    socket.on("reward_earned", (data) => {
      const corn = Number(data?.corn) || 0;
      if (corn <= 0) return;
      total = Number(data?.sessionCorn) || total + corn;
      pop(corn);
    });
  }

  function apply(ack) {
    total = Number(ack?.rewardCorn) || 0;
  }

  function pop(corn) {
    if (!card) {
      card = document.createElement("div");
      card.className = "reward-pop";
      card.setAttribute("role", "status");
      card.setAttribute("aria-live", "polite");
      card.innerHTML = '<span class="reward-pop__icon" aria-hidden="true">🌽</span><span class="reward-pop__text"></span>';
      document.body.appendChild(card);
    }
    card.querySelector(".reward-pop__text").textContent = t("join.rewardCorn", { n: corn });
    card.classList.remove("is-shown");
    void card.offsetWidth;
    card.classList.add("is-shown");
    card.hidden = false;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      card.classList.remove("is-shown");
      card.hidden = true;
    }, SHOW_MS);
  }

  // The class total on the class-ended card. The room tells the phones about the last exercise's
  // corn before it says the class ended (worker/room.js close).
  function ended() {
    const host = document.querySelector("#screen-room-ended .join-ended-card");
    if (!host) return;
    let line = host.querySelector(".reward-total");
    if (total <= 0) {
      if (line) line.hidden = true;
      return;
    }
    if (!line) {
      line = document.createElement("p");
      line.className = "reward-total";
      host.insertBefore(line, host.firstChild);
    }
    line.hidden = false;
    line.textContent = `🌽 ${t("join.rewardTotal", { n: total })}`;
  }

  window.LangoJoinReward = { attach, apply, ended };
})();

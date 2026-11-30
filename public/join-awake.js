// Two small things that keep a phone working through a class (the students' join page):
//  1. The screen stays on. A student who sits and listens for a few minutes would otherwise see the
//     phone go dark, lose the connection and miss the next question.
//  2. The microphone is switched on once, with a kind card, after they have joined. The browser's
//     own permission box appears the first time anything records, which is the worst moment (a
//     question is open and the clock is running), and a wrong tap on "Don't allow" blocks the class.
(function () {
  "use strict";

  const MIC_FLAG = "lango_mic_ready";
  const t = (key) => window.LangoI18n?.t?.(key) ?? key;

  // ---- Screen stays on ----
  let lock = null;
  async function keepAwake() {
    if (lock || document.visibilityState !== "visible" || !navigator.wakeLock?.request) return;
    try {
      lock = await navigator.wakeLock.request("screen");
      lock.addEventListener("release", () => {
        lock = null;
      });
    } catch {
      /* not allowed here (battery saver, older browser): the class still works */
    }
  }
  document.addEventListener("visibilitychange", () => void keepAwake());
  // Some browsers only allow it after a tap.
  document.addEventListener("pointerdown", () => void keepAwake(), { passive: true });
  void keepAwake();

  // ---- Microphone, asked for once, kindly ----
  async function micState() {
    try {
      const status = await navigator.permissions?.query({ name: "microphone" });
      if (status?.state) return status.state; // granted, prompt or denied
    } catch {
      /* Safari cannot ask: fall back to what we remember */
    }
    try {
      return localStorage.getItem(MIC_FLAG) === "1" ? "granted" : "prompt";
    } catch {
      return "prompt";
    }
  }

  function removeCard() {
    document.getElementById("join-mic-card")?.remove();
    document.getElementById("join-mic-backdrop")?.remove();
  }

  // The card is a pop-up over the page that teaches the taps, step by step, with a picture of the box
  // the phone is about to show ("Allow"), so nobody meets that box for the first time with the clock running.
  function step(number, text) {
    const row = document.createElement("li");
    const badge = document.createElement("span");
    badge.className = "join-mic-num";
    badge.textContent = String(number);
    const label = document.createElement("span");
    label.textContent = text;
    row.append(badge, label);
    return row;
  }

  function mockDialog() {
    const box = document.createElement("div");
    box.className = "join-mic-mock";
    box.setAttribute("aria-hidden", "true");
    const ask = document.createElement("div");
    ask.className = "join-mic-mock-ask";
    ask.textContent = t("join.micMockAsk");
    const row = document.createElement("div");
    row.className = "join-mic-mock-row";
    const deny = document.createElement("span");
    deny.className = "join-mic-mock-no";
    deny.textContent = t("join.micDeny");
    const allow = document.createElement("span");
    allow.className = "join-mic-mock-yes";
    allow.textContent = t("join.micAllow");
    const finger = document.createElement("span");
    finger.className = "join-mic-finger";
    finger.textContent = "👆";
    allow.append(finger);
    row.append(deny, allow);
    box.append(ask, row);
    return box;
  }

  function showCard(blocked) {
    if (document.getElementById("join-mic-card")) return;
    const backdrop = document.createElement("div");
    backdrop.id = "join-mic-backdrop";
    backdrop.className = "join-mic-backdrop";
    const card = document.createElement("div");
    card.id = "join-mic-card";
    card.className = "join-mic-card";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    const title = document.createElement("h3");
    title.textContent = t("join.micTitle");
    const body = document.createElement("p");
    body.textContent = t(blocked ? "join.micBlocked" : "join.micBody");
    card.append(title, body);
    if (blocked) {
      // Blocked: how to switch it back on, for the two kinds of phone, then try again.
      const how = document.createElement("ul");
      how.className = "join-mic-how";
      for (const key of ["join.micBlockedIos", "join.micBlockedAndroid"]) {
        const li = document.createElement("li");
        li.textContent = t(key);
        how.append(li);
      }
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "join-mic-btn";
      retry.textContent = t("join.micReload");
      retry.addEventListener("click", () => location.reload());
      card.append(how, retry);
    } else {
      const steps = document.createElement("ol");
      steps.className = "join-mic-steps";
      steps.append(step(1, t("join.micStep1")), step(2, t("join.micStep2")), step(3, t("join.micStep3")));
      card.append(steps, mockDialog());
      const button = document.createElement("button");
      button.type = "button";
      button.className = "join-mic-btn";
      button.textContent = `🎤 ${t("join.micButton")}`;
      button.addEventListener("click", async () => {
        button.disabled = true;
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          stream.getTracks().forEach((track) => track.stop());
          try {
            localStorage.setItem(MIC_FLAG, "1");
          } catch {
            /* private mode */
          }
          title.textContent = `✅ ${t("join.micDone")}`;
          body.remove();
          steps.remove();
          card.querySelector(".join-mic-mock")?.remove();
          button.remove();
          setTimeout(removeCard, 1800);
        } catch {
          removeCard();
          showCard(true);
        }
      });
      card.append(button);
    }
    const close = document.createElement("button");
    close.type = "button";
    close.className = "join-mic-close";
    close.setAttribute("aria-label", "Close");
    close.textContent = "×";
    close.addEventListener("click", removeCard);
    card.append(close);
    document.body.append(backdrop, card);
  }

  // Offer it once the student is in the room (the "You: name" badge appears), never before.
  let offered = false;
  const timer = setInterval(async () => {
    const badge = document.getElementById("join-name-badge");
    if (offered || !badge || badge.hidden || !navigator.mediaDevices?.getUserMedia) return;
    offered = true;
    clearInterval(timer);
    const state = await micState();
    if (state === "granted") return;
    showCard(state === "denied");
  }, 1000);
})();

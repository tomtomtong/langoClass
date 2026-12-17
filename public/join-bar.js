// The bar at the bottom of the students' phone: one place to speak. The question or the lesson is in
// the top part of the screen, and this bar, always in the same place, says what the microphone is for now:
//   watching the lesson      "Ask Uncle Tommy"  (the ✋ button of join-tutor.js, which still opens its panel)
//   a multiple-choice question  "Listen first"     (quiet: nothing to say, tap an answer above)
//   an open question          the record controls of the question itself (join-open-answer.js), moved here
//   an open question not open yet or already answered   "Listen first"
// It shows only on those screens, and the page above it keeps clear of it (join-bar.css).
(function () {
  "use strict";

  const WATCH = "screen-room-passive-waiting";
  const MCQ = "screen-player-question";
  const OPEN = "screen-room-openanswer";

  let bar = null;
  let slot = null;
  let hint = null;
  let shown = "";
  // Where the record controls live in the question's own card, so they can go back when the bar is not for them.
  let home = null;

  const t = (key) => window.LangoI18n?.t?.(key) ?? key;

  function build() {
    const app = document.getElementById("app");
    if (!app || bar) return Boolean(bar);
    bar = document.createElement("div");
    bar.id = "join-bar";
    bar.hidden = true;
    slot = document.createElement("div");
    slot.className = "join-bar-slot";
    hint = document.createElement("p");
    hint.className = "join-bar-hint";
    hint.setAttribute("aria-live", "polite");
    bar.append(slot, hint);
    app.append(bar);
    return true;
  }

  function activeId() {
    return document.querySelector("#app .screen.active")?.id || "";
  }

  function clearButtons() {
    slot.querySelectorAll(".join-bar-btn").forEach((button) => button.remove());
  }

  function button(label, { quiet = false, disabled = false, onClick = null } = {}) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = `join-bar-btn${quiet ? " is-quiet" : ""}`;
    el.textContent = label;
    if (disabled) el.setAttribute("aria-disabled", "true");
    if (onClick) el.addEventListener("click", onClick);
    return el;
  }

  // What the bar should show now: a key that changes only when the picture does, so it is not rebuilt for nothing.
  function plan() {
    const id = activeId();
    const record = document.getElementById("room-openanswer-record-area");
    if (id === WATCH) {
      const ask = document.querySelector(".tutor-ask-btn");
      if (!ask || ask.hidden) return { mode: "" };
      return ask.disabled ? { mode: "ask-wait" } : {
        mode: "ask",
        askKey: ask.querySelector(".tutor-ask-label")?.dataset.i18n || "join.askButton",
      };
    }
    if (id === MCQ) return { mode: "listen-mcq" };
    if (id === OPEN) return record && !record.hidden ? { mode: "record" } : { mode: "listen-open" };
    return { mode: "" };
  }

  function sync() {
    if (!build()) return;
    const { mode, askKey } = plan();
    const view = askKey || mode;
    if (view === shown) return;
    shown = view;
    document.body.classList.toggle("has-join-bar", Boolean(mode));
    bar.hidden = !mode;
    clearButtons();
    hint.textContent = "";
    const area = document.getElementById("room-openanswer-record-area");
    if (mode !== "record" && home && area && area.parentElement === slot) home.parent.insertBefore(area, home.next);
    if (mode === "ask" || mode === "ask-wait") {
      const waiting = mode === "ask-wait";
      slot.append(
        button(waiting ? t("join.barWait") : `✋ ${t(askKey)}`, {
          quiet: waiting,
          disabled: waiting,
          onClick: () => {
            if (!waiting) document.querySelector(".tutor-ask-btn")?.click();
          },
        })
      );
      hint.textContent = t(waiting ? "join.barWaitHint" : "join.barAskHint");
    } else if (mode === "listen-mcq" || mode === "listen-open") {
      slot.append(button(`🎤 ${t("join.barListen")}`, { quiet: true, disabled: true }));
      hint.textContent = t(mode === "listen-mcq" ? "join.barListenHint" : "join.barSoon");
    } else if (mode === "record") {
      const record = document.getElementById("room-openanswer-record-area");
      if (record && record.parentElement !== slot) {
        if (!home) home = { parent: record.parentElement, next: record.nextSibling };
        slot.append(record);
      }
    }
  }

  function start() {
    if (!build()) {
      setTimeout(start, 200);
      return;
    }
    const app = document.getElementById("app");
    new MutationObserver(sync).observe(app, { attributes: true, attributeFilter: ["class", "hidden", "disabled"], subtree: true });
    // The ask button of join-tutor.js is made later and changes without the screen changing.
    setInterval(sync, 400);
    window.LangoI18n?.onChange?.(() => {
      shown = "";
      sync();
    });
    sync();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();

// Playing a lesson in step with other places: the page's side of worker/group-sync.js (the rules are
// explained there). autoclass.js makes one of these when the teacher ticks "play in step"; the live
// player asks `gate(step)` before each part of the lesson.
(function (global) {
  "use strict";

  const BEAT_MS = 4000; // how often a place says it is there, and catches up on news it missed
  const CALL_MS = 6000; // a call with no answer after this long has failed
  const ALONE_MS = 15000; // no word from the group for this long: carry on without it

  // `call(data)` sends one group_sync event and resolves with its answer. `onChange(sync)` runs on news.
  function createSync({ call, roomId, onChange = () => {}, now = () => Date.now(), wait = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
    let sync = null;
    let offset = 0; // the group's clock minus this computer's
    let bestTrip = Infinity;
    let heardAt = now();
    let timer = null;
    let stopped = false;
    let wake = [];

    function take(next) {
      if (!next || stopped) return;
      // Answers and news can arrive out of order: never go back to an older step of the same run.
      if (sync && (next.run < sync.run || (next.run === sync.run && next.step < sync.step))) return;
      sync = next;
      onChange(sync);
      const list = wake;
      wake = [];
      list.forEach((fn) => fn());
    }

    async function ask(data) {
      const sent = now();
      const res = await Promise.race([call(data), wait(CALL_MS).then(() => Promise.reject(new Error("No answer.")))]);
      const back = now();
      heardAt = back;
      // The quickest round trip gives the best reading of the group's clock.
      if (res.serverNow && back - sent <= bestTrip) {
        bestTrip = back - sent;
        offset = res.serverNow - (sent + back) / 2;
      }
      take(res.sync);
      return res;
    }

    const beat = () => ask({ op: "state" }).catch(async (err) => {
      if (err?.code === "gone" && !stopped) await ask({ op: "join" }).catch(() => {});
    });

    async function join() {
      await ask({ op: "join" });
      for (let i = 0; i < 3; i += 1) await beat(); // a few readings of the clock before it matters
      if (!timer && !stopped) timer = setInterval(beat, BEAT_MS);
    }

    const news = (ms) => Promise.race([new Promise((resolve) => wake.push(resolve)), wait(ms)]);
    const untilGo = () => (sync ? sync.goAt - (now() + offset) : 0);

    // Resolves when `step` may play, with the step to play: a later one if the others have gone on.
    async function gate(step) {
      let target = step;
      heardAt = now();
      while (!stopped) {
        try {
          const res = await ask({ op: "ready", step: target });
          if (Number.isFinite(res.target)) target = res.target;
        } catch {
          if (now() - heardAt > ALONE_MS) return target; // the class is never held up by a lost link
        }
        const until = now() + BEAT_MS;
        while (!stopped && now() < until && !(sync?.status === "running" && sync.step >= target)) await news(until - now());
        if (sync?.status === "running" && sync.step === target) {
          const ms = untilGo();
          if (ms > 0) await wait(ms);
          return target;
        }
        if (now() - heardAt > ALONE_MS) return target;
      }
      return target;
    }

    function stop() {
      stopped = true;
      clearInterval(timer);
      const list = wake;
      wake = [];
      list.forEach((fn) => fn());
    }

    return {
      join,
      gate,
      stop,
      take: (data) => take(data?.sync),
      ready: () => ask({ op: "ready", step: 0 }),
      start: (steps) => ask({ op: "start", steps }),
      pause: (paused) => ask({ op: "pause", paused }),
      // The lesson is over here: the others no longer wait for this place.
      done() {
        if (stopped) return;
        call({ op: "leave" }).catch(() => {});
        stop();
      },
      untilGo,
      get state() { return sync; },
      get leads() { return sync?.leader === roomId; },
    };
  }

  global.LangoAutoclassSync = { createSync };
})(typeof window !== "undefined" ? window : globalThis);

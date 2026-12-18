(async () => {
  const $ = (id) => document.getElementById(id);
  const stageEl = $("live-stage");
  const activity = $("activity");
  const start = $("start");
  const musicButton = $("music");
  const bgm = new Audio();
  bgm.loop = true;
  const lessons = await fetch("/preview-lessons").then((response) => response.json());
  let script;
  let player;
  let cancelActivity;
  let serial = 0;
  let trim = 1;
  let activeMusic = false;

  function button(label, click) {
    const el = document.createElement("button");
    el.type = "button";
    el.textContent = label;
    el.addEventListener("click", click);
    return el;
  }

  function card(label) {
    const heading = document.createElement("p");
    heading.textContent = label;
    activity.replaceChildren(heading);
  }

  function mood(name) {
    const track = script.audio?.bgm?.[name];
    if (!track) {
      bgm.pause();
      return;
    }
    trim = track.trim;
    if (bgm.getAttribute("src") !== track.src) bgm.src = track.src;
    if (musicButton.getAttribute("aria-pressed") === "true") bgm.play().catch(() => {});
  }

  setInterval(() => {
    bgm.volume = player?.audioHold() ? 0.06 * trim : 0.2 * trim;
  }, 100);

  musicButton.addEventListener("click", () => {
    const enabled = musicButton.getAttribute("aria-pressed") !== "true";
    musicButton.setAttribute("aria-pressed", String(enabled));
    if (enabled && player && activeMusic) {
      bgm.play().catch(() => {});
    } else bgm.pause();
  });

  function stop() {
    serial++;
    player?.stop();
    player = null;
    cancelActivity?.();
    cancelActivity = null;
    activeMusic = false;
    bgm.pause();
    stageEl.hidden = true;
    $("bookend").hidden = false;
    start.disabled = false;
    start.textContent = "開始上堂";
  }

  function choose(lesson) {
    stop();
    script = lesson;
    // The lesson's screen style, as the host page sets it (public/autoclass.js): a kit style is a class pair.
    const kit = window.LangoVisualStyles?.kit.includes(script.visualStyle) ? script.visualStyle : "";
    $("stage").className = `projection${kit ? ` theme-${kit} vs-kit` : ""}`;
    [...$("lessons").children].forEach((el) => el.setAttribute("aria-pressed", String(el.value === script.id)));
    $("title").textContent = script.title;
    $("sub").textContent = script.intro.sub;
    card("開始上堂之後，會喺呢度出現學生操作。");
  }

  function wait(seconds, setup) {
    return new Promise((resolve) => {
      const timer = setTimeout(() => finish(), seconds * 1000);
      const finish = (result) => {
        clearTimeout(timer);
        clean?.();
        cancelActivity = null;
        card("望返大屏幕。");
        resolve(result);
      };
      cancelActivity = finish;
      const clean = setup(finish);
    });
  }

  function pick(label, options, seconds, callback) {
    card(label);
    return wait(seconds, (finish) => {
      options.forEach((option, i) => activity.append(button(option, () => finish(callback?.(i)))));
    });
  }

  function ask(cue) {
    card(cue.ask.question);
    return wait(cue.ask.seconds, (finish) => {
      const input = document.createElement("input");
      input.placeholder = "試堂可輸入答案";
      input.setAttribute("aria-label", "試堂答案");
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && input.value.trim()) finish();
      });
      activity.append(input, button("完成", () => finish()));
    });
  }

  function appliance(cue, hostFrame) {
    const machine = cue.appliance;
    card(machine.title);
    return wait(machine.seconds, (finish) => {
      const frame = document.createElement("iframe");
      frame.src = `/figures/${machine.figure}.html?embed=view&student=preview-${serial}`;
      frame.title = "學生操作模型";
      const frameUrl = location.origin;
      let index = 0;
      let painted = 0;
      let ready = false;
      const controls = document.createElement("div");
      let completed = null;
      const advanceHost = () => {
        const step = machine.steps[painted];
        if (step && painted < index) hostFrame?.contentWindow?.postMessage({ cf: "do", step: step.id }, frameUrl);
      };
      const render = () => {
        const next = machine.steps[index];
        if (!next) {
          controls.textContent = "實驗完成";
          return;
        }
        const action = button(next.text, () => {
          action.disabled = true;
          frame.contentWindow.postMessage({ cf: "do", step: next.id }, frameUrl);
        });
        action.disabled = !ready;
        controls.replaceChildren(action);
      };
      const onMessage = (event) => {
        if (event.origin !== frameUrl) return;
        if (event.source === hostFrame?.contentWindow && event.data?.cf === "step" && event.data.step === machine.steps[painted]?.id) {
          painted++;
          advanceHost();
          if (painted === machine.steps.length) completed = setTimeout(finish, 1000);
          return;
        }
        if (event.source !== frame.contentWindow) return;
        if (event.data?.cf === "ready") {
          ready = true;
          render();
        }
        if (event.data?.cf === "step" && event.data.step === machine.steps[index]?.id) {
          index++;
          if (index === painted + 1) advanceHost();
          render();
        }
      };
      window.addEventListener("message", onMessage);
      activity.append(frame, controls);
      render();
      return () => {
        clearTimeout(completed);
        window.removeEventListener("message", onMessage);
      };
    });
  }

  start.addEventListener("click", () => {
    if (player) {
      start.textContent = player.isPlaying() ? "繼續上堂" : "暫停";
      player.togglePause();
      return;
    }
    start.textContent = "暫停";
    $("bookend").hidden = true;
    stageEl.replaceChildren();
    const now = ++serial;
    // ?from=N starts the lesson at scene N (for checking one part without sitting through the rest).
    const from = Number(new URLSearchParams(location.search).get("from") || 0);
    const payload = { script: from ? { ...script, scenes: script.scenes.slice(from) } : script, voices: {} };
    const api = window.LangoAutoclassLive;
    const { cues } = api.buildSyntheticLesson(payload);
    player = api.createLivePlayer({
      stageEl, lessonId: script.id, payload,
      hooks: {
        onMood(name) {
          activeMusic = Boolean(script.audio.bgm[name]);
          mood(name);
        },
        onRunAsk: ask,
        onRunPoll: ({ poll }) => pick(poll.question, poll.options, poll.seconds, (i) => [i]),
        onRunQuiz: ({ exercise }) => {
          const [item] = exercise.items;
          return pick(item.title, item.options.map(({ text }) => text), item.timeLimit);
        },
        onRunAppliance: appliance,
        onQa(open) {
          if (open) card("正式課堂會喺呢度開放「問 Tommy」。");
        },
        onEnded() {
          if (now !== serial) return;
          stop();
          card("今堂完成。可以揀下一堂。");
        },
      },
    });
    player.start(cues).catch((error) => {
      if (now !== serial) return;
      console.error(error);
      stop();
      card("播放器遇到問題，請重新開始試堂。");
    });
  });

  lessons.forEach((lesson, i) => {
    const control = button(`${i + 1}　${lesson.title.split("｜")[0]}`, () => choose(lesson));
    control.value = lesson.id;
    $("lessons").append(control);
  });
  const wanted = new URLSearchParams(location.search).get("lesson");
  choose(lessons.find((l) => l.id === wanted) || lessons[0]);
})().catch((error) => console.error("Machine lab preview", error));

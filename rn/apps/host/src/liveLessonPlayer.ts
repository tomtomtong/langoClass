// The "virtual video" for a lesson played from its script (Autoclass.liveLesson): it walks the
// lesson's beats the way a video plays, with the parts of a video player useAutoclass uses
// (currentTime, playing, play, pause, playToEnd and playingChange), so the questions, polls, results
// pages and Tommy's answers work as they do over a rendered video. What the stage should show is
// `view` (LiveScene draws it); Tommy's lines come from the voice cache, and a line not voiced yet is
// made on demand (POST /api/autoclass/lessons/<id>/voice), as on the web page (autoclass-live.js).
//
// Time only moves when a beat is done: a line cut off by a pause (a student's question, Pause) is
// said again from the start. A `stop` beat holds the time until useAutoclass moves it.
import { useEffect, useMemo, useState } from "react";
import { Image, Platform } from "react-native";
import { Autoclass } from "@lango/core";
import { playClip, playEffect, playUrl, stopSpeech } from "./audio/playSpeech";
import { followSpeechRate } from "./audio/speechRate.ts";

type Listener = (payload: any) => void;
// A breath between two of Tommy's lines (pauses inside a line come with the lesson: payload.chunks),
// both stretched by the lesson's `pace`.
const BEAT_GAP_MS = 1000;
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export class LiveLessonPlayer {
  playing = false;
  // Runs between two scenes; true if the host took the moment (it paused the player). It is asked again when the
  // lesson plays on, so several answers can follow each other.
  onSceneDone: (() => boolean) | null = null;
  view: Autoclass.LiveView | null = null;
  // The music the scene on screen wants (a track, "silent", or null for the usual one) and how Tommy shows
  // ("", "full", "side" or "off"); both come from the scene's own settings.
  bgm: Autoclass.BgmChoice = null;
  tommy = "";
  // What Tommy is saying now, for the subtitles ("" between scenes and while the class answers), and which of
  // the lesson's scenes is on: 1 to `scenes`, 0 during the opening and the ending.
  caption = "";
  // The character saying it in a scene of several ("" is Tommy).
  speaker = "";
  speakerTurn = 0;
  scene = 0;
  scenes = 0;
  private skips: ((sentence: string) => boolean) | null = null; // which sentences are left out: those about answering on the phones
  missed = false; // a solo player got the question just closed wrong: no cheer over the right answer
  private lessonAudio: any = null; // script.audio: the lesson's own sound cues and tracks
  private quietUntil = 0; // the lesson's own "enter" sound has just played: no shared page turn over it
  private time = 0;
  private greetings: string[] = [];
  private classGreeting: string | null = null;
  private beats: Autoclass.LiveBeat[] = [];
  private lines: string[] = [];
  private voices: Record<string, Autoclass.LiveVoice> = {};
  private chunks: Record<string, Autoclass.LiveChunk[]> = {};
  private pending = new Map<string, Promise<string[]>>();
  private origin = "";
  private lessonId = "";
  private pace = 1;
  private gen = 0;
  private scenePictures: string[] = [];
  private loadId = 0; // a newer load() ends the older one's picture fetching
  private running = false;
  private audio: HTMLAudioElement | null = null;
  private clipping = false; // a listening clip is playing
  private speaking = false; // a line playing through playUrl (iOS and Android)
  private listeners = new Map<string, Set<Listener>>();

  load(origin: string, payload: Autoclass.LivePayload, live: Autoclass.LiveLesson) {
    this.origin = origin;
    this.lessonId = payload.id;
    this.scenePictures = payload.scenePictures || [];
    this.voices = { ...(payload.voices || {}) };
    this.chunks = payload.chunks || {};
    this.ready.clear();
    this.lessonAudio = payload.script?.audio || null;
    this.quietUntil = 0;
    this.setBgm(Autoclass.bgmChoice(this.lessonAudio, ""));
    this.setTommy("");
    this.greetings = payload.script?.intro?.greetings || [];
    this.classGreeting = null;
    this.setTimeline(live);
  }

  // The lesson as it will play, from its start: also when the teacher picks lecture mode before Start, or one player plays alone. The voices
  // got ready so far stay.
  setTimeline(live: Autoclass.LiveLesson, skips: ((sentence: string) => boolean) | null = null) {
    this.gen += 1;
    this.skips = skips;
    this.prefetchPictures(live.beats);
    this.beats = live.beats;
    this.lines = live.lines;
    this.pace = live.pace || 1;
    this.scenes = live.scenes;
    this.setTime(0);
    this.setCaption("");
    this.setView(live.beats.find((b) => b.view)?.view ?? null); // the intro, before Start
  }

  getGreeting() {
    if (this.classGreeting !== null) return this.classGreeting;
    const hour = new Date().getHours();
    const part = hour >= 5 && hour < 12 ? 0 : hour >= 12 && hour < 18 ? 1 : 2;
    this.classGreeting = this.greetings[part] || "";
    return this.classGreeting;
  }

  // The lesson's pictures, fetched a few at a time in the order they show, so a card's picture is there when the
  // card comes in instead of arriving halfway through its entrance.
  private prefetchPictures(beats: Autoclass.LiveBeat[]) {
    const urls: string[] = [];
    const walk = (v: unknown) => {
      if (typeof v === "string") {
        if (/^(\/|https?:)/.test(v) && /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(v)) {
          const url = Autoclass.lessonMediaUrl(this.origin, v);
          if (!urls.includes(url)) urls.push(url);
        }
      } else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    // These are nested inside scene SVGs, so the normal lesson walk cannot find them.
    if (Platform.OS === "web") walk(this.scenePictures);
    if (Platform.OS === "web" && this.lessonId.startsWith("run-trivia-")) {
      for (const actor of ["dan", "chris", "ryan", "jessica"]) {
        walk(`/assets/autoclass/story-poses/${actor}-run.webp`);
        if (actor !== "dan") walk(`/assets/autoclass/ai-scam/kid-${actor}.webp`);
      }
      walk("/assets/autoclass/story-poses/tommy.webp");
      walk("/assets/autoclass/ai-scam/bg-classroom.webp");
      if (this.lessonId.startsWith("run-trivia-1-")) walk("/assets/autoclass/ai-scam/bg-corridor.webp");
    }
    for (const b of beats) {
      walk(b.view);
      b.marks?.forEach((m) => walk(m.view));
    }
    const mine = ++this.loadId;
    let next = 0;
    const lane = async () => {
      while (next < urls.length && mine === this.loadId) await Image.prefetch(urls[next++]).catch(() => false);
    };
    void Promise.all([lane(), lane(), lane()]);
  }

  // Gets the lesson ready before the class starts, so nothing waits on the network halfway through: every line
  // Tommy says that has no recording yet is made now (3 at a time), then (on the web, where the browser keeps
  // them) every recording is downloaded. Never throws: what fails is fetched when it is due, as before.
  // `onProgress(done, total)` runs as items finish.
  // `soon.from`: the scene it starts at, for a lesson that goes on where it was left.
  // `soon`: at home nobody is kept waiting for the whole lesson. It resolves once the opening and that many scenes
  // are ready, and the rest comes in while they play; with `results`, last of all what the results pages may say.
  async prepare(onProgress?: (done: number, total: number) => void, cancelled?: () => boolean, soon?: { from: number; scenes: number; results: boolean }): Promise<void> {
    if (soon) return this.prepareSoon(soon, onProgress, cancelled);
    const texts = Object.keys(this.voices);
    const urlsOf = (v?: Autoclass.LiveVoice | null) => (v?.parts ? v.parts.map((p) => p.url) : v?.url ? [v.url] : []).filter(Boolean).map((u) => Autoclass.lessonMediaUrl(this.origin, u));
    const missing = texts.filter((t) => !(this.voices[t]?.cached && urlsOf(this.voices[t]).length));
    const web = Platform.OS === "web";
    let total = missing.length + (web ? texts.length : 0);
    let done = 0;
    const tick = () => onProgress?.(done, total);
    const run = async <T,>(items: T[], work: (item: T) => Promise<unknown>, lanes: number) => {
      const queue = [...items];
      await Promise.all(
        Array.from({ length: lanes }, async () => {
          while (queue.length && !cancelled?.()) {
            await work(queue.shift() as T).catch(() => {});
            done += 1;
            tick();
          }
        }),
      );
    };
    tick();
    await run(missing, (text) => this.voiceUrls(text), 3);
    if (!web || cancelled?.()) return;
    const files = new Set<string>();
    for (const text of texts) urlsOf(this.voices[text]).forEach((u) => files.add(u));
    for (const beat of this.beats) for (const src of [beat.clip?.src, beat.recorded?.url]) if (src) files.add(Autoclass.lessonMediaUrl(this.origin, src));
    total = done + files.size;
    await run([...files], async (url) => {
      const res = await fetch(url);
      if (res.ok) await res.arrayBuffer(); // all of it, so the whole file lands in the cache
    }, 4);
  }

  private async prepareSoon({ from, scenes, results }: { from: number; scenes: number; results: boolean }, onProgress?: (done: number, total: number) => void, cancelled?: () => boolean): Promise<void> {
    const sounds = Autoclass.soundOrder({ beats: this.beats }, this.chunks, this.getGreeting()).filter((sound) => sound.scene >= from);
    const get = async (sound: Autoclass.LiveSound) => {
      const urls = sound.src ? [Autoclass.lessonMediaUrl(this.origin, sound.src)] : await this.voiceUrls(sound.text);
      if (Platform.OS !== "web") return; // only a browser keeps what it fetched
      for (const url of urls) {
        const res = await fetch(url);
        if (res.ok) await res.arrayBuffer(); // all of it, so the whole file lands in the cache
      }
    };
    const run = (queue: Autoclass.LiveSound[], lanes: number, after?: () => void) =>
      Promise.all(
        Array.from({ length: lanes }, async () => {
          while (queue.length && !cancelled?.()) {
            // The scene on now or a later one first: some may have been skipped.
            const next = queue.findIndex((sound) => sound.scene >= Math.floor(this.time / Autoclass.SCENE));
            await get(queue.splice(Math.max(0, next), 1)[0]!).catch(() => {});
            after?.();
          }
        }),
      );
    const first = sounds.filter((sound) => sound.scene <= from + scenes);
    const total = first.length;
    let done = 0;
    onProgress?.(0, total);
    await run(first, 6, () => onProgress?.((done += 1), total));
    // Few at a time: the line being said and its picture go before these.
    const later = sounds.filter((sound) => sound.scene > from + scenes);
    if (results) {
      const played = new Set(sounds.map((sound) => sound.text));
      for (const [text, voice] of Object.entries(this.voices)) if (voice.cached && !played.has(text)) later.push({ scene: Infinity, text });
    }
    void run(later, 3);
  }

  get currentTime() {
    return this.time;
  }
  set currentTime(t: number) {
    this.setTime(t);
    this.cancel();
    if (this.playing) this.kick();
  }

  play() {
    const was = this.playing;
    this.playing = true;
    if (!was) this.emit("playingChange", { isPlaying: true });
    this.kick();
  }

  pause() {
    this.cancel();
    if (!this.playing) return;
    this.playing = false;
    this.emit("playingChange", { isPlaying: false });
  }

  addListener(event: string, fn: Listener) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(fn);
    return { remove: () => this.listeners.get(event)?.delete(fn) };
  }

  // The recordings of Tommy saying `text`, in order (several for a line in more than one voice):
  // from the voice cache, else made now.
  voiceUrls(text?: string | null): Promise<string[]> {
    const clean = String(text || "").trim();
    if (!clean) return Promise.resolve([]);
    const urlsOf = (v?: Autoclass.LiveVoice | null) =>
      (v?.parts ? v.parts.map((p) => p.url) : v?.url ? [v.url] : []).filter(Boolean).map((u) => Autoclass.lessonMediaUrl(this.origin, u));
    const known = this.voices[clean];
    if (known?.cached && urlsOf(known).length) return Promise.resolve(urlsOf(known));
    const inflight = this.pending.get(clean);
    if (inflight) return inflight;
    const made = (async () => {
      try {
        const res = await fetch(`${this.origin.replace(/\/$/, "")}/api/autoclass/lessons/${encodeURIComponent(this.lessonId)}/voice`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text: clean }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && urlsOf(data).length) {
          this.voices[clean] = data.parts ? { parts: data.parts, cached: true } : { key: data.key || "", url: data.url, cached: true };
          return urlsOf(data);
        }
      } catch {
        // no voice: the line is shown, not said
      }
      return urlsOf(known);
    })();
    this.pending.set(clean, made);
    void made.finally(() => this.pending.delete(clean));
    return made;
  }

  // One recording, for the results pages' own players (a poll's lines): the first piece.
  async voiceUrl(text?: string | null): Promise<string> {
    return (await this.voiceUrls(text))[0] || "";
  }

  private emit(event: string, payload?: any) {
    this.listeners.get(event)?.forEach((fn) => fn(payload));
  }

  private setView(view: Autoclass.LiveView | null) {
    this.view = view;
    this.emit("view", view);
  }

  private setBgm(choice: Autoclass.BgmChoice) {
    this.bgm = choice;
    this.emit("bgm", choice);
  }

  private setTime(t: number) {
    this.time = t;
    const scene = Autoclass.sceneAt(t, this.scenes);
    if (scene === this.scene) return;
    this.scene = scene;
    this.missed = false;
    this.setCaption("");
    this.emit("scene", scene);
  }

  private setCaption(text: string, speaker = "") {
    if (text !== this.caption) {
      this.caption = text;
      this.emit("caption", text);
    }
    if (speaker !== this.speaker) {
      this.speaker = speaker;
      this.emit("speaker", speaker);
    }
  }

  private setTommy(shot: string) {
    if (shot === this.tommy) return;
    this.tommy = shot;
    this.emit("tommy", shot);
  }

  // A moment's sound: the lesson's own if it gave one, else the shared file the beat names (if any).
  private playCue(beat: Autoclass.LiveBeat) {
    if (this.missed && beat.cue === "reveal") return;
    const own = beat.cue ? this.lessonAudio?.sfx?.[beat.cue] : null;
    if (own && typeof own.src === "string" && own.src) {
      if (beat.cue === "enter") this.quietUntil = Date.now() + 900;
      playEffect(Autoclass.lessonMediaUrl(this.origin, own.src), Number(own.volume) > 0 ? Number(own.volume) : 0.7);
      return;
    }
    if (!beat.sfx) return;
    if (Date.now() < this.quietUntil && /Page_nextbutton/.test(beat.sfx)) return;
    // Matched to ElevenLabs voice loudness: Page_nextbutton (-21.7 dB), correct (-26.5 dB), Start (-26.1 dB).
    const vol = /Page_nextbutton/.test(beat.sfx) ? 0.72 : /Start/.test(beat.sfx) ? 0.85 : 0.9;
    playEffect(Autoclass.lessonMediaUrl(this.origin, beat.sfx), vol);
  }

  private cancel() {
    this.gen += 1;
    this.setCaption("");
    this.audio?.pause();
    this.audio = null;
    // On iOS and Android Tommy's line plays through the shared speech player: stopped only when it
    // is this lesson's line, so a results page's own voice is left alone.
    if (this.speaking || this.clipping) stopSpeech();
  }

  private kick() {
    if (this.running) {
      // A run in progress ends at its next check (its generation is old) and starts a new one.
      return;
    }
    void this.run();
  }

  private async run() {
    this.running = true;
    try {
      // Runs until the lesson stops at a cue, ends, or is paused; a seek starts it over.
      for (;;) {
        const gen = this.gen;
        const live = () => gen === this.gen && this.playing;
        if (!this.playing) return;
        const beat = this.beats.find((b) => b.t > this.time);
        if (!beat) return;
        // A scene is over: students' questions are answered now, before the next one comes in.
        if (Autoclass.sceneAt(beat.t, this.scenes) !== this.scene && this.onSceneDone?.()) return;
        // A beat with no line is at its time while it plays (a held results point, a quiet moment);
        // a line (or a listening clip) moves the time only once heard, so one cut off is played again.
        if (!beat.say && !beat.clip) this.setTime(beat.t);
        const done = await this.beat(beat, live);
        if (gen !== this.gen) continue; // seeked or paused meanwhile: look again
        if (!done) return;
        this.setTime(beat.t);
        if (beat.end || beat.stop) this.setCaption("");
        if (beat.end) {
          this.playing = false;
          this.emit("playingChange", { isPlaying: false });
          this.emit("playToEnd");
          return;
        }
        if (beat.stop) return; // held here until useAutoclass moves the time
      }
    } finally {
      this.running = false;
      // A seek or play that came while this run was winding down.
      if (this.playing && this.beats.some((b) => b.t > this.time) && !this.heldAtStop()) void this.run();
    }
  }

  private heldAtStop() {
    return this.beats.some((b) => b.stop && b.t === this.time);
  }

  // Plays one beat; false if it was cut off.
  private async beat(beat: Autoclass.LiveBeat, live: () => boolean): Promise<boolean> {
    if (beat.view !== undefined) this.setView(beat.view);
    if (beat.bgm !== undefined) this.setBgm(Autoclass.bgmChoice(this.lessonAudio, beat.bgm));
    if (beat.tommy !== undefined) this.setTommy(beat.tommy);
    this.playCue(beat);
    if (beat.readyPoll) await this.readyPoll(beat.readyPoll);
    if (!live()) return false;
    if (beat.say) {
      const line = (beat.greetings && this.getGreeting()) || beat.say;
      if (!(await this.say(line, beat.marks || [], live, beat.prompt, beat.recorded))) return false;
      await sleep(beat.gap ?? BEAT_GAP_MS * this.pace);
    }
    if (beat.clip) {
      // Cut off by a pause, it plays from its start again, as a line does.
      this.clipping = true;
      await playClip(Autoclass.lessonMediaUrl(this.origin, beat.clip.src), beat.clip);
      this.clipping = false;
      if (!live()) return false;
    }
    if (beat.wait) await sleep(beat.wait);
    return live();
  }

  // A line said while the lesson is held (a lecture's poll), until it ends or the lesson moves or pauses.
  async sayHeld(text: string): Promise<void> {
    const gen = this.gen;
    if (text) await this.say(text, [], () => gen === this.gen, true);
  }

  // `prompt`: a line that may tell the class to use the phones, which a lecture and a solo player do not.
  private async say(text: string, marks: { at: number; view: Autoclass.LiveView }[], live: () => boolean, prompt = false, recorded?: Autoclass.LiveBeat["recorded"]): Promise<boolean> {
    const all = this.chunksOf(text);
    const chunks = prompt && this.skips ? all.filter((c) => !this.skips!(c.text) && !(this.missed && Autoclass.isPraise(c.text))) : all;
    if (!chunks.length) return live();
    this.warm(text); // every chunk at once, so the next is ready while this one plays
    this.prefetch(text);
    const pending = [...marks].sort((a, b) => a.at - b.at);
    const fire = (share: number) => {
      while (pending.length && share >= pending[0].at) this.setView(pending.shift()!.view);
    };
    // Where each chunk sits in the line, by its share of the letters: a slide's build marks
    // (shares of the whole line) land in the right chunk.
    const sizes = chunks.map((c) => Math.max(1, c.text.length));
    const total = sizes.reduce((a, b) => a + b, 0);
    let start = 0;
    let saidAny = false;
    for (const [c, chunk] of chunks.entries()) {
      const from = start / total;
      const span = sizes[c] / total;
      start += sizes[c];
      const urls = recorded?.text === chunk.text.trim() ? [Autoclass.lessonMediaUrl(this.origin, recorded.url)] : await this.voiceUrls(chunk.text);
      if (!live()) return false;
      this.speakerTurn = c;
      this.setCaption(Autoclass.captionText(chunk, this.view), chunk.speaker);
      // A line in several voices: the share of the chunk is the piece's place plus how far into it.
      for (const [k, url] of urls.entries()) {
        saidAny = true;
        const piece = (share: number) => fire(from + (span * (k + share)) / urls.length);
        if (typeof Audio === "undefined") {
          this.speaking = true;
          try {
            await playUrl(url, 1, piece);
          } finally {
            this.speaking = false;
          }
        } else {
          await new Promise<void>((resolve) => {
            const audio = this.take(url);
            this.audio = audio;
            const unfollow = followSpeechRate((rate) => (audio.playbackRate = rate));
            const end = () => {
              unfollow();
              if (this.audio === audio) this.audio = null;
              resolve();
            };
            audio.ontimeupdate = () => audio.duration && piece(audio.currentTime / audio.duration);
            audio.onended = end;
            audio.onerror = end;
            audio.onpause = end; // cut off by a pause or a seek
            audio.play().catch(end);
          });
        }
        if (!live()) return false;
      }
      fire(from + span);
      // The pause after the chunk, as a teacher stops after a sentence, a question or an option.
      if (urls.length && chunk.pause && c < chunks.length - 1) {
        await sleep(chunk.pause * this.pace);
        if (!live()) return false;
      }
    }
    fire(1);
    if (!saidAny) {
      await sleep(Math.min(6000, 1500 + text.length * 60)); // no voice: time to read it
      return live();
    }
    return true;
  }

  private chunksOf(text: string): Autoclass.LiveChunk[] {
    return this.chunks[text] || [{ text, pause: 0 }];
  }

  // The recording's file is fetched ahead too, not only its address: an Audio made when the chunk is due
  // waits for the network first, a stall between two chunks of one line.
  private ready = new Map<string, HTMLAudioElement>();

  private preload(url: string) {
    if (typeof Audio === "undefined" || !url || this.ready.has(url)) return;
    const el = new Audio();
    el.preload = "auto";
    el.src = url;
    this.ready.set(url, el);
  }

  private take(url: string) {
    const el = this.ready.get(url);
    this.ready.delete(url);
    return el || new Audio(url);
  }

  private warm(line: string) {
    for (const chunk of this.chunksOf(line)) void this.voiceUrls(chunk.text).then((urls) => urls.forEach((u) => this.preload(u)));
  }

  private prefetch(text: string) {
    const at = this.lines.indexOf(text);
    if (at < 0) return;
    for (const line of this.lines.slice(at + 1, at + 4)) this.warm(line);
  }

  // The poll's lines on its own pages, ready before it opens.
  private async readyPoll(cue: Autoclass.Cue) {
    const poll = cue.poll as any;
    if (!poll) return;
    const lessonUrl = (url: string) => url || undefined;
    poll.askAudio = poll.askAudio ? Autoclass.lessonMediaUrl(this.origin, poll.askAudio) : poll.askAudio;
    poll.doneAudio = poll.doneAudio ? Autoclass.lessonMediaUrl(this.origin, poll.doneAudio) : poll.doneAudio;
    if (Array.isArray(poll.explain) && poll.explain.length) {
      poll.tieAudio = lessonUrl(await this.voiceUrl(poll.tieLine));
      for (const part of poll.explain) part.winAudio = lessonUrl(await this.voiceUrl(part.winLine));
    }
  }

  stop() {
    this.pause();
    stopSpeech();
    this.setView(null);
    this.setTommy("");
  }
}

export function useLiveLessonPlayer() {
  const player = useMemo(() => new LiveLessonPlayer(), []);
  useEffect(() => () => player.stop(), [player]);
  return player;
}

// What the stage shows now.
export function useLiveView(player: LiveLessonPlayer) {
  const [view, setView] = useState(player.view);
  useEffect(() => {
    const sub = player.addListener("view", setView);
    return () => {
      sub.remove();
    };
  }, [player]);
  return view;
}

// The music the scene on screen asks for.
export function useLiveBgm(player: LiveLessonPlayer) {
  const [choice, setChoice] = useState<Autoclass.BgmChoice>(player.bgm);
  useEffect(() => {
    setChoice(player.bgm);
    const sub = player.addListener("bgm", setChoice);
    return () => {
      sub.remove();
    };
  }, [player]);
  return choice;
}

// Whether the lesson is playing (not paused, and not stopped for the class).
export function useLiveRunning(player: LiveLessonPlayer) {
  const [running, setRunning] = useState(player.playing);
  useEffect(() => {
    setRunning(player.playing);
    const sub = player.addListener("playingChange", (e: { isPlaying: boolean }) => setRunning(e.isPlaying));
    return () => {
      sub.remove();
    };
  }, [player]);
  return running;
}

// What Tommy is saying now ("" when he is not).
export function useLiveCaption(player: LiveLessonPlayer) {
  const [caption, setCaption] = useState(player.caption);
  useEffect(() => {
    setCaption(player.caption);
    const sub = player.addListener("caption", setCaption);
    return () => {
      sub.remove();
    };
  }, [player]);
  return caption;
}

// The character saying it, in a scene of several ("" is Tommy).
export function useLiveSpeaker(player: LiveLessonPlayer) {
  const [speaker, setSpeaker] = useState(player.speaker);
  useEffect(() => {
    setSpeaker(player.speaker);
    const sub = player.addListener("speaker", setSpeaker);
    return () => {
      sub.remove();
    };
  }, [player]);
  return speaker;
}

// The scene on screen, counted from 1 (0 during the opening and the ending).
export function useLiveSceneNumber(player: LiveLessonPlayer) {
  const [scene, setScene] = useState(player.scene);
  useEffect(() => {
    setScene(player.scene);
    const sub = player.addListener("scene", setScene);
    return () => {
      sub.remove();
    };
  }, [player]);
  return scene;
}

// How Tommy shows in the scene on screen: "" the corner bust, or "full", "side", "off".
export function useLiveTommy(player: LiveLessonPlayer) {
  const [shot, setShot] = useState(player.tommy);
  useEffect(() => {
    const sub = player.addListener("tommy", setShot);
    return () => {
      sub.remove();
    };
  }, [player]);
  return shot;
}

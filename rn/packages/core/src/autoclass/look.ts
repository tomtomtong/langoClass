// The look and sound of an autoclass lesson on the big screen (public/autoclass.js).
//   Results donut: how the class answered, one slice per option and a grey slice for those who did
// not answer (it is not a wrong answer).
//   Background music: plays only while the lesson video is paused (Tommy and the song clips need
// the air), lower while Tommy talks on a results page or answers a question, fading in and out.
//   Background: a colour or a blurred photo behind a lesson with a see-through video.

// The quiz option colours (public/common.js LANGO_MCQ_OPTION_COLORS).
export const OPTION_COLORS = ["#E838A8", "#FFE566", "#5C3A9E", "#45E0E8", "#c02888", "#28c4cc"];
export const SILENT_COLOR = "#cfc8da";

export type DonutRow = { count: number; color: string };
export type DonutSlice = { color: string; start: number; end: number };

// Each row's share of the circle, 0 to 1, in order; an empty class is one grey ring.
export function donutSlices(rows: DonutRow[]): DonutSlice[] {
  const whole = rows.reduce((sum, row) => sum + Math.max(0, row.count), 0);
  if (!whole) return [{ color: SILENT_COLOR, start: 0, end: 1 }];
  let at = 0;
  return rows
    .map((row) => {
      const start = at;
      at += Math.max(0, row.count) / whole;
      return { color: row.color, start, end: at };
    })
    .filter((slice) => slice.end > slice.start);
}

export const BGM_TRACKS = [
  { src: "/assets/bgm/BGM_1.mp3", trim: 1 },
  { src: "/assets/bgm/BGM_2.mp3", trim: 0.68 }, // mastered hotter than BGM_1
];
// The moods a scene's `bgm` can name (kept in step with BGM_MOODS in public/autoclass.js).
export const BGM_MOODS: Record<string, { src: string; trim: number }> = {
  warm: { src: "/assets/bgm/warmth-in-the-morning.mp3", trim: 0.92 },
  playful: { src: "/assets/bgm/sneaky-mouse-chase.mp3", trim: 0.9 },
  energy: { src: "/assets/bgm/full-throttle.mp3", trim: 0.85 },
  boss: { src: "/assets/bgm/turbo-overdrive.mp3", trim: 0.85 },
  stand: { src: "/assets/bgm/final-stand.mp3", trim: 0.85 },
};

// What music a scene wants: a track to play, "silent", or null for the screen's usual track (a lesson that brings
// its own `lobby` track makes that the usual one). `audio` is the script's `audio`; unknown names are the usual track.
// `soft`: a quiet bed that never swells (BGM_SOFT_VOLUME).
export type BgmChoice = { src: string; trim: number; soft?: boolean } | "silent" | null;
// What a scene marked "silent" plays: the room is never left bare, so it is the track the scene would have without
// that word, kept low, clear of Tommy and the phones' microphones. "soft:" cannot start a lesson's own track name.
export const BGM_SOFT = "soft:";
export function bgmChoice(audio: any, name?: string | null): BgmChoice {
  const custom = audio?.bgm && typeof audio.bgm === "object" ? audio.bgm : {};
  const track = (key: string): BgmChoice => {
    const t = custom[key];
    return t && typeof t.src === "string" && t.src ? { src: t.src, trim: Number(t.trim) > 0 ? Number(t.trim) : 0.85 } : null;
  };
  if (name === "silent") return "silent";
  if (name?.startsWith(BGM_SOFT)) {
    const bed = bgmChoice(audio, name.slice(BGM_SOFT.length));
    return { ...(bed && bed !== "silent" ? bed : BGM_MOODS.warm), soft: true };
  }
  if (name && name !== "lobby") {
    const own = track(name);
    if (own) return own;
    if (BGM_MOODS[name]) return BGM_MOODS[name];
  }
  return track("lobby");
}

// The music a scene plays when it names none, by what the class does in it (moodForScene in public/autoclass-live.js).
// A lesson that brings its own `lobby` track keeps that one: "" is the lesson's usual track.
export function sceneMood(audio: any, scene: any): string {
  if (scene?.bgm === "silent") return BGM_SOFT + sceneMood(audio, { ...scene, bgm: "" }); // only a listening clip has no music at all (live.ts)
  if (scene?.bgm) return String(scene.bgm);
  if (bgmChoice(audio)) return "";
  const kind = scene?.kind;
  if (kind === "fact" || kind === "poll" || kind === "appliance") return "playful";
  if (kind === "quiz" || kind === "spell") return "energy";
  if (kind === "speak") return /boss|終極|终极/i.test(`${scene.role || ""} ${scene.ask || ""}`) ? "boss" : "energy";
  if (kind === "city") return ({ tenement: "warm", "wet-market": "playful", "cha-chaan-teng": "stand" } as Record<string, string>)[scene.spot] || "energy";
  return "warm";
}

export const BGM_VOLUME = 0.5;
export const BGM_SOFT_VOLUME = 0.15; // the most a soft bed plays at, below the 0.2 kept under Tommy's voice
export const BGM_END_VOLUME = 0.3; // on the last page: the room is still lively, and the teacher can talk over it
const BGM_STEP = 0.04; // per 100 ms tick: about a second from silence to full

// How loud the music should be now.
export function bgmTarget({ muted, ended, videoPlaying, talking, trim = 1, volume = BGM_VOLUME }: { muted: boolean; ended: boolean; videoPlaying: boolean; talking: boolean; trim?: number; volume?: number }): number {
  if (muted || videoPlaying) return 0;
  if (ended) return Math.min(volume, BGM_END_VOLUME) * trim;
  return volume * trim * (talking ? 0.4 : 1);
}

// One step of the fade towards the target.
export function bgmStep(level: number, target: number): number {
  return Math.max(0, Math.min(1, level + Math.max(-BGM_STEP, Math.min(BGM_STEP, target - level))));
}

// "" is the lesson's own page (the night sky of the waiting room; light blue, cream or paper in the other looks); a colour; or a photo (blurred and washed out behind the lesson).
export type Background = { id: string; color?: string; photo?: string };
export const BACKGROUNDS: Background[] = [
  { id: "", color: "#eaf1ff" },
  { id: "sky", color: "#eaf1ff" },
  { id: "cream", color: "#fff3df" },
  { id: "mint", color: "#e1f6ec" },
  { id: "rose", color: "#ffe6f0" },
  { id: "lavender", color: "#eee8ff" },
  { id: "sunny", color: "#fff4c2" },
  { id: "classroom", photo: "/assets/waiting/bg.jpg" },
  { id: "meadow", photo: "/assets/class/bg.jpg" },
];
export const BLUR_LEVELS = [0, 8, 16];

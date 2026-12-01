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
export const BGM_VOLUME = 0.5;
const BGM_STEP = 0.04; // per 100 ms tick: about a second from silence to full

// How loud the music should be now.
export function bgmTarget({ muted, ended, videoPlaying, talking, trim = 1, volume = BGM_VOLUME }: { muted: boolean; ended: boolean; videoPlaying: boolean; talking: boolean; trim?: number; volume?: number }): number {
  if (muted || ended || videoPlaying) return 0;
  return volume * trim * (talking ? 0.4 : 1);
}

// One step of the fade towards the target.
export function bgmStep(level: number, target: number): number {
  return Math.max(0, Math.min(1, level + Math.max(-BGM_STEP, Math.min(BGM_STEP, target - level))));
}

// "" is the lesson's own light blue; a colour; or a photo (blurred and washed out behind the lesson).
export type Background = { id: string; color?: string; photo?: string };
export const BACKGROUNDS: Background[] = [
  { id: "", color: "#eaf1ff" },
  { id: "cream", color: "#fff3df" },
  { id: "mint", color: "#e1f6ec" },
  { id: "rose", color: "#ffe6f0" },
  { id: "lavender", color: "#eee8ff" },
  { id: "sunny", color: "#fff4c2" },
  { id: "classroom", photo: "/assets/waiting/bg.jpg" },
  { id: "meadow", photo: "/assets/class/bg.jpg" },
];
export const BLUR_LEVELS = [0, 8, 16];

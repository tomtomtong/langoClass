// What Uncle Tommy does on each page, as on the web page (public/autoclass-live.js tommyPose). While a line plays, the
// puppet adds gestures of its own from its words (public/autoclass-tommy.js cuesFor).
export type TommyPose =
  | "idle" | "wave" | "ask" | "explain" | "point" | "idea" | "listen" | "read" | "thanks" | "think" | "cheer" | "praise"
  | "welcome" | "curious" | "wow" | "magic" | "repeat" | "clap" | "bravo" | "go" | "laugh" | "bye";

const TEACHING: Record<string, TommyPose> = {
  intro: "wave", outro: "thanks", practice: "point", teach: "point", city: "point", build: "point", quiz: "ask", ask: "ask", qa: "ask",
  story: "read", speak: "read", fact: "idea", spell: "idea", write: "point", appliance: "point",
};

export function scenePose(scene: string, talking: boolean): TommyPose {
  if (talking) return TEACHING[scene] || "explain";
  if (scene === "qa" || scene === "speak") return "listen";
  if (scene === "quiz" || scene === "ask") return "think";
  if (scene === "practice") return "point";
  return scene === "outro" ? "thanks" : "idle";
}

// Ten of the gestures are the puppet's alone; a still picture shows the nearest of the twelve drawn ones.
export const STILL: Partial<Record<TommyPose, TommyPose>> = {
  welcome: "explain", curious: "ask", wow: "cheer", magic: "idea", repeat: "listen", clap: "cheer", bravo: "praise", go: "cheer", laugh: "thanks", bye: "wave",
};

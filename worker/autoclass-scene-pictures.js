// Pictures embedded inside SVG scenes are invisible to both players' JSON walks.
// Key by the opening drawing, so an older CMS revision still gets its usual cast.
const children = "chris dan jessica ryan";
const heads = "kid-dan kid-ryan kid-jessica kid-chris";
const scenes = {
  scam1: [children, "bg-classroom bg-home kid-jessica bg-park"],
  scam2: [children, "tommy-point tommy-wave kid-ryan bg-corridor tommy-finger bg-classroom"],
  scam3: [children, "bg-bedroom bg-home kid-chris bg-classroom kid-jessica"],
  scam4: [children, "kid-jessica kid-ryan bg-playroom"],
  scam5: [children, "bg-classroom bg-corridor kid-ryan kid-jessica"],
  sci1: ["jessica ryan dan", "kid-jessica kid-ryan kid-dan"],
  sci2: [children, ""],
  sci3: [children, heads],
  sci4: ["jessica chris", "bg-playroom tommy-wave " + heads],
  sci5: ["dan ryan jessica", "bg-bedroom kid-dan kid-jessica kid-ryan"],
  jp2: ["jessica ryan", ""],
  jp4: ["dan chris", ""],
  jp5: ["chris jessica", ""],
  xm: ["ryan jessica", ""],
};

// Machine stories share the extended child poses with running. Tommy keeps his original strip.
const machines = {
  lab1: ["dan jessica tommy", "bg-playroom"],
  lab2: ["ryan chris tommy", ""],
  lab3: ["jessica dan tommy", ""],
  lab4: ["chris jessica tommy", ""],
  wash: ["tommy", ""],
  drum: ["ryan dan jessica tommy", "bg-playroom"],
};

export function scenePictures(script) {
  const first = script.scenes?.[0]?.scene;
  const machine = machines[/^(lab[1-4]|wash|drum)-/.exec(first)?.[1]];
  if (machine) {
    return [
      ...machine[0].split(" ").map((actor) => `/assets/autoclass/story-poses/${actor}${actor === "tommy" ? "" : "-run"}.webp`),
      ...machine[1].split(" ").filter(Boolean).map((prop) => `/assets/autoclass/ai-scam/${prop}.webp`),
    ];
  }
  const key = /^(sci[1-5]|scam[1-5]|jp[245]|xm)-/.exec(first)?.[1];
  if (!key) return undefined;
  const [cast, props] = scenes[key];
  return [
    ...cast.split(" ").map((actor) => `/assets/autoclass/story-poses/${actor}-run.webp`),
    "/assets/autoclass/story-poses/tommy.webp",
    ...props.split(" ").filter(Boolean).map((prop) => `/assets/autoclass/ai-scam/${prop}.webp`),
  ];
}

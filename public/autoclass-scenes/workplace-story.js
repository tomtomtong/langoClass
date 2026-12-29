// The story pages of the lessons for adult learners (Lango IELTS, Life & Work): the grown-up cast in a meeting room,
// in the lesson's navy, cream and teal. Live player only.
//   wp-short-answer    Jessica interviews Dan; his first answer is one short sentence and she has to ask again
//   wp-build-answer    Chris coaches Dan at the whiteboard: the answer, then the reason, then the example
//   wp-change-of-plan  Ryan and Chris change a plan: the first idea is crossed out, the new one is ticked
//
// These people act with the words. `acts` has one entry for each turn of the dialogue: the poses of everyone in it (a
// list plays one after the other while the turn lasts) and what appears on the board. public/autoclass-scene-frame.html
// plays an entry each time another character starts to speak.
import { BOOK_A } from "./ai-scam.js";

const { r2, breathe, shell, start } = BOOK_A;
const NAVY = "#142E40", TEAL = "#09695F", MINT = "#B6D3CE", PAPER = "#FAF9F4", RULE = "#CED9D6", GOLD = "#F9C688", RED = "#9B2F2F";
const SERIF = `font-family="Georgia, 'Times New Roman', serif"`;
const SANS = `font-family="Nunito, system-ui, sans-serif" font-weight="800"`;

// The strips in /assets/autoclass/story-poses/workplace, left to right (as CAST_POSES in rn core autoclass/adult.ts).
const POSES = ["wave", "present", "think", "tablet", "point", "thumbsUp"];
const box = (pose) => {
  const i = POSES.indexOf(pose);
  if (i < 0) throw new Error(`Unknown pose: ${pose}`);
  return `${i} 0 1 1`;
};
const act = (poses, show = [], hide = []) => ({
  poses: Object.fromEntries(Object.entries(poses).map(([name, list]) => [name, [].concat(list).map(box)])),
  show,
  hide,
});

// One of the cast, standing with the middle of their feet at (x, y), with their name in front of them.
function person(p, name, look, x, y, h, flip, pose) {
  const id = `${p}-pose-${name}`;
  const label = name[0].toUpperCase() + name.slice(1), w = 44 + label.length * 15;
  return `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="-4" rx="${r2(h * 0.2)}" ry="9" fill="${NAVY}" opacity="0.16"/><g id="${p}-${name}">
    <defs><pattern id="${id}" width="1" height="1" viewBox="${box(pose)}"><image href="/assets/autoclass/story-poses/workplace/${look}/${name}.webp" width="6" height="1"/></pattern></defs>
    <rect x="${-h / 2}" y="${-h}" width="${h}" height="${h}" fill="url(#${id})"${flip ? ` transform="scale(-1 1)"` : ""}/></g>
    <g><rect x="${-w / 2}" y="-46" width="${w}" height="42" rx="21" fill="${NAVY}" stroke="#fff" stroke-width="3"/><text y="-16" text-anchor="middle" font-size="26" ${SANS} fill="#fff">${label}</text></g></g>`;
}

// The meeting room: a window over the city at eight in the morning, a clock, a plant and the carpet.
function office(p) {
  const towers = [[60, 150, 46], [112, 190, 38], [156, 120, 52], [214, 170, 40]];
  const view = (x) => `<g transform="translate(${x} 48)"><rect width="270" height="250" rx="6" fill="#DCEBE7"/><rect y="150" width="270" height="100" fill="#F6E3C6" opacity="0.65"/>
    ${towers.map(([tx, th, tw]) => `<rect x="${tx - 40}" y="${250 - th}" width="${tw}" height="${th}" fill="${MINT}"/>`).join("")}
    <path d="M135 0 V250 M0 118 H270" stroke="#fff" stroke-width="7"/><rect width="270" height="250" rx="6" fill="none" stroke="#fff" stroke-width="11"/></g>`;
  return `<g id="${p}-bg"><rect x="-40" y="-40" width="1180" height="470" fill="#EDEAE0"/>${view(20)}${view(810)}
    <rect x="-40" y="420" width="1180" height="140" fill="#C9D8D3"/><rect x="-40" y="414" width="1180" height="9" fill="#fff"/></g>`;
}

// The board in the middle. Each row waits, hidden, for the turn that says it.
function board(p, title, rows) {
  return `<g><rect x="318" y="34" width="464" height="330" rx="10" fill="#fff" stroke="${NAVY}" stroke-width="7"/><path d="M390 367 L366 470 M710 367 L734 470" stroke="${NAVY}" stroke-width="8" stroke-linecap="round"/>
    <text x="346" y="78" font-size="21" ${SANS} fill="${TEAL}">${title}</text><path d="M346 92 H754" stroke="${RULE}" stroke-width="2"/>
    ${rows.map(({ id, tag, text, tone = TEAL, struck }, i) => {
      const y = 104 + i * 84;
      return `<g id="${p}-${id}" opacity="0"><rect x="346" y="${y}" width="408" height="74" rx="9" fill="${PAPER}"/><rect x="346" y="${y}" width="9" height="74" fill="${tone}"/>
        <text x="370" y="${y + 27}" font-size="17" ${SANS} fill="${tone}">${tag}</text><text x="370" y="${y + 58}" font-size="25" ${SERIF} fill="${NAVY}">${text}</text></g>${struck ? `<path id="${p}-${struck}" d="M366 ${y + 50} H640" stroke="${RED}" stroke-width="5" stroke-linecap="round" opacity="0"/>` : ""}`;
    }).join("")}</g>`;
}
const note = (p, id, x, y, w, text, fill = NAVY, color = "#fff") =>
  `<g id="${p}-${id}" opacity="0"><rect x="${x - w / 2}" y="${y}" width="${w}" height="50" rx="25" fill="${fill}"/><text x="${x}" y="${y + 33}" text-anchor="middle" font-size="23" ${SANS} fill="${color}">${text}</text></g>`;

function play(p, t, inside, names, acts) {
  const { L } = start(t);
  L.push(`tl.fromTo("#${p}-scene", { opacity: 0 }, { opacity: 1, duration: 0.3 }, ${t.at});`);
  // The camera moves in slowly while they talk.
  L.push(`tl.fromTo("#${p}-scene", { scale: 1 }, { scale: 1.035, duration: 24, ease: "none", transformOrigin: "50% 60%" }, ${t.at});`);
  names.forEach((name, i) => {
    L.push(`tl.fromTo("#${p}-${name}", { x: ${i ? 60 : -60} }, { x: 0, duration: 0.7, ease: "power2.out" }, ${r2(t.at + 0.05)});`);
    // Out of step with each other, so they do not breathe as one.
    breathe(L, `#${p}-${name}`, t.at + 0.8 + i * 0.6, t, 1.6 + i * 0.3);
  });
  return { svg: shell(p, office(p) + inside), lines: L.join("\n"), stillAt: 1, revealStillAt: 1, acts: acts.map((a) => ({ ...a, show: a.show.map((id) => `${p}-${id}`), hide: a.hide.map((id) => `${p}-${id}`) })) };
}

const shortAnswer = (p, t) => play(p, t, `
    ${person(p, "jessica", "suit", 300, 512, 452, false, "tablet")}
    ${person(p, "dan", "smart-casual", 800, 512, 452, true, "wave")}
    ${note(p, "n1", 550, 60, 300, "One short sentence")}
    ${note(p, "n2", 550, 124, 330, "She has to ask again", GOLD, NAVY)}`, ["jessica", "dan"], [
  act({ jessica: "present", dan: "think" }),
  act({ jessica: "tablet", dan: "present" }, ["n1"]),
  act({ jessica: ["think", "present"], dan: "think" }, ["n2"]),
  act({ jessica: "tablet", dan: ["think", "present"] }),
]);

const buildAnswer = (p, t) => play(p, t, `
    ${board(p, "A FULL ANSWER", [
      { id: "r1", tag: "1 · ANSWER", text: "I usually get in early" },
      { id: "r2", tag: "2 · REASON", text: "because it’s quiet." },
      { id: "r3", tag: "3 · EXAMPLE", text: "Yesterday I finished a report." },
    ])}
    ${person(p, "chris", "smart-casual", 170, 512, 452, false, "present")}
    ${person(p, "dan", "smart-casual", 930, 512, 452, true, "think")}`, ["chris", "dan"], [
  act({ chris: ["thumbsUp", "point"], dan: "think" }, ["r1"]),
  act({ chris: "think", dan: "present" }, ["r2"]),
  act({ chris: ["present", "point"], dan: "think" }),
  act({ chris: "think", dan: ["present", "point"] }, ["r3"]),
  act({ chris: ["thumbsUp", "present"], dan: "thumbsUp" }),
]);

const changeOfPlan = (p, t) => play(p, t, `
    ${board(p, "WHAT DO THEY DO FIRST?", [
      { id: "r1", tag: "FIRST IDEA", text: "Test the microphones", tone: NAVY, struck: "x1" },
      { id: "r2", tag: "A CHANGE", text: "“Can we … first?”", tone: "#8A5A1E" },
      { id: "r3", tag: "THEY AGREE", text: "Name cards first ✓" },
    ])}
    ${person(p, "ryan", "suit", 170, 512, 452, false, "tablet")}
    ${person(p, "chris", "smart-casual", 930, 512, 452, true, "tablet")}`, ["ryan", "chris"], [
  act({ ryan: ["present", "point"], chris: "think" }, ["r1"]),
  act({ ryan: "think", chris: ["tablet", "present"] }, ["r2"]),
  act({ ryan: ["thumbsUp", "tablet"], chris: "thumbsUp" }, ["x1", "r3"]),
]);

export const WORKPLACE_STORY_SCENES = { "wp-short-answer": shortAnswer, "wp-build-answer": buildAnswer, "wp-change-of-plan": changeOfPlan };

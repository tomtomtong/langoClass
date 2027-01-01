// Each actor has a single strip of square frames. Bodies are registered at the
// soles, VIVANA at her centre. Change the viewport in the scene's own timeline
// so hold, seek and replay all select the same pose without a separate timer.
const poses = {
  tommy: ["teach", "present", "magic"],
  jessica: ["ready", "write", "think", "show"],
  ryan: ["boast", "rush", "oops", "approve"],
  chris: ["think", "look", "point", "cheer"],
  dan: ["yawn", "rest", "stretch", "clap"],
  ari: ["ready", "worry", "breathe", "cheer"],
  ira: ["idea", "worry", "read", "encourage"],
  vivana: ["smile", "blink", "curious", "wink", "worry", "calm", "stars", "love"],
};

const frameBox = (frame) => frame + " 0 1 1";
export function sprite(p, name, height, flip = false, initial = 0, extra = null) {
  const size = poses[name].length + (extra?.length || 0);
  const top = name === "vivana" ? -height / 2 : -height;
  // Paint just one cell. A nested SVG would include the entire strip in
  // getBBox(), moving the character's rotation pivot when the frame changes.
  const id = `${p}-pose-${name}`;
  const url = `/assets/autoclass/story-poses/${name}${extra ? "-run" : ""}.${name === "vivana" ? "svg" : "webp"}`;
  return `<defs><pattern id="${id}" width="1" height="1" viewBox="${frameBox(initial)}"><image href="${url}" width="${size}" height="1"/></pattern></defs>
    <rect x="${-height / 2}" y="${top}" width="${height}" height="${height}" fill="url(#${id})"${flip ? ' transform="scale(-1 1)"' : ""}/>`;
}

export function pose(lines, p, name, at, action, extra = []) {
  const index = poses[name].concat(extra).indexOf(action);
  if (index < 0) throw new Error(`Unknown pose for ${name}: ${action}`);
  lines.push(`tl.set("#${p}-pose-${name}", { attr: { viewBox: "${frameBox(index)}" } }, ${+at.toFixed(2)});`);
}

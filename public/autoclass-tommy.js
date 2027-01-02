// Live Uncle Tommy. The existing 360 × 504 poses supply the artwork for a jointed
// character. All anchors, including those for the hands, are in those source pixels.
(() => {
  const rad = Math.PI / 180;
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (n) => Math.max(0, Math.min(1, n));
  const ease = (t) => t * t * (3 - 2 * t);

  // Elbow, wrist, wrist roll, hand. The two arms are independent, in screen order.
  const rest = [128, 277, 118, 324, 0, "rest"];
  const hip = [260, 249, 238, 287, 0, "hip"];
  const present = [122, 275, 98, 249, 0, "palm"];
  const poses = {
    // Arms, head tilt, head position, direction of gaze.
    idle:    [rest, [232,277,242,324,0,"rest"], 0, 0, 0, 0, 0],
    wave:    [[100,250,121,291,0,"hip"], [250,231,267,194,0,"wave"], -5,-3,0,0,0],
    ask:     [[121,265,84,235,4,"palm"], hip, -7,-4,-2,0,-1],
    explain: [present, [238,275,262,249,0,"palm"], 1,0,0,0,0],
    point:   [[107,230,68,216,0,"point"], [236,272,263,264,8,"palm"], 4,0,-1,-6,0],
    idea:    [[97,235,84,194,0,"idea"], hip, -3,0,-3,0,-2],
    listen:  [[133,276,127,321,-8,"rest"], [262,245,251,195,6,"listen"], -11,3,7,2,0],
    read:    [[109,275,99,267,0,"rest"], [251,275,261,267,0,"rest"], 2,0,6,0,4],
    thanks:  [[112,270,151,248,0,"rest"], [248,270,209,248,0,"rest"], -6,-2,5,0,2],
    think:   [[119,266,152,218,0,"think"], hip, -6,0,0,4,-3],
    cheer:   [[104,210,74,172,0,"fist"], [256,210,286,172,0,"fist"], 3,0,-3,0,0],
    praise:  [[115,264,97,238,0,"thumb"], hip, -6,0,0,0,0],
    welcome: [[105,242,72,219,12,"palm"], [255,242,288,219,-12,"palm"], -3,0,-2,0,0],
    curious: [[108,260,83,220,-12,"palm"], [253,250,272,202,11,"palm"], 10,3,1,4,-3],
    wow:     [[106,245,93,199,17,"wave"], [254,245,267,199,-17,"wave"], 0,0,-5,0,-1],
    magic:   [[110,247,81,205,28,"fist"], hip, -5,-3,0,-5,-3],
    repeat:  [[95,242,101,193,-3,"listen"], [265,242,252,193,3,"listen"], -3,0,6,0,0],
    clap:    [[104,274,128,254,21,"listen"], [256,274,232,254,-21,"listen"], 5,1,-1,0,1],
    bravo:   [[110,266,94,223,-7,"thumb"], [250,266,266,223,7,"thumb"], -4,-1,1,0,0],
    go:      [[102,239,78,198,30,"fist"], hip, 6,2,0,0,0],
    laugh:   [[122,273,151,231,54,"fist"], [249,262,216,290,19,"hip"], 8,1,2,0,0],
    bye:     [[100,242,84,200,0,"wave"], [256,224,269,179,0,"wave"], -7,-4,1,0,0],
  };

  // Times are shares of this voice clip. A minimum hold keeps short prompts
  // from interrupting a gesture before the wrists have reached their targets.
  function cuesFor(scene, text, duration) {
    if (!Number.isFinite(duration) || duration < 0.9 || !scene || scene === "story") return [];
    const candidates = [];
    const cue = (at, pose) => {
      if (at === 0 || (1 - at) * duration >= 0.85) candidates.push({ at, pose });
    };
    const spaced = () => {
      const cues = [];
      for (const item of candidates.sort((a,b) => a.at - b.at)) {
        const previous = cues.at(-1);
        if (previous && (previous.pose === item.pose || (item.at - previous.at) * duration < 1.25)) continue;
        cues.push(item);
      }
      return cues;
    };
    const line = text.replace(/<[^>]+>/g, "").trim();
    if (scene === "outro") {
      if (/great job|well done|做得好|好叻|太棒|よくでき/i.test(line)) cue(0, "clap");
      if (duration > 4) cue(0.4, "thanks");
      if (/bye|see you|再見|再见|拜拜|下次見|またね/i.test(line)) cue(duration < 2 ? 0 : 0.68, "bye");
      return spaced();
    }
    if (scene === "intro" && duration > 3) cue(0.41, "welcome");
    else if (scene === "quiz" || scene === "poll") cue(0, "curious");
    else if (scene === "spell" || /let['’]s warm up|加油|熱身|热身|頑張/i.test(line)) cue(0, "go");
    else if (/^(wow|amazing|哇|嘩|わあ)/i.test(line) || (scene === "fact" && /[?？]/.test(line))) cue(0, "wow");
    else if (/^(lovely|ha ha|哈哈|好開心|真開心)/i.test(line)) cue(0, "laugh");
    else if (scene === "teach" && duration > 3.2) cue(0.49, "magic");
    else if (scene === "ask") cue(0, "curious");
    const responses = [
      [/let me hear|your turn|輪到你|到你講|轮到你|聽下你|聞かせ/i, "repeat"],
      [/well done|great job|做得好|講得好|好叻|太棒了|よくでき/i, "bravo"],
      [/say it together|跟我講|跟我说|一齊讀|一起读|いっしょに/i, "go"],
      [/tell me|can you guess|估下|猜猜|知唔知/i, "curious"],
    ];
    for (const [pattern, pose] of responses) {
      const index = line.search(pattern);
      if (index < 0) continue;
      const at = Math.max(0, index / line.length - 0.25 / duration);
      cue(at * duration < 0.85 ? 0 : at, pose);
    }
    if (scene === "speak" && duration > 3.5) cue(0.46, "read");
    return spaced();
  }

  // Registration points sit inside the cuffs. Clip away the surrounding hat,
  // clothing or adjacent fingers when drawing a part from the sheet.
  const parts = {
    body: ["explain",180,0,"M158 209 Q141 211 131 222 L142 229 L140 270 L105 345 L55 405 V504 H310 V401 L250 345 L218 270 L216 228 L228 222 Q210 210 201 209Z"],
    head: ["idle",176,207,"M0 0 H360 V208 L195 206 Q178 213 160 207 L158 211 H0Z"],
    rest: ["idle",116,322,"M100 313 L134 320 L131 334 L127 334 Q128 368 120 359 L119 352 L114 359 L118 371 L111 375 L103 364 L91 346Z"],
    hip: ["ask",238,281,"M224 268 Q239 268 255 289 L231 308 L226 307 L217 296 L217 285Z"],
    palm: ["explain",98,249,"M31 208 H103 L113 243 Q112 259 89 269 L34 252Z"],
    wave: ["wave",260,193,"M241 189 L250 141 L280 124 L306 155 L276 205Z"],
    point: ["point",67,215,"M5 181 L70 189 Q78 211 66 238 L12 233Z"],
    listen: ["listen",259,200,"M245 201 L233 192 L234 183 L240 179 L240 147 L253 137 L276 137 L282 196 L257 210Z"],
    idea: ["idea",83,194,"M67 183 L69 163 L80 154 L86 151 L86 133 Q91 125 95 135 L96 160 Q106 164 100 184 L101 194 Q82 206 66 196Z"],
    think: ["think",171,221,"M159 204 L165 201 L165 194 Q155 179 165 183 L176 195 L203 182 Q213 182 202 193 L199 197 L201 200 L199 218 L182 236 L157 216Z"],
    fist: ["cheer",59,174,"M26 151 L47 132 L60 138 L67 147 L67 154 L73 155 L71 168 L50 185 L29 172Z"],
    thumb: ["praise",101,242,"M96 197 L97 171 Q103 166 110 174 L112 198 Q129 220 123 238 Q106 264 84 250 Q69 227 84 204Z"],
    book: ["read",180,264,"M104 211 L121 201 L180 221 L239 198 L264 209 L254 243 Q284 267 256 286 L238 282 L180 304 L120 284 Q85 296 87 260 L107 242Z"],
    heart: ["thanks",180,250,"M147 238 L157 231 L169 231 L199 225 L210 239 Q229 250 216 272 L202 276 L183 260 L163 270 Q134 264 147 238Z"],
  };
  const atlas = new Map();
  function load(src) {
    if (!atlas.has(src)) {
      const image = new Image();
      image.src = src;
      atlas.set(src, image);
    }
    return atlas.get(src);
  }

  // Interpolate in elbow space so a hand travelling from the hip to above
  // the shoulder swings out around the joint instead of crossing through it.
  function arm(a, b, side, t, reach) {
    const lift = Math.sin(Math.PI * reach);
    // As the palm comes up to the ear, lead with the elbow so the fingers
    // pass beside the cheek rather than across the eyes.
    const listening = a[5] === "listen" || b[5] === "listen";
    const clearance = listening ? 31 * (b[5] === "listen" ? reach : 1 - reach) : 0;
    const x = mix(a[0], b[0], t) + side * (5 + clearance) * lift;
    const y = mix(a[1], b[1], t) + 4 * lift;
    const angle = p => Math.atan2((p[2]-p[0])*side, p[3]-p[1]);
    const length = p => Math.hypot(p[2]-p[0], p[3]-p[1]);
    const next = reach >= 0.5;
    const part = next ? b : a;
    let delta = angle(b) - angle(a);
    if (Math.abs(delta) > Math.PI && Math.abs(angle(a)) > 1 && Math.abs(angle(b)) > 1) {
      delta -= Math.sign(delta) * 2 * Math.PI;
    }
    const turn = angle(a) + delta * reach;
    const radius = mix(length(a),length(b),reach);
    const roll = mix(a[4], b[4], reach) - side * delta * (reach - Number(next)) / rad;
    return [x,y,x + side*radius*Math.sin(turn),y + radius*Math.cos(turn),roll,part[5]];
  }

  function drawPart(ctx, images, part, x, y, rotation = 0, mirror = false) {
    const [name, pivotX, pivotY, clip] = parts[part];
    const image = images[name];
    if (!image?.naturalWidth) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation * rad);
    if (mirror) ctx.scale(-1, 1);
    ctx.translate(-pivotX, -pivotY);
    ctx.clip(clip);
    ctx.drawImage(image, 0, 0);
    ctx.restore();
  }
  for (const part of Object.values(parts)) part[3] = new Path2D(part[3]);

  function sleeve(ctx, x, y, u, v, width) {
    const angle = Math.atan2(v - y, u - x);
    const dx = Math.sin(angle) * width / 2, dy = -Math.cos(angle) * width / 2;
    const shade = ctx.createLinearGradient(x - dx, y - dy, x + dx, y + dy);
    shade.addColorStop(0, "#111a3e");
    shade.addColorStop(0.58, "#203466");
    shade.addColorStop(1, "#18254e");
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.strokeStyle = shade;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  }

  // Left and right brow lift, eye widening and colour in the cheeks.
  const expression = {
    ask: [3,-2,0,0], curious: [5,-4,0.3,0], think: [-3,3,0,0],
    listen: [2,2,0.25,0], repeat: [4,4,0.45,0], wow: [5,5,1,0.7],
    magic: [4,1,0.5,0.25], go: [-3,-3,0.2,0.4], welcome: [3,3,0.2,0.5],
    bravo: [2,2,0,0.9], clap: [3,3,0,0.8], laugh: [3,3,0,1],
    thanks: [1,1,0,0.8], bye: [2,4,0,0.75], cheer: [4,4,0,1],
  };
  const neutral = [0,0,0,0];
  function brow(ctx, x, y, lift, side) {
    if (Math.abs(lift) < 0.1) return;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(side,1);
    // The outside ends stay planted at the hairline.
    const skin = ctx.createLinearGradient(0,-7,0,9);
    skin.addColorStop(0,"#f6ccb3");
    skin.addColorStop(0.55,"#f5c2a8");
    skin.addColorStop(1,"#e7a187");
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(-19,-3);
    ctx.quadraticCurveTo(-6,-11,side < 0 ? 13 : 15,-1);
    ctx.lineTo(side < 0 ? 14 : 18,8);
    ctx.quadraticCurveTo(6,1,-19,3);
    ctx.fill();
    const ink = ctx.createLinearGradient(0,-5-lift,0,4-lift);
    ink.addColorStop(0,"#995d43");
    ink.addColorStop(1,"#5b3429");
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(14,6);
    ctx.quadraticCurveTo(7,-7-lift,-11,-5-lift);
    ctx.quadraticCurveTo(-17,-1-lift,-12,1-lift);
    ctx.quadraticCurveTo(5,1-lift,14,6);
    ctx.fill();
    ctx.restore();
  }

  function eye(ctx, face, x, y, lookX, lookY, blink, flip, wide, blush) {
    // Leave the original eyes untouched when looking at the class.
    if (!lookX && !lookY && !blink && !wide && !blush) return;
    ctx.save();
    ctx.translate(x, y);
    if (flip) ctx.scale(-1,1);
    if (blush) {
      ctx.save();
      ctx.translate(-7,14);
      ctx.scale(1,0.52);
      const cheek = ctx.createRadialGradient(0,0,1,0,0,14);
      cheek.addColorStop(0,"rgba(255,80,90,0.58)");
      cheek.addColorStop(1,"rgba(255,80,90,0)");
      ctx.fillStyle = cheek;
      ctx.globalAlpha = blush;
      ctx.fillRect(-14,-14,28,28);
      ctx.restore();
    }
    if (wide > 0.01) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0,-1,17,12+wide*2,0,0,Math.PI*2);
      ctx.clip();
      if (flip) ctx.scale(-1,1);
      ctx.drawImage(face, x-17,y-13,34,24,-17,-13-wide*3,34,24+wide*4);
      ctx.restore();
    }
    if (lookX || lookY || wide) {
      ctx.save();
      ctx.scale(1,1+wide*0.2);
      ctx.clip(new Path2D("M-12 1 C-8 -9 8 -13 13 -1 C14 11 -9 13 -12 1Z"));
      const shade = ctx.createLinearGradient(0,-8,0,9);
      shade.addColorStop(0,"#975742");
      shade.addColorStop(0.35,"#e8ded0");
      shade.addColorStop(1,"#fff8ef");
      ctx.fillStyle = shade;
      ctx.fillRect(-15,-11,30,24);
      ctx.translate(3 + (flip ? -lookX : lookX), lookY);
      ctx.beginPath();
      ctx.ellipse(0,0,7.5,9.1,0,0,2*Math.PI);
      ctx.clip();
      ctx.drawImage(face,145,147,15,18,-7.5,-9,15,18);
      if (wide > 0.3) {
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(-2,3,wide*1.65,0,2*Math.PI);
        ctx.fill();
      }
      ctx.restore();
    }
    if (blink > 0) {
      ctx.beginPath();
      ctx.ellipse(0,-1,17,12,0,0,Math.PI*2);
      ctx.clip();
      const skin = ctx.createRadialGradient(0,6,3,0,6,25);
      skin.addColorStop(0,"#fac4a9");
      skin.addColorStop(1,"#ea9a7f");
      ctx.fillStyle = skin;
      ctx.fillRect(-19,-15,38,31);
      ctx.strokeStyle = "#592a1e";
      ctx.lineCap = "round";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-14,3);
      ctx.quadraticCurveTo(-2,blink === 1 ? -8 : 8,13,1);
      ctx.stroke();
    }
    ctx.restore();
  }

  // The wand is held behind the fist, with the tip following the wrist roll.
  function wand(ctx, x, y, roll, amount, age) {
    ctx.save();
    ctx.translate(x-10,y-11);
    ctx.rotate((roll-50)*rad);
    ctx.scale(amount,amount);
    ctx.lineCap = "round";
    ctx.strokeStyle = "#512c73";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0,17);
    ctx.lineTo(0,-71);
    ctx.stroke();
    ctx.strokeStyle = "#f7b648";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.translate(0,-74);
    const star = (x, y, size, points) => {
      ctx.beginPath();
      for (let i=0; i<points*2; i++) {
        const a = Math.PI * i / points;
        const r = size * (i%2 ? 0.46 : 1);
        ctx.lineTo(x + Math.sin(a)*r, y - Math.cos(a)*r);
      }
      ctx.closePath();
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#dc7b18";
      ctx.lineWidth = size*0.17;
      ctx.stroke();
      ctx.fillStyle = "#ffe56b";
      ctx.fill();
    };
    star(0,0,16,5);
    for (let i=0; i<3; i++) {
      const phase = (age*0.9+i/3)%1;
      star((i===0 ? -1 : 1)*(17+phase*11), 12*i-11-phase*30, 5*Math.sin(phase*Math.PI),4);
    }
    ctx.restore();
  }

  function mouth(ctx, openness, round) {
    if (openness < 0.045) return;
    ctx.save();
    ctx.translate(175, 188.5);
    const w = (12 + 5 * openness) * (1 - 0.36 * round);
    const h = 1 + 11.2 * openness;
    ctx.beginPath();
    ctx.moveTo(-w, -1);
    ctx.quadraticCurveTo(0, -1 - 3 * openness, w, -1);
    ctx.bezierCurveTo(w * 0.76,h * 1.24,-w * 0.76,h * 1.24,-w,-1);
    ctx.closePath();
    ctx.strokeStyle = "#c06a57";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.clip();
    const shade = ctx.createLinearGradient(0,-2,0,h);
    shade.addColorStop(0, "#3a0c0c");
    shade.addColorStop(1, "#a12828");
    ctx.fillStyle = shade;
    ctx.fillRect(-20,-6,40,24);
    ctx.fillStyle = "#ee7879";
    ctx.beginPath();
    ctx.ellipse(0,h*0.91,w*0.66,h*0.37,0,0,Math.PI*2);
    ctx.fill();
    if (openness > 0.25 && round < 0.7) {
      ctx.fillStyle = "#fff4df";
      ctx.fillRect(-w * 0.6,-5,w * 1.2,5 + openness * 0.45);
    }
    ctx.restore();
  }

  // Measure only Tommy's current recording. Decoding off the playback path keeps
  // media controls, cross-origin audio and the original speaker volume untouched.
  const levels = new WeakMap();
  function analyse(audio, context) {
    if (!context || levels.has(audio)) return;
    const url = audio.currentSrc || audio.src;
    if (!url || (!/^(data|blob):/.test(url) && new URL(url, location.href).origin !== location.origin)) return;
    levels.set(audio, null);
    fetch(url, { cache: "force-cache" }).then(r => r.arrayBuffer()).then(b => context.decodeAudioData(b)).then(buffer => {
      const samples = buffer.getChannelData(0);
      const size = Math.round(buffer.sampleRate * 0.025);
      const energy = new Float32Array(Math.ceil(samples.length / size));
      let peak = 0.01;
      for (let i = 0; i < energy.length; i++) {
        let sum = 0;
        for (let j = i*size; j < Math.min(samples.length,(i+1)*size); j++) sum += samples[j] * samples[j];
        peak = Math.max(peak, energy[i] = Math.sqrt(sum / size));
      }
      for (let i = 0; i < energy.length; i++) energy[i] = clamp((energy[i] / peak - 0.022) * 2.3) ** 0.66;
      levels.set(audio, energy);
    }).catch(() => {}); // A time-based articulation still works on unsupported codecs.
  }

  function create(canvas, src) {
    const ctx = canvas.getContext("2d");
    canvas.width = 540;
    canvas.height = 756;
    ctx.scale(1.5,1.5);
    const images = {};
    for (const [name] of Object.values(parts)) images[name] ||= load(src(name));
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let audio, frame, lastTime, paused = false, disposed = false;
    let time = 0, changed = 0, nextBlink = 2.35, jaw = 0, accent = 0;
    let pose = "idle", target = poses.idle, current = target, from = target;
    let book = 0, heart = 0, fromBook = 0, fromHeart = 0;
    let face = neutral, fromFace = neutral, spark = 0, fromSpark = 0;
    let line, basePose = pose;

    function move(name) {
      if (canvas.dataset.pose !== name) canvas.dataset.pose = name;
      if (pose === name) return;
      from = current;
      fromFace = face;
      fromBook = book;
      fromHeart = heart;
      fromSpark = spark;
      pose = name;
      changed = time;
      target = poses[name] || poses.idle;
    }

    function tick(now) {
      frame = 0;
      if (disposed || !canvas.isConnected) return;
      const dt = Math.min(0.065, (now - (lastTime ?? now)) / 1000);
      time += dt;
      lastTime = now;
      const still = reduced.matches;
      if (line && audio && Number.isFinite(audio.duration) && audio.duration > 0) {
        line.cues ??= cuesFor(line.scene, line.text, audio.duration);
        const share = audio.currentTime / audio.duration;
        let nextPose = basePose;
        for (const item of line.cues) if (share >= item.at) nextPose = item.pose;
        move(nextPose);
      }
      const age = time - changed;
      const t = still ? 1 : ease(clamp(age / 0.54));
      const reach = still ? 1 : ease(clamp((age - 0.045) / 0.55));
      const head = still ? 1 : ease(clamp(age / 0.43));
      const playing = !paused && audio && !audio.paused && !audio.ended && audio.readyState >= 2;
      const clock = playing ? audio.currentTime : 0;
      const energy = playing && levels.get(audio);
      const level = !playing ? 0 : energy ? energy[Math.floor((clock+0.038)*40)] || 0
        : clamp(0.46 + 0.34*Math.sin(clock*29) + 0.2*Math.sin(clock*17));
      jaw = mix(jaw, level, 1 - Math.exp(-dt * (level > jaw ? 32 : 23)));
      accent = mix(accent, jaw, 1 - Math.exp(-dt * 7));
      const breath = still ? 0 : Math.sin(time*2.15);
      const beat = still ? 0 : Math.sin(time*4.3) * accent;
      const gesture = (key) => !still && pose === key ? reach : 0;
      if (time > nextBlink + 0.16) nextBlink = time + 2.6 + Math.sin(time*1.26);
      let blink = !still && time >= nextBlink && time < nextBlink + 0.118 ? 0.8 : 0;
      const smile = ["thanks","cheer","laugh"].includes(pose) ||
        (pose === "clap" && age < 1.35) || (pose === "bravo" && age < 0.88);
      if (smile && head > 0.55) blink = 1;
      const wink = (pose === "praise" || pose === "bye") && head > 0.65 && age < 0.95;
      book = mix(fromBook, +(pose === "read"), reach);
      heart = mix(fromHeart, +(pose === "thanks"), reach);
      spark = mix(fromSpark, +(pose === "magic"), reach);
      face = (expression[pose] || neutral).map((value,i) => mix(fromFace[i],value,head));
      const [leftBrow,rightBrow,wide,blush] = face;
      const pulses = (count, speed) => Math.sin(Math.PI*clamp((age-0.45)*speed/count)*count)**2;
      const clap = gesture("clap") * pulses(3,2.6);
      const nod = gesture("bravo") * pulses(2,2.1);
      const laugh = gesture("laugh") * pulses(3,3.1);
      const pump = gesture("go") * pulses(2,1.65);
      const flick = gesture("magic") * pulses(1,1.4);
      const shrug = gesture("curious") * pulses(1,0.85);

      current = target.map((v,i) => {
        if (i > 1) return mix(from[i],v,head);
        const side = i ? 1 : -1;
        const [ex,ey,x,y,roll,part] = arm(from[i],v,side,t,reach);
        const swing = gesture("bye") * Math.sin(age*8+i*1.4);
        const lift = nod*7 + shrug*10 + (!i ? pump*29+flick*9 : 0);
        return [ex-side*clap*11,ey-lift*0.55,x-side*clap*25+swing*6,
          y-lift+clap*5+laugh*3,roll+swing*19-side*clap*16-(!i ? flick*14 : 0),part];
      });
      if (images.idle.naturalWidth && images.explain.naturalWidth) {
        ctx.clearRect(0,0,360,504);
        const hands = current.slice(0,2).map(([ex,ey,x,y,roll,part],i) => {
          const side = i ? 1 : -1;
          const wave = i ? gesture("wave") : 0;
          const push = i ? 0 : gesture("point") * (Math.cos(age*4) - 1) * 3;
          x += wave * 4 * Math.sin(age*7) - push;
          y += beat * 5 + wave * 2 * Math.sin(age*4.5);
          roll += wave * (13*Math.sin(age*7.6) - 6) + beat * 4;
          if (part === "palm") y += breath * 3;
          const grip = ease(clamp((book - 0.18) / 0.28));
          x = mix(x,180 + side * 81 * (0.84 + book * 0.16),grip);
          y = mix(y,271 + (1-book)*65 + breath*2,grip);
          const palms = ease(clamp((heart - 0.16) / 0.28));
          x = mix(x,180 + side * 29,palms);
          y = mix(y,250 + (1-heart)*30,palms);
          sleeve(ctx,180+side*34,230,ex,ey,29);
          return {ex,ey,x,y,roll,part,side};
        });
        ctx.fillStyle = "#bf7255";
        ctx.fillRect(162,187,32,29);
        drawPart(ctx,images,"body",180,0);
        // Head turns first. A blink or a shift of gaze can finish before the wrist settles.
        ctx.save();
        const bow = gesture("thanks") * Math.sin(Math.min(1,age/1.35)*Math.PI)*7;
        ctx.translate(176+current[3],207+current[4]+breath*1.6+beat*3+bow+nod*8+laugh*6-pump*3+clap*3);
        ctx.rotate((current[2]+breath*0.85+beat*2.2-laugh*5+shrug*4)*rad);
        ctx.translate(-176,-207);
        drawPart(ctx,images,"head",176,207);
        brow(ctx,152,131,leftBrow,-1);
        brow(ctx,202,130,rightBrow,1);
        eye(ctx,images.idle,149,156,current[5],current[6],blink,false,wide,blush);
        eye(ctx,images.idle,203,155,current[5],current[6],wink ? 1 : blink,true,wide,blush);
        const round = pose === "wow" ? 1 : ["ask","curious"].includes(pose) ? 0.64 : 0.24;
        mouth(ctx,jaw,clamp(round+0.34*Math.sin(clock*12)));
        ctx.restore();

        for (const {ex,ey,x,y,roll,part,side} of hands) {
          sleeve(ctx,ex,ey,x,y,29);
          if (book < 0.39 && heart < 0.39) {
            if (side < 0 && spark > 0.5) wand(ctx,x,y,roll,ease((spark-0.5)*2),still ? 0 : age);
            const mirror = (side === 1) !== ["hip","wave","listen"].includes(part);
            drawPart(ctx,images,part,x,y,roll,mirror);
          }
        }
        if (book > 0) {
          ctx.save();
          ctx.translate(180,271 + (1-book)*65 + breath*2);
          ctx.scale(0.84+book*0.16,0.68+book*0.32);
          ctx.globalAlpha = ease(clamp((book-0.31)*6.5));
          drawPart(ctx,images,"book",0,0);
          ctx.restore();
        }
        if (heart > 0) {
          ctx.save();
          ctx.globalAlpha = ease(clamp((heart-0.31)*6.5));
          drawPart(ctx,images,"heart",180,250+(1-heart)*30);
          ctx.restore();
        }
      }
      if (!paused && (!still || playing || jaw > 0.01)) wake();
    }
    function wake() {
      if (!frame && !paused && !disposed) frame = requestAnimationFrame(tick);
    }
    reduced.addEventListener("change",wake);
    // With reduced motion a pose may settle before its hand or prop arrives.
    const pending = Object.values(images).filter(image => !image.complete);
    for (const image of pending) image.addEventListener("load", wake, { once: true });
    return {
      pose(name) {
        basePose = name;
        if (!line) move(name);
        wake();
      },
      voice(el, context, scene, text) {
        audio?.removeEventListener("playing",wake);
        audio = el;
        line = audio && scene && text ? { scene, text } : null;
        if (audio) {
          analyse(audio,context);
          audio.addEventListener("playing",wake);
        }
        wake();
      },
      pause(value) {
        paused = value;
        lastTime = undefined;
        if (paused) {
          cancelAnimationFrame(frame);
          jaw = 0;
          tick(performance.now());
          lastTime = undefined;
        } else wake();
      },
      destroy() {
        disposed = true;
        cancelAnimationFrame(frame);
        audio?.removeEventListener("playing",wake);
        reduced.removeEventListener("change",wake);
        for (const image of pending) image.removeEventListener("load", wake);
      },
    };
  }
  window.LangoTommy = { create, analyse };
})();

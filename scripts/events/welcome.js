// scripts/events/welcome.js  —  v5.1  Premium full-size welcome card (GoatBot)
// Background / text / picture = fixed image. ONLY the glowing circles rotate (GIF).
// Author: Zihad (updated with safe bot nickname sync)
// Optional: put your own .jpg/.png/.webp images in  scripts/events/welcome_bg/  — they get mixed into the random backgrounds.

// fix: "process.stderr.clearLine is not a function" on hosts without a terminal
["clearLine", "cursorTo", "moveCursor", "clearScreenDown"].forEach(k => {
  if (typeof process.stderr[k] !== "function") process.stderr[k] = () => true;
  if (typeof process.stdout[k] !== "function") process.stdout[k] = () => true;
});

const path = require("path");
let createCanvas, loadImage, axios, fs;
try { ({ createCanvas, loadImage } = require("canvas")); } catch (e) { console.log("[welcome] canvas missing:", e.message); }
try { axios = require("axios"); } catch (e) { console.log("[welcome] axios missing:", e.message); }
try { fs = require("fs-extra"); } catch (e) {
  const nfs = require("fs");
  fs = Object.assign({}, nfs, {
    ensureDir: async d => nfs.mkdirSync(d, { recursive: true }),
    writeFile: (p, b) => nfs.promises.writeFile(p, b),
    remove: p => nfs.promises.unlink(p)
  });
}
console.log("[welcome] v5.1 file loaded OK");

const W = 1000, H = 560, TAU = Math.PI * 2, FRAMES = 12, DELAY = 40, OW = 800, OH = 448;
const CX = 250, CY = 280, AR = 120; // avatar centre + radius
const NICKNAME_COOLDOWN_MS = 120000; // 2 minutes per thread to avoid rate-limit / action blocks

function getEncoder() {
  try { const E = require("gif-encoder-2"); return { type: 2, E }; } catch (e) { }
  try { const E = require("gifencoder"); return { type: 1, E }; } catch (e) { }
  return null;
}

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function fit(ctx, text, maxW, size, weight = "bold") { let s = size; do { ctx.font = `${weight} ${s}px sans-serif`; s -= 2; } while (ctx.measureText(text).width > maxW && s > 16); }

/* ---------- Japan street scenes (drawn with code, a different one every time) ---------- */
const rgba = (hex, a) => { const [r, g, b] = hexRgb(hex); return `rgba(${r},${g},${b},${a})`; };
function blob(ctx, x, y, r, col, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(0.6, rgba(col, a * 0.7)); g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}

const SCENES = [
  { // 1  sakura street, blue sky
    sky: ["#2f78d8", "#8fc4fb", "#e6f3ff"], cloud: "soft", cloudCol: "#ffffff", far: "#d3e0f0", near: "#f3f6fb", win: "#9dbfe3",
    signs: ["#e8505b", "#f4b400", "#2f9e8f", "#3b6fd4"], bl: ["#ffffff", "#ffe4ee", "#ffc3d9"], trunk: "#463638",
    ground: "#dde2ea", road: "#8c96a6", line: "#ffffff", fence: "#3cc0ae", sign: true, over: true, petals: "#ffd8e6", a: "#ffb3cf", b: "#8fc4ff"
  },
  { // 2  summer, giant clouds, power lines
    sky: ["#1b73e6", "#5fb4ff", "#bfe6ff"], cloud: "big", cloudCol: "#ffffff", cloudShade: "#9fbde0", far: "#c4d5e8", near: "#eef2f7", win: "#8fb3d9",
    signs: ["#ef6a4c", "#f2c230", "#3aa6b9", "#5a7fd6"], bl: ["#2f7d3c", "#4fa84e", "#86c850"], trunk: "#3b2f2a", hedge: true,
    ground: "#cfd5dc", road: "#7b8592", line: "#ffffff", line2: "#f5c518", fence: "#35b5b0", over: false, petals: null, a: "#7dd3fc", b: "#fde68a"
  },
  { // 3  pastel anime city
    sky: ["#aab3e0", "#d4d8f3", "#f0f1fb"], cloud: "soft", cloudCol: "#f6f4ff", far: "#a9afd3", tall: true, near: "#dfe1f2", win: "#9aa3cf",
    signs: ["#d9a79a", "#c98f86", "#8e9ad0", "#e8c8b8"], bl: ["#ffffff", "#f1e9ff", "#e0d4ff"], trunk: "#6b5e78",
    ground: "#c9c8e2", road: "#b3b2d6", line: "#e8e6f7", fence: null, over: true, petals: "#f3eaff", a: "#c4b5fd", b: "#fbcfe8", haze: 0.35
  },
  { // 4  sunset
    sky: ["#2d2468", "#d9507c", "#ffb870"], sun: [0.62, 0.58, "#ffe2a6"], cloud: "soft", cloudCol: "#ffc7a8", far: "#6a4a7c", near: "#3a2b50", win: "#6a5a90",
    lit: true, litCol: "#ffd27a", signs: ["#ff6b81", "#ffb347", "#6ec6ff"], bl: ["#ffe0ea", "#ffb3cb", "#ff8fb3"], trunk: "#2c1f33",
    ground: "#5a4670", road: "#43355a", line: "#ffd7a8", fence: "#d98ba0", over: true, petals: "#ffc2d6", a: "#ffb470", b: "#ff7aa8", pole: "#1f1630", wire: "#1f1630"
  },
  { // 5  twilight night, lamps and neon
    sky: ["#070b2b", "#2a2c76", "#6b4aa0"], stars: true, sun: [0.2, 0.2, "#cfd8ff"], cloud: "none", far: "#171c4d", near: "#0f1336", win: "#2a3070",
    lit: true, litCol: "#ffe08a", neon: true, lamps: true, signs: ["#ff4fa3", "#3ee0ff", "#ffd24a", "#9b6bff"], bl: ["#efe4ff", "#cdb8ff", "#a9b5ff"], trunk: "#1a1630",
    ground: "#1b1f4a", road: "#141838", line: "#c9cfff", fence: "#6a78ff", over: true, petals: "#e5dcff", a: "#a5b4fc", b: "#f0abfc", pole: "#0b0e26", wire: "#0b0e26"
  },
  { // 6  misty morning
    sky: ["#8fb8dc", "#cfe2f0", "#f6fafc"], cloud: "soft", cloudCol: "#ffffff", far: "#c2d2e0", near: "#e5ecf2", win: "#a8bfd4",
    signs: ["#e5707a", "#f2c46b", "#6cc3b3", "#7a9be0"], bl: ["#ffffff", "#f6eff8", "#ecdff2"], trunk: "#5a4b50",
    ground: "#d4dbe3", road: "#a7b2be", line: "#ffffff", fence: "#7fcfc4", sign: true, over: true, petals: "#ffffff", a: "#bfdbfe", b: "#fbcfe8", haze: 0.4
  },
  { // 7  golden afternoon
    sky: ["#5aa0e8", "#f7c98a", "#ffe9c4"], sun: [0.7, 0.55, "#fff1c4"], cloud: "soft", cloudCol: "#fff3dd", far: "#e0c9b0", near: "#f6e8d6", win: "#c9a98a",
    signs: ["#e2574c", "#f0a830", "#3f9e8f", "#4b78c8"], bl: ["#fff0f4", "#ffd2e0", "#ffb0c8"], trunk: "#4a3532",
    ground: "#e6d8c6", road: "#9a8f88", line: "#ffffff", fence: "#4cb8a5", sign: true, over: true, petals: "#ffd9e4", a: "#ffc8a0", b: "#ff9fb8"
  }
];

function clouds(ctx, R, S) {
  if (S.cloud === "none") return;
  const big = S.cloud === "big", n = big ? 3 : 4;
  for (let c = 0; c < n; c++) {
    const cx = R() * W, cy = H * (big ? 0.14 + R() * 0.3 : 0.08 + R() * 0.3), sc = big ? 1 + R() * 0.8 : 0.6 + R() * 0.6, pts = [];
    for (let i = 0; i < (big ? 24 : 12); i++) pts.push([cx + (R() - 0.5) * 300 * sc, cy + (R() - 0.5) * (big ? 100 : 40) * sc, (big ? 34 + R() * 70 : 30 + R() * 50) * sc]);
    if (big) pts.forEach(([x, y, r]) => blob(ctx, x + 8, y + 16, r, S.cloudShade, 0.5));
    pts.forEach(([x, y, r]) => blob(ctx, x, y, r, S.cloudCol, big ? 0.95 : 0.55));
  }
}

function skyline(ctx, R, S, base, hMin, hMax) {
  let x = -30;
  while (x < W) {
    const w = 34 + R() * 66; let h = hMin + R() * (hMax - hMin);
    if (S.tall && R() > 0.72) h *= 1.9;
    ctx.fillStyle = rgba(S.far, 0.85); ctx.fillRect(x, base - h, w, h + 4);
    for (let wy = base - h + 8; wy < base - 6; wy += 12) for (let wx = x + 5; wx < x + w - 6; wx += 10) if (R() > 0.4) {
      ctx.fillStyle = S.lit && R() > 0.45 ? rgba(S.litCol, 0.8) : rgba(S.win, 0.4); ctx.fillRect(wx, wy, 5, 6);
    }
    x += w + R() * 6;
  }
}

function blocks(ctx, R, S, base, vx) {
  let x = -20;
  while (x < W) {
    const w = 70 + R() * 90, dx = Math.abs(x + w / 2 - vx);
    if (dx < 70) { x += w + 4; continue; }
    const h = (110 + R() * 150) * (0.5 + 0.5 * Math.min(1, dx / (W / 2)));
    ctx.fillStyle = S.near; ctx.fillRect(x, base - h, w, h);
    ctx.fillStyle = "rgba(0,0,0,0.07)"; ctx.fillRect(x + w - 6, base - h, 6, h);
    for (let y = base - h + 16; y < base - 44; y += 26) {
      ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.fillRect(x, y + 15, w, 3);
      for (let wx = x + 8; wx < x + w - 16; wx += 22) {
        ctx.fillStyle = S.lit ? (R() > 0.4 ? rgba(S.litCol, 0.9) : rgba(S.win, 0.6)) : rgba(S.win, 0.7); ctx.fillRect(wx, y, 14, 12);
      }
    }
    const sc = S.signs[Math.floor(R() * S.signs.length)];
    ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.fillRect(x, base - 36, w, 36);
    ctx.fillStyle = sc; ctx.fillRect(x + 4, base - 34, w - 8, 14);
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(x + 4, base - 34, w - 8, 3);
    if (S.neon) blob(ctx, x + w / 2, base - 27, 60, sc, 0.45);
    x += w + 4 + R() * 8;
  }
}

function road(ctx, S, hy, vx) {
  const kL = 1.5, kR = 1.7, L = y => vx - (y - hy) * kL, Rr = y => vx + (y - hy) * kR;
  const poly = () => { ctx.beginPath(); ctx.moveTo(L(hy) - 2, hy); ctx.lineTo(Rr(hy) + 2, hy); ctx.lineTo(Rr(H), H); ctx.lineTo(L(H), H); ctx.closePath(); };
  ctx.fillStyle = S.ground; ctx.fillRect(0, hy, W, H - hy);
  ctx.fillStyle = S.road; poly(); ctx.fill();
  const g = ctx.createLinearGradient(0, hy, 0, H); g.addColorStop(0, "rgba(255,255,255,0.18)"); g.addColorStop(1, "rgba(0,0,0,0.12)");
  ctx.fillStyle = g; poly(); ctx.fill();
  // centre dashes
  ctx.fillStyle = rgba(S.line2 || S.line, 0.85);
  for (let j = 0; j < 8; j++) {
    const y0 = hy + (H - hy) * Math.pow(j / 8, 1.7) * 0.78 + 4, y1 = hy + (H - hy) * Math.pow((j + 0.55) / 8, 1.7) * 0.78 + 4;
    if (y1 > H * 0.8) break;
    const h0 = 0.8 + (y0 - hy) * 0.012, h1 = 0.8 + (y1 - hy) * 0.012, c0 = (L(y0) + Rr(y0)) / 2, c1 = (L(y1) + Rr(y1)) / 2;
    ctx.beginPath(); ctx.moveTo(c0 - h0, y0); ctx.lineTo(c0 + h0, y0); ctx.lineTo(c1 + h1, y1); ctx.lineTo(c1 - h1, y1); ctx.closePath(); ctx.fill();
  }
  // zebra crossing
  const y1 = H * 0.82, y2 = H * 0.9; ctx.fillStyle = rgba(S.line, 0.92);
  for (let i = 0; i < 9; i++) {
    const u0 = 0.04 + i * 0.105, u1 = u0 + 0.06;
    ctx.beginPath();
    ctx.moveTo(L(y1) + (Rr(y1) - L(y1)) * u0, y1); ctx.lineTo(L(y1) + (Rr(y1) - L(y1)) * u1, y1);
    ctx.lineTo(L(y2) + (Rr(y2) - L(y2)) * u1, y2); ctx.lineTo(L(y2) + (Rr(y2) - L(y2)) * u0, y2);
    ctx.closePath(); ctx.fill();
  }
  return { L, Rr };
}

function fence(ctx, S, rd, hy) {
  if (!S.fence) return;
  ctx.strokeStyle = S.fence; ctx.fillStyle = S.fence; ctx.lineCap = "round";
  let px = null;
  for (let i = 1; i <= 14; i++) {
    const s = i / 14, y = hy + (H - hy) * s * s, x = rd.L(y) - 4 - s * 18, h = 6 + s * 46;
    ctx.fillRect(x - 1.5 - s * 2, y - h, 3 + s * 4, h);
    if (px) { ctx.lineWidth = 1.5 + s * 4; ctx.beginPath(); ctx.moveTo(px[0], px[1]); ctx.lineTo(x, y - h); ctx.stroke(); }
    px = [x, y - h];
  }
}

function poles(ctx, R, S, hy) {
  const pc = S.pole || "#4a505e", xs = [-90, W * (0.09 + R() * 0.08), W * (0.88 + R() * 0.06), W + 90];
  const arms = [[36, [-42, -21, 0, 21, 42]], [66, [-34, 0, 34]]];
  ctx.lineCap = "round"; ctx.lineWidth = 1.3; ctx.strokeStyle = rgba(S.wire || "#2a2f3c", 0.8);
  for (let i = 0; i < xs.length - 1; i++) arms.forEach(([ay, offs]) => offs.forEach(o => {
    const sag = 20 + R() * 14; ctx.beginPath(); ctx.moveTo(xs[i] + o, ay);
    ctx.quadraticCurveTo((xs[i] + xs[i + 1]) / 2 + o, ay + sag * 2, xs[i + 1] + o, ay); ctx.stroke();
  }));
  xs.forEach((x, i) => {
    if (x < 0 || x > W) return;
    const w = 8 + (i % 2) * 2; ctx.fillStyle = rgba(pc, 0.95);
    ctx.fillRect(x - w / 2, -10, w, hy + 50); ctx.fillRect(x - 48, 32, 96, 5); ctx.fillRect(x - 40, 62, 80, 5);
    [-42, -21, 0, 21, 42].forEach(o => ctx.fillRect(x + o - 3, 28, 6, 6));
  });
}

function lampSign(ctx, hy) {
  const x = W * 0.3, top = H * 0.2;
  ctx.fillStyle = "#e7ecf2"; ctx.fillRect(x - 4, top, 8, hy + 60 - top);
  ctx.strokeStyle = "#e7ecf2"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, top + 18); ctx.quadraticCurveTo(x, top - 6, x + 70, top - 4); ctx.stroke();
  const sx = x + 96, sy = top - 4;
  ctx.fillStyle = "#2a4fd0"; ctx.beginPath(); ctx.moveTo(sx, sy - 4); ctx.lineTo(sx + 38, sy + 62); ctx.lineTo(sx - 38, sy + 62); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.stroke(); ctx.lineJoin = "miter";
  ctx.fillStyle = "#ffffff";
  [[-9, 0.9], [11, 0.7]].forEach(([dx, s]) => { ctx.beginPath(); ctx.arc(sx + dx, sy + 30, 4 * s, 0, TAU); ctx.fill(); ctx.fillRect(sx + dx - 3 * s, sy + 35, 6 * s, 13 * s); });
}

function lamps(ctx, rd, hy) {
  [0.25, 0.55, 0.9].forEach(s => {
    const y = hy + (H - hy) * s * s * 0.9, x = rd.L(y) - 26 - s * 40, h = 40 + s * 150;
    ctx.fillStyle = rgba("#0b0e26", 0.95); ctx.fillRect(x - 2 - s * 3, y - h, 4 + s * 6, h);
    blob(ctx, x, y - h, 70 + s * 90, "#ffe7a3", 0.65); blob(ctx, x, y - h, 10 + s * 12, "#ffffff", 0.95);
  });
}

function blossomAt(ctx, R, S, x, y, r) {
  blob(ctx, x, y, r, S.bl[Math.floor(R() * S.bl.length)], 0.9);
  if (R() > 0.5) blob(ctx, x + (R() - 0.5) * r, y + (R() - 0.5) * r, r * 0.6, S.bl[0], 0.9);
}
function tree(ctx, R, S, x, y, ang, len, w, d, up) {
  const nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len;
  ctx.strokeStyle = S.trunk; ctx.lineWidth = Math.max(w, 0.8); ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
  if (d <= 3) { const n = 2 + Math.floor(R() * 2); for (let i = 0; i < n; i++) blossomAt(ctx, R, S, nx + (R() - 0.5) * 24, ny + (R() - 0.5) * 24, 20 + R() * 28); }
  if (d <= 0) return;
  const kids = R() > 0.7 ? 3 : 2;
  for (let i = 0; i < kids; i++) {
    let a = ang + (R() - 0.5) * 1.3;
    if (up) a += (-Math.PI / 2 - a) * 0.1;
    tree(ctx, R, S, nx, ny, a, len * (0.68 + R() * 0.1), w * 0.68, d - 1, up);
  }
}

function drawScene(ctx, R, S) {
  const hy = H * 0.64, vx = W * (0.36 + R() * 0.2);
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.75);
  g.addColorStop(0, S.sky[0]); g.addColorStop(0.55, S.sky[1]); g.addColorStop(1, S.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (S.stars) for (let i = 0; i < 140; i++) { ctx.fillStyle = `rgba(255,255,255,${0.25 + R() * 0.7})`; ctx.beginPath(); ctx.arc(R() * W, R() * H * 0.5, R() * 1.4 + 0.3, 0, TAU); ctx.fill(); }
  if (S.sun) { const [fx, fy, c] = S.sun; blob(ctx, fx * W, fy * H, 300, c, 0.75); blob(ctx, fx * W, fy * H, 70, "#ffffff", 0.9); }
  clouds(ctx, R, S);
  skyline(ctx, R, S, hy + 4, 70, 190);
  blocks(ctx, R, S, hy + 8, vx);
  const hz = ctx.createLinearGradient(0, hy - 90, 0, hy + 30); hz.addColorStop(0, rgba(S.sky[2], 0)); hz.addColorStop(1, rgba(S.sky[2], S.haze || 0.22));
  ctx.fillStyle = hz; ctx.fillRect(0, hy - 90, W, 120);
  const rd = road(ctx, S, hy, vx);
  fence(ctx, S, rd, hy);
  poles(ctx, R, S, hy);
  if (S.sign) lampSign(ctx, hy);
  if (S.lamps) lamps(ctx, rd, hy);
  if (S.hedge) for (let i = 0; i < 46; i++) blob(ctx, R() * W * 0.32, hy + R() * 40 - 10, 26 + R() * 40, S.bl[Math.floor(R() * S.bl.length)], 0.95);
  // trees / blossoms
  tree(ctx, R, S, W * (0.05 + R() * 0.1), H * 0.8, -Math.PI / 2 + 0.2, 115, 17, 6, true);
  if (S.over) tree(ctx, R, S, -30, -30, Math.PI / 3.3, 140, 18, 6, false);
  if (S.over && R() > 0.4) tree(ctx, R, S, W + 30, -20, Math.PI * 0.72, 130, 16, 6, false);
  if (S.petals) for (let i = 0; i < 70; i++) {
    ctx.save(); ctx.translate(R() * W, R() * H); ctx.rotate(R() * TAU);
    ctx.fillStyle = rgba(S.petals, 0.55 + R() * 0.4); ctx.beginPath(); ctx.ellipse(0, 0, 3 + R() * 5, 2 + R() * 3, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
  blob(ctx, W * 0.25, -40, 520, "#ffffff", S.lit ? 0.05 : 0.16);
}

async function drawBackground(ctx, R) {
  // your own photos: put .jpg/.png/.webp in  scripts/events/welcome_bg/  (mixed in with the drawn scenes)
  const dir = path.join(__dirname, "welcome_bg");
  try {
    const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /\.(jpe?g|png|webp)$/i.test(f)) : [];
    if (files.length && R() < 0.5 + Math.min(0.4, files.length * 0.05)) {
      const img = await loadImage(path.join(dir, files[Math.floor(R() * files.length)]));
      const s = Math.max(W / img.width, H / img.height);
      ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
      ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(0, 0, W, H);
      return { a: "#ffd0e0", b: "#a9d0ff" };
    }
  } catch (e) { }
  const S = SCENES[Math.floor(R() * SCENES.length)];
  try { drawScene(ctx, R, S); }
  catch (e) {
    console.log("[welcome] scene error:", e.message);
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, S.sky[0]); g.addColorStop(1, S.sky[2]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  return { a: S.a, b: S.b };
}

/* ---------- background pool: scenes are pre-drawn in the background, so a join never waits for them ---------- */
const bgPool = []; let poolBusy = false;
async function fillPool() {
  if (poolBusy || !createCanvas) return;
  poolBusy = true;
  try {
    while (bgPool.length < 3) {
      const c = createCanvas(W, H), cx = c.getContext("2d");
      const th = await drawBackground(cx, rng((Date.now() ^ (Math.random() * 1e9)) >>> 0));
      bgPool.push({ canvas: c, th });
      await new Promise(r => setTimeout(r, 80));
    }
  } catch (e) { console.log("[welcome] pool error:", e.message); }
  poolBusy = false;
}

async function avatarOf(uid) {
  const url = `https://graph.facebook.com/${uid}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
  try { const r = await axios.get(url, { responseType: "arraybuffer", timeout: 15000 }); return await loadImage(Buffer.from(r.data)); }
  catch (e) { const c = createCanvas(256, 256), x = c.getContext("2d"); const g = x.createLinearGradient(0, 0, 256, 256); g.addColorStop(0, "#7c3aed"); g.addColorStop(1, "#06b6d4"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return c; }
}

/* ---------- safe bot nickname sync from config.nickNameBot ---------- */
global.__welcomeNickState = global.__welcomeNickState || new Map();

function readConfigNickNameBot() {
  const candidates = [
    path.join(process.cwd(), "config.json"),
    path.resolve(__dirname, "../../config.json"),
    path.resolve(__dirname, "../config.json")
  ];
  for (const cfgPath of candidates) {
    try {
      if (fs.existsSync(cfgPath)) {
        const raw = fs.readFileSync(cfgPath, "utf8");
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.nickNameBot === "string" && parsed.nickNameBot.trim()) {
          return parsed.nickNameBot.trim();
        }
      }
    } catch (e) {
      console.log("[welcome] config.json read warning:", cfgPath, e.message);
    }
  }
  return null;
}

function resolveBotNickname(ctxArg = {}) {
  const fromGlobal =
    (global.GoatBot && global.GoatBot.config && global.GoatBot.config.nickNameBot) ||
    (global.client && global.client.config && global.client.config.nickNameBot) ||
    (ctxArg.config && ctxArg.config.nickNameBot) ||
    "";
  if (typeof fromGlobal === "string" && fromGlobal.trim()) {
    return fromGlobal.trim().slice(0, 60);
  }
  const fromFile = readConfigNickNameBot();
  if (fromFile) return fromFile.slice(0, 60);
  return null;
}

function callNicknameFn(changeFn, nick, threadID, botID) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const done = (err, val) => {
      if (settled) return;
      settled = true;
      if (err) reject(err);
      else resolve(val);
    };
    try {
      const ret = changeFn(nick, threadID, botID, (err, res) => done(err, res));
      if (ret && typeof ret.then === "function") {
        ret.then(v => done(null, v), e => done(e));
      } else if (changeFn.length < 4) {
        setTimeout(() => done(null, ret), 350);
      }
    } catch (e) {
      done(e);
    }
  });
}

async function syncBotNickname(api, threadID, botID, opts = {}) {
  if (!api || !threadID || !botID) return;
  const changeFn = typeof api.changeNickname === "function"
    ? api.changeNickname.bind(api)
    : (typeof api.setNickname === "function" ? api.setNickname.bind(api) : null);
  if (!changeFn) {
    console.log("[welcome] nickname API not supported by current FCA");
    return;
  }

  const desiredNick = resolveBotNickname(opts.ctx);
  if (!desiredNick) {
    console.log("[welcome] nickNameBot is empty or not found in config.json");
    return;
  }

  const now = Date.now();
  const prev = global.__welcomeNickState.get(threadID);
  if (!opts.force && prev && prev.nick === desiredNick && now - prev.ts < NICKNAME_COOLDOWN_MS) {
    return;
  }

  try {
    await callNicknameFn(changeFn, desiredNick, threadID, botID);
    global.__welcomeNickState.set(threadID, { nick: desiredNick, ts: now });
    console.log(`[welcome] bot nickname updated in ${threadID} -> ${desiredNick}`);
  } catch (err) {
    global.__welcomeNickState.set(threadID, { nick: desiredNick, ts: now });
    console.log("[welcome] bot nickname update failed:", err && (err.message || err.errorDescription || err));
  }
}

/* ---------- fixed picture (drawn ONCE) ---------- */
async function drawBase(d) {
  const canvas = createCanvas(W, H), ctx = canvas.getContext("2d");
  const pooled = bgPool.shift();
  let th;
  if (pooled) { ctx.drawImage(pooled.canvas, 0, 0); th = pooled.th; }
  else th = await drawBackground(ctx, rng((Date.now() ^ (Math.random() * 1e9)) >>> 0));
  setTimeout(fillPool, 300);

  // full-bleed depth: dark scrim on the text side + vignette
  const sc = ctx.createLinearGradient(0, 0, W, 0);
  sc.addColorStop(0, "rgba(0,0,0,0.10)"); sc.addColorStop(0.42, "rgba(0,0,0,0.40)"); sc.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = sc; ctx.fillRect(0, 0, W, H);
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.78);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);

  // diagonal glass shine
  ctx.save(); ctx.globalAlpha = 0.10; ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W * 0.55, 0); ctx.lineTo(0, H * 0.75); ctx.closePath(); ctx.fill(); ctx.restore();

  // thin glowing frame, edge to edge
  ctx.save(); rr(ctx, 14, 14, W - 28, H - 28, 30);
  ctx.shadowColor = th.a; ctx.shadowBlur = 18; ctx.lineWidth = 2.5; ctx.strokeStyle = th.a; ctx.stroke(); ctx.restore();

  // glass info card on the right
  ctx.save(); rr(ctx, 448, 62, W - 448 - 44, H - 124, 30);
  ctx.fillStyle = "rgba(10,14,34,0.55)"; ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(255,255,255,0.30)"; ctx.stroke(); ctx.restore();

  // avatar glow + picture
  const gl = ctx.createRadialGradient(CX, CY, AR, CX, CY, AR + 110);
  gl.addColorStop(0, th.a + "55"); gl.addColorStop(1, th.a + "00");
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(CX, CY, AR + 110, 0, TAU); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(CX, CY, AR, 0, TAU); ctx.clip();
  ctx.drawImage(d.avatar, CX - AR, CY - AR, AR * 2, AR * 2); ctx.restore();
  ctx.lineWidth = 4; ctx.strokeStyle = "#ffffff"; ctx.beginPath(); ctx.arc(CX, CY, AR, 0, TAU); ctx.stroke();
  ctx.lineWidth = 9; ctx.strokeStyle = "rgba(0,0,0,0.30)"; ctx.beginPath(); ctx.arc(CX, CY, AR + 13, 0, TAU); ctx.stroke();
  ctx.lineWidth = 1.2; ctx.strokeStyle = "rgba(255,255,255,0.30)"; ctx.beginPath(); ctx.arc(CX, CY, AR + 13, 0, TAU); ctx.stroke();

  // text
  const tx = 486, maxW = 440;
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  const tg = ctx.createLinearGradient(tx, 0, tx + 400, 0); tg.addColorStop(0, "#ffffff"); tg.addColorStop(1, th.a);
  ctx.save(); ctx.shadowColor = th.a; ctx.shadowBlur = 24; ctx.font = "bold 76px sans-serif"; ctx.fillStyle = tg; ctx.fillText("WELCOME", tx, 170); ctx.restore();
  ctx.fillStyle = th.b; ctx.font = "23px sans-serif"; ctx.fillText("✦  to our family  ✦", tx + 4, 208);

  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 8;
  fit(ctx, d.name, maxW, 48); ctx.fillStyle = "#ffffff"; ctx.fillText(d.name, tx, 285);
  fit(ctx, d.group, maxW, 27, "normal"); ctx.fillStyle = "#f3f4f6"; ctx.fillText("📍 " + d.group, tx, 330);
  ctx.restore();

  const chip = (x, y, text) => {
    fit(ctx, text, maxW - 40, 20); const w = ctx.measureText(text).width + 36;
    rr(ctx, x, y, w, 42, 21); ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = th.a; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.fillText(text, x + 18, y + 28); return w;
  };
  chip(tx, 350, `MEMBER #${d.count}`);
  chip(tx, 402, `INVITED BY ${d.inviter}`);

  ctx.textAlign = "center"; ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.font = "18px sans-serif";
  ctx.fillText("Enjoy your stay  •  Be kind  •  Have fun", (448 + W - 44) / 2, 482);
  return { canvas, th };
}

/* ---------- the ONLY moving part: circles around the avatar ---------- */
// ONE ring made of 50 small marks. The marks slide around the profile picture.
// Rotating by whole "marks" per loop = perfectly seamless, smooth, never stops.
const RING_N = 50, RING_SPEED = 4; // 4 marks of travel per loop
function hexRgb(h) { h = h.replace("#", ""); if (h.length === 3) h = h.split("").map(c => c + c).join(""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
function mix(c1, c2, k) { const a = hexRgb(c1), b = hexRgb(c2); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",")})`; }

function drawRings(ctx, t, th) {
  const step = TAU / RING_N, off = t * RING_SPEED * step, rad = AR + 13;
  ctx.save(); ctx.translate(CX, CY); ctx.lineCap = "round";
  for (let i = 0; i < RING_N; i++) {
    const ang = i * step + off;                       // where the mark is now
    const k = 0.5 + 0.5 * Math.sin(ang * 2);          // colour depends on position (a -> b -> a ...)
    const col = mix(th.a, th.b, k);
    const len = step * 0.58;                          // mark length
    ctx.shadowColor = col; ctx.shadowBlur = 5;
    ctx.strokeStyle = col; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(0, 0, rad, ang, ang + len); ctx.stroke();
  }
  ctx.restore();
}

async function makeCard(d) {
  const t0 = d.t0 || Date.now();
  const { canvas: base, th } = await drawBase(d);
  const canvas = createCanvas(W, H), ctx = canvas.getContext("2d");
  const enc = getEncoder();
  const frame = t => { ctx.drawImage(base, 0, 0); drawRings(ctx, t, th); };
  const still = () => { frame(0.08); return { buf: canvas.toBuffer("image/png"), ext: "png" }; };
  if (!enc) return still();

  const small = createCanvas(OW, OH), sctx = small.getContext("2d");
  const grab = t => { frame(t); sctx.drawImage(canvas, 0, 0, OW, OH); return sctx; };
  const tooSlow = i => i < FRAMES - 1 && Date.now() - t0 > 7500;   // slow host -> send a still picture instead of nothing

  if (enc.type === 2) {
    const e = new enc.E(OW, OH, "neuquant", false);
    e.start(); e.setRepeat(0); e.setDelay(DELAY); e.setQuality(25);
    for (let i = 0; i < FRAMES; i++) {
      e.addFrame(grab(i / FRAMES));
      if (tooSlow(i)) { console.log("[welcome] GIF too slow, sending still picture"); return still(); }
    }
    e.finish();
    return { buf: e.out.getData(), ext: "gif" };
  }
  const e = new enc.E(OW, OH);
  const stream = e.createReadStream(), chunks = [];
  const done = new Promise(res => { stream.on("data", c => chunks.push(c)); stream.on("end", res); });
  e.start(); e.setRepeat(0); e.setDelay(DELAY); e.setQuality(25);
  for (let i = 0; i < FRAMES; i++) {
    e.addFrame(grab(i / FRAMES));
    if (tooSlow(i)) { console.log("[welcome] GIF too slow, sending still picture"); return still(); }
  }
  e.finish(); await done;
  return { buf: Buffer.concat(chunks), ext: "gif" };
}

module.exports = {
  config: {
    name: "welcome",
    aliases: [],
    version: "5.1",
    author: "Zihad",
    countDown: 0,
    role: 0,
    description: { en: "Auto welcome picture for new members + safe bot nickname sync" },
    shortDescription: { en: "Auto welcome picture" },
    category: "events",
    guide: { en: "Works automatically when someone joins the group." }
  },

  onStart: async (ctx) => {
   const { api, event, message, usersData, threadsData } = ctx;
   try {
    if (event.logMessageType !== "log:subscribe") return;
    const seenKey = [event.threadID, event.author, event.timestamp || "", (event.logMessageData.addedParticipants || []).map(u => u.userFbId).join(",")].join("|");
    global.__welcomeSeen = global.__welcomeSeen || new Set();
    if (global.__welcomeSeen.has(seenKey)) return;
    global.__welcomeSeen.add(seenKey);
    setTimeout(() => global.__welcomeSeen.delete(seenKey), 60000);
    const t0 = Date.now();
    console.log("[welcome] v5.1 triggered in thread", event.threadID);
    const { threadID } = event;
    const botID = api.getCurrentUserID();
    const rawAdded = event.logMessageData.addedParticipants || [];
    const botAdded = rawAdded.some(u => String(u.userFbId) === String(botID));
    const added = rawAdded.filter(u => String(u.userFbId) !== String(botID));

    // Case A: Bot itself was just added to the GC -> set bot's own nickname from config.nickNameBot
    if (botAdded) {
      await syncBotNickname(api, threadID, botID, { force: true, ctx });
    }

    if (!added.length) return;

    // 1) gather everything in parallel (fast) - avatar download starts right now
    const avatarP = avatarOf(added[0].userFbId);
    const nameOf = async u => u.fullName || (await usersData.getName(u.userFbId).catch(() => "New Member"));
    const [info, inviterName, names] = await Promise.all([
      api.getThreadInfo(threadID).catch(() => null),
      usersData.getName(event.author).catch(() => "Someone"),
      Promise.all(added.map(nameOf))
    ]);
    let group = (info && info.threadName) || "";
    if (!group) { try { group = (await threadsData.get(threadID, "threadName")) || ""; } catch (_) { } }
    group = group || "this group";
    const count = info && info.participantIDs ? info.participantIDs.length : "?";
    const inviter = inviterName || "Someone";
    const mentions = added.map((u, i) => ({ tag: names[i], id: u.userFbId }));

    // Also keep bot nickname synced when other members join (respecting cooldown)
    syncBotNickname(api, threadID, botID, { ctx });

    // 2) text
    const body = `👋 স্বাগতম ${names.join(", ")}!\n🏠 ${group} গ্রুপে তোমাকে অভিনন্দন।\n👥 তুমি এই গ্রুপের ${count} নম্বর মেম্বার।\nভালো সময় কাটুক! 💜`;

    // 3) picture (max 20 sec wait - if slower, the text goes alone so welcome is never late)
    let out = null;
    try {
      await fs.ensureDir(path.join(__dirname, "tmp"));
      const card = await Promise.race([
        avatarP.then(avatar => makeCard({ avatar, name: names[0], group, count, inviter, t0 })),
        new Promise(res => setTimeout(() => res(null), 20000))
      ]);
      if (card) {
        console.log(`[welcome] card ${card.ext} ready in ${Date.now() - t0}ms`);
        out = path.join(__dirname, "tmp", `welcome_${threadID}_${Date.now()}.${card.ext}`);
        await fs.writeFile(out, card.buf);
      } else console.log("[welcome] card too slow, sending text only");
    } catch (e) { out = null; console.log("[welcome] card error:", e.message); }

    // 4) ONE message: text + picture together
    const msg = { body, mentions };
    if (out) msg.attachment = fs.createReadStream(out);
    try { await message.send(msg); }
    catch (e) {
      console.log("[welcome] send error:", e.message);
      try { await message.send({ body, mentions }); } catch (e2) { console.log("[welcome] text send error:", e2.message); }
    }
    if (out) setTimeout(() => Promise.resolve(fs.remove(out)).catch(() => { }), 15000);
   } catch (err) { console.log("[welcome] fatal error:", err && err.stack || err); }
  }
};

// also works if the file was installed in scripts/cmds (command mode)
module.exports.onEvent = module.exports.onStart;

if (createCanvas) setTimeout(fillPool, 4000);

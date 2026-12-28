// «Wrong Heads» (Noto'g'ri boshlar) — rangli ustunlar, qahramonlar tushib keladi, portlashdan keyin boshlari qora bo'ladi,
// boshlar tepada aralash turadi, 3-2-1-GO, so'ng har bir bosh tanaga sinab ko'riladi: noto'g'ri bo'lsa qizil X va mem, to'g'ri bo'lsa joyiga tushadi.
import { $, esc, icon, uid, toast, errorText, debounce, modal, fmt } from "../ui.js";
import { t } from "../i18n.js";
import { exportVideo } from "../quiz/export.js";
import { loadBuffer, wavFrom } from "../quiz/audio.js";
import { loadKit, items as kitItems, musicBuffer } from "../quiz/oldkit.js";
import { memesFor, openMemeLib, MEME_CATS } from "../memes.js";

const COLS = ["#ff1f8e", "#1fd51f", "#1758ff", "#ffd400", "#ff1a1a", "#9b30ff"];
export function newHeadsProject() {
  return { id: uid(), version: 1, kind: "heads", template: "heads", topic: "heads", name: "Wrong Heads", cover: "/videora-pro-update/assets/covers/heads.jpg",
    settings: { ratio: "16:9", lang: "en" }, cols: 5, items: [], memes: [], memeVol: 80, sfxVol: 100, musVol: 70, music: { kind: "kit", id: "", url: "", name: "" }, export: { quality: "1080p" } };
}

/* ---------- qahramon rasmini tayyorlash: fonni olib tashlash, bo'yinni topish, bosh va qora boshli tana ---------- */
function cutout(im) {
  const k = Math.min(1, 1100 / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k);
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h);
  const id = g.getImageData(0, 0, w, h), d = id.data, N = w * h;
  let transparent = 0; for (let i = 0; i < w; i++) if (d[i * 4 + 3] < 20) transparent++;
  if (transparent < w * 0.5) {   // shaffof emas — chetdagi bir xil fonni «suv to'ldirish» bilan olib tashlaymiz
    const edge = []; for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x); for (let y = 1; y < h - 1; y++) edge.push(y * w, y * w + w - 1);
    let r = 0, gg = 0, b = 0; for (const i of edge) { r += d[i * 4]; gg += d[i * 4 + 1]; b += d[i * 4 + 2]; } r /= edge.length; gg /= edge.length; b /= edge.length;
    const far = i => Math.max(Math.abs(d[i * 4] - r), Math.abs(d[i * 4 + 1] - gg), Math.abs(d[i * 4 + 2] - b)) > 60;
    const m = new Uint8Array(N), q = new Int32Array(N); let qh = 0, qt = 0;
    for (const i of edge) if (!m[i] && !far(i)) { m[i] = 1; q[qt++] = i; }
    while (qh < qt) { const i = q[qh++], x = i % w; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) { if (j < 0 || j >= N || m[j]) continue;
      if (Math.max(Math.abs(d[j * 4] - d[i * 4]), Math.abs(d[j * 4 + 1] - d[i * 4 + 1]), Math.abs(d[j * 4 + 2] - d[i * 4 + 2])) > 14 || far(j)) continue; m[j] = 1; q[qt++] = j; } }
    for (let i = 0; i < N; i++) if (m[i]) d[i * 4 + 3] = 0;
    g.putImageData(id, 0, 0);
  }
  // kesib olish
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) return null;
  const o = document.createElement("canvas"); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext("2d").drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return o;
}
// bo'yin: tepadagi 15–60% oralig'ida eng tor qator
export function findNeck(c) {
  const w = c.width, h = c.height, d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data, wid = [];
  for (let y = 0; y < h; y++) { let n = 0; for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 60) n++; wid.push(n); }
  const sm = wid.map((_, y) => { let s = 0, k = 0; for (let j = Math.max(0, y - 3); j <= Math.min(h - 1, y + 3); j++) { s += wid[j]; k++; } return s / k; });
  let best = Math.round(h * 0.35), bv = 1e9; const maxHead = Math.max(...sm.slice(0, Math.round(h * 0.3)));
  for (let y = Math.round(h * 0.15); y < Math.round(h * 0.6); y++) if (sm[y] < bv && sm[y] < maxHead * 0.85) { bv = sm[y]; best = y; }
  return best / h;
}
function pieces(full, neckFrac) {
  const w = full.width, h = full.height, ny = Math.max(4, Math.min(h - 4, Math.round(h * neckFrac)));
  const fd = full.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, ny).data;
  let x0 = w, x1 = -1, y0 = ny; for (let y = 0; y < ny; y++) for (let x = 0; x < w; x++) if (fd[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; }
  if (x1 < x0) { x0 = 0; x1 = w - 1; y0 = 0; }
  const head = document.createElement("canvas"); head.width = x1 - x0 + 1; head.height = ny - y0; head.getContext("2d").drawImage(full, x0, y0, head.width, head.height, 0, 0, head.width, head.height);
  const body = document.createElement("canvas"); body.width = w; body.height = h; const bg = body.getContext("2d"); bg.drawImage(full, 0, 0);
  const id = bg.getImageData(0, 0, w, ny), d = id.data; for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 2] = 0; } bg.putImageData(id, 0, 0);   // bosh qismi qora soya
  return { full, head, body, hx: x0, hy: y0 };
}

/* ---------- vaqt rejasi ---------- */
let SEED = 1; const rnd = () => (SEED = (SEED * 16807) % 2147483647) / 2147483647;
export function headsPlan(P, ML = []) {
  const C = Math.max(3, Math.min(6, +P.cols || 5)), N = P.items.length, rounds = [], memes = [];
  const byCat = c => ML.map((m, i) => m.cat === c ? i : -1).filter(i => i >= 0), cnt = {};
  SEED = (P.id || "x").split("").reduce((a, c) => a + c.charCodeAt(0), 7) * 97 % 2147483647 || 7;
  let t = 0.3; const meme = (cat, at, dur, x) => { let L = byCat(cat); if (!L.length) L = byCat("kulgi"); if (!L.length) return false; cnt[cat] = (cnt[cat] || 0) + 1; memes.push({ i: L[(cnt[cat] - 1 + Math.floor(rnd() * L.length)) % L.length], t0: at, d: dur, x: x ?? 0.15 + rnd() * 0.7 }); return true; };
  for (let r0 = 0; r0 < N; r0 += C) {
    const n = Math.min(C, N - r0), R = { first: r0, n, t0: t };
    R.drop = t; t += n * 0.6 + 0.6;
    R.boom = t; t += n * 0.5 + 0.6; t += meme("kulgi", t - 0.2, 1.8) ? 1.6 : 0.3;
    const order = [...Array(n).keys()]; for (let k = n - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; }
    if (n > 1 && order.every((v, k) => v === k)) order.push(order.shift());
    R.slots = order;   // slots[s] = qaysi qahramonning boshi s-chi joyda turadi
    R.fly = t; t += n * 0.45 + 0.5;
    R.cd = t; t += 2.6;
    R.tries = []; const left = new Set(order.map((_, s) => s));   // hali joyiga tushmagan boshlar (joy raqami bo'yicha)
    for (let b = 0; b < n; b++) {
      const right = order.indexOf(b), wrongs = [...left].filter(s => s !== right); const k = Math.min(wrongs.length, Math.floor(rnd() * 3));
      const cx = (b + 0.5) / C, mx = cx < 0.5 ? Math.min(0.92, cx + 1.1 / C) : Math.max(0.08, cx - 1.1 / C);   // mem qo'shni ustunda chiqadi
      for (let q = 0; q < k; q++) { const s = wrongs.splice(Math.floor(rnd() * wrongs.length), 1)[0]; R.tries.push({ b, s, ok: false, t0: t }); const has = meme("xato", t + 0.9, 1.7, mx); t += has ? 2.5 : 1.9; }
      const it = P.items[r0 + b], clipT = it?.clip ? Math.max(2, Math.min(6, +it.clipSec || 3)) : 0;
      R.tries.push({ b, s: right, ok: true, t0: t, clip: clipT }); left.delete(right); const hasW = rnd() < 0.6 && meme("galaba", t + 0.8, 1.6, mx); t += 1.35 + Math.max(hasW ? 1.0 : 0, clipT);
    }
    R.win = t; t += 1.4; R.out = t; t += 0.6; R.t1 = t; rounds.push(R);
  }
  return { C, rounds, memes, T: t + 0.8 };
}

/* ---------- chizish ---------- */
const ease = u => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3), easeIn = u => Math.pow(Math.max(0, Math.min(1, u)), 2);
const back = u => { u = Math.max(0, Math.min(1, u)); const c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
let BG = null, BGK = "";
function background(W, H, C) {
  const k = W + "x" + H + "x" + C; if (BG && BGK === k) return BG;
  BG = document.createElement("canvas"); BG.width = W; BG.height = H; BGK = k; const x = BG.getContext("2d"), cw = W / C;
  for (let i = 0; i < C; i++) {
    const X = i * cw, col = COLS[i % COLS.length], cx = X + cw / 2, cy = H * 0.55;
    x.save(); x.beginPath(); x.rect(X, 0, cw + 1, H); x.clip(); x.fillStyle = col; x.fillRect(X, 0, cw + 1, H);
    x.globalAlpha = 0.18; x.fillStyle = "#fff"; for (let a = 0; a < 24; a++) { const a0 = a / 24 * Math.PI * 2; if (a % 2) continue; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, H * 1.2, a0, a0 + Math.PI / 24); x.closePath(); x.fill(); }
    x.globalAlpha = 1; const g = x.createRadialGradient(cx, cy, 0, cx, cy, H * 0.7); g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(0.5, "rgba(255,255,255,.08)"); g.addColorStop(1, "rgba(0,0,0,.18)"); x.fillStyle = g; x.fillRect(X, 0, cw, H);
    x.globalAlpha = 0.12; x.fillStyle = "#000"; const st = Math.max(6, W / 160); for (let yy = st / 2; yy < H; yy += st) for (let xx = X + st / 2; xx < X + cw; xx += st) { x.beginPath(); x.arc(xx, yy, st * 0.18, 0, 7); x.fill(); }
    x.restore();
  }
  return BG;
}
function boom(x, cx, cy, s, u) {   // portlash: yorqin olov buluti, keyin kulrang tutun
  if (u <= 0 || u >= 1) return; const a = u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85, R = s * (0.5 + 0.7 * ease(u / 0.6));
  x.save();
  for (let k = 0; k < 18; k++) { const ang = k * 2.39996, d = R * (0.15 + 0.55 * ((k * 7) % 10) / 10), px = cx + Math.cos(ang) * d, py = cy + Math.sin(ang) * d * 0.85 - u * s * 0.4, rr = R * (0.35 + ((k * 3) % 5) * 0.07);
    const g = x.createRadialGradient(px, py, 0, px, py, rr); g.addColorStop(0, `rgba(255,240,170,${a})`); g.addColorStop(0.45, `rgba(255,175,50,${a * 0.95})`); g.addColorStop(0.8, `rgba(225,95,20,${a * 0.75})`); g.addColorStop(1, "rgba(150,50,10,0)");
    x.fillStyle = g; x.beginPath(); x.arc(px, py, rr, 0, 7); x.fill(); }
  x.restore();
  if (u > 0.35) { const sa = Math.min(1, (u - 0.35) / 0.2) * (1 - u) * 1.6; x.save(); x.globalAlpha = Math.max(0, sa * 0.7);
    for (let k = 0; k < 8; k++) { const ang = k * 0.8, px = cx + Math.cos(ang) * R * 0.6, py = cy + Math.sin(ang) * R * 0.5 - u * s * 0.6, rr = R * 0.45; const g = x.createRadialGradient(px, py, 0, px, py, rr); g.addColorStop(0, "rgba(90,80,70,.9)"); g.addColorStop(1, "rgba(90,80,70,0)"); x.fillStyle = g; x.beginPath(); x.arc(px, py, rr, 0, 7); x.fill(); }
    x.restore(); }
}
function dust(x, cx, cy, s, u) { if (u <= 0 || u >= 1) return; x.save(); x.globalAlpha = (1 - u) * 0.8; x.fillStyle = "#3a2a1a"; for (let k = 0; k < 16; k++) { const dir = k % 2 ? 1 : -1, px = cx + dir * s * (0.1 + ease(u) * (0.3 + (k % 4) * 0.12)), py = cy - s * 0.12 * Math.sin(Math.PI * u) * ((k % 3) + 1); x.fillRect(px, py, s * 0.035, s * 0.035); } x.restore(); }
function cross(x, cx, cy, s, a) { x.save(); x.globalAlpha = a; x.strokeStyle = "#ff1010"; x.lineCap = "round"; x.lineWidth = s * 0.16; x.shadowColor = "#fff"; x.shadowBlur = s * 0.1; x.beginPath(); x.moveTo(cx - s / 2, cy - s / 2); x.lineTo(cx + s / 2, cy + s / 2); x.moveTo(cx + s / 2, cy - s / 2); x.lineTo(cx - s / 2, cy + s / 2); x.stroke(); x.restore(); }
function check(x, cx, cy, s, a) { if (a <= 0) return; x.save(); x.globalAlpha = a; x.lineCap = "round"; x.lineJoin = "round"; x.lineWidth = s * 0.2; x.strokeStyle = "#fff"; x.beginPath(); x.moveTo(cx - s * 0.45, cy); x.lineTo(cx - s * 0.1, cy + s * 0.35); x.lineTo(cx + s * 0.5, cy - s * 0.4); x.stroke(); x.lineWidth = s * 0.12; x.strokeStyle = "#e0102a"; x.stroke(); x.restore(); }
function bigText(x, s, cx, cy, fs, a = 1) {
  x.save(); x.globalAlpha = a; x.font = `italic 900 ${Math.round(fs)}px Impact, "Arial Black", sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
  x.lineWidth = fs * 0.16; x.strokeStyle = "#7a0000"; x.strokeText(s, cx, cy); x.lineWidth = fs * 0.06; x.strokeStyle = "#fff"; x.strokeText(s, cx, cy);
  const g = x.createLinearGradient(0, cy - fs / 2, 0, cy + fs / 2); g.addColorStop(0, "#ffe76b"); g.addColorStop(0.55, "#ff9a00"); g.addColorStop(1, "#e01010"); x.fillStyle = g; x.fillText(s, cx, cy); x.restore();
}
const KC = document.createElement("canvas"), KX = KC.getContext("2d", { willReadFrequently: true });
function keyed(src, w, h) {
  KC.width = Math.max(2, Math.round(w)); KC.height = Math.max(2, Math.round(h)); KX.clearRect(0, 0, KC.width, KC.height); KX.drawImage(src, 0, 0, KC.width, KC.height);
  const d = KX.getImageData(0, 0, KC.width, KC.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const r = p[i], g = p[i + 1], b = p[i + 2], m = Math.max(r, b); if (g > 70 && g > m * 1.25) { p[i + 3] = 255 * (1 - Math.min(1, (g - m * 1.25) / 50)); p[i + 1] = Math.min(g, m * 1.1); } }
  KX.putImageData(d, 0, 0); return KC;
}

export async function drawHeads(x, W, H, tt, S, exp) {
  const P = S.P, PL = S.plan, C = PL.C, cw = W / C;
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.drawImage(background(W, H, C), 0, 0);
  const R = PL.rounds.find(r => tt < r.t1) || PL.rounds[PL.rounds.length - 1]; if (!R) return;
  const geo = j => { const pc = S.pc[R.first + j]; if (!pc) return null; const k = Math.min(H * 0.6 / pc.full.height, cw * 0.88 / pc.full.width), w = pc.full.width * k, h = pc.full.height * k; return { pc, k, w, h, x: j * cw + (cw - w) / 2, y: H * 0.965 - h }; };
  const headSize = j => { const G = geo(j); return G ? { w: G.pc.head.width * G.k, h: G.pc.head.height * G.k } : { w: 0, h: 0 }; };
  // tana holati
  const attached = new Set(), moving = new Map(); let wrongX = null;
  for (const tr of R.tries) { const u = tt - tr.t0; if (u < 0) break;
    if (tr.ok) { if (u >= 0.55) attached.add(tr.s); else moving.set(tr.s, { b: tr.b, u: ease(u / 0.55) }); }
    else if (u < 1.9) { const go = u < 0.5 ? ease(u / 0.5) : u < 1.35 ? 1 : 1 - ease((u - 1.35) / 0.5); moving.set(tr.s, { b: tr.b, u: go }); if (u > 0.55 && u < 1.4) wrongX = { b: tr.b, a: Math.min(1, (u - 0.55) / 0.12) * (u > 1.25 ? (1.4 - u) / 0.15 : 1) }; } }
  const outU = ease((tt - R.out) / 0.6), winU = tt - R.win;
  for (let j = 0; j < R.n; j++) {
    const G = geo(j); if (!G) continue;
    const du = (tt - (R.drop + j * 0.6)) / 0.45; if (du < 0) continue;
    const dy = du < 1 ? -(1 - easeIn(du)) * H * 1.1 : 0, bounce = du >= 1 && du < 1.6 ? Math.sin((du - 1) / 0.6 * Math.PI) * H * 0.015 : 0;
    const boomT = R.boom + j * 0.5, dark = tt >= boomT + 0.12;
    const solved = R.slots.some((b, s) => b === j && attached.has(s)), jump = winU > 0 && winU < 1.4 ? Math.abs(Math.sin(winU * Math.PI * 2.2 + j)) * H * 0.03 : 0;
    const yy = G.y + dy - bounce - jump + outU * H * 1.1;
    x.drawImage(solved || !dark ? G.pc.full : G.pc.body, G.x, yy, G.w, G.h);
    if (du >= 1 && du < 2) dust(x, G.x + G.w / 2, G.y + G.h, G.w, (du - 1));
    boom(x, G.x + G.pc.hx * G.k + headSize(j).w / 2, yy + G.pc.hy * G.k + headSize(j).h / 2, Math.max(headSize(j).w, headSize(j).h) * 1.0, (tt - boomT) / 0.9);
    if (solved && winU < 0) { const at = R.tries.find(tr => tr.ok && tr.b === j), su = tt - at.t0 - 0.55; if (su < 0.7) { x.save(); x.globalAlpha = 1 - su / 0.7; x.strokeStyle = "#fff"; x.lineWidth = W * 0.004; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, r0 = G.w * 0.3 + su * G.w * 0.5; x.beginPath(); x.moveTo(G.x + G.w / 2 + Math.cos(a) * r0, yy + G.h * 0.25 + Math.sin(a) * r0); x.lineTo(G.x + G.w / 2 + Math.cos(a) * (r0 + G.w * 0.15), yy + G.h * 0.25 + Math.sin(a) * (r0 + G.w * 0.15)); x.stroke(); } x.restore(); } }
  }
  // boshlar: tepada (aralash) → harakatda → tanada
  for (let s = 0; s < R.n; s++) {
    const b = R.slots[s], G = geo(b); if (!G || attached.has(s)) continue;
    const fu = (tt - (R.fly + s * 0.45)) / 0.45; if (fu < 0) continue;
    const hs = headSize(b), sx = s * cw + (cw - hs.w) / 2, sy = H * 0.2 - hs.h / 2 + Math.sin(tt * 3 + s) * H * 0.008;
    let X = sx, Y = sy - (fu < 1 ? (1 - ease(fu)) * H * 0.6 : 0), rot = fu < 1 ? (1 - fu) * 6 : 0;
    const mv = moving.get(s); if (mv) { const T = geo(mv.b), tx = T.x + T.pc.hx * T.k + (T.pc.head.width * T.k - hs.w) / 2, ty = T.y + T.pc.hy * T.k + (T.pc.head.height * T.k - hs.h); X = sx + (tx - sx) * mv.u; Y = sy + (ty - sy) * mv.u - Math.sin(mv.u * Math.PI) * H * 0.05; }
    Y += outU * H * 1.1;
    x.save(); x.translate(X + hs.w / 2, Y + hs.h / 2); x.rotate(rot); x.drawImage(G.pc.head, -hs.w / 2, -hs.h / 2, hs.w, hs.h); x.restore();
  }
  if (wrongX) { const T = geo(wrongX.b); if (T) cross(x, T.x + T.pc.hx * T.k + T.pc.head.width * T.k / 2, T.y + T.pc.hy * T.k + T.pc.head.height * T.k / 2, Math.min(cw * 0.5, H * 0.18), wrongX.a); }
  for (const tr of R.tries) { if (!tr.ok) continue; const u = tt - tr.t0 - 0.55; if (u < 0) break;
    const T = geo(tr.b); if (!T) continue;
    if (u < 0.9) check(x, T.x + T.w / 2, T.y + T.h * 0.55, Math.min(cw * 0.5, H * 0.16), Math.min(1, u / 0.12) * Math.min(1, (0.9 - u) / 0.2));
    // qahramonning o'z klipi: to'g'ri topilgach ustunni egallaydi
    if (tr.clip && u > 0.5 && u < 0.5 + tr.clip && winU < 0) { const cl = S.cclips[R.first + tr.b], l = u - 0.5, src = cl ? (exp ? await cl.at(l) : cl.live(l)) : null;
      if (src) { const a = Math.min(1, l / 0.25, (tr.clip - l) / 0.25), w0 = src.videoWidth, h0 = src.videoHeight, kk = Math.max(cw / w0, H / h0); x.save(); x.globalAlpha = a; x.beginPath(); x.rect(tr.b * cw, 0, cw, H); x.clip(); x.drawImage(src, tr.b * cw + (cw - w0 * kk) / 2, (H - h0 * kk) / 2, w0 * kk, h0 * kk); x.restore(); } } }
  // 3-2-1-GO
  const c = tt - R.cd; if (c >= 0 && c < 2.6) { const k = Math.min(3, Math.floor(c / 0.65)), u = (c - k * 0.65) / 0.65; bigText(x, ["3", "2", "1", "GO!"][k], W / 2, H * 0.5, H * (k === 3 ? 0.26 : 0.36) * back(u / 0.35), Math.min(1, (1 - u) / 0.25)); }
  // mem kliplar
  for (const m of PL.memes) { const l = tt - m.t0; if (l < 0 || l > m.d) continue; const cl = S.mclips[m.i]; const src = cl ? (exp ? await cl.at(l) : cl.live(l)) : null; if (!src) continue;
    const w0 = src.videoWidth || src.width, h0 = src.videoHeight || src.height; if (!w0) continue; const pop = back(l / 0.25) * Math.min(1, (m.d - l) / 0.2), mh = H * 0.5 * pop, mw = mh * w0 / h0;
    x.drawImage(S.ML[m.i]?.key !== false ? keyed(src, Math.min(mw, 480), Math.min(mh, 480 * h0 / w0)) : src, m.x * W - mw / 2, H - mh, mw, mh); }
  const f = (tt - (PL.T - 0.8)) / 0.8; if (f > 0) { x.globalAlpha = Math.min(1, f); x.fillStyle = "#000"; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
}

/* ---------- ovoz ---------- */
function tone(d, at, rate, f, len, vol, type = "sin") { const s = Math.floor(at * rate), n = Math.floor(len * rate); for (let i = 0; i < n && s + i < d.length; i++) { const e = Math.min(1, i / 150) * Math.max(0, 1 - i / n), ph = 2 * Math.PI * f * i / rate; d[s + i] += (type === "sq" ? Math.sign(Math.sin(ph)) * 0.6 : Math.sin(ph)) * vol * e; } }
function noise(d, at, rate, len, vol, lp = 0.2) { const s = Math.floor(at * rate), n = Math.floor(len * rate); let y = 0; for (let i = 0; i < n && s + i < d.length; i++) { y += lp * ((Math.random() * 2 - 1) - y); d[s + i] += y * vol * Math.pow(1 - i / n, 2) * 3; } }
async function mixAudio(P, S, rate = 44100) {
  const PL = S.plan, T = PL.T, n = Math.floor(T * rate), L = new Float32Array(n), sv = (P.sfxVol ?? 100) / 100, mv = (P.musVol ?? 70) / 100;
  if (S.music && mv) { const b = S.music, k = b.sampleRate / rate, c0 = b.getChannelData(0), c1 = b.getChannelData(Math.min(1, b.numberOfChannels - 1)), fade = rate * 1.5;
    for (let i = 0; i < n; i++) { const si = Math.floor(i * k) % c0.length; L[i] += (c0[si] + c1[si]) * 0.5 * mv * Math.min(1, (n - i) / fade); } }
  if (sv) for (const R of PL.rounds) {
    for (let j = 0; j < R.n; j++) { tone(L, R.drop + j * 0.6 + 0.45, rate, 70, 0.25, 0.5 * sv); noise(L, R.boom + j * 0.5, rate, 0.6, 0.35 * sv, 0.08); }
    for (let s = 0; s < R.n; s++) noise(L, R.fly + s * 0.45, rate, 0.35, 0.12 * sv, 0.5);
    for (let k = 0; k < 4; k++) tone(L, R.cd + k * 0.65, rate, k === 3 ? 1320 : 880, k === 3 ? 0.45 : 0.18, 0.3 * sv);
    for (const tr of R.tries) { noise(L, tr.t0, rate, 0.3, 0.1 * sv, 0.5); if (tr.ok) { tone(L, tr.t0 + 0.55, rate, 880, 0.15, 0.3 * sv); tone(L, tr.t0 + 0.68, rate, 1320, 0.3, 0.3 * sv); } else tone(L, tr.t0 + 0.55, rate, 140, 0.45, 0.35 * sv, "sq"); }
    for (let k = 0; k < 3; k++) tone(L, R.win + k * 0.12, rate, [660, 880, 1100][k], 0.25, 0.25 * sv);
  }
  const memV = (P.memeVol ?? 80) / 100;
  if (memV) for (const m of PL.memes) { const b = S.mbufs[m.i]; if (!b) continue; const s0 = Math.floor(m.t0 * rate), len = Math.floor(m.d * rate), k = b.sampleRate / rate, c0 = b.getChannelData(0);
    for (let j = 0; j < len && s0 + j < n; j++) { const si = Math.floor(j * k); if (si >= c0.length) break; L[s0 + j] += c0[si] * memV; } }
  // qahramon kliplari ovozi
  if (memV) for (const R of PL.rounds) for (const tr of R.tries) { const b = tr.clip && S.cbufs?.[R.first + tr.b]; if (!b) continue; const s0 = Math.floor((tr.t0 + 1.05) * rate), len = Math.floor(tr.clip * rate), k = b.sampleRate / rate, c0 = b.getChannelData(0);
    for (let j = 0; j < len && s0 + j < n; j++) { const si = Math.floor(j * k); if (si >= c0.length) break; L[s0 + j] += c0[si] * memV * Math.min(1, j / (0.2 * rate), (len - j) / (0.2 * rate)); } }
  const out = new OfflineAudioContext(2, n, rate).createBuffer(2, n, rate); for (let i = 0; i < n; i++) L[i] = Math.max(-1, Math.min(1, L[i])); out.getChannelData(0).set(L); out.getChannelData(1).set(L); return wavFrom(out, T);
}

/* ---------- mem kliplar ---------- */
class Clip {
  constructor(url) { this.v = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "auto", src: url, crossOrigin: "anonymous" }); this.dur = 0; this.ready = new Promise(ok => { this.v.onloadedmetadata = () => { this.dur = isFinite(this.v.duration) ? this.v.duration : 0; ok(); }; this.v.onerror = () => ok(); setTimeout(ok, 15000); }); }
  live(l) { const v = this.v; if (v.readyState < 2) { v.play().catch(() => {}); return null; } if (this.dur && Math.abs(v.currentTime - l % this.dur) > 0.4) v.currentTime = l % this.dur; if (v.paused) v.play().catch(() => {}); return v; }
  async at(l) { await this.ready; const v = this.v; if (!this.dur) return null; v.pause(); const tt = Math.min(this.dur - 0.02, Math.max(0, l % this.dur)); if (Math.abs(v.currentTime - tt) > 0.001) { v.currentTime = tt; await Promise.race([new Promise(ok => v.addEventListener("seeked", ok, { once: true })), new Promise(ok => setTimeout(ok, 3000))]); } return v.readyState >= 2 ? v : null; }
}

/* ---------- oyna ---------- */
export function openHeads(view, P, ctx) {
  const save = debounce(async () => { try { await turon.projects.save(P); } catch (e) { toast(errorText(e), true); } }, 400);
  view.innerHTML = `<div class="qflow"><header class="qtop"><div class="qtop-left"><button class="btn sm ghost" id="hBack">${icon("chevL")} ${t("Bosh sahifa")}</button>
      <div class="crumb"><span class="crumb-topic">Noto'g'ri boshlar</span><input class="crumb-name" id="hName" value="${esc(P.name)}"></div></div><div></div><div class="qtop-right"></div></header>
    <div class="qbody clip-body" id="hBody"><div class="studio-loading"><span class="spin"></span></div></div></div>`;
  $("#hBack").onclick = async () => { await turon.projects.save(P); ctx.exit(); };
  $("#hName").oninput = e => { P.name = e.target.value || "Wrong Heads"; save(); };
  const body = $("#hBody");
  const S = { P, pc: [], plan: headsPlan(P), ML: [], mclips: [], mbufs: [], cclips: [], cbufs: [], music: null };
  let ac = null, src = null, t0 = 0, playing = false, raf = 0, alive = true, tNow = 0, mixed = null, busy = false;
  const T = () => S.plan.T;
  const img = u => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = u; });
  function stop() { playing = false; try { src?.stop(); } catch {} src = null; S.mclips.forEach(c => c?.v.pause()); }
  async function load() {
    S.pc = await Promise.all(P.items.map(async it => { const im = it.image ? await img(it.image) : null; const full = im ? cutout(im) : null; if (!full) return null; if (it.neck == null) it.neck = findNeck(full); return pieces(full, it.neck); }));
    S.ML = await memesFor(P);
    [...S.mclips, ...S.cclips].forEach(c => c?.v.removeAttribute("src")); S.mclips = S.ML.map(m => new Clip(m.url)); S.cclips = P.items.map(it => it.clip ? new Clip(it.clip) : null);
    await Promise.all([...S.mclips, ...S.cclips].map(c => c?.ready));
    S.mbufs = await Promise.all(S.ML.map(m => loadBuffer(m.url).catch(() => null)));
    S.cbufs = await Promise.all(P.items.map(it => it.clip ? loadBuffer(it.clip).catch(() => null) : null));
    try { S.music = P.music.kind === "own" && P.music.url ? await loadBuffer(P.music.url) : P.music.id ? await musicBuffer(P.music.id) : null; } catch { S.music = null; }
    S.plan = headsPlan(P, S.ML); mixed = null; save();
  }
  function ui() {
    const musics = kitItems("music"), C = Math.max(3, Math.min(6, +P.cols || 5));
    body.innerHTML = `<div class="clip-grid evo-grid"><div class="clip-stage-wrap"><div class="clip-stage"><canvas id="hCv" width="960" height="540" class="wide"></canvas></div>
        <div class="clip-play"><button class="icon-btn" id="hPlay" ${P.items.length ? "" : "disabled"}>${icon("play")}</button><span id="hTime">00:00 / ${fmt(T(), false)}</span><input type="range" id="hSeek" min="0" max="1000" value="0" style="flex:1"></div>
        <div class="box"><div class="row evo-bar"><b>${P.items.length} ta qahramon</b><span class="grow"></span><button class="btn sm gold" id="hAdd">${icon("plus")} Qahramon qo'shish</button></div>
          <div class="hd-list">${P.items.map((it, i) => `<div class="hd-it" data-i="${i}"><div class="hd-pic">${it.image ? `<img src="${esc(it.image)}" alt="">` : ""}</div>
            <label>Bo'yin <input type="range" min="0.1" max="0.7" step="0.01" value="${(+it.neck || 0.35).toFixed(2)}" data-neck="${i}"></label>
            <div class="row" style="gap:4px"><button class="icon-btn" data-up="${i}" ${i ? "" : "disabled"}>↑</button><button class="icon-btn" data-rep="${i}" title="Rasmni almashtirish">${icon("camera")}</button><button class="icon-btn${it.clip ? " on" : ""}" data-clip="${i}" title="${it.clip ? "Klipni olib tashlash" : "Qahramon klipi"}">${icon("film")}</button><button class="icon-btn" data-del="${i}">×</button></div></div>`).join("")}</div></div></div>
      <aside class="box stack clip-side">
        <div class="field"><label>Ustunlar soni</label><div class="seg full" id="hCols">${[3, 4, 5, 6].map(n => `<button data-v="${n}" class="${C === n ? "on" : ""}">${n}</button>`).join("")}</div></div>
        <div class="field"><label>Musiqa</label><select class="input" id="hMus"><option value="">Musiqasiz</option>
          ${P.music.kind === "own" && P.music.url ? `<option value="own" selected>${esc(P.music.name || "O'z musiqam")}</option>` : ""}
          ${musics.map(m => `<option value="${esc(m.id)}" ${P.music.kind === "kit" && P.music.id === m.id ? "selected" : ""}>${esc(m.label || m.id)}</option>`).join("")}</select>
          <button class="btn" id="hOwn">${icon("upload")} O'z musiqamni yuklash</button></div>
        <div class="field"><label>Musiqa balandligi <em>${P.musVol}%</em></label><input type="range" id="hMv" min="0" max="100" value="${P.musVol}"></div>
        <div class="field"><label>Effekt ovozi balandligi <em>${P.sfxVol}%</em></label><input type="range" id="hSv" min="0" max="200" step="5" value="${P.sfxVol}"></div>
        <div class="field"><label>Mem kliplar <em>${S.ML.length}</em></label>
          <div class="seg full" id="hLib"><button data-v="1" class="${P.useLib !== false ? "on" : ""}">Mem bazasi</button><button data-v="0" class="${P.useLib === false ? "on" : ""}">Faqat shu loyiha</button></div>
          <button class="btn" id="hLibOpen">${icon("folder")} Mem bazasini ochish</button>
          <div class="stack" style="gap:4px">${P.memes.map((m, k) => `<div class="row" style="gap:6px"><span class="grow" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px">${esc(m.name)}</span>
            <select class="input sm" data-mcat="${k}" style="width:auto">${MEME_CATS.map(([v, l]) => `<option value="${v}" ${(m.cat || "kulgi") === v ? "selected" : ""}>${l}</option>`).join("")}</select>
            <button class="btn sm${m.key !== false ? " gold" : " ghost"}" data-key="${k}">Yashil fon</button><button class="btn sm ghost" data-mdel="${k}">×</button></div>`).join("")}</div>
          <button class="btn" id="hMemes">${icon("plus")} Mem klip qo'shish</button></div>
        <div class="field"><label>Mem ovozi <em>${P.memeVol}%</em></label><input type="range" id="hMem" min="0" max="100" value="${P.memeVol}"></div>
        <button class="btn gold big" id="hExp" ${P.items.length ? "" : "disabled"}>${icon("download")} MP4 saqlash</button></aside></div>`;
    const cv = $("#hCv"), g = cv.getContext("2d");
    const loop = async () => {
      if (!alive || !cv.isConnected) return;
      if (playing) { tNow = ac.currentTime - t0; if (tNow >= T()) { stop(); tNow = 0; $("#hPlay").innerHTML = icon("play"); } }
      if (!busy) { busy = true; try { await drawHeads(g, cv.width, cv.height, !playing && !tNow ? Math.min(T(), (S.plan.rounds[0]?.cd || 0) + 3) : tNow, S, false); } catch (e) { console.warn(e); } busy = false; }
      $("#hTime").textContent = fmt(tNow, false) + " / " + fmt(T(), false); if (playing) $("#hSeek").value = Math.round(tNow / T() * 1000);
      raf = requestAnimationFrame(loop);
    };
    $("#hPlay").onclick = async () => {
      if (playing) { stop(); $("#hPlay").innerHTML = icon("play"); return; }
      ac = ac || new AudioContext(); await ac.resume();
      if (!mixed) { try { mixed = await ac.decodeAudioData(await mixAudio(P, S)); } catch (e) { mixed = null; console.warn(e); } }
      if (mixed) { src = ac.createBufferSource(); src.buffer = mixed; src.connect(ac.destination); src.start(0, tNow); }
      t0 = ac.currentTime - tNow; playing = true; $("#hPlay").innerHTML = icon("pause");
    };
    cancelAnimationFrame(raf); loop();
  }
  const refresh = async () => { stop(); await load(); ui(); };
  body.oninput = e => {
    const tg = e.target;
    if (tg.dataset.neck != null) { P.items[+tg.dataset.neck].neck = +tg.value; save(); clearTimeout(body._nk); body._nk = setTimeout(async () => { const i = +tg.dataset.neck, pc = S.pc[i]; if (pc) S.pc[i] = pieces(pc.full, +tg.value); if (!playing) tNow = 0; }, 120); return; }
    if (tg.id === "hMv") { P.musVol = +tg.value; tg.previousElementSibling.querySelector("em").textContent = P.musVol + "%"; mixed = null; save(); }
    if (tg.id === "hSv") { P.sfxVol = +tg.value; tg.previousElementSibling.querySelector("em").textContent = P.sfxVol + "%"; mixed = null; save(); }
    if (tg.id === "hMem") { P.memeVol = +tg.value; tg.previousElementSibling.querySelector("em").textContent = P.memeVol + "%"; mixed = null; save(); }
    if (tg.id === "hSeek") { if (playing) { stop(); $("#hPlay").innerHTML = icon("play"); } tNow = +tg.value / 1000 * T(); }
  };
  body.onchange = async e => { if (e.target.dataset.mcat != null) { P.memes[+e.target.dataset.mcat].cat = e.target.value; save(); return refresh(); } if (e.target.id === "hMus" && e.target.value !== "own") { P.music = { kind: "kit", id: e.target.value, url: "", name: "" }; save(); await refresh(); } };
  body.onclick = async e => {
    const tg = e.target, d = k => tg.closest(`[data-${k}]`)?.dataset[k];
    try {
      const cb = tg.closest("#hCols button"); if (cb) { P.cols = +cb.dataset.v; save(); return refresh(); }
      if (tg.closest("#hAdd")) { const fs = await turon.media.import(P.id, "image", true); if (fs?.length) { P.items.push(...fs.map(f => ({ image: f.url, neck: null }))); save(); await refresh(); } return; }
      if (d("rep") != null) { const [f] = await turon.media.import(P.id, "image", false); if (f) { Object.assign(P.items[+d("rep")], { image: f.url, neck: null }); save(); await refresh(); } return; }
      if (d("del") != null) { P.items.splice(+d("del"), 1); save(); return refresh(); }
      if (d("up") != null) { const i = +d("up"); [P.items[i - 1], P.items[i]] = [P.items[i], P.items[i - 1]]; save(); return refresh(); }
      const lb = tg.closest("#hLib button"); if (lb) { P.useLib = lb.dataset.v === "1"; save(); return refresh(); }
      if (tg.closest("#hLibOpen")) { stop(); return openMemeLib(refresh); }
      if (d("clip") != null) { const it = P.items[+d("clip")]; if (it.clip) { delete it.clip; save(); return refresh(); } const [f] = await turon.media.import(P.id, "video", false); if (f) { it.clip = f.url; save(); await refresh(); } return; }
      if (d("key") != null) { const m = P.memes[+d("key")]; m.key = m.key === false; save(); return ui(); }
      if (d("mdel") != null) { P.memes.splice(+d("mdel"), 1); save(); return refresh(); }
      if (tg.closest("#hMemes")) { const fs = await turon.media.import(P.id, "video", true); if (fs?.length) { P.memes.push(...fs.map(f => ({ url: f.url, name: f.name, key: true }))); save(); await refresh(); } return; }
      if (tg.closest("#hOwn")) { const [f] = await turon.media.import(P.id, "audio", false); if (f) { P.music = { kind: "own", id: "", url: f.url, name: f.name }; save(); await refresh(); } return; }
      if (tg.closest("#hExp")) { stop(); return exportIt(); }
    } catch (er) { toast(errorText(er), true); }
  };
  async function exportIt() {
    if (!S.pc.some(Boolean)) return toast("Avval qahramonlarning rasmlarini qo'shing", true);
    const ctrl = new AbortController(), m = $("#modal"), card = $("#modalCard");
    card.innerHTML = `<h3>Video tayyorlanmoqda</h3><p class="muted" id="exStep">Boshlanmoqda…</p><div class="progress"><i id="exBar"></i></div><div class="modal-actions"><button class="btn ghost" id="exCancel">${t("Bekor qilish")}</button></div>`;
    m.hidden = false; m.onclick = null; $("#exCancel").onclick = () => ctrl.abort();
    try {
      const r = await exportVideo(P, null, { signal: ctrl.signal, onProgress: (st, p) => { const a = $("#exStep"), b = $("#exBar"); if (a) a.textContent = st; if (b) b.style.width = Math.round(p * 100) + "%"; },
        eng: { plan: { total: T() }, prepare: async () => { await Promise.all(S.mclips.map(c => c.ready)); }, draw: async (c, tt) => drawHeads(c.getContext("2d"), c.width, c.height, tt, S, true), audio: () => mixAudio(P, S) } });
      m.hidden = true;
      if (r) { const v = await modal(`<h3>${t("Video tayyor!")}</h3><p class="muted">${esc(r.target)}</p>`, [{ v: "ok", l: t("Yopish"), cls: "ghost" }, ...(turon.platform === "mobile" ? [] : [{ v: "show", l: t("Papkada ko'rsatish"), cls: "gold" }])]); if (v === "show") turon.shell.show(r.target); }
    } catch (er) { m.hidden = true; if (er?.name !== "AbortError") toast("Eksport xatosi: " + errorText(er), true); }
  }
  loadKit().then(async () => { if (P.music.kind === "kit" && !P.music.id) { const ms = kitItems("music"), f = ms.find(x => x.id === "file-4") || ms[0]; if (f) P.music.id = f.id; } await refresh(); })
    .catch(er => { body.innerHTML = `<div class="empty-state box"><h3>${esc(errorText(er))}</h3></div>`; });
  return () => { alive = false; cancelAnimationFrame(raf); stop(); try { ac?.close(); } catch {} };
}

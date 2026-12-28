// Tiles Hop VS — «DEAD HOUSE.EXE vs SIREN HEAD.EXE…» videolaridek: 4 ta monstr ekranning 4 burchagida, o'rtada VS,
// 3-2-1-GO, so'ng har bir monstrning qo'shig'iga o'rtadagi ustunda Tiles Hop o'ynaladi, o'sha monstrning klipi o'z burchagida.
// Ustiga mem kliplar (yashil fon olib tashlanadi) chiqib turadi. Oxirida PERFECT va K.O.
import { $, $$, esc, icon, uid, toast, errorText, debounce, modal, fmt } from "../ui.js";
import { t } from "../i18n.js";
import { exportVideo } from "../quiz/export.js";
import { loadBuffer, wavFrom } from "../quiz/audio.js";
import { loadKit, items as kitItems, musicBuffer } from "../quiz/oldkit.js";
import { memesFor, openMemeLib } from "../memes.js";
import { THEMES, beatsOf, planOf, drawScene } from "../tiles/flow.js";

const THK = ["neon", "ocean", "sunset", ...Object.keys(THEMES).filter(k => !["neon", "ocean", "sunset"].includes(k))];
const INTRO = 4, CD = 3, OUTRO = 4;
export function newVsProject() {
  return { id: uid(), version: 1, kind: "vs", template: "vs", topic: "vs", name: "Tiles Hop VS", cover: "/videora-pro-update/assets/covers/vs-tiles.jpg",
    settings: { ratio: "16:9", lang: "en" }, round: 30, sens: 1, memeVol: 80, memeEvery: 7,
    items: [0, 1, 2, 3].map(i => ({ name: "", image: null, clip: null, song: null, songName: "", kitSong: "", start: 0 })), memes: [], export: { quality: "1080p" } };
}
export function vsPlan(P) { const R = Math.max(10, Math.min(120, +P.round || 30)); return { R, r0: INTRO + CD, T: INTRO + CD + 4 * R + OUTRO }; }

/* ---------- geometriya: 4 chorak + o'rtadagi ustun ---------- */
const QUAD = (W, H, i) => ({ x: i % 2 ? W / 2 : 0, y: i < 2 ? 0 : H / 2, w: W / 2, h: H / 2 });
const ease = u => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3);
const back = u => { u = Math.max(0, Math.min(1, u)); const c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
function cover(x, src, sw, sh, r, z = 1, ox = 0, oy = 0) {
  if (!src || !sw || !sh) return; const k = Math.max(r.w / sw, r.h / sh) * z, w = sw * k, h = sh * k;
  x.drawImage(src, r.x + (r.w - w) / 2 + ox, r.y + (r.h - h) / 2 + oy, w, h);
}
const dims = s => s ? [s.videoWidth || s.naturalWidth || s.width, s.videoHeight || s.naturalHeight || s.height] : [0, 0];
function rainbow(x, x0, y0, x1, y1, lw, tt) {
  const g = x.createLinearGradient(x0, y0, x1 + (y1 - y0) * 0.01, y1 + (x1 - x0) * 0.01), o = (tt * 0.6) % 1;
  ["#ff2d55", "#ffcc00", "#33ff66", "#00e5ff", "#7a5cff", "#ff2df0"].forEach((c, k) => g.addColorStop((k / 6 + o) % 1, c));
  x.save(); x.shadowColor = "#fff"; x.shadowBlur = lw * 2; x.strokeStyle = g; x.lineWidth = lw; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); x.restore();
}
function vsLogo(x, cx, cy, s, tt) {
  x.save(); x.translate(cx, cy); x.scale(s, s); x.rotate(-0.08);
  // chaqmoq
  x.fillStyle = "#ffd400"; x.strokeStyle = "#b00000"; x.lineWidth = 6; x.beginPath();
  [[-10, -120], [40, -120], [10, -20], [60, -20], [-30, 130], [0, 20], [-50, 20]].forEach(([a, b], k) => k ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); x.stroke();
  x.font = `italic 900 150px Impact, "Arial Black", sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
  const g = x.createLinearGradient(0, -70, 0, 70); g.addColorStop(0, "#fff36b"); g.addColorStop(0.5, "#ff9a00"); g.addColorStop(1, "#e01010");
  x.lineWidth = 26; x.strokeStyle = "#5a0000"; x.strokeText("VS", 0, 8); x.lineWidth = 10; x.strokeStyle = "#fff"; x.strokeText("VS", 0, 8);
  x.fillStyle = g; x.fillText("VS", 0, 8); x.restore();
}
function bigText(x, s, cx, cy, fs, fill, stroke, a = 1) {
  x.save(); x.globalAlpha = a; x.font = `italic 900 ${Math.round(fs)}px Impact, "Arial Black", sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
  x.lineWidth = fs * 0.16; x.strokeStyle = stroke; x.strokeText(s, cx, cy); x.lineWidth = fs * 0.05; x.strokeStyle = "#fff"; x.strokeText(s, cx, cy);
  const g = x.createLinearGradient(0, cy - fs / 2, 0, cy + fs / 2); g.addColorStop(0, "#fff"); g.addColorStop(0.45, fill); g.addColorStop(1, stroke); x.fillStyle = g; x.fillText(s, cx, cy); x.restore();
}

/* ---------- kliplar: ko'rishda o'ynab turadi, eksportda kadrma-kadr ---------- */
class Clip {
  constructor(url, key) { this.url = url; this.key = key; this.v = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "auto", src: url, crossOrigin: "anonymous" }); this.dur = 0; this.ready = new Promise(ok => { this.v.onloadedmetadata = () => { this.dur = isFinite(this.v.duration) ? this.v.duration : 0; ok(); }; this.v.onerror = () => ok(); setTimeout(ok, 15000); }); }
  live(local) { const v = this.v; if (v.readyState < 2) { v.play().catch(() => {}); return null; } if (this.dur && Math.abs(v.currentTime - local % this.dur) > 0.4) v.currentTime = local % this.dur; if (v.paused) v.play().catch(() => {}); return v; }
  async at(local) {   // eksport: aniq kadr
    await this.ready; const v = this.v; if (!this.dur) return null; v.pause();
    const tt = Math.min(this.dur - 0.02, Math.max(0, local % this.dur));
    if (Math.abs(v.currentTime - tt) > 0.001) { v.currentTime = tt; await Promise.race([new Promise(ok => v.addEventListener("seeked", ok, { once: true })), new Promise(ok => setTimeout(ok, 3000))]); }
    return v.readyState >= 2 ? v : null;
  }
}
// yashil fonni olib tashlash (kichik kanvasda)
const KC = document.createElement("canvas"), KX = KC.getContext("2d", { willReadFrequently: true });
function keyed(src, w, h) {
  KC.width = Math.max(2, Math.round(w)); KC.height = Math.max(2, Math.round(h)); KX.clearRect(0, 0, KC.width, KC.height); KX.drawImage(src, 0, 0, KC.width, KC.height);
  const d = KX.getImageData(0, 0, KC.width, KC.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const r = p[i], g = p[i + 1], b = p[i + 2], m = Math.max(r, b); if (g > 70 && g > m * 1.25) { const k = Math.min(1, (g - m * 1.25) / 50); p[i + 3] = 255 * (1 - k); p[i + 1] = Math.min(g, m * 1.1); } }
  KX.putImageData(d, 0, 0); return KC;
}
// mem jadvali: har ~N soniyada bitta mem, tasodifiy joyda
export function memePlan(P, T, durs) {
  const out = [], n = durs.length; if (!n) return out;
  let r = P.id.length * 131 + 17; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  let tt = 1.2, k = 0; const every = Math.max(3, +P.memeEvery || 7);
  while (tt < T - OUTRO) { const i = k++ % n, d = Math.min(5, durs[i] || 3); out.push({ i, t0: tt, d, x: 0.08 + rnd() * 0.84, y: 0.3 + rnd() * 0.5, s: 0.34 + rnd() * 0.12 }); tt += d + every * (0.6 + rnd() * 0.8); }
  return out;
}

/* ---------- bitta kadr ---------- */
export async function drawVs(x, W, H, tt, S, exp) {
  const P = S.P, { R, r0, T } = vsPlan(P);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
  const round = tt >= r0 && tt < r0 + 4 * R ? Math.floor((tt - r0) / R) : -1, lr = tt - r0 - round * R;
  const get = async (c, local) => c ? (exp ? await c.at(local) : c.live(local)) : null;
  // 4 chorak
  for (let i = 0; i < 4; i++) {
    const q = QUAD(W, H, i), a = ease(tt / 0.8), it = P.items[i];
    const ox = (1 - a) * (i % 2 ? 1 : -1) * W * 0.5, oy = (1 - a) * (i < 2 ? -1 : 1) * H * 0.3;
    x.save(); x.beginPath(); x.rect(q.x, q.y, q.w, q.h); x.clip();
    let src = null;
    if (round === i && S.clips[i]) src = await get(S.clips[i], lr);
    if (src) { const [w, h] = dims(src); cover(x, src, w, h, q, 1, ox, oy); }
    else if (S.imgs[i]) {
      const [w, h] = dims(S.imgs[i]), act = round === i, beat = act ? S.pulse(i, lr) : 0;
      const z = 1.02 + 0.02 * Math.sin(tt * 1.3 + i) + beat * 0.06, sh = act ? beat * W * 0.006 : 0;
      cover(x, S.imgs[i], w, h, q, z, ox + sh * Math.sin(tt * 90), oy + sh * Math.cos(tt * 77));
    } else { x.fillStyle = ["#1d3", "#c33", "#36c", "#c90"][i]; x.fillRect(q.x, q.y, q.w, q.h); }
    if (round >= 0 && round !== i) { x.fillStyle = "rgba(0,0,0,.18)"; x.fillRect(q.x, q.y, q.w, q.h); }
    if (it.name && round < 0 && tt < r0) bigText(x, it.name.toUpperCase(), q.x + q.w / 2, q.y + q.h * (i < 2 ? 0.12 : 0.9), H * 0.055, "#ffe14a", "#8a0000", ease((tt - 0.6) / 0.5));
    x.restore();
  }
  // neon chiziqlar
  const lw = Math.max(3, H * 0.008);
  rainbow(x, 0, H / 2, W, H / 2, lw, tt); rainbow(x, W / 2, 0, W / 2, H, lw, tt + 0.3);
  // o'rtadagi Tiles Hop ustuni
  if (round >= 0) {
    const cw = W * 0.255, cx = W * 0.5 - cw / 2, u = ease(lr / 0.5), out = ease((lr - (R - 0.4)) / 0.4), y = H * (1 - u) + H * out;
    const oc = S.col; if (oc.width !== Math.round(cw) || oc.height !== H) { oc.width = Math.round(cw); oc.height = H; }
    drawScene(oc.getContext("2d"), oc.width, oc.height, lr, S.tiles[round] || [{ t: 0, x: 0 }], THEMES[THK[round % THK.length]] || THEMES.neon, "");
    x.save(); x.shadowColor = "rgba(0,0,0,.8)"; x.shadowBlur = H * 0.03; x.drawImage(oc, cx, y); x.restore();
    rainbow(x, cx, y, cx, y + H, lw * 0.7, tt); rainbow(x, cx + cw, y, cx + cw, y + H, lw * 0.7, tt + 0.5);
    // pastda: hozir kimning qo'shig'i
    const it = P.items[round], bh = H * 0.085, by = y + H - bh - H * 0.02;
    x.save(); x.fillStyle = "rgba(0,0,0,.55)"; x.fillRect(cx + cw * 0.06, by, cw * 0.88, bh);
    if (S.imgs[round]) { const [w, h] = dims(S.imgs[round]); x.save(); x.beginPath(); x.rect(cx + cw * 0.08, by + bh * 0.1, bh * 0.8, bh * 0.8); x.clip(); cover(x, S.imgs[round], w, h, { x: cx + cw * 0.08, y: by + bh * 0.1, w: bh * 0.8, h: bh * 0.8 }); x.restore(); }
    x.fillStyle = "#fff"; x.font = `900 ${Math.round(bh * 0.36)}px "Segoe UI", Arial, sans-serif`; x.textAlign = "left"; x.textBaseline = "middle";
    x.fillText((it.name || `#${round + 1}`).toUpperCase(), cx + cw * 0.08 + bh * 0.95, by + bh / 2, cw * 0.88 - bh * 1.05); x.restore();
    // PERFECT (raund oxirida)
    const pe = lr - (R - 1.6); if (pe > 0 && pe < 1.3) bigText(x, "PERFECT!", W / 2, H * 0.42, H * 0.1 * back(pe / 0.35), "#3dff7a", "#004d1a", Math.min(1, (1.3 - pe) / 0.3));
  }
  // VS logotipi (kirish va 3-2-1 paytida markazda)
  if (tt > 0.5 && tt < r0) vsLogo(x, W / 2, H / 2, (H / 540) * 0.55 * back((tt - 0.5) / 0.5) * (1 + 0.05 * Math.sin(tt * 8)), tt);
  // 3-2-1-GO
  const c = tt - INTRO;
  if (c >= 0 && c < CD) {
    const k = Math.floor(c / (CD / 4)), u = (c % (CD / 4)) / (CD / 4), s = ["3", "2", "1", "GO!"][k];
    x.fillStyle = `rgba(0,0,0,${0.35 * (1 - u)})`; x.fillRect(0, 0, W, H);
    bigText(x, s, W / 2, H / 2, H * (k === 3 ? 0.3 : 0.42) * back(u / 0.3), k === 3 ? "#3dff7a" : "#ffcf1a", k === 3 ? "#005a20" : "#a00000", Math.min(1, (1 - u) / 0.25));
  }
  // mem kliplar
  for (const m of S.memes) {
    const l = tt - m.t0; if (l < 0 || l > m.d) continue;
    const cl = S.mclips[m.i]; const src = await get(cl, l); if (!src) continue;
    const [w, h] = dims(src); if (!w) continue;
    const pop = back(l / 0.25) * Math.min(1, (m.d - l) / 0.2), mh = H * m.s * pop, mw = mh * w / h;
    const key = (S.ML || P.memes)[m.i]?.key !== false, im = key ? keyed(src, Math.min(mw, 480), Math.min(mh, 480 * h / w)) : src;
    x.drawImage(im, m.x * W - mw / 2, Math.min(H - mh, m.y * H - mh / 2), mw, mh);
  }
  // K.O. va qoraga o'tish
  const e = tt - (r0 + 4 * R);
  if (e >= 0) {
    const sh = e < 0.6 ? (0.6 - e) * H * 0.03 : 0;
    bigText(x, "K.O.", W / 2 + sh * Math.sin(e * 80), H / 2 + sh * Math.cos(e * 70), H * 0.38 * back(e / 0.35), "#ff3b2f", "#4a0000", 1);
    if (e > OUTRO - 1.2) { x.fillStyle = `rgba(0,0,0,${Math.min(1, (e - (OUTRO - 1.2)) / 1.1)})`; x.fillRect(0, 0, W, H); }
  }
}

/* ---------- ovoz ---------- */
function beep(d, at, f, len, rate, vol = 0.35) { const s = Math.floor(at * rate), n = Math.floor(len * rate); for (let i = 0; i < n && s + i < d.length; i++) { const env = Math.min(1, i / 200) * Math.max(0, 1 - i / n); d[s + i] += Math.sin(2 * Math.PI * f * i / rate) * vol * env + Math.sign(Math.sin(2 * Math.PI * f / 2 * i / rate)) * vol * 0.15 * env; } }
async function mixAudio(P, S, rate = 44100) {
  const { R, r0, T } = vsPlan(P), n = Math.floor(T * rate), L = new Float32Array(n), Rr = new Float32Array(n);
  // intro: whoosh-ga o'xshash shovqin + 3-2-1-GO signallari
  for (let i = 0; i < rate * 0.8; i++) { const v = (Math.random() * 2 - 1) * 0.25 * Math.sin(Math.PI * i / (rate * 0.8)); L[i] += v; Rr[i] += v; }
  for (let k = 0; k < 4; k++) { beep(L, INTRO + k * CD / 4, k === 3 ? 1320 : 880, k === 3 ? 0.5 : 0.22, rate); beep(Rr, INTRO + k * CD / 4, k === 3 ? 1320 : 880, k === 3 ? 0.5 : 0.22, rate); }
  for (let i = 0; i < 4; i++) {
    const b = S.bufs[i]; if (!b) continue; const st = P.items[i].start || 0, s0 = Math.floor((r0 + i * R) * rate), len = Math.floor(R * rate), f = Math.floor(rate * 0.25);
    const ch = [b.getChannelData(0), b.getChannelData(Math.min(1, b.numberOfChannels - 1))], src0 = Math.floor(st * b.sampleRate), k = b.sampleRate / rate;
    for (let j = 0; j < len && s0 + j < n; j++) { const si = src0 + Math.floor(j * k); if (si >= ch[0].length) break; const env = Math.min(1, j / f, (len - j) / f); L[s0 + j] += ch[0][si] * env; Rr[s0 + j] += ch[1][si] * env; }
  }
  const mv = (P.memeVol ?? 80) / 100;
  for (const m of S.memes) {
    const b = S.mbufs[m.i]; if (!b || !mv) continue; const s0 = Math.floor(m.t0 * rate), len = Math.floor(m.d * rate), k = b.sampleRate / rate, ch = [b.getChannelData(0), b.getChannelData(Math.min(1, b.numberOfChannels - 1))];
    for (let j = 0; j < len && s0 + j < n; j++) { const si = Math.floor(j * k); if (si >= ch[0].length) break; L[s0 + j] += ch[0][si] * mv; Rr[s0 + j] += ch[1][si] * mv; }
  }
  // K.O. zarbasi
  const ko = Math.floor((r0 + 4 * R) * rate); for (let j = 0; j < rate * 0.6 && ko + j < n; j++) { const v = Math.sin(2 * Math.PI * 70 * j / rate) * 0.7 * Math.exp(-j / (rate * 0.15)) + (Math.random() * 2 - 1) * 0.3 * Math.exp(-j / (rate * 0.05)); L[ko + j] += v; Rr[ko + j] += v; }
  for (const a of [L, Rr]) for (let j = 0; j < n; j++) a[j] = Math.max(-1, Math.min(1, a[j]));
  const out = new OfflineAudioContext(2, n, rate).createBuffer(2, n, rate); out.getChannelData(0).set(L); out.getChannelData(1).set(Rr); return wavFrom(out, T);
}

/* ---------- oyna ---------- */
export function openVs(view, P, ctx) {
  const save = debounce(async () => { try { await turon.projects.save(P); } catch (e) { toast(errorText(e), true); } }, 400);
  view.innerHTML = `<div class="qflow"><header class="qtop"><div class="qtop-left"><button class="btn sm ghost" id="vBack">${icon("chevL")} ${t("Bosh sahifa")}</button>
      <div class="crumb"><span class="crumb-topic">Tiles Hop VS</span><input class="crumb-name" id="vName" value="${esc(P.name)}"></div></div><div></div><div class="qtop-right"></div></header>
    <div class="qbody clip-body" id="vBody"><div class="studio-loading"><span class="spin"></span></div></div></div>`;
  $("#vBack").onclick = async () => { await turon.projects.save(P); ctx.exit(); };
  $("#vName").oninput = e => { P.name = e.target.value || "Tiles Hop VS"; save(); };
  const body = $("#vBody");
  const S = { P, imgs: [], clips: [], bufs: [], tiles: [], beats: [], mclips: [], mbufs: [], memes: [], ML: [], col: document.createElement("canvas"),
    pulse(i, l) { const b = this.beats[i] || []; let lo = 0, hi = b.length - 1, best = 9; while (lo <= hi) { const m = (lo + hi) >> 1; if (b[m] <= l) { best = l - b[m]; lo = m + 1; } else hi = m - 1; } return Math.max(0, 1 - best / 0.25); } };
  let ac = null, src = null, t0 = 0, playing = false, raf = 0, alive = true, tNow = 0, mixed = null, busy = false;
  const T = () => vsPlan(P).T;
  function stop() { playing = false; try { src?.stop(); } catch {} src = null; S.clips.concat(S.mclips).forEach(c => c?.v.pause()); }
  const img = u => u ? new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = u; }) : null;
  const songBuf = async it => { try { return it.song ? await loadBuffer(it.song) : it.kitSong ? await musicBuffer(it.kitSong) : null; } catch { return null; } };
  async function load() {
    const { R } = vsPlan(P);
    S.imgs = await Promise.all(P.items.map(it => img(it.image)));
    S.clips.forEach(c => c?.v.removeAttribute("src")); S.clips = P.items.map(it => it.clip ? new Clip(it.clip) : null);
    S.bufs = await Promise.all(P.items.map(songBuf));
    S.beats = S.bufs.map((b, i) => b ? beatsOf(b, Math.min(P.items[i].start || 0, Math.max(0, b.duration - 3)), Math.min(R, b.duration - (P.items[i].start || 0)), P.sens) : Array.from({ length: R * 2 }, (_, k) => 0.5 + k * 0.5));
    S.tiles = S.beats.map((b, i) => planOf(b, P.id.length * 97 + i * 31));
    S.ML = await memesFor(P);
    S.mclips.forEach(c => c?.v.removeAttribute("src")); S.mclips = S.ML.map(m => new Clip(m.url));
    await Promise.all(S.mclips.map(c => c.ready));
    S.mbufs = await Promise.all(S.ML.map(m => loadBuffer(m.url).catch(() => null)));
    S.memes = memePlan(P, T(), S.mclips.map(c => c.dur));
    mixed = null;
  }
  const slot = (it, i) => `<div class="vs-slot" data-i="${i}">
      <button class="vs-pic" data-pic="${i}">${it.image ? `<img src="${esc(it.image)}" alt="">` : `<span>${icon("camera")}<br>Rasm</span>`}</button>
      <div class="stack" style="gap:6px;min-width:0"><input class="input" data-f="name" value="${esc(it.name)}" placeholder="Nomi (masalan: SIREN HEAD.EXE)">
        <div class="row" style="gap:6px"><select class="input" data-song="${i}"><option value="">— qo'shiq —</option>${it.song ? `<option value="own" selected>${esc(it.songName || "O'z qo'shig'im")}</option>` : ""}${kitItems("music").map(m => `<option value="${esc(m.id)}" ${!it.song && it.kitSong === m.id ? "selected" : ""}>${esc(m.label || m.id)}</option>`).join("")}</select>
          <button class="btn sm" data-own="${i}" title="Qo'shiq yuklash">${icon("music")}</button></div>
        <div class="row" style="gap:6px"><button class="btn sm${it.clip ? " gold" : ""}" data-clip="${i}">${icon("camera")} ${it.clip ? "Klip ✓" : "Klip qo'shish"}</button>${it.clip ? `<button class="btn sm ghost" data-unclip="${i}">×</button>` : ""}
          <label class="faint" style="font-size:12px">Boshi</label><input class="input" style="width:64px" type="number" min="0" step="1" data-f="start" value="${it.start || 0}"></div></div></div>`;
  function ui() {
    const { R } = vsPlan(P);
    body.innerHTML = `<div class="clip-grid evo-grid"><div class="clip-stage-wrap"><div class="clip-stage"><canvas id="vCv" width="960" height="540" class="wide"></canvas></div>
        <div class="clip-play"><button class="icon-btn" id="vPlay">${icon("play")}</button><span id="vTime">00:00 / ${fmt(T(), false)}</span><input type="range" id="vSeek" min="0" max="1000" value="0" style="flex:1"></div>
        <div class="box"><div class="vs-slots">${P.items.map(slot).join("")}</div></div></div>
      <aside class="box stack clip-side">
        <div class="field"><label>Har raund</label><div class="seg full" id="vRound">${[20, 30, 45, 60].map(n => `<button data-v="${n}" class="${R === n ? "on" : ""}">${n} s</button>`).join("")}</div></div>
        <div class="field"><label>Zarbalar</label><div class="seg full" id="vSens">${[[0.7, "Kam"], [1, "O'rtacha"], [1.4, "Ko'p"]].map(([v, l]) => `<button data-v="${v}" class="${+P.sens === v ? "on" : ""}">${l}</button>`).join("")}</div></div>
        <div class="field"><label>Mem kliplar <em>${S.ML.length}</em></label>
          <div class="seg full" id="vLib"><button data-v="1" class="${P.useLib !== false ? "on" : ""}">Mem bazasi</button><button data-v="0" class="${P.useLib === false ? "on" : ""}">Faqat shu loyiha</button></div>
          <button class="btn" id="vLibOpen">${icon("folder")} Mem bazasini ochish</button>
          <div class="stack" style="gap:4px">${P.memes.map((m, k) => `<div class="row" style="gap:6px"><span class="grow" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px">${esc(m.name)}</span>
            <button class="btn sm${m.key !== false ? " gold" : " ghost"}" data-key="${k}" title="Yashil fonni olib tashlash">Yashil fon</button><button class="btn sm ghost" data-mdel="${k}">×</button></div>`).join("")}</div>
          <button class="btn" id="vMemes">${icon("plus")} Mem klip qo'shish</button></div>
        <div class="field"><label>Mem tez-tezligi</label><div class="seg full" id="vEvery">${[[12, "Kam"], [7, "O'rtacha"], [3, "Ko'p"]].map(([v, l]) => `<button data-v="${v}" class="${+P.memeEvery === v ? "on" : ""}">${l}</button>`).join("")}</div></div>
        <div class="field"><label>Mem ovozi <em>${P.memeVol}%</em></label><input type="range" id="vMv" min="0" max="100" value="${P.memeVol}"></div>
        <button class="btn gold big" id="vExp">${icon("download")} MP4 saqlash</button></aside></div>`;
    const cv = $("#vCv"), g = cv.getContext("2d");
    const loop = async () => {
      if (!alive) return;
      if (playing) { tNow = ac.currentTime - t0; if (tNow >= T()) { stop(); tNow = 0; $("#vPlay").innerHTML = icon("play"); } }
      if (!busy) { busy = true; try { await drawVs(g, cv.width, cv.height, !playing && !tNow ? 2 : tNow, S, false); } catch (e) { console.warn(e); } busy = false; }
      $("#vTime").textContent = fmt(tNow, false) + " / " + fmt(T(), false); if (playing) $("#vSeek").value = Math.round(tNow / T() * 1000);
      if (!playing) S.clips.concat(S.mclips).forEach(c => c?.v.pause());
      raf = requestAnimationFrame(loop);
    };
    $("#vPlay").onclick = async () => {
      if (playing) { stop(); $("#vPlay").innerHTML = icon("play"); return; }
      ac = ac || new AudioContext(); await ac.resume();
      if (!mixed) { $("#vPlay").disabled = true; try { mixed = await ac.decodeAudioData(await mixAudio(P, S)); } catch (e) { mixed = null; console.warn(e); } $("#vPlay").disabled = false; }
      if (mixed) { src = ac.createBufferSource(); src.buffer = mixed; src.connect(ac.destination); src.start(0, tNow); }
      t0 = ac.currentTime - tNow; playing = true; $("#vPlay").innerHTML = icon("pause");
    };
    cancelAnimationFrame(raf); loop();
  }
  const refresh = async () => { stop(); await load(); ui(); };
  body.oninput = e => {
    const tg = e.target, s = tg.closest(".vs-slot");
    if (s && tg.dataset.f) { const it = P.items[+s.dataset.i]; it[tg.dataset.f] = tg.dataset.f === "start" ? Math.max(0, +tg.value || 0) : tg.value; save(); if (tg.dataset.f === "start") { clearTimeout(body._st); body._st = setTimeout(refresh, 500); } return; }
    if (tg.id === "vMv") { P.memeVol = +tg.value; tg.previousElementSibling.querySelector("em").textContent = P.memeVol + "%"; mixed = null; save(); }
    if (tg.id === "vSeek") { if (playing) { stop(); $("#vPlay").innerHTML = icon("play"); } tNow = +tg.value / 1000 * T(); }
  };
  body.onchange = async e => { const sg = e.target.dataset.song; if (sg == null || e.target.value === "own") return; Object.assign(P.items[+sg], { song: null, songName: "", kitSong: e.target.value }); save(); await refresh(); };
  body.onclick = async e => {
    const tg = e.target, seg = (id, fn) => { const b = tg.closest(`#${id} button`); if (b) { fn(+b.dataset.v); save(); return true; } };
    try {
      if (seg("vRound", v => { P.round = v; }) || seg("vSens", v => { P.sens = v; }) || seg("vEvery", v => { P.memeEvery = v; })) return refresh();
      const d = k => tg.closest(`[data-${k}]`)?.dataset[k];
      if (d("pic") != null) { const [f] = await turon.media.import(P.id, "image", false); if (f) { P.items[+d("pic")].image = f.url; save(); await refresh(); } return; }
      if (d("own") != null) { const [f] = await turon.media.import(P.id, "audio", false); if (f) { Object.assign(P.items[+d("own")], { song: f.url, songName: f.name, kitSong: "", start: 0 }); save(); await refresh(); } return; }
      if (d("clip") != null) { const [f] = await turon.media.import(P.id, "video", false); if (f) { P.items[+d("clip")].clip = f.url; save(); await refresh(); } return; }
      if (d("unclip") != null) { P.items[+d("unclip")].clip = null; save(); return refresh(); }
      const lb = tg.closest("#vLib button"); if (lb) { P.useLib = lb.dataset.v === "1"; save(); return refresh(); }
      if (tg.closest("#vLibOpen")) { stop(); return openMemeLib(refresh); }
      if (d("key") != null) { const m = P.memes[+d("key")]; m.key = m.key === false; save(); return ui(); }
      if (d("mdel") != null) { P.memes.splice(+d("mdel"), 1); save(); return refresh(); }
      if (tg.closest("#vMemes")) { const fs = await turon.media.import(P.id, "video", true); if (fs?.length) { P.memes.push(...fs.map(f => ({ url: f.url, name: f.name, key: true }))); save(); await refresh(); } return; }
      if (tg.closest("#vExp")) { stop(); return exportVs(); }
    } catch (er) { toast(errorText(er), true); }
  };
  async function exportVs() {
    if (!P.items.some(it => it.image)) return toast("Avval monstrlarning rasmlarini qo'ying", true);
    const ctrl = new AbortController(), m = $("#modal"), card = $("#modalCard");
    card.innerHTML = `<h3>Video tayyorlanmoqda</h3><p class="muted" id="exStep">Boshlanmoqda…</p><div class="progress"><i id="exBar"></i></div><div class="modal-actions"><button class="btn ghost" id="exCancel">${t("Bekor qilish")}</button></div>`;
    m.hidden = false; m.onclick = null; $("#exCancel").onclick = () => ctrl.abort();
    try {
      const r = await exportVideo(P, null, { signal: ctrl.signal, onProgress: (st, p) => { const a = $("#exStep"), b = $("#exBar"); if (a) a.textContent = st; if (b) b.style.width = Math.round(p * 100) + "%"; },
        eng: { plan: { total: T() }, prepare: async () => { await Promise.all(S.clips.concat(S.mclips).filter(Boolean).map(c => c.ready)); },
          draw: async (c, tt) => drawVs(c.getContext("2d"), c.width, c.height, tt, S, true), audio: () => mixAudio(P, S) } });
      m.hidden = true;
      if (r) { const v = await modal(`<h3>${t("Video tayyor!")}</h3><p class="muted">${esc(r.target)}</p>`, [{ v: "ok", l: t("Yopish"), cls: "ghost" }, ...(turon.platform === "mobile" ? [] : [{ v: "show", l: t("Papkada ko'rsatish"), cls: "gold" }])]); if (v === "show") turon.shell.show(r.target); }
    } catch (er) { m.hidden = true; if (er?.name !== "AbortError") toast("Eksport xatosi: " + errorText(er), true); }
  }
  loadKit().then(async () => { const ms = kitItems("music").filter(x => /^file-/.test(x.id)); P.items.forEach((it, i) => { if (!it.song && !it.kitSong && ms.length) it.kitSong = ms[i % ms.length].id; }); save(); await refresh(); })
    .catch(er => { body.innerHTML = `<div class="empty-state box"><h3>${esc(errorText(er))}</h3></div>`; });
  return () => { alive = false; cancelAnimationFrame(raf); stop(); try { ac?.close(); } catch {} };
}

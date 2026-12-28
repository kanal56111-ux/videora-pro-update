// Comparison → Evolyutsiya (vaqt chizig'i): «Evolution of iPhone» videosidek.
// Rangli kartalar (tepada nomi, o'rtada rasm, pastda qiymati va katta yili) birma-bir quriladi va chapga suriladi.
import { $, $$, esc, icon, uid, toast, errorText, debounce, modal, fmt, copyText, paintIcons } from "../ui.js";
import { t } from "../i18n.js";
import { exportVideo } from "../quiz/export.js";
import { loadBuffer, wavFrom } from "../quiz/audio.js";
import { loadKit, items as kitItems, musicBuffer } from "../quiz/oldkit.js";
import { externalAI } from "../extai.js";
import { runFree } from "../freeimg.js";
import { openFlowDialog } from "../flow-dialog.js";
import { LANGS, langName } from "../data.js";
import { STY, drawPaged, pagedPlan, PAGED_INTRO, flagsReady, codeOf, countryList } from "./styles.js";
export { STY };
const styleOf = P => STY[P.style] || null;
// Yangi uslubli loyiha: landmark · lang · games · timeline · death · animals
export function newStyleProject(id) {
  const st = STY[id], p = newEvoProject();
  return Object.assign(p, { style: id, topic: "st-" + id, name: st.name, cover: `/videora-pro-update/assets/covers/cmp-${id}.jpg`, per: st.defPer, anim: "mix", settings: { ...p.settings, ratio: st.tall ? "9:16" : "16:9", count: id === "animals" ? 40 : id === "table" ? 25 : 30 } });
}

export const EVO_COLORS = ["#c8104a", "#0b3db0", "#c2bd12", "#17b04a", "#c86a00"];
export const isPoster = P => P.style === "poster";
// «How Many ___ To Kill You?» uslubi: to'liq rasmli tik kartalar, tepada qizil olti burchakda raqam, pastda nomi va izoh
export function newHowManyProject() {
  const p = newEvoProject();
  return Object.assign(p, { style: "poster", topic: "howmany", name: "How Many", cover: "/videora-pro-update/assets/covers/comparison-howmany.jpg", per: 3, anim: "mix", settings: { ...p.settings, count: 30 } });
}
export function newEvoProject() {
  return { id: uid(), version: 1, kind: "evo", template: "comparison", topic: "evo", name: "Evolyutsiya", cover: "/videora-pro-update/assets/covers/comparison-evo.jpg",
    settings: { ratio: "16:9", lang: "en", subject: "", count: 20 }, items: [], per: 6.8, music: { kind: "kit", id: "", url: "", name: "" }, musVol: 70, export: { quality: "1080p" } };
}

/* ---------- vaqt rejasi ----------
   Karta i: chiqish vaqti b_i = i·per (rasm o'ng tomondan uchib keladi, keyin tepa/past tasmalari);
   ekran 3 ta kartadan keyin bir xil tezlikda chapga suriladi; oxirida hammasi chapga chiqib ketadi (qora ekran). */
function geo(W, H, P) {
  const ST = P && styleOf(P); if (ST) { const cw = W * ST.cw, g = Math.max(1, W * 0.0012); return { cw, g, step: cw + g }; }
  if (P && isPoster(P)) { const cw = W * 0.247, g = Math.max(1, W * 0.0012); return { cw, g, step: cw + g, poster: true }; }
  const cw = W * 0.292, g = W * 0.006; return { cw, g, step: cw + g, hb: H * 0.155, fb: H * 0.15 };
}
// Oxiri: oxirgi karta qurilgach ekran to'la holda to'xtaydi (oxirgi kartalar ko'rinib turadi), so'ng sekin qorayadi
const HOLD = 2.2, FADE = 1.2;
export function evoPlan(P) {
  const ST = styleOf(P), N = P.items.length, per = Math.max(ST ? 0.8 : isPoster(P) ? 1.5 : 2.5, Math.min(10, +P.per || (ST ? ST.defPer : 6.8)));
  if (ST?.paged) return { N, per, T: Math.max(3, pagedPlan(N, per, ST.paged).T) };
  if (ST?.custom) return { N, per, T: Math.max(3, ST.plan(N, per).T) };
  return { N, per, T: Math.max(3, (N - 1) * per + Math.max(per, 1.8 + HOLD) + FADE) };
}
export const ANIMS = [["mix", "Aralash (har xil)"], ["right", "O'ngdan uchib keladi"], ["top", "Tepadan tushadi"], ["stretch", "Cho'zilib ochiladi"], ["zoom", "Kattalashib chiqadi"], ["bottom", "Pastdan chiqadi"], ["spin", "Aylanib chiqadi"]];
const MIXSEQ = ["stretch", "right", "top", "zoom", "bottom", "spin"];
const ease = u => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3);
function fitText(x, s, max, size, weight, fam) { let fs = size; do { x.font = `${weight} ${Math.round(fs)}px ${fam}`; if (x.measureText(s).width <= max) break; fs *= 0.93; } while (fs > size * 0.4); return fs; }
const SANS = `"Roboto", "Segoe UI", Arial, sans-serif`, SERIF = `Georgia, "Times New Roman", serif`;

export function drawEvo(x, W, H, tt, P, imgs) {
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
  const { N, per } = evoPlan(P); if (!N) return;
  const ST = styleOf(P);
  if (ST?.custom) { ST.drawAll(x, W, H, tt, P, imgs, per); const T = evoPlan(P).T, f = (tt - (T - 1)) / 1; if (f > 0) { x.globalAlpha = Math.min(1, f); x.fillStyle = "#000"; x.fillRect(0, 0, W, H); x.globalAlpha = 1; } return; }
  if (ST?.paged) { drawPaged(x, W, H, tt, P, imgs, ST, per); const T = evoPlan(P).T, f = (tt - (T - 1)) / 1; if (f > 0) { x.globalAlpha = Math.min(1, f); x.fillStyle = "#000"; x.fillRect(0, 0, W, H); x.globalAlpha = 1; } return; }
  const G = geo(W, H, P), k = tt / per, maxS = Math.max(0, G.g + N * G.step - W), off = W / G.step - 0.86, scroll = Math.min(maxS, Math.max(0, k - off) * G.step);
  const later = [];
  for (let i = 0; i < N; i++) {
    const u = (tt - i * per) / per; if (u < 0) continue;                // hali chiqmagan
    const cx = G.g + i * G.step - scroll; if (cx > W || cx + G.cw < 0) continue;
    const an = (P.anim || "mix") === "mix" ? MIXSEQ[i % MIXSEQ.length] : P.anim;
    if (ST) { const fo = ST.focus ? Math.max(0, 1 - Math.abs(cx + G.cw / 2 - W / 2) / G.step) : 0; if (fo > 0.01) { later.push([cx, i, u, an, fo]); continue; } ST.draw(x, W, H, G, cx, i, u * per, P.items[i], imgs[i], an, 0, N); }
    else if (G.poster) poster(x, W, H, G, cx, i, u * per, P.items[i], imgs[i], an); else card(x, W, H, G, cx, i, u * per, P.items[i], imgs[i], an);
  }
  for (const [cx, i, u, an, fo] of later) ST.draw(x, W, H, G, cx, i, u * per, P.items[i], imgs[i], an, fo, N);   // kattalashgan karta ustida turadi
  const T = evoPlan(P).T, f = (tt - (T - FADE)) / FADE;
  if (f > 0) { x.globalAlpha = Math.min(1, f); x.fillStyle = "#000"; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
}
function card(x, W, H, G, cx, i, s, it, im, an = "right") {
  const col = EVO_COLORS[i % EVO_COLORS.length], cw = G.cw, bodyT = G.hb, bodyB = H - G.fb;
  // 1) rasm o'ng tomondan kattalashib uchib keladi (0…0.9 s), xira → tiniq
  const a = ease(s / 0.9), b1 = ease((s - 0.7) / 0.6), b2 = ease((s - 0.95) / 0.6);
  x.save(); x.beginPath(); x.rect(cx, 0, cw, H); x.clip();
  if (b1 > 0 || a > 0.6) { x.globalAlpha = Math.min(1, a * 1.4); x.fillStyle = "#fff"; x.fillRect(cx, bodyT, cw, bodyB - bodyT); x.globalAlpha = 1; }
  if (im) {
    const pad = cw * 0.05, aw = cw - pad * 2, ah = (bodyB - bodyT) * 0.76, r = Math.min(aw / im.width, ah / im.height);
    const w = im.width * r, h = im.height * r, tx = cx + (cw - w) / 2, ty = bodyT + (bodyB - bodyT) * 0.05 + (ah - h) / 2;
    // kirish animatsiyasi (turlari: o'ngdan, tepadan, cho'zilib, kattalashib, pastdan, aylanib)
    const q = 1 - a; let dx = 0, dy = 0, sx = 1, sy = 1, rot = 0, bl = 0, al = Math.min(1, a * 1.3);
    if (an === "right") { sx = sy = 1 + q * 1.6; dx = q * W * 0.5; bl = q * 18; }
    else if (an === "top") { dy = -q * H * 0.7; sy = 1 + q * 0.8; bl = q * 14; }
    else if (an === "bottom") { dy = q * H * 0.7; sy = 1 + q * 0.8; bl = q * 14; }
    else if (an === "stretch") { sx = 1 + q * 1.4; sy = Math.max(0.03, 1 - q * 0.97); bl = q * 10; al = Math.min(1, a * 2); }
    else if (an === "zoom") { sx = sy = Math.max(0.02, a); bl = q * 8; }
    else if (an === "spin") { sx = sy = Math.max(0.02, a); rot = -q * Math.PI * 2; }
    x.save(); x.globalAlpha = al; if (bl > 0.5) x.filter = `blur(${Math.round(bl * W / 1920)}px)`;
    x.translate(tx + w / 2 + dx, ty + h / 2 + dy); x.rotate(rot); x.scale(sx, sy); x.drawImage(im, -w / 2, -h / 2, w, h); x.restore(); x.filter = "none";
  }
  // qiymat (narx)
  if (it.val && b1 > 0) { x.globalAlpha = b1; x.fillStyle = "#111"; const fs = fitText(x, it.val, cw * 0.85, H * 0.046, 700, SANS); x.font = `700 ${Math.round(fs)}px ${SANS}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(it.val, cx + cw / 2, bodyB - (bodyB - bodyT) * 0.11); x.globalAlpha = 1; }
  // 2) tepa tasma — yuqoridan tushadi, nomi
  if (b1 > 0) {
    const y = -G.hb * (1 - b1); x.fillStyle = col; x.fillRect(cx, y, cw, G.hb);
    const nm = String(it.name || "").toUpperCase(), fs = fitText(x, nm, cw * 0.88, H * 0.062, 900, SANS);
    x.font = `900 ${Math.round(fs)}px ${SANS}`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
    x.lineWidth = fs * 0.14; x.strokeStyle = "rgba(0,0,0,.55)"; x.strokeText(nm, cx + cw / 2, y + G.hb * 0.53); x.fillStyle = "#fff"; x.fillText(nm, cx + cw / 2, y + G.hb * 0.53);
  }
  // 3) past tasma — pastdan chiqadi, katta yil
  if (b2 > 0) {
    const y = H - G.fb * b2; x.fillStyle = col; x.fillRect(cx, y, cw, G.fb);
    const yr = String(it.year || ""), fs = fitText(x, yr, cw * 0.86, H * 0.105, 900, SERIF);
    x.font = `900 ${Math.round(fs)}px ${SERIF}`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
    x.shadowColor = "rgba(0,0,0,.6)"; x.shadowOffsetY = fs * 0.05; x.lineWidth = fs * 0.12; x.strokeStyle = "#1a1a1a"; x.strokeText(yr, cx + cw / 2, y + G.fb * 0.53); x.shadowColor = "transparent"; x.fillStyle = "#fff"; x.fillText(yr, cx + cw / 2, y + G.fb * 0.53);
  }
  x.restore();
}

// Rasmning orqa fonini olib tashlash (chetidagi och, bir xil rangli fon — kulrang bo'lsa ham) va narsani qirqib olish.
// Fon chetidan boshlab "suv to'ldirish" bilan topiladi; mayda dog'lar (masalan, burchakdagi yozuv) ham olib tashlanadi.
const TRIM = new Map();
export function trimWhite(im) {
  if (TRIM.has(im.src)) return TRIM.get(im.src);
  let out = im;
  try {
    const k = Math.min(1, 900 / Math.max(im.width, im.height)), w = Math.max(2, Math.round(im.width * k)), h = Math.max(2, Math.round(im.height * k)), N = w * h;
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true });
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h);
    const id = g.getImageData(0, 0, w, h), d = id.data;
    // chetdagi rang (o'rtachasi) va uning bir xilligi
    let sr = 0, sg = 0, sb = 0, n = 0; const edge = [];
    for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x); for (let y = 1; y < h - 1; y++) edge.push(y * w, y * w + w - 1);
    for (const i of edge) { sr += d[i * 4]; sg += d[i * 4 + 1]; sb += d[i * 4 + 2]; n++; }
    const br = sr / n, bgc = sg / n, bb = sb / n; let near = 0;
    for (const i of edge) if (Math.max(Math.abs(d[i * 4] - br), Math.abs(d[i * 4 + 1] - bgc), Math.abs(d[i * 4 + 2] - bb)) < 40) near++;
    const flood = far => {
      const m = new Uint8Array(N), q = new Int32Array(N); let qh = 0, qt = 0;
      const farBg = i => Math.max(Math.abs(d[i * 4] - br), Math.abs(d[i * 4 + 1] - bgc), Math.abs(d[i * 4 + 2] - bb)) > far;
      for (const i of edge) if (!m[i] && !farBg(i)) { m[i] = 1; q[qt++] = i; }
      while (qh < qt) {
        const i = q[qh++], x = i % w, y = (i / w) | 0, r0 = d[i * 4], g0 = d[i * 4 + 1], b0 = d[i * 4 + 2];
        for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
          if (j < 0 || m[j]) continue;
          if (Math.max(Math.abs(d[j * 4] - r0), Math.abs(d[j * 4 + 1] - g0), Math.abs(d[j * 4 + 2] - b0)) > 6 || farBg(j)) continue;
          m[j] = 1; q[qt++] = j;
        }
      }
      return m;
    };
    let bg;
    if (Math.min(br, bgc, bb) > 130 && near / n > 0.6) {
      // ehtiyotkor (faqat fon) va kuchli (soyani ham oladi) variantlar. Kuchlisi narsaning o'zini ham yeb qo'ysa — ehtiyotkori olinadi.
      const soft = flood(45), hard = flood(110); let fs = 0, fh = 0; for (let i = 0; i < N; i++) { fs += !soft[i]; fh += !hard[i]; }
      bg = fh >= fs * 0.8 ? hard : soft;
    } else {   // fon och emas — faqat oq chetlarni qirqamiz
      bg = new Uint8Array(N); for (let i = 0; i < N; i++) bg[i] = d[i * 4] > 236 && d[i * 4 + 1] > 236 && d[i * 4 + 2] > 236 ? 1 : 0;
    }
    // qolgan bo'laklar: eng kattasining 10% idan kichiklari — fon
    const lab = new Int32Array(N), sizes = [0], st = new Int32Array(N);
    for (let s0 = 0; s0 < N; s0++) {
      if (bg[s0] || lab[s0]) continue; const L = sizes.length; let sp = 0, cnt = 0; st[sp++] = s0; lab[s0] = L;
      while (sp) { const i = st[--sp]; cnt++; const x = i % w;
        for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < N && !bg[j] && !lab[j]) { lab[j] = L; st[sp++] = j; } }
      sizes.push(cnt);
    }
    const big = Math.max(0, ...sizes); if (!big) { TRIM.set(im.src, im); return im; }
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let i = 0; i < N; i++) {
      if (!bg[i] && sizes[lab[i]] >= big * 0.1) { const x = i % w, y = (i / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      else { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; }
    }
    g.putImageData(id, 0, 0);
    const pad = Math.round(0.04 * Math.max(x1 - x0, y1 - y0)), sx = Math.max(0, x0 - pad), sy = Math.max(0, y0 - pad), sw = Math.min(w - sx, x1 - x0 + 1 + 2 * pad), sh = Math.min(h - sy, y1 - y0 + 1 + 2 * pad);
    const o = document.createElement("canvas"); o.width = sw; o.height = sh; const og = o.getContext("2d"); og.fillStyle = "#fff"; og.fillRect(0, 0, sw, sh); og.drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh); out = o;
  } catch (e) { console.warn(e); }
  TRIM.set(im.src, out); return out;
}
let STYLE = "";   // ochiq loyihaning uslubi (rasm promptlari uchun)
const COMIC = "bold modern comic book illustration, thick black outlines, flat vibrant colors (red, yellow, blue, orange), a blond young man as the main character, vertical 9:16 composition, no text, no letters, no numbers, no watermark";
const imgPrompt = it => STY[STYLE] ? (STY[STYLE].imgPrompt?.(it) || it.prompt || it.name) : STYLE === "poster" ? `${it.prompt || `Scene showing ${it.name}`}, ${COMIC}` : (it.prompt || `Clean product photo of ${it.name}${it.year ? ` (${it.year})` : ""}, centered`) + ", isolated on a pure white (#FFFFFF) background, no shadow, no reflection, no text, no watermark";

/* ---------- «How Many» kartasi ---------- */
function hexPath(x, cx, cy, r) { x.beginPath(); for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + k * Math.PI / 3; k ? x.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)) : x.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } x.closePath(); }
function wrapLines(x, s, max, maxLines) {
  const w = String(s || "").split(/\s+/).filter(Boolean), out = []; let cur = "";
  for (const p of w) { const n = cur ? cur + " " + p : p; if (x.measureText(n).width > max && cur) { out.push(cur); cur = p; } else cur = n; }
  if (cur) out.push(cur); if (out.length > maxLines) { out.length = maxLines; out[maxLines - 1] += "…"; } return out;
}
function poster(x, W, H, G, cx, i, s, it, im, an) {
  const cw = G.cw, imgB = H * 0.81, tB = H * 0.895;
  const a = ease(s / 0.7), q = 1 - a;
  x.save(); x.beginPath(); x.rect(cx, 0, cw, H); x.clip();
  // rasm: kartaga kirish animatsiyasi (turi «Rasm chiqishi» bo'yicha), karta to'liq qoplanadi
  x.fillStyle = "#111"; x.fillRect(cx, 0, cw, imgB);
  if (im) {
    const iw = im.width || im.videoWidth, ih = im.height || im.videoHeight, k = Math.max(cw / iw, imgB / ih), w = iw * k, h = ih * k;
    let dx = 0, dy = 0, sx = 1, sy = 1, rot = 0, bl = 0;
    if (an === "right") { dx = q * cw * 1.2; bl = q * 16; } else if (an === "top") { dy = -q * imgB; bl = q * 14; } else if (an === "bottom") { dy = q * imgB; bl = q * 14; }
    else if (an === "stretch") { sy = Math.max(0.03, a); bl = q * 8; } else if (an === "zoom") { sx = sy = 1 + q * 0.8; bl = q * 12; } else if (an === "spin") { sx = sy = Math.max(0.05, a); rot = -q * Math.PI; }
    x.save(); x.beginPath(); x.rect(cx, 0, cw, imgB); x.clip(); x.globalAlpha = Math.min(1, a * 1.5); if (bl > 0.5) x.filter = `blur(${Math.round(bl * W / 1920)}px)`;
    x.translate(cx + cw / 2 + dx, imgB / 2 + dy); x.rotate(rot); x.scale(sx, sy); x.drawImage(im, -w / 2, -h / 2, w, h); x.restore(); x.filter = "none";
  }
  // pastdagi oq (nomi) va kulrang (izoh) tasmalar — pastdan chiqadi
  const b1 = ease((s - 0.2) / 0.45), yo = (1 - b1) * (H - imgB);
  x.fillStyle = "#f4f4f4"; x.fillRect(cx, imgB + yo, cw, tB - imgB); x.fillStyle = "#4f4f4f"; x.fillRect(cx, tB + yo, cw, H - tB);
  x.textAlign = "center"; x.textBaseline = "middle";
  { const fs0 = H * 0.043; x.font = `800 ${Math.round(fs0)}px ${SANS}`; let ls = wrapLines(x, it.name, cw * 0.9, 2), fs = fs0;
    if (ls.length > 1) { fs = fs0 * 0.78; x.font = `800 ${Math.round(fs)}px ${SANS}`; ls = wrapLines(x, it.name, cw * 0.9, 2); }
    x.fillStyle = "#111"; ls.forEach((l, k) => x.fillText(l, cx + cw / 2, imgB + yo + (tB - imgB) / 2 + (k - (ls.length - 1) / 2) * fs * 1.05)); }
  if (it.desc) { const fs = H * 0.024; x.font = `600 ${Math.round(fs)}px ${SANS}`; const ls = wrapLines(x, it.desc, cw * 0.88, 2); x.fillStyle = "#fff";
    ls.forEach((l, k) => x.fillText(l, cx + cw / 2, tB + yo + (H - tB) / 2 + (k - (ls.length - 1) / 2) * fs * 1.25)); }
  // qizil olti burchak: aylanib, kattalashib chiqadi (xiradan tiniqqa)
  const b2 = (s - 0.35) / 0.5;
  if (b2 > 0) {
    const e = b2 >= 1 ? 1 : 1 + 2.4 * Math.pow(b2 - 1, 3) + 1.4 * Math.pow(b2 - 1, 2), r = cw * 0.34, hx = cx + cw / 2, hy = H * 0.185;
    x.save(); x.translate(hx, hy); x.rotate((1 - Math.min(1, b2)) * -0.9); x.scale(e, e); if (b2 < 1) x.filter = `blur(${Math.round((1 - b2) * 6 * W / 1920)}px)`;
    x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = r * 0.15; x.shadowOffsetY = r * 0.05;
    hexPath(x, 0, 0, r); const gr = x.createLinearGradient(0, -r, 0, r); gr.addColorStop(0, "#d8132f"); gr.addColorStop(1, "#b30d24"); x.fillStyle = gr; x.fill(); x.shadowColor = "transparent";
    x.fillStyle = "#fff"; const num = String(it.val || ""), unit = String(it.unit || "");
    const nf = fitText(x, num, r * 1.45, r * (unit ? 0.62 : 0.7), 800, SANS); x.font = `800 ${Math.round(nf)}px ${SANS}`; x.fillText(num, 0, unit ? -r * 0.08 : r * 0.02);
    if (unit) { const uf = fitText(x, unit, r * 1.3, r * 0.24, 600, SANS); x.font = `600 ${Math.round(uf)}px ${SANS}`; x.fillText(unit, 0, r * 0.38); }
    x.restore(); x.filter = "none";
  }
  // kartalar orasidagi ingichka chiziq
  x.fillStyle = "rgba(0,0,0,.6)"; x.fillRect(cx + cw - Math.max(1, W * 0.0008), 0, Math.max(1, W * 0.0008), H);
  x.restore();
}

/* ---------- AI ko'rsatmasi ---------- */
function prompt(P) {
  if (styleOf(P)) return styleOf(P).prompt(P);
  if (isPoster(P)) return `You build the list for a YouTube comparison video in the style of "How Many ___ To Kill You?": tall illustrated cards slide by one after another. Each card shows a big NUMBER with a short UNIT in a red hexagon, a short TITLE under the picture and a one-line fun fact.
TOPIC: ${P.settings.subject}
Return exactly ${P.settings.count} items sorted from the BIGGEST number to the SMALLEST. Use real, verified figures from reliable sources — exact numbers, no guessing; if a figure is unknown, choose another item.
Language for "title", "unit" and "description": ${langName(P.settings.lang)}. "image_prompt" is always English.
- number: the figure only, short (e.g. "2.8M", "480K", "1.5", "40", "0.002").
- unit: what is counted, 1–2 words (e.g. "Steps", "Litres", "Minutes", "Grams"); may be empty when the title already says it.
- title: 1–4 words (e.g. "Grains Of Salt Eaten").
- description: one short sentence, max 12 words, explaining the fact.
- image_prompt: one sentence describing a funny illustrated scene of exactly this situation (a blond young man as the main character), no text.
Answer with JSON only: {"title":"...","items":[{"number":"...","unit":"...","title":"...","description":"...","image_prompt":"..."}]}`;
  return `You build the list for a YouTube "evolution / history timeline" video: colored cards slide by one after another, each card shows a NAME on top, a PICTURE in the middle, a short VALUE line (price, height, speed, power… whatever fits the topic) and a big YEAR at the bottom.
TOPIC: ${P.settings.subject}
Return exactly ${P.settings.count} items in chronological order (oldest first). Real, verified facts only — names, years and numbers must be exact.
Language for "name" and "value": ${langName(P.settings.lang)}. "image_prompt" is always English.
- name: short model/item name as people know it (e.g. "iPhone 3GS").
- year: the year (e.g. "2009").
- value: one short line, the SAME kind of value for every item. For products use the EXACT official launch price in US dollars of the base model, exactly as the manufacturer announced it at launch (e.g. "$499", "$1,199") — never rounded, never estimated, no "~", no "about", no ranges. Double-check every number. If you are not sure of the exact official figure, leave "value" empty instead of guessing.
- image_prompt: a clean product-style photo description of exactly this item on a plain pure white background, centered, no text.
Answer with JSON only: {"title":"...","items":[{"name":"...","year":"...","value":"...","image_prompt":"..."}]}`;
}
function parseList(txt) {
  const s = String(txt || "");
  try { const j = JSON.parse(s.match(/\{[\s\S]*\}/)[0]); const S = v => v == null ? "" : String(v).trim();
    const a = (j.items || []).map(o => {
      const cs = Array.isArray(o.countries) ? o.countries : null;
      return { name: S(o.name ?? o.title), year: S(o.year), val: S(o.value ?? o.number ?? o.time ?? o.height_ft ?? o.price), unit: S(o.unit ?? o.height_cm), desc: S(o.description ?? o.desc), pre: S(o.pre),
        native: S(o.native), country: S(o.country), cc: cs ? cs.map(c => S(c.code)).join(", ") : S(o.country_code ?? o.code),
        countries: cs ? cs.map(c => S(typeof c === "string" ? c : c.name)).join(", ") : S(o.countries), prompt: S(o.image_prompt) };
    }).filter(o => o.name); if (a.length) return { title: j.title, colA: S(j.col_a), colB: S(j.col_b), items: a }; } catch {}
  // oddiy matn: «Nom | 2009 | $199» yoki «1. Nom — 2009 — $199»
  const items = s.split(/\n+/).map(l => l.replace(/^\s*\d+[.)]\s*/, "").split(/\s*[|—–]\s*|\t/).map(z => z.trim()).filter(Boolean)).filter(p => p.length >= 2)
    .map(p => { const yi = p.findIndex(z => /^\d{3,4}$/.test(z)); const year = yi >= 0 ? p[yi] : ""; const rest = p.filter((_, k) => k !== yi); return { name: rest[0] || "", year, val: rest[1] || "", prompt: "" }; }).filter(o => o.name);
  return items.length ? { items } : null;
}

export function openEvo(view, P, ctx) {
  STYLE = P.style || ""; const ST = styleOf(P), POS = isPoster(P), LABEL = ST ? "Comparison · " + ST.label : POS ? "Comparison · How Many" : "Comparison · Evolyutsiya";
  const FIELDS = ST?.fields || null, GRID = FIELDS ? `30px ${FIELDS.map(f => f.w).join(" ")} 34px 34px` : "";
  const save = debounce(async () => { try { await turon.projects.save(P); } catch (e) { toast(errorText(e), true); } }, 400);
  view.innerHTML = `<div class="qflow"><header class="qtop"><div class="qtop-left"><button class="btn sm ghost" id="eBack">${icon("chevL")} ${t("Bosh sahifa")}</button>
      <div class="crumb"><span class="crumb-topic">${LABEL}</span><input class="crumb-name" id="eName" value="${esc(P.name)}"></div></div><nav class="steps" id="eSteps"></nav><div class="qtop-right"></div></header>
    <div class="qbody" id="eBody"><div class="studio-loading"><span class="spin"></span></div></div></div>`;
  $("#eBack").onclick = async () => { await turon.projects.save(P); ctx.exit(); };
  $("#eName").oninput = e => { P.name = e.target.value || (ST ? ST.name : POS ? "How Many" : "Evolyutsiya"); save(); };
  const body = $("#eBody");
  let imgs = [], buf = null, ac = null, src = null, t0 = 0, playing = false, raf = 0, alive = true, tNow = 0;
  const loadImgs = () => Promise.all(P.items.map(it => it.image ? new Promise(ok => { const im = new Image(); im.onload = () => ok(ST ? (ST.trim ? trimWhite(im) : im) : POS ? im : trimWhite(im)); im.onerror = () => ok(null); im.src = it.image; }) : null)).then(async a => { imgs = a; if (ST?.codes) await flagsReady(P.items.flatMap(it => ST.codes(it)).filter(Boolean)); });
  const getBuf = async () => { try { return P.music.kind === "own" && P.music.url ? await loadBuffer(P.music.url) : P.music.id ? await musicBuffer(P.music.id) : null; } catch { return null; } };
  function stop() { playing = false; try { src?.stop(); } catch {} src = null; }
  const T = () => evoPlan(P).T;
  const STEPS = [["topic", "Mavzu"], ["list", "Ro'yxat"], ...(ST?.noImages ? [] : [["images", "Rasmlar"]]), ["render", "Ko'rish va eksport"]];
  const NEXT_OF_LIST = ST?.noImages ? "render" : "images", BACK_OF_RENDER = ST?.noImages ? "list" : "images";
  if (!STEPS.some(x => x[0] === P.step)) P.step = P.items.length ? (P.items.some(x => x.image) ? "render" : "images") : "topic";
  const can = st => st === "topic" || st === "list" || P.items.length > 0;
  function renderSteps() {
    const cur = STEPS.findIndex(x => x[0] === P.step);
    $("#eSteps").innerHTML = STEPS.map(([id, l], i) => `<button class="step${id === P.step ? " on" : ""}${i < cur ? " done" : ""}" data-st="${id}" ${can(id) ? "" : "disabled"}><b>${i < cur ? "✓" : i + 1}</b>${l}</button>`).join("");
  }
  $("#eSteps").onclick = e => { const b = e.target.closest("[data-st]"); if (b && !b.disabled) go(b.dataset.st); };
  function go(st) { if (!can(st)) st = "list"; stop(); P.step = st; save(); ui(); }
  const foot = (back, next, label = "Davom etish") => `<footer class="qfoot"><div>${back ? `<button class="btn ghost" data-go2="${back}">${icon("chevL")} ${t("Orqaga")}</button>` : ""}</div><div class="qfoot-msg"></div><div>${next ? `<button class="btn gold" data-go2="${next}" ${can(next) ? "" : "disabled"}>${label} ${icon("chevR")}</button>` : ""}</div></footer>`;
  // Pinterest rasmlari ro'yxatdan o'tmasdan: Bing rasm qidiruvi faqat pinterest.com dagi rasmlar bo'yicha (Pinterest'ning o'zi kirishni so'raydi)
  const pinUrl = it => "https://www.bing.com/images/search?q=" + encodeURIComponent((ST === STY.games ? [it?.name, "game"] : [it?.name, it?.year, it?.country]).filter(Boolean).join(" ") + " site:pinterest.com") + "&qft=" + encodeURIComponent("+filterui:imagesize-large");
  function rows() {
    if (FIELDS) return P.items.map((it, i) => `<div class="evo-row" data-i="${i}" style="grid-template-columns:${GRID}"><span class="evo-n">${i + 1}</span>
      ${FIELDS.map(f => `<input class="input" data-f="${f.f}" value="${esc(it[f.f] || "")}" placeholder="${esc(f.ph)}">`).join("")}
      <button class="icon-btn" data-up="${i}" title="Yuqoriga" ${i ? "" : "disabled"}>↑</button><button class="icon-btn" data-del="${i}" title="O'chirish">×</button></div>`).join("");
    return P.items.map((it, i) => `<div class="evo-row" data-i="${i}"><span class="evo-n">${i + 1}</span>
      ${POS ? `<input class="input" data-f="name" value="${esc(it.name)}" placeholder="Nomi"><input class="input yr" data-f="val" value="${esc(it.val)}" placeholder="Raqam"><input class="input yr" data-f="unit" value="${esc(it.unit || "")}" placeholder="Birlik"><input class="input" data-f="desc" value="${esc(it.desc || "")}" placeholder="Izoh">`
        : `<input class="input" data-f="name" value="${esc(it.name)}" placeholder="Nomi"><input class="input yr" data-f="year" value="${esc(it.year)}" placeholder="Yil"><input class="input yr" data-f="val" value="${esc(it.val)}" placeholder="Narxi / qiymati">`}
      <button class="icon-btn" data-up="${i}" title="Yuqoriga" ${i ? "" : "disabled"}>↑</button><button class="icon-btn" data-del="${i}" title="O'chirish">×</button></div>`).join("");
  }
  function cards() {
    return P.items.map((it, i) => `<div class="evo-ic${it.image ? " done" : ""}" data-i="${i}">
      <button class="evo-pic" data-img="${i}" title="Rasm tanlash">${it.image ? `<img src="${esc(it.image)}" alt="">` : `<span>${icon("camera")}</span>`}</button>
      <b>${i + 1}. ${esc(it.name || "—")}</b><small>${esc(ST ? String(ST.sub?.(it) || "") : (POS ? [it.val, it.unit] : [it.year, it.val]).filter(Boolean).join(" · "))}</small>
      <div class="evo-ic-btns"><button class="btn sm" data-pin="${i}">Pinterest</button><button class="btn sm ghost" data-paste="${i}" title="Nusxalangan rasmni qo'yish">Ctrl+V</button>${it.image ? `<button class="icon-btn" data-unimg="${i}" title="Rasmni olib tashlash">×</button>` : ""}</div></div>`).join("");
  }
  function ui() {
    renderSteps(); cancelAnimationFrame(raf);
    const st = P.step, have = P.items.filter(x => x.image).length, mob = turon.platform === "mobile";
    if (st === "topic") {
      body.innerHTML = `<div class="qpage"><section class="box stack evo-topic">
          <div class="field"><label>Mavzu</label><input class="input" id="eSub" value="${esc(P.settings.subject)}" placeholder="Evolution of iPhone (2007–2026)"></div>
          <div class="row" style="gap:10px"><div class="field grow"><label>Soni</label><input class="input" id="eCnt" type="number" min="3" max="80" value="${P.settings.count}"></div>
            <div class="field grow"><label>Video tili</label><select class="input" id="eLang">${LANGS.map(([v, l]) => `<option value="${v}" ${P.settings.lang === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></div></div>
          <div class="row" style="gap:10px;flex-wrap:wrap"><button class="btn gold big" id="eAI">${icon("star")} Ro'yxatni AI yozsin</button><button class="btn big" data-go2="list">Qo'lda yozaman</button></div>
        </section></div>${foot(null, "list")}`;
    } else if (st === "list") {
      body.innerHTML = `<div class="qpage"><section class="box evo-list"><div class="row evo-bar"><b>${P.items.length} ta</b><span class="grow"></span>
          <button class="btn sm" id="eAI">${icon("star")} AI qayta yozsin</button><button class="btn sm" id="eAdd">${icon("plus")} Qo'shish</button></div>
          ${FIELDS ? `<div class="evo-head" style="grid-template-columns:${GRID}"><span></span>${FIELDS.map(f => `<span>${esc(f.label)}</span>`).join("")}<span></span><span></span></div>` : ""}<div class="evo-head${POS ? " pos" : ""}" ${FIELDS ? 'style="display:none"' : ""}>${POS ? "<span></span><span>Nomi</span><span>Raqam</span><span>Birlik</span><span>Izoh</span><span></span><span></span>" : "<span></span><span>Nomi</span><span>Yil</span><span>Narxi / qiymati</span><span></span><span></span>"}</div>
          <div id="eRows" class="${POS ? "pos" : ""}">${rows()}</div></section></div>${foot("topic", NEXT_OF_LIST)}`;
    } else if (st === "images") {
      body.innerHTML = `<div class="qpage"><section class="box"><div class="row evo-bar"><b>${have} / ${P.items.length} rasm</b><span class="grow"></span>
          ${mob ? `<button class="btn sm gold" id="eMobAI">${icon("star")} Gemini / ChatGPT</button><button class="btn sm" data-pin="${Math.max(0, P.items.findIndex(x => !x.image))}">Pinterest</button>`
                : `<button class="btn sm gold" id="eDraw">${icon("star")} Rasmlarni chizdirish</button><button class="btn sm" id="eAuto">${icon("star")} Flow avtomatik</button><button class="btn sm" data-pin="${Math.max(0, P.items.findIndex(x => !x.image))}">Pinterest</button>`}
          <button class="btn sm" id="eFree">${icon("star")} Bepul rasm</button><button class="btn sm" id="eImgs">${icon("camera")} Rasmlarni tanlash</button><button class="btn sm ghost" id="ePr">${icon("check")} Promptlar</button></div>
          <div class="evo-ics${POS || ST?.imgRatio === "9:16" ? " pos" : ""}${ST && ST.imgRatio === "16:9" ? " wide" : ""}">${cards()}</div></section></div>${foot("list", "render")}`;
    } else {
      const musics = kitItems("music");
      body.innerHTML = `<div class="clip-grid evo-grid"><div class="clip-stage-wrap"><div class="clip-stage">${ST?.tall ? `<canvas id="eCv" width="540" height="960"></canvas>` : `<canvas id="eCv" width="960" height="540" class="wide"></canvas>`}</div>
          <div class="clip-play"><button class="icon-btn" id="ePlay" ${P.items.length ? "" : "disabled"}>${icon("play")}</button><span id="eTime">00:00 / ${fmt(T(), false)}</span><input type="range" id="eSeek" min="0" max="1000" value="0" style="flex:1"></div></div>
        <aside class="box stack clip-side">
          ${ST?.custom ? `<div class="field"><label>Sarlavha</label><input class="input" id="eTitle" value="${esc(P.title || P.name || "")}"></div>
            <div class="row" style="gap:8px"><div class="field grow"><label>Chap ustun</label><input class="input" id="eColA" value="${esc(P.colA || "BRAND")}"></div><div class="field grow"><label>O'ng ustun</label><input class="input" id="eColB" value="${esc(P.colB || "COUNTRY")}"></div></div>` : ""}
          <div class="field"><label>${ST?.custom ? "Har qator" : "Har karta"}</label><div class="seg full" id="ePer">${(ST ? ST.per : POS ? [[2, "Tez"], [3, "O'rtacha"], [4, "Sekin"]] : [[4, "Tez"], [5.5, "O'rtacha"], [6.8, "Sekin"]]).map(([v, l]) => `<button data-v="${v}" class="${+P.per === v ? "on" : ""}">${l}</button>`).join("")}</div></div>
          <div class="field" ${ST?.custom || ST?.paged ? 'style="display:none"' : ""}><label>Rasm chiqishi</label><select class="input" id="eAnim">${ANIMS.map(([v, l]) => `<option value="${v}" ${(P.anim || "mix") === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>
          <div class="field"><label>Musiqa</label><select class="input" id="eMus"><option value="">Musiqasiz</option>
            ${P.music.kind === "own" && P.music.url ? `<option value="own" selected>${esc(P.music.name || "O'z musiqam")}</option>` : ""}
            ${musics.map(m => `<option value="${esc(m.id)}" ${P.music.kind === "kit" && P.music.id === m.id ? "selected" : ""}>${esc(m.label || m.id)}</option>`).join("")}</select>
            <button class="btn" id="eOwn">${icon("upload")} O'z musiqamni yuklash</button></div>
          <div class="field"><label>Musiqa balandligi <em>${P.musVol}%</em></label><input type="range" id="eVol" min="0" max="100" value="${P.musVol}"></div>
          <button class="btn gold big" id="eExp" ${P.items.length ? "" : "disabled"}>${icon("download")} MP4 saqlash</button></aside></div>${foot(BACK_OF_RENDER, null)}`;
      const cv = $("#eCv"), g = cv.getContext("2d");
      const loop = () => {
        if (!alive || !cv.isConnected) return;
        if (playing) { tNow = ac.currentTime - t0; if (tNow >= T()) { stop(); tNow = 0; $("#ePlay").innerHTML = icon("play"); } }
        drawEvo(g, cv.width, cv.height, !playing && !tNow ? Math.min(T(), ST?.paged ? PAGED_INTRO + evoPlan(P).per * 4 : evoPlan(P).per * (POS || ST ? 3.6 : 2.4)) : tNow, P, imgs);
        $("#eTime").textContent = fmt(tNow, false) + " / " + fmt(T(), false); if (playing) $("#eSeek").value = Math.round(tNow / T() * 1000);
        raf = requestAnimationFrame(loop);
      };
      $("#ePlay").onclick = async () => {
        if (playing) { stop(); $("#ePlay").innerHTML = icon("play"); return; }
        ac = ac || new AudioContext(); await ac.resume(); buf = buf || await getBuf();
        if (buf) { const gn = ac.createGain(); gn.gain.value = P.musVol / 100; src = ac.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(gn); gn.connect(ac.destination); src.start(0, tNow % buf.duration); }
        t0 = ac.currentTime - tNow; playing = true; $("#ePlay").innerHTML = icon("pause");
      };
      loop();
    }
    paintIcons?.(body);
  }
  const reload = async () => { await loadImgs(); ui(); };
  const setImg = async (i, url) => { P.items[i].image = url; save(); await reload(); };
  body.oninput = e => {
    const tg = e.target, r = tg.closest(".evo-row");
    if (r && tg.dataset.f) { const it = P.items[+r.dataset.i]; it[tg.dataset.f] = tg.value; if (tg.dataset.f === "country" || tg.dataset.f === "countries") { it.cc = ""; flagsReady((ST?.codes?.(it) || []).filter(Boolean)); } save(); return; }
    if (tg.id === "eSub") { P.settings.subject = tg.value; save(); }
    if (tg.id === "eTitle") { P.title = tg.value; save(); } if (tg.id === "eColA") { P.colA = tg.value; save(); } if (tg.id === "eColB") { P.colB = tg.value; save(); }
    if (tg.id === "eCnt") { P.settings.count = Math.max(3, Math.min(80, +tg.value || 20)); save(); }
    if (tg.id === "eVol") { P.musVol = +tg.value; tg.previousElementSibling.querySelector("em").textContent = P.musVol + "%"; save(); }
    if (tg.id === "eSeek") { if (playing) { stop(); $("#ePlay").innerHTML = icon("play"); } tNow = +tg.value / 1000 * T(); }
  };
  body.onchange = async e => {
    if (e.target.id === "eAnim") { P.anim = e.target.value; save(); return; }
    if (e.target.id === "eLang") { P.settings.lang = e.target.value; save(); }
    if (e.target.id === "eMus") { const v = e.target.value; if (v === "own") return; P.music = { kind: "kit", id: v, url: "", name: "" }; buf = null; save(); }
  };
  body.onclick = async e => {
    const tg = e.target, mob = turon.platform === "mobile";
    const g2 = tg.closest("[data-go2]"); if (g2 && !g2.disabled) return go(g2.dataset.go2);
    const pb = tg.closest("#ePer button"); if (pb) { P.per = +pb.dataset.v; save(); stop(); return ui(); }
    try {
      if (tg.closest("#eAI")) {   // avval mavzu so'raladi — AI'ga mavzusiz ko'rsatma ketmasin
        let sub = P.settings.subject, cnt = P.settings.count;
        const v = await modal(`<h3>Qaysi mavzuda?</h3><div class="field"><input class="input" id="aSub" value="${esc(sub)}" placeholder="Evolution of iPhone (2007–2026)"></div>
          <div class="field"><label>Soni</label><input class="input" id="aCnt" type="number" min="3" max="80" value="${cnt}" style="max-width:120px"></div><div class="err-msg" id="aErr"></div>`,
          [{ v: "cancel", l: t("Bekor qilish"), cls: "ghost" }, { v: "ok", l: "Davom etish", cls: "gold" }],
          { mount: cc => { const i = cc.querySelector("#aSub"); i.focus(); i.select(); i.onkeydown = e => { if (e.key === "Enter") cc.querySelector('[data-mv="ok"]').click(); }; },
            validate: (_, cc) => { sub = cc.querySelector("#aSub").value.trim(); cnt = Math.max(3, Math.min(80, +cc.querySelector("#aCnt").value || 20)); if (!sub) { cc.querySelector("#aErr").textContent = "Mavzuni yozing"; return false; } } });
        if (v !== "ok") return;
        P.settings.subject = sub; P.settings.count = cnt; save(); if ($("#eSub")) $("#eSub").value = sub; if ($("#eCnt")) $("#eCnt").value = cnt;
      }
      if (tg.closest("#eAI")) return externalAI({ title: "Ro'yxatni AI yozsin", blocks: [{ label: "Ko'rsatma", text: prompt(P) }], placeholder: "JSON yoki «Nom | 2009 | $199» qatorlari",
        apply: txt => { const r = parseList(txt); if (!r) return false; P.items = r.items.map(o => ({ ...o, image: null })); if (r.colA) P.colA = r.colA; if (r.colB) P.colB = r.colB; if (r.title) P.title = r.title; if (r.title && (P.name === "Evolyutsiya" || P.name === "How Many" || P.name === ST?.name || !P.name)) { P.name = r.title; $("#eName").value = r.title; } P.step = "list"; save(); reload(); toast(`${r.items.length} ta qo'shildi`); return true; } });
      if (tg.closest("#eAdd")) { P.items.push({ name: "", year: "", val: "", unit: "", desc: "", pre: ST === STY.death ? (P.items[0]?.pre || "After") : "", country: "", cc: "", countries: "", native: "", prompt: "", image: null }); save(); return reload(); }
      const d = tg.closest("[data-del]"); if (d) { P.items.splice(+d.dataset.del, 1); save(); return reload(); }
      const up = tg.closest("[data-up]"); if (up) { const i = +up.dataset.up; if (i > 0) { [P.items[i - 1], P.items[i]] = [P.items[i], P.items[i - 1]]; save(); return reload(); } return; }
      const un = tg.closest("[data-unimg]"); if (un) { P.items[+un.dataset.unimg].image = null; save(); return reload(); }
      const pn = tg.closest("[data-pin]"); if (pn) { const i = +pn.dataset.pin; if (mob) { turon.shell.open(pinUrl(P.items[i])); toast("Rasmni saqlab, kartadagi rasm belgisini bosib qo'ying"); return; } return openSplit("pin", i); }
      if (tg.closest("#ePr")) return copyText(P.items.map((it, i) => `${i + 1}. ${imgPrompt(it)}`).join("\n\n"));
      if (tg.closest("#eDraw")) return openSplit();
      if (tg.closest("#eAuto")) return autoFlow();
      if (tg.closest("#eMobAI")) return mobileAI();
      if (tg.closest("#eFree")) return freeImgs();
      const im = tg.closest("[data-img]"); if (im) { const [f] = await turon.media.import(P.id, "image", false); if (f) await setImg(+im.dataset.img, f.url); return; }
      const ps = tg.closest("[data-paste]"); if (ps) { for (const it of await navigator.clipboard.read()) { const ty = it.types.find(x => x.startsWith("image/")); if (ty) { const r = await turon.media.save(P.id, "rasm.png", await (await it.getType(ty)).arrayBuffer()); return setImg(+ps.dataset.paste, r.url); } } return toast("Buferda rasm yo'q", true); }
      if (tg.closest("#eImgs")) {   // bir nechta rasm: fayl nomidagi raqam bo'yicha (1.png, 2.png…), bo'lmasa tanlash tartibida — bo'sh joylarga
        const fs = await turon.media.import(P.id, "image", true); if (!fs?.length) return;
        const num = f => +(String(f.name).replace(/\.[a-z0-9]+$/i, "").match(/^\D{0,12}(\d{1,3})\D*$/)?.[1] || 0), nums = fs.map(num), byNum = nums.every(n => n >= 1 && n <= P.items.length) && new Set(nums).size === nums.length;
        let k = 0; [...fs].sort((a, b) => byNum ? num(a) - num(b) : 0).forEach(f => { const i = byNum ? num(f) - 1 : P.items.findIndex((x, j) => j >= k && !x.image); if (i >= 0 && i < P.items.length) { P.items[i].image = f.url; k = i + 1; } });
        save(); return reload();
      }
      if (tg.closest("#eOwn")) { const [f] = await turon.media.import(P.id, "audio", false); if (!f) return; P.music = { kind: "own", id: "", url: f.url, name: f.name }; buf = null; await turon.projects.save(P); return ui(); }
      if (tg.closest("#eExp")) { stop(); return exportEvo(); }
    } catch (er) { toast(errorText(er), true); }
  };
  const SITES = { flow: "https://labs.google/fx/tools/flow", gpt: "https://chatgpt.com/", gem: "https://gemini.google.com/app" };
  /* ---- Rasmlarni chizdirish: chapda kartalar ro'yxati (promptlari bilan), o'ngda Google Flow / ChatGPT ---- */
  let target = -1;
  const nextEmpty = () => P.items.findIndex(x => !x.image);
  async function place(url) {
    let i = target >= 0 && !P.items[target]?.image ? target : nextEmpty(); if (i < 0) i = target >= 0 ? target : 0; if (!P.items[i]) return;
    P.items[i].image = url; save(); toast(`Rasm ${i + 1}-kartaga qo'yildi`); target = nextEmpty(); await reload(); renderSplit(); document.querySelector(".flowsplit.evo")?._follow?.();
  }
  // Rasmni sudrab tashlash (Gemini/ChatGPT/Flow oynasidan yoki papkadan) va Ctrl+V — kartaga
  const viaWebview = async src => {   // blob: yoki hisobsiz ochilmaydigan rasm — ko'rinib turgan AI oynasining o'zi o'qib beradi
    const wv = [...document.querySelectorAll(".flowsplit.evo webview")].find(w => w.style.display !== "none"); if (!wv?.executeJavaScript) return null;
    return wv.executeJavaScript(`fetch(${JSON.stringify(src)}).then(r=>r.blob()).then(b=>new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.readAsDataURL(b)})).catch(()=>null)`).catch(() => null);
  };
  async function urlToMedia(src) {
    if (/^(https?:|data:image\/)/i.test(src)) { try { return (await turon.media.fromUrl(P.id, src)).url; } catch (er) { if (/^data:/i.test(src)) throw er; } }
    const du = await viaWebview(src); if (du && /^data:image\//.test(du)) return (await turon.media.fromUrl(P.id, du)).url;
    throw new Error("Rasmni olib bo'lmadi. Rasmni yuklab oling yoki «Rasmdan nusxa olish» qilib Ctrl+V bosing.");
  }
  async function imageFromTransfer(dt) {
    const f = [...(dt.files || [])].find(x => /^image\//.test(x.type));
    if (f) return (await turon.media.save(P.id, f.name || "rasm.png", await f.arrayBuffer())).url;
    const html = dt.getData?.("text/html") || "", m = /<img[^>]+src="([^"]+)"/i.exec(html);
    const src = (m && m[1].replace(/&amp;/g, "&")) || (dt.getData?.("text/uri-list") || "").split("\n").find(l => l && !l.startsWith("#")) || dt.getData?.("text/plain") || "";
    if (!src.trim()) throw new Error("Bu yerga rasm tashlang.");
    return urlToMedia(src.trim());
  }
  async function dropTo(i, dt) {
    try { toast("Rasm olinmoqda…"); const url = await imageFromTransfer(dt); P.items[i].image = url; save(); toast(`Rasm ${i + 1}-kartaga qo'yildi`); target = nextEmpty(); await reload(); renderSplit(); document.querySelector(".flowsplit.evo")?._follow?.(); }
    catch (er) { toast(errorText(er), true); }
  }
  const dragOn = (root, sel) => {
    root.addEventListener("dragover", e => { const it = e.target.closest(sel); if (!it) return; e.preventDefault(); e.dataTransfer.dropEffect = "copy"; root.querySelectorAll(".drop").forEach(z => z !== it && z.classList.remove("drop")); it.classList.add("drop"); });
    root.addEventListener("dragleave", e => { const it = e.target.closest(sel); if (it && !it.contains(e.relatedTarget)) it.classList.remove("drop"); });
    root.addEventListener("drop", e => { const it = e.target.closest(sel); if (!it) return; e.preventDefault(); it.classList.remove("drop"); dropTo(+(it.dataset.fsq ?? it.dataset.i), e.dataTransfer); });
  };
  dragOn(body, ".evo-ic");
  const onPaste = async e => {
    if (!document.querySelector(".flowsplit.evo") || e.target.closest?.("input,textarea")) return;
    const f = [...(e.clipboardData?.files || [])].find(x => /^image\//.test(x.type)); if (!f && !e.clipboardData?.getData("text/html")) return;
    e.preventDefault(); const i = target >= 0 ? target : Math.max(0, nextEmpty()); target = i; dropTo(i, e.clipboardData);
  };
  document.addEventListener("paste", onPaste);
  const offImg = turon.flow?.onImage ? turon.flow.onImage(({ url }) => { if (document.querySelector(".flowsplit.evo")) place(url); }) : () => {};
  const offUrl = turon.flow?.onImageUrl ? turon.flow.onImageUrl(async ({ url, fallback }) => {
    if (!document.querySelector(".flowsplit.evo")) return;
    try { place((await turon.media.fromUrl(P.id, url)).url); } catch (er) { if (fallback) { try { place((await turon.media.fromUrl(P.id, fallback)).url); return; } catch {} } toast(errorText(er), true); }
  }) : () => {};
  function renderSplit() {
    const box = document.querySelector(".flowsplit.evo .fs-list"); if (!box) return;
    box.innerHTML = P.items.map((it, i) => `<div class="fs-it${i === target ? " on" : ""}${it.image ? " done" : ""}" data-fsq="${i}">
      <div class="fs-th">${it.image ? `<img src="${esc(it.image)}" alt="">` : `<span>${i + 1}</span>`}</div>
      <div class="fs-tx"><b>${esc(it.name || i + 1 + "-karta")}${it.year ? " · " + esc(it.year) : ""}${it.image ? ` <i>${icon("check")}</i>` : ""}</b><p>${esc(imgPrompt(it))}</p></div>
      <button class="btn sm" data-fscopy="${i}">${icon("copy")} Nusxalash</button></div>`).join("");
  }
  function closeSplit() { const el = document.querySelector(".flowsplit.evo"); if (el) { el.remove(); turon.flow?.stopDownloads?.(); } }
  async function openSplit(start = "flow", at = -1) {
    if (!P.items.length) return toast("Avval ro'yxatni yarating.", true);
    await turon.flow.target(P.id); closeSplit();
    target = at >= 0 ? at : nextEmpty(); if (target < 0) target = 0;
    let web = "flow";
    const el = document.createElement("div"); el.className = "flowsplit evo";
    el.innerHTML = `<section class="fs-left"><div class="fs-head"><h3>Rasmlar · ${P.items.length}</h3><span class="grow"></span>
        <button class="btn sm gold" data-fsauto title="Dastur Flow'ga promptlarni birma-bir o'zi yuboradi va rasmlarni kartalarga qo'yadi">${icon("star")} Flow avtomatik</button><button class="btn sm" data-fsall style="display:none">${icon("copy")} Hammasini nusxalash</button><button class="icon-btn" data-fsx title="Yopish">×</button></div>
      <div class="fs-list"></div></section>
      <section class="fs-right"><div class="fs-tabs"><button class="on" data-fsweb="flow">Google Flow</button><button data-fsweb="gpt">ChatGPT</button><button data-fsweb="gem">Gemini</button><button data-fsweb="pin">Pinterest</button><span class="grow"></span><button data-fsext title="Chrome'da ochiladi; yuklab olingan rasmlar kartalarga o'zi tushadi">${icon("ext")} Chrome'da ochish</button></div>
        <webview data-w="flow" src="https://labs.google/fx/tools/flow" partition="persist:ai" allowpopups></webview></section>`;
    document.body.appendChild(el); renderSplit(); dragOn(el.querySelector(".fs-list"), ".fs-it");
    const chat = () => web === "gpt" || web === "gem";
    const fmtW = ST ? (ST.imgFmt || "square 1:1") : POS ? "vertical 9:16" : "square 1:1";
    const one = i => (chat() ? (web === "gem" ? `Generate an image (${fmtW}, no text on the image): ` : `Draw this image in ${fmtW} format, no text on the image:\n`) : "") + imgPrompt(P.items[i]);
    const partOf = w => w === "pin" ? "persist:web" : "persist:ai", urlOf = w => w === "pin" ? pinUrl(P.items[target]) : SITES[w];
    const pinFollow = () => { if (web !== "pin") return; const w = el.querySelector('webview[data-w="pin"]'); if (w) try { w.loadURL ? w.loadURL(pinUrl(P.items[target])) : (w.src = pinUrl(P.items[target])); } catch { w.src = pinUrl(P.items[target]); } };
    el.onclick = e => {
      if (e.target.closest("[data-fsx]")) return closeSplit();
      const tb = e.target.closest("[data-fsweb]");
      if (tb) {
        web = tb.dataset.fsweb; el.querySelectorAll("[data-fsweb]").forEach(b => b.classList.toggle("on", b === tb));
        el.querySelector("[data-fsall]").style.display = web === "gpt" || web === "gem" ? "" : "none";   // Flow bir so'rovda bitta prompt oladi — ro'yxat bermaymiz
        const right = el.querySelector(".fs-right"); right.querySelectorAll("webview").forEach(w => { w.style.display = w.dataset.w === web ? "" : "none"; });
        if (!right.querySelector(`webview[data-w="${web}"]`)) right.insertAdjacentHTML("beforeend", `<webview data-w="${web}" src="${urlOf(web)}" partition="${partOf(web)}" allowpopups></webview>`);
        else pinFollow();
        return;
      }
      const ext = e.target.closest("[data-fsext]");
      if (ext) {
        (turon.shell.browser || turon.shell.open)(urlOf(web));
        turon.flow.watchDownloads?.(P.id, "image").then(() => { ext.classList.add("on"); ext.innerHTML = `<span class="spin"></span> Yuklanmalar kuzatilmoqda`; }).catch(er => toast(errorText(er), true));
        return;
      }
      if (e.target.closest("[data-fsauto]")) { closeSplit(); return autoFlow(); }
      if (e.target.closest("[data-fsall]")) return copyText(chat() ? `Draw these ${P.items.length} images one by one (one image per reply, ${fmtW}, no text on the images). After each image wait until I write "next".\n\n` + P.items.map((it, i) => `${i + 1}. ${imgPrompt(it)}`).join("\n\n") : P.items.map((it, i) => `${i + 1}. ${imgPrompt(it)}`).join("\n\n"));
      const c = e.target.closest("[data-fscopy]"); if (c) { target = +c.dataset.fscopy; renderSplit(); pinFollow(); return web === "pin" ? null : copyText(one(target)); }
      const it = e.target.closest("[data-fsq]"); if (it) { target = +it.dataset.fsq; renderSplit(); pinFollow(); }
    };
    el._follow = pinFollow;
    if (start !== "flow") el.querySelector(`[data-fsweb="${start}"]`)?.click();
  }
  // Flow avtomatik — Stickman/Quiz'dagi Flow oynasi: promptlar birma-bir yuboriladi, tayyor rasm o'z kartasiga tushadi
  function autoFlow() {
    if (!P.items.length) return toast("Avval ro'yxatni yarating.", true);
    openFlowDialog({ project: { id: P.id, name: P.name, topic: "evo", aspect: "9:16" }, save: () => save(),
      allLines: () => P.items.map((it, i) => ({ idx: i, ln: { id: "e" + (i + 1), get prompt() { return imgPrompt(it); }, get text() { return it.name || ""; }, get image() { return it.image || null; } } })),
      onUpdateFrame: async (idx, url) => { if (P.items[idx]) { P.items[idx].image = url; save(); await reload(); } } });
  }
  // Telefon: AI ilovasi/sayti brauzerda ochiladi. Rasmi yo'q kartalarning promptlari bitta ro'yxat qilib nusxalanadi.
  // Rasmlar galereyaga saqlanadi, keyin «Rasmlarni tanlash» bilan tartib bo'yicha bo'sh kartalarga tushadi.
  async function mobileAI() {
    const left = P.items.map((it, i) => ({ it, i })).filter(x => !x.it.image && x.it.name);
    if (!left.length) return toast(P.items.length ? "Hamma kartalarda rasm bor." : "Avval ro'yxatni yarating.");
    const list = left.map((x, k) => `${k + 1}. ${imgPrompt(x.it)}`).join("\n\n");
    const v = await modal(`<h3>Rasmlarni chizdirish</h3><p class="muted">${left.length} ta rasm uchun ko'rsatma nusxalanadi va AI ochiladi. U rasmlarni birma-bir chizadi — har birini galereyaga saqlang. Keyin shu yerda «Rasmlarni tanlash»ni bosib, hammasini tartib bilan belgilang: bo'sh kartalarga ketma-ket tushadi.</p>`,
      [{ v: "cancel", l: t("Yopish"), cls: "ghost" }, { v: "gpt", l: "ChatGPT" }, { v: "gem", l: "Gemini", cls: "gold" }]);
    if (v !== "gem" && v !== "gpt") return;
    await copyText(`Draw these ${left.length} images one by one (one image per reply, ${ST ? (ST.imgFmt || "square 1:1") : POS ? "vertical 9:16" : "square 1:1"}, no text on the images). After each image wait until I write "next".\n\n` + list);
    turon.shell.open(v === "gem" ? "https://gemini.google.com/app" : "https://chatgpt.com/");
  }
  // Bepul rasm (ro'yxatsiz): rasmi yo'q kartalar uchun navbat bilan
  let freeRun = null;
  async function freeImgs() {
    if (freeRun) { freeRun.stop = true; return; }
    const jobs = P.items.map((it, i) => ({ n: i, prompt: imgPrompt(it), ratio: ST?.imgRatio || "9:16", name: "evo-" + (i + 1) })).filter(j => !P.items[j.n].image && P.items[j.n].name);
    if (!jobs.length) return toast(P.items.length ? "Hamma kartalarda rasm bor." : "Avval ro'yxatni yarating.");
    freeRun = { stop: false }; const run = freeRun;
    toast(`${jobs.length} ta rasm navbat bilan yaratiladi. Qayta bosilsa to'xtaydi.`);
    try {
      const r = await runFree({ projectId: P.id, jobs, isStopped: () => run.stop, onEach: async (n, url) => { P.items[n].image = url; save(); await reload(); },
        onStatus: txt => { const b = $("#eFree"); if (b) b.innerHTML = `<span class="spin"></span> ${txt} · To'xtatish`; } });
      toast(r.fail ? `${r.ok} ta rasm tayyor, ${r.fail} ta xato: ${r.lastErr}` : `${r.ok} ta rasm tayyor`, !!r.fail);
    } finally { freeRun = null; ui(); }
  }

  async function exportEvo() {
    const ctrl = new AbortController(), m = $("#modal"), card = $("#modalCard"), len = T();
    card.innerHTML = `<h3>Video tayyorlanmoqda</h3><p class="muted" id="exStep">Boshlanmoqda…</p><div class="progress"><i id="exBar"></i></div><div class="modal-actions"><button class="btn ghost" id="exCancel">${t("Bekor qilish")}</button></div>`;
    m.hidden = false; m.onclick = null; $("#exCancel").onclick = () => ctrl.abort();
    try {
      const mb = await getBuf();
      const r = await exportVideo(P, null, { signal: ctrl.signal, onProgress: (st, p) => { const a = $("#exStep"), b = $("#exBar"); if (a) a.textContent = st; if (b) b.style.width = Math.round(p * 100) + "%"; },
        eng: { plan: { total: len }, prepare: async () => {}, draw: async (c, tt) => drawEvo(c.getContext("2d"), c.width, c.height, tt, P, imgs),
          audio: async () => {
            if (!mb) { const n = Math.floor(len * 44100); return wavFrom(new OfflineAudioContext(2, n, 44100).createBuffer(2, n, 44100), len); }
            const rate = mb.sampleRate, n = Math.max(1, Math.floor(len * rate)), out = new OfflineAudioContext(2, n, rate).createBuffer(2, n, rate), vol = P.musVol / 100, fadeN = Math.min(n, Math.floor(rate * 2));
            for (let c = 0; c < 2; c++) { const s = mb.getChannelData(Math.min(c, mb.numberOfChannels - 1)), d = out.getChannelData(c); for (let i = 0; i < n; i++) d[i] = s[i % s.length] * vol * (i > n - fadeN ? (n - i) / fadeN : 1); }
            return wavFrom(out, len);
          } } });
      m.hidden = true;
      if (r) { const v = await modal(`<h3>${t("Video tayyor!")}</h3><p class="muted">${esc(r.target)}</p>`, [{ v: "ok", l: t("Yopish"), cls: "ghost" }, ...(turon.platform === "mobile" ? [] : [{ v: "show", l: t("Papkada ko'rsatish"), cls: "gold" }])]); if (v === "show") turon.shell.show(r.target); }
    } catch (er) { m.hidden = true; if (er?.name !== "AbortError") toast("Eksport xatosi: " + errorText(er), true); }
  }
  loadKit().then(() => { if (P.music.kind === "kit" && !P.music.id) { const ms = kitItems("music"), first = ms.find(x => x.id === "file-4") || ms[0]; if (first) { P.music.id = first.id; save(); } } return reload(); })
    .catch(er => { body.innerHTML = `<div class="empty-state box"><h3>${esc(errorText(er))}</h3></div>`; });
  return () => { alive = false; cancelAnimationFrame(raf); stop(); closeSplit(); offImg(); offUrl(); document.removeEventListener("paste", onPaste); if (freeRun) freeRun.stop = true; try { ac?.close(); } catch {} };
}

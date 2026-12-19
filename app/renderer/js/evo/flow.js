// Comparison → Evolyutsiya (vaqt chizig'i): «Evolution of iPhone» videosidek.
// Rangli kartalar (tepada nomi, o'rtada rasm, pastda qiymati va katta yili) birma-bir quriladi va chapga suriladi.
import { $, $$, esc, icon, uid, toast, errorText, debounce, modal, fmt, copyText } from "../ui.js";
import { t } from "../i18n.js";
import { exportVideo } from "../quiz/export.js";
import { loadBuffer, wavFrom } from "../quiz/audio.js";
import { loadKit, items as kitItems, musicBuffer } from "../quiz/oldkit.js";
import { externalAI } from "../extai.js";
import { LANGS, langName } from "../data.js";

export const EVO_COLORS = ["#c8104a", "#0b3db0", "#c2bd12", "#17b04a", "#c86a00"];
export function newEvoProject() {
  return { id: uid(), version: 1, kind: "evo", template: "comparison", topic: "evo", name: "Evolyutsiya", cover: "app://turon/assets/covers/comparison-evo.jpg",
    settings: { ratio: "16:9", lang: "en", subject: "", count: 20 }, items: [], per: 6.8, music: { kind: "kit", id: "", url: "", name: "" }, musVol: 70, export: { quality: "1080p" } };
}

/* ---------- vaqt rejasi ----------
   Karta i: chiqish vaqti b_i = i·per (rasm o'ng tomondan uchib keladi, keyin tepa/past tasmalari);
   ekran 3 ta kartadan keyin bir xil tezlikda chapga suriladi; oxirida hammasi chapga chiqib ketadi (qora ekran). */
function geo(W, H) { const cw = W * 0.292, g = W * 0.006; return { cw, g, step: cw + g, hb: H * 0.155, fb: H * 0.15 }; }
export function evoPlan(P) {
  const N = P.items.length, per = Math.max(2.5, Math.min(10, +P.per || 6.8));
  return { N, per, T: Math.max(3, N * per + 2.6 * per) };
}
const ease = u => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3);
function fitText(x, s, max, size, weight, fam) { let fs = size; do { x.font = `${weight} ${Math.round(fs)}px ${fam}`; if (x.measureText(s).width <= max) break; fs *= 0.93; } while (fs > size * 0.4); return fs; }
const SANS = `"Roboto", "Segoe UI", Arial, sans-serif`, SERIF = `Georgia, "Times New Roman", serif`;

export function drawEvo(x, W, H, tt, P, imgs) {
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
  const { N, per } = evoPlan(P); if (!N) return;
  const G = geo(W, H), k = tt / per, scroll = Math.max(0, k - 2.5) * G.step;
  for (let i = 0; i < N; i++) {
    const u = (tt - i * per) / per; if (u < 0) continue;                // hali chiqmagan
    const cx = G.g + i * G.step - scroll; if (cx > W || cx + G.cw < 0) continue;
    card(x, W, H, G, cx, i, u * per, P.items[i], imgs[i]);
  }
}
function card(x, W, H, G, cx, i, s, it, im) {
  const col = EVO_COLORS[i % EVO_COLORS.length], cw = G.cw, bodyT = G.hb, bodyB = H - G.fb;
  // 1) rasm o'ng tomondan kattalashib uchib keladi (0…0.9 s), xira → tiniq
  const a = ease(s / 0.9), b1 = ease((s - 0.7) / 0.6), b2 = ease((s - 0.95) / 0.6);
  x.save(); x.beginPath(); x.rect(cx, 0, cw, H); x.clip();
  if (b1 > 0 || a > 0.6) { x.globalAlpha = Math.min(1, a * 1.4); x.fillStyle = "#fff"; x.fillRect(cx, bodyT, cw, bodyB - bodyT); x.globalAlpha = 1; }
  if (im) {
    const pad = cw * 0.05, aw = cw - pad * 2, ah = (bodyB - bodyT) * 0.76, r = Math.min(aw / im.width, ah / im.height);
    const w = im.width * r, h = im.height * r, tx = cx + (cw - w) / 2, ty = bodyT + (bodyB - bodyT) * 0.05 + (ah - h) / 2;
    const sc = 1 + (1 - a) * 1.6, dx = (1 - a) * W * 0.5;
    x.save(); x.globalAlpha = Math.min(1, a * 1.3); if (a < 1) x.filter = `blur(${Math.round((1 - a) * 18)}px)`;
    x.translate(tx + w / 2 + dx, ty + h / 2); x.scale(sc, sc); x.drawImage(im, -w / 2, -h / 2, w, h); x.restore(); x.filter = "none";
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

/* ---------- AI ko'rsatmasi ---------- */
function prompt(P) {
  return `You build the list for a YouTube "evolution / history timeline" video: colored cards slide by one after another, each card shows a NAME on top, a PICTURE in the middle, a short VALUE line (price, height, speed, power… whatever fits the topic) and a big YEAR at the bottom.
TOPIC: ${P.settings.subject || "Evolution of iPhone (every model 2007–2026)"}
Return exactly ${P.settings.count} items in chronological order (oldest first). Real, well-known facts only.
Language for "name" and "value": ${langName(P.settings.lang)}. "image_prompt" is always English.
- name: short model/item name as people know it (e.g. "iPhone 3GS").
- year: the year (e.g. "2009").
- value: one short line, e.g. "$199" (launch price) — keep the same kind of value for every item.
- image_prompt: a clean product-style photo description of exactly this item on a plain pure white background, centered, no text.
Answer with JSON only: {"title":"...","items":[{"name":"...","year":"...","value":"...","image_prompt":"..."}]}`;
}
function parseList(txt) {
  const s = String(txt || "");
  try { const j = JSON.parse(s.match(/\{[\s\S]*\}/)[0]); const a = (j.items || []).map(o => ({ name: String(o.name || "").trim(), year: String(o.year || "").trim(), val: String(o.value ?? o.price ?? "").trim(), prompt: String(o.image_prompt || "").trim() })).filter(o => o.name); if (a.length) return { title: j.title, items: a }; } catch {}
  // oddiy matn: «Nom | 2009 | $199» yoki «1. Nom — 2009 — $199»
  const items = s.split(/\n+/).map(l => l.replace(/^\s*\d+[.)]\s*/, "").split(/\s*[|—–]\s*|\t/).map(z => z.trim()).filter(Boolean)).filter(p => p.length >= 2)
    .map(p => { const yi = p.findIndex(z => /^\d{3,4}$/.test(z)); const year = yi >= 0 ? p[yi] : ""; const rest = p.filter((_, k) => k !== yi); return { name: rest[0] || "", year, val: rest[1] || "", prompt: "" }; }).filter(o => o.name);
  return items.length ? { items } : null;
}

export function openEvo(view, P, ctx) {
  const save = debounce(async () => { try { await turon.projects.save(P); } catch (e) { toast(errorText(e), true); } }, 400);
  view.innerHTML = `<div class="qflow"><header class="qtop"><div class="qtop-left"><button class="btn sm ghost" id="eBack">${icon("chevL")} ${t("Bosh sahifa")}</button>
      <div class="crumb"><span class="crumb-topic">Comparison · Evolyutsiya</span><input class="crumb-name" id="eName" value="${esc(P.name)}"></div></div><div></div><div class="qtop-right"></div></header>
    <div class="qbody clip-body" id="eBody"><div class="studio-loading"><span class="spin"></span></div></div></div>`;
  $("#eBack").onclick = async () => { await turon.projects.save(P); ctx.exit(); };
  $("#eName").oninput = e => { P.name = e.target.value || "Evolyutsiya"; save(); };
  const body = $("#eBody");
  let imgs = [], buf = null, ac = null, src = null, t0 = 0, playing = false, raf = 0, alive = true, tNow = 0;
  const loadImgs = () => Promise.all(P.items.map(it => it.image ? new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = it.image; }) : null)).then(a => { imgs = a; });
  const getBuf = async () => { try { return P.music.kind === "own" && P.music.url ? await loadBuffer(P.music.url) : P.music.id ? await musicBuffer(P.music.id) : null; } catch { return null; } };
  function stop() { playing = false; try { src?.stop(); } catch {} src = null; }
  const T = () => evoPlan(P).T;
  function rows() {
    return P.items.map((it, i) => `<div class="evo-row" data-i="${i}"><button class="evo-th" data-img="${i}" title="Rasm tanlash">${it.image ? `<img src="${esc(it.image)}" alt="">` : `<span>${i + 1}</span>`}</button>
      <input class="input" data-f="name" value="${esc(it.name)}" placeholder="Nomi"><input class="input yr" data-f="year" value="${esc(it.year)}" placeholder="Yil"><input class="input yr" data-f="val" value="${esc(it.val)}" placeholder="Qiymat">
      <button class="icon-btn" data-paste="${i}" title="Rasmni qo'yish (Ctrl+V)">⧉</button><button class="icon-btn" data-del="${i}" title="O'chirish">×</button></div>`).join("");
  }
  function ui() {
    const musics = kitItems("music"), have = P.items.filter(x => x.image).length;
    body.innerHTML = `<div class="clip-grid evo-grid"><div class="clip-stage-wrap"><div class="clip-stage"><canvas id="eCv" width="960" height="540" class="wide"></canvas></div>
        <div class="clip-play"><button class="icon-btn" id="ePlay" ${P.items.length ? "" : "disabled"}>${icon("play")}</button><span id="eTime">00:00 / ${fmt(T(), false)}</span><input type="range" id="eSeek" min="0" max="1000" value="0" style="flex:1"></div>
        <div class="box evo-list"><div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px"><b>${P.items.length} ta · ${have} rasm</b><span class="grow"></span>
          <button class="btn sm" id="eImgs">${icon("camera")} Rasmlarni tanlash (tartib bilan)</button><button class="btn sm ghost" id="ePr">${icon("check")} Rasm promptlari</button><button class="btn sm ghost" id="eAdd">${icon("plus")} Qo'shish</button></div>
          <div id="eRows">${rows()}</div></div></div>
      <aside class="box stack clip-side">
        <div class="field"><label>Mavzu</label><input class="input" id="eSub" value="${esc(P.settings.subject)}" placeholder="Evolution of iPhone (2007–2026)"></div>
        <div class="row" style="gap:8px"><div class="field grow"><label>Soni</label><input class="input" id="eCnt" type="number" min="3" max="80" value="${P.settings.count}"></div>
          <div class="field grow"><label>Video tili</label><select class="input" id="eLang">${LANGS.map(([v, l]) => `<option value="${v}" ${P.settings.lang === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></div></div>
        <button class="btn gold" id="eAI">${icon("star")} Ro'yxatni AI yozsin</button>
        <div class="field"><label>Har karta</label><div class="seg full" id="ePer">${[[4, "Tez"], [5.5, "O'rtacha"], [6.8, "Sekin"]].map(([v, l]) => `<button data-v="${v}" class="${+P.per === v ? "on" : ""}">${l}</button>`).join("")}</div></div>
        <div class="field"><label>Musiqa</label><select class="input" id="eMus"><option value="">Musiqasiz</option>
          ${P.music.kind === "own" && P.music.url ? `<option value="own" selected>${esc(P.music.name || "O'z musiqam")}</option>` : ""}
          ${musics.map(m => `<option value="${esc(m.id)}" ${P.music.kind === "kit" && P.music.id === m.id ? "selected" : ""}>${esc(m.label || m.id)}</option>`).join("")}</select>
          <button class="btn" id="eOwn">${icon("upload")} O'z musiqamni yuklash</button></div>
        <div class="field"><label>Musiqa balandligi <em>${P.musVol}%</em></label><input type="range" id="eVol" min="0" max="100" value="${P.musVol}"></div>
        <button class="btn gold big" id="eExp" ${P.items.length ? "" : "disabled"}>${icon("download")} MP4 saqlash</button></aside></div>`;
    const cv = $("#eCv"), g = cv.getContext("2d");
    const loop = () => {
      if (!alive) return;
      if (playing) { tNow = ac.currentTime - t0; if (tNow >= T()) { stop(); tNow = 0; $("#ePlay").innerHTML = icon("play"); } }
      drawEvo(g, cv.width, cv.height, !playing && !tNow ? Math.min(T(), evoPlan(P).per * 2.4) : tNow, P, imgs);
      $("#eTime").textContent = fmt(tNow, false) + " / " + fmt(T(), false); if (playing) $("#eSeek").value = Math.round(tNow / T() * 1000);
      raf = requestAnimationFrame(loop);
    };
    $("#ePlay").onclick = async () => {
      if (playing) { stop(); $("#ePlay").innerHTML = icon("play"); return; }
      ac = ac || new AudioContext(); await ac.resume(); buf = buf || await getBuf();
      if (buf) { const gn = ac.createGain(); gn.gain.value = P.musVol / 100; src = ac.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(gn); gn.connect(ac.destination); src.start(0, tNow % buf.duration); }
      t0 = ac.currentTime - tNow; playing = true; $("#ePlay").innerHTML = icon("pause");
    };
    cancelAnimationFrame(raf); loop();
  }
  const reload = async () => { await loadImgs(); ui(); };
  const setImg = async (i, url) => { P.items[i].image = url; save(); await reload(); };
  body.oninput = e => {
    const tg = e.target, r = tg.closest(".evo-row");
    if (r && tg.dataset.f) { P.items[+r.dataset.i][tg.dataset.f] = tg.value; save(); return; }
    if (tg.id === "eSub") { P.settings.subject = tg.value; save(); }
    if (tg.id === "eCnt") { P.settings.count = Math.max(3, Math.min(80, +tg.value || 20)); save(); }
    if (tg.id === "eVol") { P.musVol = +tg.value; tg.previousElementSibling.querySelector("em").textContent = P.musVol + "%"; save(); }
    if (tg.id === "eSeek") { if (playing) { stop(); $("#ePlay").innerHTML = icon("play"); } tNow = +tg.value / 1000 * T(); }
  };
  body.onchange = async e => {
    if (e.target.id === "eLang") { P.settings.lang = e.target.value; save(); }
    if (e.target.id === "eMus") { const v = e.target.value; if (v === "own") return; P.music = { kind: "kit", id: v, url: "", name: "" }; buf = null; save(); }
  };
  body.onclick = async e => {
    const tg = e.target;
    const pb = tg.closest("#ePer button"); if (pb) { P.per = +pb.dataset.v; save(); stop(); return ui(); }
    try {
      if (tg.closest("#eAI")) return externalAI({ title: "Ro'yxatni AI yozsin", blocks: [{ label: "Ko'rsatma", text: prompt(P) }], placeholder: "JSON yoki «Nom | 2009 | $199» qatorlari",
        apply: txt => { const r = parseList(txt); if (!r) return false; P.items = r.items.map(o => ({ ...o, image: null })); if (r.title && (P.name === "Evolyutsiya" || !P.name)) { P.name = r.title; $("#eName").value = r.title; } save(); reload(); toast(`${r.items.length} ta qo'shildi`); return true; } });
      if (tg.closest("#eAdd")) { P.items.push({ name: "", year: "", val: "", prompt: "", image: null }); save(); return reload(); }
      const d = tg.closest("[data-del]"); if (d) { P.items.splice(+d.dataset.del, 1); save(); return reload(); }
      if (tg.closest("#ePr")) return copyText(P.items.map((it, i) => `${i + 1}. ${it.prompt || `Clean product photo of ${it.name} (${it.year}) on a plain pure white background, centered, no text`}`).join("\n\n"));
      const im = tg.closest("[data-img]"); if (im) { const [f] = await turon.media.import(P.id, "image", false); if (f) await setImg(+im.dataset.img, f.url); return; }
      const ps = tg.closest("[data-paste]"); if (ps) { for (const it of await navigator.clipboard.read()) { const ty = it.types.find(x => x.startsWith("image/")); if (ty) { const r = await turon.media.save(P.id, "rasm.png", await (await it.getType(ty)).arrayBuffer()); return setImg(+ps.dataset.paste, r.url); } } return toast("Buferda rasm yo'q", true); }
      if (tg.closest("#eImgs")) {   // bir nechta rasm: fayl nomidagi raqam bo'yicha (1.png, 2.png…), bo'lmasa tanlash tartibida — bo'sh joylarga
        const fs = await turon.media.import(P.id, "image", true); if (!fs?.length) return;
        const num = f => +(String(f.name).match(/(\d+)/)?.[1] || 0), byNum = fs.every(f => num(f) > 0);
        let k = 0; [...fs].sort((a, b) => byNum ? num(a) - num(b) : 0).forEach(f => { const i = byNum ? num(f) - 1 : P.items.findIndex((x, j) => j >= k && !x.image); if (i >= 0 && i < P.items.length) { P.items[i].image = f.url; k = i + 1; } });
        save(); return reload();
      }
      if (tg.closest("#eOwn")) { const [f] = await turon.media.import(P.id, "audio", false); if (!f) return; P.music = { kind: "own", id: "", url: f.url, name: f.name }; buf = null; await turon.projects.save(P); return ui(); }
      if (tg.closest("#eExp")) { stop(); return exportEvo(); }
    } catch (er) { toast(errorText(er), true); }
  };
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
  return () => { alive = false; cancelAnimationFrame(raf); stop(); try { ac?.close(); } catch {} };
}

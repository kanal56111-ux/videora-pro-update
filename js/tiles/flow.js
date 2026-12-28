// Tiles Hop — musiqa ritmiga sakraydigan shar videosi. Har bir zarbada shar yangi plitaga tushadi.
// Musiqa: o'zingizniki (MP3/WAV) yoki dasturdagi tayyor musiqalar. Format: 9:16 yoki 16:9.
import { $, $$, esc, icon, uid, toast, errorText, debounce, modal, fmt } from "../ui.js";
import { t } from "../i18n.js";
import { exportVideo } from "../quiz/export.js";
import { loadBuffer, wavFrom } from "../quiz/audio.js";
import { loadKit, items as kitItems, musicBuffer } from "../quiz/oldkit.js";

export const THEMES = {
  neon: { name: "Neon", bg: ["#12052e", "#3a0a5e", "#ff2d95"], tile: "#ff4fd8", glow: "#ff2d95", ball: ["#ffffff", "#ff7ce0", "#b0179a"] },
  ocean: { name: "Okean", bg: ["#020b2a", "#06306b", "#19c3ff"], tile: "#4fd8ff", glow: "#19c3ff", ball: ["#ffffff", "#8be9ff", "#1477c9"] },
  sunset: { name: "Quyosh", bg: ["#1a0612", "#6b1230", "#ffb02e"], tile: "#ffb02e", glow: "#ff6a2e", ball: ["#ffffff", "#ffd27a", "#d9501a"] },
  green: { name: "Yashil", bg: ["#03140c", "#0b4a2a", "#3cff9a"], tile: "#5dffb0", glow: "#1fdc7a", ball: ["#ffffff", "#a8ffd6", "#139a57"] }
};
export function newTilesProject() {
  return { id: uid(), version: 1, kind: "tiles", template: "tiles", topic: "tiles", name: "Tiles Hop", step: "edit", cover: "/videora-pro-update/assets/ui/sh-tiles.jpg",
    settings: { ratio: "9:16", lang: "uz" }, music: { kind: "kit", id: "", url: "", name: "" }, len: 30, start: 0, theme: "neon", title: "", sens: 1, export: { quality: "1080p" } };
}

/* ---------- ritm (zarbalar) topish ---------- */
export function beatsOf(buf, from, len, sens = 1) {
  const rate = buf.sampleRate, ch = buf.numberOfChannels, s0 = Math.floor(from * rate), n = Math.floor(len * rate);
  const hop = 512, frames = Math.floor(n / hop), e = new Float32Array(frames);
  const data = []; for (let c = 0; c < ch; c++) data.push(buf.getChannelData(c));
  // past chastotali energiya (oddiy filtr) — baraban zarbalari yaxshiroq ajraladi
  let lp = 0; const a = 0.08;
  for (let f = 0; f < frames; f++) {
    let sum = 0;
    for (let i = 0; i < hop; i++) { const k = s0 + f * hop + i; let v = 0; for (let c = 0; c < ch; c++) v += data[c][k] || 0; v /= ch; lp += a * (v - lp); sum += lp * lp; }
    e[f] = Math.sqrt(sum / hop);
  }
  const flux = new Float32Array(frames); for (let f = 1; f < frames; f++) flux[f] = Math.max(0, e[f] - e[f - 1]);
  const W = 43, out = [], minGap = 0.26 / sens;
  for (let f = 1; f < frames - 1; f++) {
    let m = 0, s2 = 0, c = 0; for (let j = Math.max(0, f - W); j < Math.min(frames, f + W); j++) { m += flux[j]; s2 += flux[j] * flux[j]; c++; }
    m /= c; const sd = Math.sqrt(Math.max(0, s2 / c - m * m));
    if (flux[f] > m + sd * (1.4 / sens) && flux[f] >= flux[f - 1] && flux[f] >= flux[f + 1] && flux[f] > 1e-4) {
      const tt = f * hop / rate; if (!out.length || tt - out[out.length - 1] >= minGap) out.push(tt);
    }
  }
  // zarba topilmasa (jim yoki juda tekis musiqa) — doimiy 120 BPM
  if (out.length < len / 2) { out.length = 0; for (let tt = 0.5; tt < len; tt += 0.5) out.push(tt); }
  return out;
}
// Sahna rejasi: har zarbaga bitta plita (yo'lak −1…1), shar zarbalar orasida yoy bo'ylab uchadi
export function planOf(beats, seed) {
  let r = seed || 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  let x = 0; const tiles = [{ t: 0, x: 0 }];
  for (const b of beats) { x = Math.max(-1, Math.min(1, x + (rnd() - 0.5) * 1.3)); tiles.push({ t: b, x: Math.round(x * 4) / 4 }); }
  return tiles;
}
const SPEED = 9;   // metr/soniya — oldinga harakat
export function drawScene(x, W, H, tt, tiles, th, title) {
  x.setTransform(1, 0, 0, 1, 0, 0);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, th.bg[0]); g.addColorStop(0.62, th.bg[1]); g.addColorStop(1, th.bg[0]); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // yulduzlar
  x.fillStyle = "rgba(255,255,255,.7)";
  for (let i = 0; i < 70; i++) { const sx = (i * 137.5 % 100) / 100 * W, sy = ((i * 61.8 + tt * 3) % 100) / 100 * H * 0.5, s = (i % 3 + 1) * W / 1080; x.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(i + tt)); x.fillRect(sx, sy, s * 2, s * 2); }
  x.globalAlpha = 1;
  // ufqdagi yorug'lik
  const hy = H * 0.42, hg = x.createRadialGradient(W / 2, hy, 0, W / 2, hy, W * 0.8); hg.addColorStop(0, th.bg[2] + "88"); hg.addColorStop(1, "transparent"); x.fillStyle = hg; x.fillRect(0, 0, W, H);
  const camZ = tt * SPEED - 3.2, f = Math.min(W, H * 0.75) * 0.9, camH = 2.4, lane = 1.15;
  const P = (X, Y, Z) => { const d = Z - camZ; return d <= 0.2 ? null : { x: W / 2 + X * f / d, y: hy + (camH - Y) * f / d, k: f / d }; };
  // plitalar (uzoqdan yaqinga)
  const vis = tiles.filter(p => { const z = p.t * SPEED; return z > camZ + 0.4 && z < camZ + 60; }).sort((a, b) => b.t - a.t);
  for (const p of vis) {
    const z = p.t * SPEED, X = p.x * lane, hw = 0.55, hd = 0.7;
    const a = P(X - hw, 0, z + hd), b = P(X + hw, 0, z + hd), c = P(X + hw, 0, z - hd), d = P(X - hw, 0, z - hd); if (!a || !c) continue;
    const hit = tt >= p.t, fade = Math.min(1, (camZ + 60 - z) / 12);
    x.globalAlpha = fade; x.shadowColor = th.glow; x.shadowBlur = 24 * (W / 1080);
    x.fillStyle = hit ? "#ffffff" : th.tile; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.lineTo(c.x, c.y); x.lineTo(d.x, d.y); x.closePath(); x.fill();
    x.shadowBlur = 0; x.strokeStyle = "rgba(255,255,255,.65)"; x.lineWidth = Math.max(1, 3 * W / 1080); x.stroke();
    // zarba paytidagi to'lqin
    const since = tt - p.t;
    if (since >= 0 && since < 0.45) { const q = P(X, 0, z); if (q) { x.globalAlpha = (1 - since / 0.45) * fade; x.strokeStyle = th.glow; x.lineWidth = 6 * W / 1080; x.beginPath(); x.ellipse(q.x, q.y, q.k * (0.6 + since * 3), q.k * (0.2 + since), 0, 0, Math.PI * 2); x.stroke(); } }
    x.globalAlpha = 1;
  }
  // shar
  let i = 0; while (i < tiles.length - 1 && tiles[i + 1].t <= tt) i++;
  const A = tiles[i], B = tiles[i + 1] || { t: A.t + 0.5, x: A.x }, u = Math.max(0, Math.min(1, (tt - A.t) / Math.max(0.05, B.t - A.t)));
  const bx = (A.x + (B.x - A.x) * u) * lane, bz = tt * SPEED, hop = Math.min(2.2, 0.6 + (B.t - A.t) * 2.2), by = 0.32 + 4 * hop * u * (1 - u) * 0.9;
  const sh = P(bx, 0, bz), q = P(bx, by, bz);
  if (sh) { x.fillStyle = "rgba(0,0,0,.35)"; x.beginPath(); x.ellipse(sh.x, sh.y, sh.k * 0.32 / (1 + by * 0.4), sh.k * 0.1 / (1 + by * 0.4), 0, 0, Math.PI * 2); x.fill(); }
  if (q) {
    const r = q.k * 0.32, bg = x.createRadialGradient(q.x - r * 0.35, q.y - r * 0.35, r * 0.1, q.x, q.y, r);
    bg.addColorStop(0, th.ball[0]); bg.addColorStop(0.45, th.ball[1]); bg.addColorStop(1, th.ball[2]);
    x.shadowColor = th.glow; x.shadowBlur = 40 * W / 1080; x.fillStyle = bg; x.beginPath(); x.arc(q.x, q.y, r, 0, Math.PI * 2); x.fill(); x.shadowBlur = 0;
  }
  // hisob
  const score = tiles.filter(p => p.t > 0 && p.t <= tt).length;
  x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#fff";
  x.font = `900 ${Math.round(Math.min(W, H) * 0.1)}px "Segoe UI", system-ui, sans-serif`;
  x.shadowColor = th.glow; x.shadowBlur = 20 * W / 1080; x.fillText(String(score), W / 2, H * (title ? 0.25 : 0.12)); x.shadowBlur = 0;
  if (title) {
    const fs = Math.round(Math.min(W, H) * 0.065); x.font = `900 ${fs}px "Segoe UI", system-ui, sans-serif`;
    x.lineJoin = "round"; x.lineWidth = fs * 0.16; x.strokeStyle = "rgba(0,0,0,.85)"; x.strokeText(title, W / 2, H * 0.1, W * 0.9); x.fillText(title, W / 2, H * 0.1, W * 0.9);
  }
}

export function openTiles(view, P, ctx) {
  const save = debounce(async () => { try { await turon.projects.save(P); } catch (e) { toast(errorText(e), true); } }, 400);
  view.innerHTML = `<div class="qflow"><header class="qtop"><div class="qtop-left"><button class="btn sm ghost" id="tBack">${icon("chevL")} ${t("Bosh sahifa")}</button>
      <div class="crumb"><span class="crumb-topic">Tiles Hop</span><input class="crumb-name" id="tName" value="${esc(P.name)}"></div></div><div></div><div class="qtop-right"></div></header>
    <div class="qbody clip-body" id="tBody"><div class="studio-loading"><span class="spin"></span> Yuklanmoqda…</div></div></div>`;
  $("#tBack").onclick = async () => { await turon.projects.save(P); ctx.exit(); };
  $("#tName").oninput = e => { P.name = e.target.value || "Tiles Hop"; save(); };
  const body = $("#tBody");
  let buf = null, tiles = [], ac = null, src = null, t0 = 0, playing = false, raf = 0, alive = true, tNow = 0;
  const T = () => Math.max(3, Math.min(P.len, buf ? buf.duration - P.start : P.len));
  const getBuf = async () => P.music.kind === "own" && P.music.url ? loadBuffer(P.music.url) : P.music.id ? musicBuffer(P.music.id) : null;
  const rebuild = async () => {
    stop();
    try { buf = await getBuf(); } catch { buf = null; }
    if (buf && P.start > buf.duration - 3) P.start = 0;
    tiles = buf ? planOf(beatsOf(buf, P.start, T(), P.sens), P.id.length * 97 + P.start * 10) : [];
    tNow = 0; ui();
  };
  function stop() { playing = false; try { src?.stop(); } catch {} src = null; }
  function ui() {
    const musics = kitItems("music"), TALL = P.settings.ratio === "9:16";
    const W0 = TALL ? 540 : 960, H0 = TALL ? 960 : 540;
    body.innerHTML = `<div class="clip-grid"><div class="clip-stage-wrap"><div class="clip-stage"><canvas id="tCv" width="${W0}" height="${H0}" class="${TALL ? "" : "wide"}"></canvas></div>
        <div class="clip-play"><button class="icon-btn" id="tPlay" ${buf ? "" : "disabled"}>${icon("play")}</button><span id="tTime">00:00 / ${fmt(T(), false)}</span><span class="faint">${tiles.length ? tiles.length - 1 + " ta zarba" : ""}</span></div></div>
      <aside class="box stack clip-side">
        <div class="field"><label>Musiqa</label><select class="input" id="tMus"><option value="">— tanlang —</option>
          ${P.music.kind === "own" && P.music.url ? `<option value="own" selected>${esc(P.music.name || "O'z musiqam")}</option>` : ""}
          ${musics.map(m => `<option value="${esc(m.id)}" ${P.music.kind === "kit" && P.music.id === m.id ? "selected" : ""}>${esc(m.label || m.id)}</option>`).join("")}</select>
          <button class="btn" id="tOwn">${icon("upload")} O'z musiqamni yuklash</button></div>
        ${buf ? `<div class="field"><label>Boshlanishi <em>${fmt(P.start, false)}</em></label><input type="range" id="tStart" min="0" max="${Math.max(0, buf.duration - 3).toFixed(1)}" step="0.5" value="${P.start}"></div>` : ""}
        <div class="field"><label>Davomiyligi</label><div class="seg full" id="tLen">${[15, 30, 60, 120, 180].map(n => `<button data-v="${n}" class="${P.len === n ? "on" : ""}">${n < 60 ? n + " s" : n / 60 + " daq"}</button>`).join("")}</div></div>
        <div class="field"><label>Sezgirlik (zarbalar soni)</label><div class="seg full" id="tSens">${[[0.7, "Kam"], [1, "O'rtacha"], [1.4, "Ko'p"]].map(([v, l]) => `<button data-v="${v}" class="${+P.sens === v ? "on" : ""}">${l}</button>`).join("")}</div></div>
        <div class="field"><label>Rang</label><div class="seg full" id="tTheme">${Object.entries(THEMES).map(([k, v]) => `<button data-v="${k}" class="${P.theme === k ? "on" : ""}">${v.name}</button>`).join("")}</div></div>
        <div class="field"><label>Format</label><div class="seg full" id="tRatio"><button data-v="9:16" class="${TALL ? "on" : ""}">9:16 Shorts</button><button data-v="16:9" class="${TALL ? "" : "on"}">16:9</button></div></div>
        <div class="field"><label>Sarlavha</label><input class="input" id="tTitle" maxlength="60" value="${esc(P.title)}"></div>
        <button class="btn gold big" id="tExp" ${buf ? "" : "disabled"}>${icon("download")} MP4 saqlash</button></aside></div>`;
    const cv = $("#tCv"), g = cv.getContext("2d");
    const draw = () => drawScene(g, cv.width, cv.height, tNow, tiles, THEMES[P.theme] || THEMES.neon, P.title.trim());
    const loop = () => {
      if (!alive) return;
      if (playing) { tNow = ac.currentTime - t0; if (tNow >= T()) { stop(); tNow = 0; $("#tPlay").innerHTML = icon("play"); } }
      draw(); $("#tTime").textContent = fmt(tNow, false) + " / " + fmt(T(), false); raf = requestAnimationFrame(loop);
    };
    $("#tPlay").onclick = () => {
      if (!buf) return;
      if (playing) { stop(); $("#tPlay").innerHTML = icon("play"); return; }
      ac = ac || new AudioContext(); ac.resume();
      src = ac.createBufferSource(); src.buffer = buf; src.connect(ac.destination);
      src.start(0, P.start + tNow, T() - tNow); t0 = ac.currentTime - tNow; playing = true; $("#tPlay").innerHTML = icon("pause");
    };
    cancelAnimationFrame(raf); loop();
  }
  body.onchange = async e => {
    if (e.target.id === "tMus") { const v = e.target.value; if (v === "own") return; P.music = { kind: "kit", id: v, url: "", name: "" }; P.start = 0; save(); await rebuild(); }
  };
  body.oninput = async e => {
    if (e.target.id === "tTitle") { P.title = e.target.value; save(); }
    if (e.target.id === "tStart") { P.start = +e.target.value; e.target.previousElementSibling.querySelector("em").textContent = fmt(P.start, false); save(); clearTimeout(body._st); body._st = setTimeout(rebuild, 300); }
  };
  body.onclick = async e => {
    const seg = (id, fn) => { const b = e.target.closest(`#${id} button`); if (b) { fn(b.dataset.v); save(); return true; } };
    if (seg("tLen", v => { P.len = +v; })) return rebuild();
    if (seg("tSens", v => { P.sens = +v; })) return rebuild();
    if (seg("tTheme", v => { P.theme = v; })) { $$("#tTheme button").forEach(b => b.classList.toggle("on", b.dataset.v === P.theme)); return; }
    if (seg("tRatio", v => { P.settings.ratio = v; })) { stop(); return ui(); }
    if (e.target.closest("#tOwn")) {
      try { const [f] = await turon.media.import(P.id, "audio", false); if (!f) return; P.music = { kind: "own", id: "", url: f.url, name: f.name }; P.start = 0; await turon.projects.save(P); await rebuild(); }
      catch (er) { toast(errorText(er), true); }
    }
    if (e.target.closest("#tExp")) { stop(); exportTiles(); }
  };
  async function exportTiles() {
    const ctrl = new AbortController(), m = $("#modal"), card = $("#modalCard"), th = THEMES[P.theme] || THEMES.neon, title = P.title.trim(), len = T();
    card.innerHTML = `<h3>Video tayyorlanmoqda</h3><p class="muted" id="exStep">Boshlanmoqda…</p><div class="progress"><i id="exBar"></i></div><div class="modal-actions"><button class="btn ghost" id="exCancel">${t("Bekor qilish")}</button></div>`;
    m.hidden = false; m.onclick = null; $("#exCancel").onclick = () => ctrl.abort();
    try {
      const r = await exportVideo(P, null, { signal: ctrl.signal, onProgress: (st, p) => { const a = $("#exStep"), b = $("#exBar"); if (a) a.textContent = st; if (b) b.style.width = Math.round(p * 100) + "%"; },
        eng: { plan: { total: len }, prepare: async () => {},
          draw: async (c, tt) => drawScene(c.getContext("2d"), c.width, c.height, tt, tiles, th, title),
          audio: async () => {
            const rate = buf.sampleRate, s0 = Math.floor(P.start * rate), n = Math.max(1, Math.floor(len * rate));
            const out = new OfflineAudioContext(buf.numberOfChannels, n, rate).createBuffer(buf.numberOfChannels, n, rate);
            for (let c = 0; c < buf.numberOfChannels; c++) { const d = out.getChannelData(c); d.set(buf.getChannelData(c).subarray(s0, s0 + n)); const fadeN = Math.min(n, Math.floor(rate * 1.2)); for (let i = 0; i < fadeN; i++) d[n - 1 - i] *= i / fadeN; }
            return wavFrom(out, len);
          } } });
      m.hidden = true;
      if (r) { const v = await modal(`<h3>${t("Video tayyor!")}</h3><p class="muted">${esc(r.target)}</p>`, [{ v: "ok", l: t("Yopish"), cls: "ghost" }, ...(turon.platform === "mobile" ? [] : [{ v: "show", l: t("Papkada ko'rsatish"), cls: "gold" }])]); if (v === "show") turon.shell.show(r.target); }
    } catch (er) { m.hidden = true; if (er?.name !== "AbortError") toast("Eksport xatosi: " + errorText(er), true); }
  }
  loadKit().then(() => { if (!P.music.id && P.music.kind === "kit") { const ms = kitItems("music"), first = ms.find(x => x.id === "file-4") || ms.find(x => /^file-/.test(x.id)) || ms[0]; if (first) { P.music.id = first.id; save(); } } return rebuild(); })
    .catch(er => { body.innerHTML = `<div class="empty-state box"><h3>${esc(errorText(er))}</h3></div>`; });
  return () => { alive = false; cancelAnimationFrame(raf); stop(); try { ac?.close(); } catch {} };
}

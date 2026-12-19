// Shorts qirqish — uzun videodan bo'lak tanlab, 9:16 (1080×1920) MP4 qilib saqlash.
// Kadr: «To'ldirish» (chetlari kesiladi) yoki «Butun kadr» (orqasi xiralashgan). Ixtiyoriy sarlavha tepada.
import { $, $$, esc, icon, uid, toast, errorText, debounce, modal, fmt } from "../ui.js";
import { t } from "../i18n.js";
import { exportVideo } from "../quiz/export.js";
import { loadBuffer, wavFrom } from "../quiz/audio.js";

export const CLIP_MAX = 180;   // YouTube Shorts: 3 daqiqagacha
export function newClipProject() {
  return { id: uid(), version: 1, kind: "clip", template: "clip", topic: "clip", name: "Shorts qirqish", step: "edit", cover: "/videora-pro-update/assets/ui/sh-clip.jpg",
    settings: { ratio: "9:16", lang: "uz" }, src: null, a: 0, b: 30, mode: "fill", pos: 0.5, zoom: 1, title: "", export: { quality: "1080p" } };
}

// Bitta kadrni chizish (oldindan ko'rish va eksport uchun umumiy)
export function paintClip(x, v, P, W, H) {
  x.setTransform(1, 0, 0, 1, 0, 0); x.filter = "none";
  x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
  const vw = v.videoWidth, vh = v.videoHeight;
  if (vw && vh) {
    const z = Math.max(1, +P.zoom || 1);
    if (P.mode === "fit") {
      const sb = Math.max(W / vw, H / vh) * 1.08;
      x.filter = "blur(" + Math.round(W * 0.035) + "px) brightness(0.55)";
      x.drawImage(v, (W - vw * sb) / 2, (H - vh * sb) / 2, vw * sb, vh * sb);
      x.filter = "none";
      const s = Math.min(W / vw, H / vh) * z, w = vw * s, h = vh * s;
      x.drawImage(v, (W - w) * (+P.pos || 0.5), (H - h) / 2, w, h);
    } else {
      const s = Math.max(W / vw, H / vh) * z, w = vw * s, h = vh * s;
      x.drawImage(v, (W - w) * (+P.pos || 0.5), (H - h) / 2, w, h);
    }
  }
  const title = String(P.title || "").trim();
  if (title) {
    const fs = Math.round(W * 0.075); x.font = `900 ${fs}px "Segoe UI", system-ui, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle";
    const words = title.split(/\s+/), lines = []; let cur = "";
    for (const w of words) { const t2 = cur ? cur + " " + w : w; if (x.measureText(t2).width > W * 0.88 && cur) { lines.push(cur); cur = w; } else cur = t2; }
    if (cur) lines.push(cur);
    const ls = lines.slice(0, 3), y0 = H * 0.13 - (ls.length - 1) * fs * 0.55;
    x.lineJoin = "round"; x.lineWidth = fs * 0.18; x.strokeStyle = "rgba(0,0,0,.9)"; x.fillStyle = "#fff";
    ls.forEach((l, i) => { x.strokeText(l, W / 2, y0 + i * fs * 1.12); x.fillText(l, W / 2, y0 + i * fs * 1.12); });
  }
}
const seekTo = (v, t) => new Promise(ok => {
  t = Math.max(0, Math.min((v.duration || t) - 0.001, t));
  if (Math.abs(v.currentTime - t) < 0.0005 && v.readyState >= 2) return ok();
  const done = () => { v.removeEventListener("seeked", done); clearTimeout(tm); ok(); };
  const tm = setTimeout(done, 4000);
  v.addEventListener("seeked", done); v.currentTime = t;
});

export function openClip(view, P, ctx) {
  const save = debounce(async () => { try { await turon.projects.save(P); } catch (e) { toast(errorText(e), true); } }, 400);
  const len = () => Math.max(0, P.b - P.a);
  view.innerHTML = `<div class="qflow"><header class="qtop"><div class="qtop-left"><button class="btn sm ghost" id="cBack">${icon("chevL")} ${t("Bosh sahifa")}</button>
      <div class="crumb"><span class="crumb-topic">Shorts qirqish</span><input class="crumb-name" id="cName" value="${esc(P.name)}"></div></div><div></div><div class="qtop-right"></div></header>
    <div class="qbody clip-body" id="cBody"></div></div>`;
  $("#cBack").onclick = async () => { await turon.projects.save(P); ctx.exit(); };
  $("#cName").oninput = e => { P.name = e.target.value || "Shorts qirqish"; save(); };
  const body = $("#cBody");
  let v = null, raf = 0, playing = false, alive = true;

  function empty() {
    body.innerHTML = `<div class="clip-empty"><button class="clip-drop" id="cImp">${icon("upload")}<b>Videoni tanlang</b><small>MP4, MOV, WEBM</small></button></div>`;
    $("#cImp").onclick = importVideo;
  }
  async function importVideo() {
    try {
      const [f] = await turon.media.import(P.id, "video", false); if (!f) return;
      const d = await new Promise((ok, bad) => { const t2 = document.createElement("video"); t2.preload = "metadata"; t2.muted = true; t2.onloadedmetadata = () => ok(t2.duration); t2.onerror = () => bad(new Error("Bu videoni ochib bo'lmadi. MP4 (H.264) formatini sinab ko'ring.")); t2.src = f.url; });
      P.src = { url: f.url, name: f.name, dur: d }; P.a = 0; P.b = Math.min(d, 30);
      if (P.name === "Shorts qirqish") P.name = f.name.replace(/\.[^.]+$/, "");
      $("#cName").value = P.name; await turon.projects.save(P); editor();
    } catch (e) { toast(errorText(e), true); }
  }
  function editor() {
    const D = P.src.dur;
    body.innerHTML = `<div class="clip-grid"><div class="clip-stage-wrap"><div class="clip-stage"><canvas id="cCv" width="540" height="960"></canvas></div>
        <div class="clip-play"><button class="icon-btn" id="cPlay">${icon("play")}</button><span id="cTime">00:00 / ${fmt(len(), false)}</span></div></div>
      <aside class="box stack clip-side">
        <div class="field"><label>Bo'lak: boshi va oxiri <em id="cLen">${fmt(len())}</em></label>
          <div class="clip-range"><span>Boshi</span><input type="range" id="cA" min="0" max="${D}" step="0.1" value="${P.a}"><input class="input" id="cAn" type="number" step="0.1" min="0" max="${D}" value="${P.a.toFixed(1)}"></div>
          <div class="clip-range"><span>Oxiri</span><input type="range" id="cB" min="0" max="${D}" step="0.1" value="${P.b}"><input class="input" id="cBn" type="number" step="0.1" min="0" max="${D}" value="${P.b.toFixed(1)}"></div>
          <div class="err-msg" id="cErr"></div></div>
        <div class="field"><label>Kadr</label><div class="seg full" id="cMode"><button data-v="fill" class="${P.mode !== "fit" ? "on" : ""}">To'ldirish</button><button data-v="fit" class="${P.mode === "fit" ? "on" : ""}">Butun kadr</button></div></div>
        <div class="field"><label>Joylashuv (chap — o'ng)</label><input type="range" id="cPos" min="0" max="1" step="0.01" value="${P.pos}"></div>
        <div class="field"><label>Kattalashtirish</label><input type="range" id="cZoom" min="1" max="2.5" step="0.01" value="${P.zoom}"></div>
        <div class="field"><label>Sarlavha</label><input class="input" id="cTitle" maxlength="70" value="${esc(P.title)}"></div>
        <div class="row"><button class="btn" id="cRe">${icon("refresh")} Boshqa video</button><span class="grow"></span></div>
        <button class="btn gold big" id="cExp">${icon("download")} MP4 saqlash (9:16)</button></aside></div>`;
    v = document.createElement("video"); v.src = P.src.url; v.playsInline = true; v.preload = "auto";
    const cv = $("#cCv"), g = cv.getContext("2d");
    const draw = () => paintClip(g, v, P, cv.width, cv.height);
    const time = () => { $("#cTime").textContent = fmt(Math.max(0, v.currentTime - P.a), false) + " / " + fmt(len(), false); };
    const loop = () => { if (!alive) return; if (playing && v.currentTime >= P.b) { v.currentTime = P.a; } draw(); time(); raf = requestAnimationFrame(loop); };
    v.addEventListener("loadeddata", async () => { await seekTo(v, P.a); draw(); });
    const pause = () => { playing = false; v.pause(); $("#cPlay").innerHTML = icon("play"); };
    $("#cPlay").onclick = async () => {
      if (playing) return pause();
      if (v.currentTime < P.a || v.currentTime >= P.b) await seekTo(v, P.a);
      playing = true; $("#cPlay").innerHTML = icon("pause"); v.play().catch(() => pause());
    };
    const check = () => {
      const e = $("#cErr"); $("#cLen").textContent = fmt(len());
      e.textContent = len() < 1 ? "Bo'lak kamida 1 soniya bo'lsin." : len() > CLIP_MAX ? `Shorts ${CLIP_MAX / 60} daqiqadan oshmasin — hozir ${fmt(len(), false)}.` : "";
      $("#cExp").disabled = !!e.textContent;
    };
    const setAB = (k, val) => {
      val = Math.max(0, Math.min(D, +val || 0)); P[k] = val;
      if (P.a > P.b) { if (k === "a") P.b = P.a; else P.a = P.b; }
      $("#cA").value = P.a; $("#cB").value = P.b; $("#cAn").value = P.a.toFixed(1); $("#cBn").value = P.b.toFixed(1);
      check(); save(); pause(); seekTo(v, k === "a" ? P.a : Math.max(P.a, P.b - 0.05)).then(draw);
    };
    body.oninput = e => {
      const id = e.target.id;
      if (id === "cA" || id === "cAn") setAB("a", e.target.value);
      if (id === "cB" || id === "cBn") setAB("b", e.target.value);
      if (id === "cPos") { P.pos = +e.target.value; save(); draw(); }
      if (id === "cZoom") { P.zoom = +e.target.value; save(); draw(); }
      if (id === "cTitle") { P.title = e.target.value; save(); draw(); }
    };
    body.onclick = async e => {
      const m = e.target.closest("#cMode button"); if (m) { P.mode = m.dataset.v; $$("#cMode button").forEach(b => b.classList.toggle("on", b === m)); save(); draw(); }
      if (e.target.closest("#cRe")) { pause(); importVideo(); }
      if (e.target.closest("#cExp")) { pause(); exportClip(); }
    };
    check(); loop();
  }
  async function exportClip() {
    const ctrl = new AbortController(), m = $("#modal"), card = $("#modalCard");
    card.innerHTML = `<h3>Video tayyorlanmoqda</h3><p class="muted" id="exStep">Boshlanmoqda…</p><div class="progress"><i id="exBar"></i></div><div class="modal-actions"><button class="btn ghost" id="exCancel">${t("Bekor qilish")}</button></div>`;
    m.hidden = false; m.onclick = null; $("#exCancel").onclick = () => ctrl.abort();
    const ev = document.createElement("video"); ev.src = P.src.url; ev.muted = true; ev.playsInline = true; ev.preload = "auto";
    try {
      await new Promise((ok, bad) => { ev.onloadeddata = ok; ev.onerror = () => bad(new Error("Videoni o'qib bo'lmadi.")); });
      const T = len();
      const r = await exportVideo(P, null, { signal: ctrl.signal, onProgress: (st, p) => { const a = $("#exStep"), b = $("#exBar"); if (a) a.textContent = st; if (b) b.style.width = Math.round(p * 100) + "%"; },
        eng: { plan: { total: T }, prepare: async () => {},
          draw: async (c, tt) => { await seekTo(ev, P.a + tt); paintClip(c.getContext("2d"), ev, P, c.width, c.height); },
          audio: async () => {
            let buf; try { buf = await loadBuffer(P.src.url); } catch { return null; }   // ovozsiz video
            const rate = buf.sampleRate, s0 = Math.floor(P.a * rate), n = Math.max(1, Math.floor(T * rate));
            const ac = new OfflineAudioContext(buf.numberOfChannels, n, rate), out = ac.createBuffer(buf.numberOfChannels, n, rate);
            for (let c = 0; c < buf.numberOfChannels; c++) out.getChannelData(c).set(buf.getChannelData(c).subarray(s0, s0 + n));
            return wavFrom(out, T);
          } } });
      m.hidden = true;
      if (r) { const vv = await modal(`<h3>${t("Video tayyor!")}</h3><p class="muted">${esc(r.target)}</p>`, [{ v: "ok", l: t("Yopish"), cls: "ghost" }, ...(turon.platform === "mobile" ? [] : [{ v: "show", l: t("Papkada ko'rsatish"), cls: "gold" }])]); if (vv === "show") turon.shell.show(r.target); }
    } catch (er) { m.hidden = true; if (er?.name !== "AbortError") toast("Eksport xatosi: " + errorText(er), true); }
    finally { ev.removeAttribute("src"); ev.load(); }
  }
  if (P.src) editor(); else empty();
  return () => { alive = false; cancelAnimationFrame(raf); if (v) { v.pause(); v.removeAttribute("src"); v.load(); } };
}

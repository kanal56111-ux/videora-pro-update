// Turon Gold — sahifalar: Bosh sahifa, Loyihalarim, Yaratish, Darsliklar, Sozlamalar va Quiz oqimi.
import { $, $$, esc, icon, paintIcons, toast, errorText, confirmBox, ago } from "./ui.js";
import { TEMPLATES, TOPICS, cover, topicOf, DEFAULT_MODELS, PROVIDERS, UI_LANGS, models } from "./data.js";
import { t, setUiLang } from "./i18n.js";
import { newQuizProject, openQuiz } from "./quiz/flow.js";
import { newStoryProject, newReadyProject, newCustomProject, openStory } from "./story/flow.js";
import { newMonsterProject, newComparisonProject, newSizeShortsProject, openMonster } from "./monster/flow.js";
import { newMontajProject, openMontaj } from "./montaj/flow.js";
import { newClipProject, openClip } from "./clip/flow.js";
import { newTilesProject, openTiles } from "./tiles/flow.js";
import { newEvoProject, newHowManyProject, newStyleProject, openEvo, STY } from "./evo/flow.js";
import { newVsProject, openVs } from "./vs/flow.js";
import { newHeadsProject, openHeads } from "./heads/flow.js";
import { loadKit } from "./quiz/oldkit.js";
import { analyticsPage, uploadPage, lessonsPage } from "./youtube.js";

const view = $("#view");
export const app = { settings: {}, route: "home", cleanup: null };
const SOCIAL = { telegram: "https://t.me/+3D_Lgns-rWxhOWY6", instagram: "https://www.instagram.com/oson_youtube/", youtube: "https://www.youtube.com/@oson_youtube" };

async function boot() {
  paintIcons();
  app.settings = await turon.settings.get();
  document.body.dataset.mode = app.settings.mode || "dark";
  setUiLang(app.settings.uiLang || "uz");
  document.addEventListener("click", e => {
    const go = e.target.closest("[data-go]");
    if (go) { e.preventDefault(); navigate(go.dataset.go, go.dataset.arg); }
  });
  loadKit().catch(e => console.warn(e)); // eski dvigatelni oldindan yuklab qo'yish
  $("#followPop").onclick = e => {
    const a = e.target.closest("[data-social]"); if (!a) return;
    turon.shell.open(SOCIAL[a.dataset.social]);
  };
  navigate("home");
}

export function navigate(route, arg) {
  if (app.cleanup) { try { app.cleanup(); } catch {} app.cleanup = null; }
  document.body.classList.remove("studio-mode");
  app.route = route;
  if (route === "home" || route === "create" || route === "projects") app.fmt = null;
  const hl = route === "format" || route === "topics" ? "home" : route === "tplEdit" ? "create" : route === "tutorials" ? "analytics" : route;
  $$(".side button[data-go]").forEach(b => b.classList.toggle("on", b.dataset.go === hl));
  view.scrollTop = 0;
  ({ home, projects, create, topics, tutorials, settings, project: openProject, tplEdit, format: formatPage, analytics })[route]?.(arg);
}

/* ---------------- Bosh sahifa (Videora PRO) ---------------- */
const UI = n => `app://turon/assets/ui/${n}.jpg`;
function home() {
  view.innerHTML = `<div class="page pro">
    <div class="pro-head"><span class="pro-badge">${icon("camera")}</span><h1>Video yaratish</h1></div>
    <div class="fmt-row">
      <button class="fmt-card long" data-go="format" data-arg="long"><img src="${UI("home-long")}" alt=""><span class="fmt-txt"><b>Long<br>videolar</b><span class="chip">${icon("monitor")} 16:9 · Gorizontal</span></span></button>
      <button class="fmt-card shorts" data-go="format" data-arg="shorts"><img src="${UI("home-shorts")}" alt=""><span class="fmt-txt"><b>Shorts<br>videolar</b><span class="chip">${icon("phone")} 9:16 · Vertikal</span></span></button>
    </div>
    <h2 class="pro-sec"><span class="yt-ic">${icon("play")}</span>YouTube markazi</h2>
    <div class="yt-row">
      <button class="yt-card c1" data-go="analytics"><img src="${UI("yt-analytics")}" alt=""><b>Kanal tahlili</b>${icon("chevR")}</button>
      <button class="yt-card c2" data-go="analytics" data-arg="upload"><img src="${UI("yt-upload")}" alt=""><b>Video joylash</b>${icon("chevR")}</button>
      <button class="yt-card c3" data-go="tutorials"><img src="${UI("yt-lessons")}" alt=""><b>Darsliklar</b>${icon("chevR")}</button>
    </div>
    <h2 class="pro-sec"><span class="fold-ic">${icon("folder")}</span>Mening loyihalarim <button class="btn sm ghost" data-go="projects">${t("Hammasi")} ${icon("chevR")}</button></h2>
    <div class="proj-grid pro-recent" id="recent"></div>
  </div>`;
  renderProjectCards($("#recent"), 3);
}

/* Long / Shorts yo'nalishlari */
const FORMATS = {
  long: { title: "Long videolar", ratio: "16:9", size: "16:9 · 1920 × 1080", ic: "monitor", items: [
    { id: "quiz", name: "Quiz", img: "long-quiz", go: ["topics", "quiz"] },
    { id: "stickman", name: "Stickman", img: "long-stickman", go: ["topics", "stickman"] },
    { id: "comparison", name: "Comparison", img: "long-comparison", go: ["topics", "comparison"] },
    { id: "monster", name: "Monster", img: "long-monster", go: ["topic", "monster", "creatures"], wide: true },
    { id: "stories", name: "Hikoyalar", img: "long-stories", go: ["topics", "stories"], wide: true },
    { id: "evogrp", name: "Evolyutsiya", img: "long-evo", demo: "evo", wide: true, sub: [
      { id: "evo", name: "Evolyutsiya", img: "evo-sub-evo", go: ["new", "evo"] },
      { id: "howmany", name: "How Many", img: "evo-sub-howmany", go: ["new", "howmany"] },
      { id: "st-landmark", name: "Mashhur joylar", img: "evo-sub-landmark", go: ["new", "st-landmark"] },
      { id: "st-lang", name: "Tillar va davlatlar", img: "evo-sub-lang", go: ["new", "st-lang"] },
      { id: "st-games", name: "Mobil o'yinlar", img: "evo-sub-games", go: ["new", "st-games"] },
      { id: "st-timeline", name: "Yillar bo'yicha", img: "evo-sub-timeline", go: ["new", "st-timeline"] },
      { id: "st-death", name: "Vaqt o'tishi bilan", img: "evo-sub-death", go: ["new", "st-death"] },
      { id: "st-animals", name: "Bo'y taqqoslash", img: "evo-sub-animals", go: ["new", "st-animals"] },
      { id: "st-growth", name: "Har kuni o'zgarish", img: "evo-sub-growth", go: ["new", "st-growth"] }] },
    { id: "vs", name: "Tiles Hop VS", img: "long-vs", go: ["new", "vs"], wide: true },
    { id: "heads", name: "Noto'g'ri boshlar", img: "long-heads", go: ["new", "heads"], wide: true }
  ] },
  shorts: { title: "Shorts videolar", ratio: "9:16", size: "9:16 · 1080 × 1920", ic: "phone", items: [
    { id: "quiz", name: "Quiz", img: "sh-quiz", go: ["topics", "quiz"] },
    { id: "stickman", name: "Stickman", img: "sh-stickman", go: ["topics", "stickman"] },
    { id: "comparison", name: "Comparison", img: "sh-comparison", go: ["topics", "comparison"] },
    { id: "monster", name: "Monster", img: "sh-monster", go: ["topic", "monster", "creatures"] },
    { id: "sizeshorts", name: "Size Shorts", img: "sh-sizeshorts", go: ["topic", "sizeshorts", "creatures"] },
    { id: "st-table", name: "Brend va davlat", img: "sh-table", go: ["new", "st-table"] },
    { id: "football", name: "Futbol", img: "sh-football", go: ["topic", "quiz", "football"], wide: true },
    { id: "tiles", name: "Tiles Hop", img: "sh-tiles", go: ["new", "tiles"], beta: true, wide: true },
    { id: "clip", name: "Shorts qirqish", img: "sh-clip", go: ["new", "clip"], wide: true }
  ], feat: { name: "Futbol", img: "sh-football", tpl: "quiz", topic: "football" } }
};
function favs() { return new Set(app.settings.favFormats || []); }
function formatPage(kind = "long", group = null) {
  const F0 = FORMATS[kind] || FORMATS.long, fv = favs(), G = group && F0.items.find(i => i.id === group && i.sub);
  const F = G ? { ...F0, title: G.name, items: G.sub, feat: null } : F0;   // guruh (masalan, Evolyutsiya) ichidagi yo'nalishlar
  app.fmt = F.ratio; app.fmtKind = kind;
  const card = x => `<div class="nf-card${x.wide ? " wide" : ""}" data-nf="${x.id}">
      <button class="nf-art" data-open="${x.id}"><img src="${UI(x.img)}" alt="">${x.soon || x.beta ? `<span class="soon">${x.soon ? t("Tez orada") : "Sinov"}</span>` : ""}</button>
      <button class="nf-star${fv.has(kind + ":" + x.id) ? " on" : ""}" data-star="${x.id}" title="Sevimli">${icon("star")}</button>
      <div class="nf-foot"><b>${esc(x.name)}</b><button class="nf-demo" data-demo="${x.id}">${icon("play")} Namuna</button></div></div>`;
  view.innerHTML = `<div class="page pro ${kind}">
    <div class="pro-head"><button class="back-sq" ${G ? "data-grpback" : 'data-go="home"'}>${icon("arrowL")}</button><span class="vbar"></span><h1>${F.title}</h1><span class="chip big">${icon(F.ic)} ${F.size}</span></div>
    <div class="nf-wrap"><div class="nf-grid ${kind}${G ? " grp" : ""}">${F.items.map(card).join("")}</div>
      ${F.feat ? `<div class="nf-feat"><button class="nf-feat-art" data-feat="1"><img src="${UI(F.feat.img)}" alt=""></button><b>${esc(F.feat.name)}</b><button class="btn gold" data-feat="1">${icon("plus")} Loyiha yaratish</button></div>` : ""}</div>
  </div>`;
  const open = id => {
    const x = F.items.find(i => i.id === id); if (!x) return;
    if (x.soon) return toast("Bu yo'nalish keyingi bosqichda qo'shiladi.");
    if (x.sub) { app.cleanup?.(); return formatPage(kind, x.id); }
    if (x.go[0] === "topics") navigate("topics", x.go[1]);
    else if (x.go[0] === "new") newProject(x.go[1]);
    else startTopic(x.go[1], x.go[2]);
  };
  view.onclick = async e => {
    const st = e.target.closest("[data-star]"), dm = e.target.closest("[data-demo]"), op = e.target.closest("[data-open]"), ft = e.target.closest("[data-feat]");
    if (e.target.closest("[data-grpback]")) { app.cleanup?.(); return formatPage(kind); }
    if (st) { const k = kind + ":" + st.dataset.star, s = favs(); s.has(k) ? s.delete(k) : s.add(k); st.classList.toggle("on", s.has(k)); try { app.settings = await turon.settings.set({ favFormats: [...s] }); } catch {} return; }
    if (dm) { const x = F.items.find(i => i.id === dm.dataset.demo); return demoBox(x.demo ? { ...x, id: x.demo } : x, kind, () => open(x.id)); }
    if (op) return open(op.dataset.open);
    if (ft && F.feat) return startTopic(F.feat.tpl, F.feat.topic);
  };
  app.cleanup = () => { view.onclick = null; };
}
async function newProject(kind) {
  try {
    const p = kind === "clip" ? newClipProject() : kind === "tiles" ? newTilesProject() : kind === "heads" ? newHeadsProject() : kind === "evo" ? newEvoProject() : kind === "howmany" ? newHowManyProject() : /^st-/.test(kind) && STY[kind.slice(3)] ? newStyleProject(kind.slice(3)) : kind === "vs" ? newVsProject() : null; if (!p) return;
    if (!["evo", "vs", "howmany", "heads"].includes(kind) && !/^st-/.test(kind)) p.settings.lang = app.settings.lastLang || "uz";
    await turon.projects.save(p); openProject(p.id, p);
  } catch (e) { toast(errorText(e), true); }
}
function demoBox(x, kind, go) {
  const m = $("#modal"), c = $("#modalCard"), tall = kind === "shorts";
  c.innerHTML = `<div class="demo-box${tall ? " tall" : ""}"><video src="app://turon/assets/ui/demo/demo-${kind}-${x.id}.mp4" poster="${UI(x.img)}" autoplay loop playsinline controls ${x.id === "tiles" ? "" : "muted"}></video>
    <div class="row"><b>${esc(x.name)}</b><span style="flex:1"></span><button class="btn ghost" id="dmX">${t("Yopish")}</button><button class="btn gold" id="dmGo">${icon("plus")} Loyiha yaratish</button></div></div>`;
  m.hidden = false;
  const close = () => { const v = c.querySelector("video"); if (v) { v.pause(); v.removeAttribute("src"); v.load(); } m.hidden = true; c.innerHTML = ""; };
  $("#dmX").onclick = close; m.onclick = e => { if (e.target === m) close(); };
  $("#dmGo").onclick = () => { close(); go(); };
}

/* YouTube markazi (Tahlil) */
const ytCtx = { get settings() { return app.settings; }, saveSettings: async patch => { app.settings = await turon.settings.set(patch); return app.settings; } };
function analytics(tab) { (tab === "upload" ? uploadPage : analyticsPage)(view, ytCtx); }
function tplCard(x) {
  return `<button class="tpl" data-tpl="${x.id}" style="background-image:url('${cover(x.cover)}')">
    ${x.ready ? "" : `<span class="soon">${t("Tez orada")}</span>`}
    <span class="tpl-meta"><b>${esc(x.name)}</b><small>${TOPICS[x.id].length} ${t("yo'nalish")}</small></span></button>`;
}
function bindTemplates() { $$("[data-tpl]").forEach(b => { b.onclick = () => navigate("topics", b.dataset.tpl); }); }

/* ---------------- Yaratish / yo'nalishlar ---------------- */
function create() {
  const mine = app.settings.myTemplates || [];
  view.innerHTML = `<div class="page"><div class="page-head"><div><h1>${t("Yaratish")}</h1><p>${t("Shablonni tanlang")}</p></div></div>
    <div class="create-actions"><button class="ca-btn" id="cTpl"><span class="ca-ic">${icon("plus")}</span><span><b>Shablon yaratish</b><small>O'z stilingiz, qoidalaringiz, qahramonlaringiz va muqovangiz bilan</small></span></button>
      <button class="ca-btn" id="cMontaj"><span class="ca-ic">${icon("film")}</span><span><b>Tayyor montaj</b><small>Tayyor rasmlar va ovozni qo'ying — dastur subtitr va o'tish effektlari bilan video qilib beradi</small></span></button>
      <button class="ca-btn" id="cReady"><span class="ca-ic">${icon("mic")}</span><span><b>Tayyor loyiha</b><small>Tayyor ovozni qo'ying — dastur tinglab, rasmlar rejasini va promptlarni tuzadi, rasmlarni ovozga moslab joylaydi</small></span></button></div>
    ${mine.length ? `<h2 class="sec">Mening shablonlarim</h2><div class="tpl-grid">${mine.map(c => `<div class="my-tpl"><button class="tpl" data-mytpl="${esc(c.id)}" style="background-image:url('${esc(c.cover || cover("template-stickman"))}')"><span class="tpl-meta"><b>${esc(c.name || "Nomsiz")}</b><small>${esc(c.about || "")}</small></span></button><button class="icon-btn sm tpl-edit" data-edtpl="${esc(c.id)}" title="Tahrirlash">${icon("gear")}</button></div>`).join("")}</div>` : ""}
    <h2 class="sec">Tayyor shablonlar</h2><div class="tpl-grid">${TEMPLATES.map(tplCard).join("")}</div></div>`;
  bindTemplates();
  $("#cTpl").onclick = () => navigate("tplEdit");
  $("#cMontaj").onclick = async () => { try { const p = newMontajProject(); p.settings.lang = app.settings.lastLang || "uz"; await turon.projects.save(p); openProject(p.id, p); } catch (e) { toast(errorText(e), true); } };
  $("#cReady").onclick = async () => { try { const p = newReadyProject(); p.settings.lang = app.settings.lastLang || "uz"; await turon.projects.save(p); openProject(p.id, p); } catch (e) { toast(errorText(e), true); } };
  view.querySelectorAll("[data-mytpl]").forEach(b => { b.onclick = async () => { const c = mine.find(x => x.id === b.dataset.mytpl); if (!c) return; const p = newCustomProject(c); p.settings.lang = app.settings.lastLang || "uz"; await turon.projects.save(p); openProject(p.id, p); }; });
  view.querySelectorAll("[data-edtpl]").forEach(b => { b.onclick = e => { e.stopPropagation(); navigate("tplEdit", b.dataset.edtpl); }; });
}
/* ---------------- O'z shablonimni yaratish (FlowCraft kabi) ---------------- */
function tplEdit(id) {
  const list = app.settings.myTemplates || [], old = list.find(x => x.id === id);
  const c = old ? JSON.parse(JSON.stringify(old)) : { id: "t" + Date.now().toString(36), name: "", about: "", cover: "", factual: true, minutes: 8, ratio: "16:9", style: "", rules: "", imgRules: "", thumbs: "", seo: "", heroes: [] };
  const render = () => {
    view.innerHTML = `<div class="page te-page"><div class="back-row"><button class="btn sm ghost" data-go="create">${icon("chevL")} ${t("Yaratish")}</button></div>
      <div class="page-head"><div><h1>${old ? "Shablonni tahrirlash" : "Yangi shablon"}</h1><p>Stil, qahramonlar, qoidalar va muqova — shu shablon bilan har safar bir xil uslubdagi video chiqadi</p></div>
        <div class="row">${old ? `<button class="btn danger" id="teDel">${icon("trash")} O'chirish</button>` : ""}<button class="btn gold" id="teSave">${icon("check")} Saqlash</button></div></div>
      <div class="te-grid">
        <section class="box stack"><div class="field"><label>Shablon nomi</label><input class="input" data-k="name" value="${esc(c.name)}" placeholder="Masalan: Qadimgi sivilizatsiyalar"></div>
          <div class="field"><label>Qisqa tavsif</label><input class="input" data-k="about" value="${esc(c.about)}" placeholder="Kanal yo'nalishi, ohang"></div>
          <div class="row"><div class="field grow"><label>Yo'nalish</label><div class="seg" id="teFact"><button data-v="1" class="${c.factual ? "on" : ""}">Faktlarga asoslangan</button><button data-v="0" class="${c.factual ? "" : "on"}">Badiiy</button></div></div>
            <div class="field"><label>Davomiylik (daqiqa)</label><input class="input" type="number" min="1" max="30" data-k="minutes" value="${c.minutes}" style="width:110px"></div>
            <div class="field"><label>Format</label><div class="seg" id="teRatio"><button data-v="16:9" class="${c.ratio === "16:9" ? "on" : ""}">16:9</button><button data-v="9:16" class="${c.ratio === "9:16" ? "on" : ""}">9:16</button></div></div></div></section>
        <section class="box stack"><label class="lbl-sm">Muqova</label><button class="te-cover" id="teCover" style="${c.cover ? `background-image:url('${esc(c.cover)}')` : ""}">${c.cover ? "" : icon("image") + " Muqova rasmini tanlash"}</button></section>
        <section class="box stack full"><div class="field"><label>Vizual stil (inglizcha yaxshiroq) — har bir kadr promptiga qo'shiladi</label><textarea class="input" rows="3" data-k="style" placeholder="Masalan: Simple 2D flat vector cartoon, thick black outlines, warm colors…">${esc(c.style)}</textarea></div>
          <div class="field"><label>Ssenariy va kadr qoidalari</label><textarea class="input" rows="4" data-k="rules" placeholder="Masalan: har sahna savol bilan boshlansin; yurishlar xaritada ko'rsatilsin">${esc(c.rules)}</textarea></div>
          <div class="field"><label>Rasm qoidalari</label><textarea class="input" rows="3" data-k="imgRules" placeholder="Rasmlar qanday chizilsin: kompozitsiya, kamera, ranglar…">${esc(c.imgRules)}</textarea></div>
          <div class="row"><div class="field grow"><label>Muqova (thumbnail) g'oyalari</label><textarea class="input" rows="2" data-k="thumbs">${esc(c.thumbs)}</textarea></div><div class="field grow"><label>SEO eslatmalari</label><textarea class="input" rows="2" data-k="seo">${esc(c.seo)}</textarea></div></div></section>
        <section class="box stack full"><div class="field"><label>Qahramonlar <span class="faint">— har kadrda bir xil ko'rinadi. Rasmini tanlasangiz, AI tashqi ko'rinishini o'zi yozadi.</span></label>
          <div>${c.heroes.map((h, i) => `<div class="hero-row"><button class="hero-pic" data-hpic="${i}">${h.image ? `<img src="${esc(h.image)}" alt="">` : icon("image") + "<span>Rasmdan</span>"}</button><input class="input" data-hn="${i}" value="${esc(h.name)}" placeholder="Ismi" style="width:170px"><textarea class="input grow" data-hl="${i}" rows="2" placeholder="Tashqi ko'rinishi (inglizcha)">${esc(h.look)}</textarea><button class="icon-btn sm" data-hd="${i}">${icon("trash")}</button></div>`).join("")}</div>
          <button class="btn sm" id="teHero">${icon("plus")} Qahramon qo'shish</button></div></section>
      </div></div>`;
    paintIcons(view);
  };
  render();
  view.oninput = e => { const tg = e.target; if (tg.dataset.k) c[tg.dataset.k] = tg.type === "number" ? +tg.value : tg.value; if (tg.dataset.hn) c.heroes[+tg.dataset.hn].name = tg.value; if (tg.dataset.hl) c.heroes[+tg.dataset.hl].look = tg.value; };
  view.onclick = async e => {
    const tg = e.target;
    const f = tg.closest("#teFact button"); if (f) { c.factual = f.dataset.v === "1"; render(); }
    const r = tg.closest("#teRatio button"); if (r) { c.ratio = r.dataset.v; render(); }
    if (tg.closest("#teHero")) { c.heroes.push({ name: "", look: "" }); render(); }
    const hd = tg.closest("[data-hd]"); if (hd) { c.heroes.splice(+hd.dataset.hd, 1); render(); }
    if (tg.closest("#teCover")) { try { const [m] = await turon.media.import("shablonlar", "image", false); if (m) { c.cover = m.url; render(); } } catch (er) { toast(errorText(er), true); } }
    const hp = tg.closest("[data-hpic]");
    if (hp) { const i = +hp.dataset.hpic; try { const [m] = await turon.media.import("shablonlar", "image", false); if (!m) return; c.heroes[i].image = m.url; render(); const ta = view.querySelector(`[data-hl="${i}"]`); if (ta) { ta.value = "Rasm tasvirlanmoqda…"; ta.disabled = true; }
        c.heroes[i].look = await turon.ai.describe({ model: models(app.settings).text, url: m.url, style: c.style }); if (!c.heroes[i].name) c.heroes[i].name = "Qahramon " + (i + 1); render(); toast("Qahramon tasvirlandi"); } catch (er) { render(); toast(errorText(er), true); } }
    if (tg.closest("#teSave")) {
      if (!c.name.trim()) return toast("Shablon nomini yozing", true);
      const next = [...list.filter(x => x.id !== c.id), c];
      app.settings = await turon.settings.set({ myTemplates: next }); toast("Shablon saqlandi"); navigate("create");
    }
    if (tg.closest("#teDel") && await confirmBox("Shablonni o'chirish", "Shablon o'chiriladi. Undan yaratilgan loyihalar qoladi.", t("O'chirish"), true)) {
      app.settings = await turon.settings.set({ myTemplates: list.filter(x => x.id !== c.id) }); navigate("create");
    }
  };
  app.cleanup = () => { view.oninput = null; view.onclick = null; };
}
function topics(tplId = "quiz") {
  const stories = tplId === "stories";
  const tpl = stories ? { id: "stories", name: "Hikoyalar", ready: true } : tplId === "comparison" ? { id: "comparison", name: "Comparison", ready: true } : TEMPLATES.find(x => x.id === tplId) || TEMPLATES[0];
  const list = stories ? ["uzbek", "anim"].flatMap(k => TOPICS[k].map(x => ({ ...x, tpl: k }))) : TOPICS[tpl.id].map(x => ({ ...x, tpl: tpl.id }));
  const fk = app.fmt ? app.fmtKind : null;
  view.innerHTML = `<div class="page pro${fk ? " " + fk : ""}">
    <div class="pro-head"><button class="back-sq" ${fk ? `data-go="format" data-arg="${fk}"` : 'data-go="create"'}>${icon("arrowL")}</button><span class="vbar"></span><h1>${esc(tpl.name)}</h1>${app.fmt ? `<span class="chip big">${icon(app.fmt === "9:16" ? "phone" : "monitor")} ${app.fmt}</span>` : ""}</div>
    <div class="topic-grid">${list.map(x => `<button class="tpl" data-topic="${x.id}" data-ttpl="${x.tpl}" style="background-image:url('${cover(x.cover)}')">
      ${tpl.ready && !x.soon ? "" : `<span class="soon">${t("Tez orada")}</span>`}<span class="tpl-meta"><b>${esc(x.name)}</b></span></button>`).join("")}</div></div>`;
  $$("[data-topic]").forEach(b => { b.onclick = () => startTopic(b.dataset.ttpl, b.dataset.topic); });
}
async function startTopic(tplId, topicId) {
  if (topicOf(tplId, topicId)?.soon) { toast("Bu yo'nalish keyingi bosqichda qo'shiladi."); return; }
  try {
    const p = tplId === "quiz" ? newQuizProject(topicId) : tplId === "monster" ? newMonsterProject() : tplId === "sizeshorts" ? newSizeShortsProject() : tplId === "comparison" ? newComparisonProject(topicId) : await newStoryProject(tplId, topicId);
    p.settings.lang = app.settings.lastLang || "uz";
    if (app.fmt && p.settings && tplId !== "sizeshorts") p.settings.ratio = app.fmt;
    await turon.projects.save(p);
    openProject(p.id, p);
  } catch (e) { toast(errorText(e), true); }
}

/* ---------------- Loyihalarim ---------------- */
async function renderProjectCards(box, limit) {
  let list = [];
  try { list = await turon.projects.list(); } catch (e) { toast(errorText(e), true); }
  if (limit) list = list.slice(0, limit);
  if (!list.length) {
    box.outerHTML = `<div class="empty-state box"><h3>${t("Hali loyiha yo'q")}</h3><p>${t("Shablonni tanlab birinchi videongizni yarating.")}</p><button class="btn gold" data-go="create">${icon("plus")} ${t("Yaratish")}</button></div>`;
    return;
  }
  const STEP = { edit: "Tahrir", audio: "Audio", setup: t("Sozlash"), questions: t("Savollar"), voice: t("Ovoz"), studio: t("Studio"), topic: "Mavzu", script: "Ssenariy", frames: "Kadrlar", montage: "Montaj", seo: "SEO", list: "Ro'yxat", images: "Rasmlar", render: "Ko'rish" };
  const sel = box._sel;
  box.innerHTML = list.map(p => {
    const x = topicOf(p.template, p.topic);
    return `<div class="proj${sel ? " selecting" : ""}${sel?.has(p.id) ? " picked" : ""}" data-pid="${p.id}">${sel ? `<span class="proj-check">${sel.has(p.id) ? icon("check") : ""}</span>` : ""}<button class="proj-cover" data-open="${p.id}" style="background-image:url('${p.cover || cover(x?.cover || "template-quiz")}')"></button>
      <div class="proj-body"><div><b>${esc(p.name)}</b><small>${esc(x?.name || (p.template === "ready" ? "Tayyor loyiha" : p.template === "custom" ? "Mening shablonim" : p.template === "montaj" ? "Tayyor montaj" : p.template === "clip" ? "Shorts qirqish" : p.template === "tiles" ? "Tiles Hop" : p.template === "vs" ? "Tiles Hop VS" : p.template === "heads" ? "Noto'g'ri boshlar" : p.topic === "evo" ? "Evolyutsiya" : p.topic === "howmany" ? "How Many" : /^st-/.test(p.topic || "") && STY[p.topic.slice(3)] ? STY[p.topic.slice(3)].label : p.template === "comparison" ? "Comparison" : ""))} · ${STEP[p.step] || ""} · ${ago(p.updated)}</small></div>
      <button class="icon-btn sm" data-del="${p.id}" title="${t("O'chirish")}">${icon("trash")}</button></div></div>`;
  }).join("");
  box.onclick = async e => {
    const o = e.target.closest("[data-open]"), d = e.target.closest("[data-del]");
    if (box._sel) { const c = e.target.closest("[data-pid]"); if (c) { const id = c.dataset.pid; box._sel.has(id) ? box._sel.delete(id) : box._sel.add(id); box._onSel?.(); } return; }
    if (o) openProject(o.dataset.open);
    if (d && await confirmBox("Loyihani o'chirish", "Loyiha va uning barcha fayllari o'chiriladi. Buni qaytarib bo'lmaydi.", t("O'chirish"), true)) {
      try { await turon.projects.remove(d.dataset.del); } catch (er) { toast(errorText(er), true); } navigate(app.route);
    }
  };
}
function projects() {
  view.innerHTML = `<div class="page"><div class="page-head"><div><h1>${t("Loyihalarim")}</h1><p id="pSub">${t("Avtomatik saqlanadi")}</p></div>
    <div class="row" id="pActs"></div></div><div class="proj-grid" id="plist"></div></div>`;
  const box = $("#plist");
  const acts = () => {
    const sel = box._sel;
    $("#pActs").innerHTML = sel ? `<button class="btn ghost" id="pAll">Hammasini tanlash</button><button class="btn ghost" id="pCancel">Bekor qilish</button><button class="btn danger" id="pDel" ${sel.size ? "" : "disabled"}>${icon("trash")} O'chirish (${sel.size})</button>`
      : `<button class="btn ghost" id="pPick">${icon("check")} Tanlash</button><button class="btn gold" data-go="create">${icon("plus")} ${t("Yangi loyiha")}</button>`;
    $("#pSub").textContent = sel ? `${sel.size} ta loyiha tanlandi` : t("Avtomatik saqlanadi");
  };
  box._onSel = () => { renderProjectCards(box); acts(); };
  $("#pActs").onclick = async e => {
    if (e.target.closest("#pPick")) { box._sel = new Set(); box._onSel(); }
    if (e.target.closest("#pCancel")) { box._sel = null; box._onSel(); }
    if (e.target.closest("#pAll")) { box.querySelectorAll("[data-pid]").forEach(c => box._sel.add(c.dataset.pid)); box._onSel(); }
    if (e.target.closest("#pDel") && box._sel?.size) {
      const n = box._sel.size;
      if (!await confirmBox("Loyihalarni o'chirish", `${n} ta loyiha va ularning barcha fayllari o'chiriladi. Buni qaytarib bo'lmaydi.`, `O'chirish (${n})`, true)) return;
      for (const id of box._sel) { try { await turon.projects.remove(id); } catch (er) { toast(errorText(er), true); } }
      box._sel = null; box._onSel(); toast(n + " ta loyiha o'chirildi");
    }
  };
  acts(); renderProjectCards(box);
}
async function openProject(id, preloaded) {
  try {
    const p = preloaded || await turon.projects.load(id);
    document.body.classList.add("studio-mode");
    app.cleanup = (p.kind === "story" ? openStory : p.kind === "monster" ? openMonster : p.kind === "montaj" ? openMontaj : p.kind === "clip" ? openClip : p.kind === "tiles" ? openTiles : p.kind === "heads" ? openHeads : p.kind === "evo" ? openEvo : p.kind === "vs" ? openVs : openQuiz)(view, p, { settings: () => app.settings, saveSettings: async patch => { app.settings = await turon.settings.set(patch); }, exit: () => navigate("home") });
  } catch (e) { toast(errorText(e), true); navigate("projects"); }
}

/* ---------------- Darsliklar ---------------- */
function tutorials() { lessonsPage(view, ytCtx); }

function renderFollow() {
  const s = app.settings.social || {};
  $$("#followPop [data-social]").forEach(a => a.classList.toggle("empty", !s[a.dataset.social]));
}

/* ---------------- Sozlamalar ---------------- */
function settings(tab = "keys") {
  const TABS = [["keys", t("API kalitlar")], ["models", t("AI modellari")], ["lang", t("Interfeys tili")], ["look", t("Dizayn")], ["about", t("Yangilanish")]];
  view.innerHTML = `<div class="page"><div class="page-head"><h1>${t("Sozlamalar")}</h1></div>
    <div class="set-grid"><nav class="set-tabs">${TABS.map(([id, l]) => `<button data-st="${id}" class="${id === tab ? "on" : ""}">${l}</button>`).join("")}</nav>
    <section class="box" id="setBody"></section></div></div>`;
  $$("[data-st]").forEach(b => { b.onclick = () => settings(b.dataset.st); });
  const body = $("#setBody");
  if (tab === "keys") renderKeys(body);
  if (tab === "models") renderModels(body);
  if (tab === "lang") {
    const cur = app.settings.uiLang || "uz";
    body.innerHTML = `<h3 style="margin-top:0">${t("Interfeys tili")}</h3><div class="flag-grid">${UI_LANGS.map(([c, l, f]) =>
      `<button class="flag-card${c === cur ? " on" : ""}" data-ul="${c}"><img src="app://turon/assets/flags/${f}.png" alt=""><span>${l}</span></button>`).join("")}</div>
      <p class="faint">Asosiy tugmalar va bo'limlar tarjima qilingan; qolgan matnlar bosqichma-bosqich tarjima qilinadi.</p>`;
    body.onclick = async e => { const b = e.target.closest("[data-ul]"); if (!b) return; app.settings = await turon.settings.set({ uiLang: b.dataset.ul }); setUiLang(b.dataset.ul); settings("lang"); };
  }
  if (tab === "social") {
    const s = app.settings.social || {};
    body.innerHTML = `<div class="stack"><h3 style="margin:0">${t("Bizni kuzating")}</h3>
      <p class="muted" style="margin:0">Chap paneldagi "Bizni kuzating" tugmasiga kursor olib borilganda shu havolalar chiqadi.</p>
      ${[["telegram", "Telegram", "https://t.me/..."], ["instagram", "Instagram", "https://instagram.com/..."], ["youtube", "YouTube", "https://youtube.com/@..."]].map(([k, l, ph]) =>
        `<div class="field"><label>${icon(k)} ${l}</label><input class="input" data-soc="${k}" value="${esc(s[k] || "")}" placeholder="${ph}"></div>`).join("")}
      <div class="row"><button class="btn gold" id="socSave">${t("Saqlash")}</button></div><div class="err-msg" id="socErr"></div></div>`;
    $("#socSave").onclick = async () => {
      const next = {}; let bad = "";
      $$("[data-soc]").forEach(i => { const v = i.value.trim(); if (v && !/^https?:\/\//i.test(v)) bad = "Havola https:// bilan boshlanishi kerak."; next[i.dataset.soc] = v; });
      if (bad) { $("#socErr").textContent = bad; return; }
      app.settings = await turon.settings.set({ social: next }); renderFollow(); toast(t("Saqlandi"));
    };
  }
  if (tab === "look") {
    body.innerHTML = `<div class="stack"><h3 style="margin:0">${t("Dizayn")}</h3><div class="field"><label>${t("Rejim")}</label>
      <div class="seg" id="modeSeg"><button data-v="dark" class="${document.body.dataset.mode === "dark" ? "on" : ""}">${t("Tungi")}</button><button data-v="light" class="${document.body.dataset.mode === "light" ? "on" : ""}">${t("Kunduzgi")}</button></div></div></div>`;
    $("#modeSeg").onclick = async e => {
      const b = e.target.closest("button"); if (!b) return;
      document.body.dataset.mode = b.dataset.v; app.settings = await turon.settings.set({ mode: b.dataset.v }); settings("look");
    };
  }
  if (tab === "about") turon.version().then(v => {
    body.innerHTML = `<h3 style="margin-top:0">Videora Pro</h3><p class="muted">Versiya ${esc(v)} · YouTube uchun video tayyorlash</p>
      <div class="row"><button class="btn gold" id="updBtn">${icon("refresh")} Yangilanishni tekshirish</button><span class="muted" id="updMsg"></span></div>`;
    $("#updBtn").onclick = async () => { $("#updMsg").textContent = "Tekshirilmoqda…"; try { $("#updMsg").textContent = await turon.update(); } catch (e) { $("#updMsg").textContent = errorText(e); } };
  });
}
function renderModels(body) {
  const m = models(app.settings);
  const sel = (id, val, opts) => `<select class="input" id="${id}">${opts.map(([v, l]) => `<option value="${v}" ${v === val ? "selected" : ""}>${l}</option>`).join("")}</select>`;
  body.innerHTML = `<div class="stack"><h3 style="margin:0">${t("AI modellari")}</h3>
    <p class="muted" style="margin:0">Qaysi xizmat nima ish qilishini tanlang. Yangi model chiqsa, nomini almashtirasiz.</p>
    <div class="field"><label>Savollar va matnlarni kim yozadi</label>${sel("mTP", m.textProvider, [["gemini", "Google Gemini"], ["openai", "OpenAI (ChatGPT)"], ["anthropic", "Anthropic Claude"]])}</div>
    <div class="row"><div class="field grow"><label>Gemini matn modeli</label><input class="input" id="mText" value="${esc(m.text)}"></div>
      <div class="field grow"><label>OpenAI matn modeli</label><input class="input" id="mOText" value="${esc(m.openaiText)}"></div>
      <div class="field grow"><label>Claude matn modeli</label><input class="input" id="mCText" value="${esc(m.claudeText)}"></div></div>
    <div class="field"><label>Ovoz (TTS) modeli — Gemini</label><input class="input" id="mTts" value="${esc(m.tts)}"></div>
    <div class="field"><label>Video modeli — Google Veo (Animatsiya: rasmni jonlantirish)</label><input class="input" id="mVid" value="${esc(m.video || DEFAULT_MODELS.video)}"></div>
    <div class="field"><label>Rasmlarni kim chizadi</label>${sel("mIP", m.imageProvider, [["gemini", "Google Gemini"], ["openai", "OpenAI"]])}</div>
    <div class="row"><div class="field grow"><label>Gemini rasm modeli</label><input class="input" id="mImg" value="${esc(m.image)}"></div>
      <div class="field grow"><label>OpenAI rasm modeli</label><input class="input" id="mOImg" value="${esc(m.openaiImage)}"></div></div>
    <div class="row"><button class="btn gold" id="mSave">${t("Saqlash")}</button><button class="btn ghost" id="mReset">Standartga qaytarish</button></div></div>`;
  $("#mSave").onclick = async () => {
    const v = id => $(id).value.trim();
    app.settings = await turon.settings.set({ models: { textProvider: v("#mTP"), text: v("#mText") || DEFAULT_MODELS.text, openaiText: v("#mOText") || DEFAULT_MODELS.openaiText,
      claudeText: v("#mCText") || DEFAULT_MODELS.claudeText, tts: v("#mTts") || DEFAULT_MODELS.tts, video: v("#mVid") || DEFAULT_MODELS.video, imageProvider: v("#mIP"), image: v("#mImg") || DEFAULT_MODELS.image, openaiImage: v("#mOImg") || DEFAULT_MODELS.openaiImage } });
    toast(t("Saqlandi"));
  };
  $("#mReset").onclick = async () => { app.settings = await turon.settings.set({ models: { ...DEFAULT_MODELS } }); renderModels(body); };
}
async function renderKeys(body) {
  const all = await turon.keys.list();
  const ST = { ok: `<span class="pill ok">${t("Ishlaydi")}</span>`, bad: `<span class="pill bad">${t("Yaroqsiz")}</span>`, offline: '<span class="pill">Internet yo\'q</span>', unknown: `<span class="pill">${t("Tekshirilmagan")}</span>` };
  body.innerHTML = `<div class="stack"><div><h3 style="margin:0 0 4px">${t("API kalitlar")}</h3>
    <p class="muted" style="margin:0">Har bir xizmatga bir nechta kalit qo'shish mumkin: biri tugasa, keyingisi ishlatiladi. Kalitlar kompyuteringizda Windows himoyasi bilan shifrlangan holda saqlanadi.</p></div>
    ${PROVIDERS.map(([id, name, use, link]) => {
      const list = all.filter(k => k.provider === id);
      return `<div class="prov"><div class="prov-head"><div><b>${name}</b><small>${use}</small></div><button class="btn sm ghost" data-link="${link}">${icon("ext")} ${t("Bepul kalit olish")}</button></div>
        ${list.map(k => `<div class="key-row">${icon("key")}<code>${esc(k.label)}</code>${ST[k.status] || ""}
          <button class="btn sm ghost" data-test="${k.id}">${t("Tekshirish")}</button><button class="icon-btn sm" data-rm="${k.id}" title="${t("O'chirish")}">${icon("trash")}</button></div>`).join("")}
        <div class="row"><input class="input grow" data-new="${id}" placeholder="${name} kaliti…" autocomplete="off" type="password"><button class="btn" data-add="${id}">${icon("plus")} ${t("Qo'shish")}</button></div>
        <div class="err-msg" data-err="${id}"></div></div>`;
    }).join("")}</div>`;
  body.onclick = async e => {
    const l = e.target.closest("[data-link]"); if (l) { turon.shell.open(l.dataset.link); return; }
    const a = e.target.closest("[data-add]");
    if (a) {
      const id = a.dataset.add, inp = body.querySelector(`[data-new="${id}"]`), err = body.querySelector(`[data-err="${id}"]`);
      err.textContent = "";
      try { const k = await turon.keys.add(id, inp.value.trim()); await turon.keys.test(k.id); renderKeys(body); toast("Kalit qo'shildi"); }
      catch (er) { err.textContent = errorText(er); }
      return;
    }
    const tb = e.target.closest("[data-test]"), r = e.target.closest("[data-rm]");
    if (tb) { tb.innerHTML = '<span class="spin"></span>'; await turon.keys.test(tb.dataset.test); renderKeys(body); }
    if (r && await confirmBox("Kalitni o'chirish", "Bu kalit dasturdan o'chiriladi.", t("O'chirish"), true)) { await turon.keys.remove(r.dataset.rm); renderKeys(body); }
  };
}

boot().catch(e => { view.innerHTML = `<div class="page"><h1>Xato</h1><p>${esc(errorText(e))}</p></div>`; });

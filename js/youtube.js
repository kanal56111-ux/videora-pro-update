// Videora PRO — YouTube markazi: Kanal tahlili, Video joylash, Darsliklar.
// Ma'lumot YouTube Data API orqali (faqat o'qish). Kalit: Sozlamalar → API kalitlar → YouTube Data API.
import { $, $$, esc, icon, toast, errorText, copyText } from "./ui.js";
import { textModel, cover, topicOf } from "./data.js";

const UI = n => `/videora-pro-update/assets/ui/${n}.jpg`;
const LESSONS_CHANNEL = "@oson_youtube";
const N = n => { n = +n || 0; return n.toLocaleString("ru-RU").replace(/,/g, " "); };
const K = n => { n = +n || 0; return n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + " mln" : n >= 1e4 ? Math.round(n / 1e3) + " ming" : N(n); };
const dur = iso => { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || "") || []; const s = (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0); return s; };
const hms = s => (s >= 3600 ? Math.floor(s / 3600) + ":" + String(Math.floor(s / 60) % 60).padStart(2, "0") : Math.floor(s / 60)) + ":" + String(s % 60).padStart(2, "0");
const day = d => { const x = new Date(d); return String(x.getDate()).padStart(2, "0") + "." + String(x.getMonth() + 1).padStart(2, "0") + "." + x.getFullYear(); };
const thumb = s => s?.thumbnails?.medium?.url || s?.thumbnails?.default?.url || "";
const open = url => turon.shell.open(url);

export const ytHead = tab => `<div class="pro-head"><span class="pro-badge red">${icon("play")}</span><h1>YouTube markazi</h1></div>
  <div class="yt-row big">
    <button class="yt-card c1${tab === "an" ? " on" : ""}" data-go="analytics"><img src="${UI("yt-analytics")}" alt=""><b>Kanal tahlili</b>${icon("chevR")}</button>
    <button class="yt-card c2${tab === "upload" ? " on" : ""}" data-go="analytics" data-arg="upload"><img src="${UI("yt-upload")}" alt=""><b>Video joylash</b>${icon("chevR")}</button>
    <button class="yt-card c3${tab === "lessons" ? " on" : ""}" data-go="tutorials"><img src="${UI("yt-lessons")}" alt=""><b>Darsliklar</b>${icon("chevR")}</button>
  </div>`;

/* ---------------- YouTube API yordamchilari ---------------- */
async function hasKey() { try { return (await turon.keys.list()).some(k => k.provider === "youtube"); } catch { return false; } }
const noKeyBox = () => `<div class="yt-nokey box"><h3>${icon("key")} YouTube Data API kaliti kerak</h3>
  <ol><li>«Kalit olish» tugmasini bosing — Google Cloud ochiladi</li><li>«YouTube Data API v3» ni yoqing (Enable)</li><li>«Credentials → Create credentials → API key» — kalitni nusxalang</li><li>Sozlamalar → API kalitlar → «YouTube Data API» ga qo'ying</li></ol>
  <div class="row"><button class="btn" data-ytlink="https://console.cloud.google.com/apis/library/youtube.googleapis.com">${icon("ext")} Kalit olish</button><button class="btn gold" data-go="settings" data-arg="keys">${icon("key")} Kalitni qo'yish</button></div></div>`;

// Kanal havolasi / @nom / UC... → kanal ma'lumoti
export async function findChannel(input) {
  let s = String(input || "").trim();
  if (!s) throw new Error("Kanal nomini yoki havolasini yozing.");
  s = s.replace(/^https?:\/\/(www\.|m\.)?youtube\.com\//i, "").replace(/[?#].*$/, "").replace(/\/+$/, "");
  const part = "snippet,statistics,contentDetails,brandingSettings";
  let r;
  const id = /^(?:channel\/)?(UC[\w-]{22})/.exec(s)?.[1];
  if (id) r = await turon.yt.get("channels", { part, id });
  else {
    const h = /^@?([\w.\-·]+)/.exec(s.replace(/^(c|user)\//, ""))?.[1];
    if (!h) throw new Error("Kanal topilmadi. @nom yoki havolani tekshiring.");
    r = await turon.yt.get("channels", { part, forHandle: "@" + h });
    if (!r.items?.length) r = await turon.yt.get("channels", { part, forUsername: h });
  }
  const c = r.items?.[0];
  if (!c) throw new Error("Kanal topilmadi. @nom yoki havolani tekshiring.");
  return c;
}
// Kanalning oxirgi videolari (statistikasi bilan)
export async function channelVideos(ch, max = 50) {
  const up = ch.contentDetails?.relatedPlaylists?.uploads; if (!up) return [];
  const pl = await turon.yt.get("playlistItems", { part: "contentDetails", playlistId: up, maxResults: Math.min(50, max) });
  const ids = (pl.items || []).map(i => i.contentDetails.videoId).filter(Boolean);
  if (!ids.length) return [];
  const v = await turon.yt.get("videos", { part: "snippet,statistics,contentDetails", id: ids.join(",") });
  return (v.items || []).map(x => ({ id: x.id, title: x.snippet.title, date: x.snippet.publishedAt, thumb: thumb(x.snippet), tags: x.snippet.tags || [],
    views: +x.statistics.viewCount || 0, likes: +x.statistics.likeCount || 0, comments: +x.statistics.commentCount || 0, sec: dur(x.contentDetails.duration) }))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

/* ================= Kanal tahlili ================= */
export function analyticsPage(view, app) {
  const S = () => app.settings;
  let state = { tab: "sum", ch: null, vids: [], rivals: [], trend: null, ai: null, err: "" };
  view.innerHTML = `<div class="page pro">${ytHead("an")}<div id="ytBody"><div class="box center"><span class="spin"></span></div></div></div>`;
  const body = $("#ytBody");
  const draw = () => {
    const c = state.ch;
    if (state.nokey) { body.innerHTML = noKeyBox(); return; }
    body.innerHTML = `<div class="yt-search box"><input class="input grow" id="ytCh" placeholder="@kanal_nomi yoki kanal havolasi" value="${esc(S().ytChannel || "")}"><button class="btn gold" id="ytGo">${icon("search")} Tahlil qilish</button></div>
      ${state.err ? `<div class="err-msg box">${esc(state.err)}</div>` : ""}
      ${c ? `<div class="yt-chan box"><img src="${esc(thumb(c.snippet))}" alt=""><div><b>${esc(c.snippet.title)}</b><span>${esc(c.snippet.customUrl || "")}</span></div>
          <button class="btn sm ghost" data-ytlink="https://www.youtube.com/channel/${c.id}">${icon("ext")} YouTube'da ochish</button></div>
        <div class="seg yt-tabs">${[["sum", "Umumiy"], ["top", "Eng zo'r videolar"], ["riv", "Raqobatchilar"], ["trend", "Trendlar"], ["ai", "AI tavsiyalari"]].map(([k, l]) => `<button data-tab="${k}" class="${state.tab === k ? "on" : ""}">${l}</button>`).join("")}</div>
        <div id="ytTab"></div>` : ""}`;
    if (c) drawTab();
  };
  const stat = (ic, label, val, sub = "") => `<div class="yt-stat">${icon(ic)}<div><small>${label}</small><b>${val}</b>${sub ? `<em>${sub}</em>` : ""}</div></div>`;
  const vidRow = (v, i) => `<button class="yt-vid" data-ytlink="https://www.youtube.com/watch?v=${v.id}"><span class="n">${i + 1}</span><img src="${esc(v.thumb)}" alt=""><span class="t"><b>${esc(v.title)}</b><small>${day(v.date)} · ${hms(v.sec)}</small></span><span class="v">${K(v.views)}<small>ko'rish</small></span></button>`;
  const drawTab = () => {
    const box = $("#ytTab"), c = state.ch, st = c.statistics, V = state.vids;
    if (state.tab === "sum") {
      const last = V.slice(0, 20).reverse(), mx = Math.max(1, ...last.map(v => v.views));
      const avg = V.length ? Math.round(V.reduce((a, v) => a + v.views, 0) / V.length) : 0;
      const days = V.length > 1 ? (new Date(V[0].date) - new Date(V[V.length - 1].date)) / 864e5 / (V.length - 1) : 0;
      const shorts = V.filter(v => v.sec && v.sec <= 60).length;
      const eng = V.length ? (V.reduce((a, v) => a + v.likes + v.comments, 0) / Math.max(1, V.reduce((a, v) => a + v.views, 0)) * 100) : 0;
      box.innerHTML = `<div class="yt-stats">${stat("user", "Obunachilar", c.statistics.hiddenSubscriberCount ? "Yashirilgan" : N(st.subscriberCount))}${stat("eye", "Jami ko'rishlar", N(st.viewCount))}${stat("film", "Videolar", N(st.videoCount))}${stat("chart", "O'rtacha ko'rish", N(avg), `oxirgi ${V.length} ta video`)}
          ${stat("clock", "Joylash tezligi", days ? (days < 1 ? "kuniga " + Math.round(1 / days) + " ta" : Math.round(days) + " kunda 1 ta") : "—")}${stat("phone", "Shorts ulushi", V.length ? Math.round(shorts / V.length * 100) + "%" : "—")}${stat("sparkle", "Faollik (like+izoh)", eng.toFixed(2) + "%")}${stat("timer", "Kanal ochilgan", day(c.snippet.publishedAt))}</div>
        <div class="box"><h3 class="yt-h">Oxirgi ${last.length} ta video ko'rishlari</h3>
          ${last.length ? `<div class="yt-bars">${last.map(v => `<button class="yt-bar" data-ytlink="https://www.youtube.com/watch?v=${v.id}" title="${esc(v.title)} — ${N(v.views)}"><i style="height:${Math.max(2, v.views / mx * 100)}%"></i><small>${K(v.views)}</small></button>`).join("")}</div>` : '<p class="muted">Video yo\'q</p>'}</div>`;
    } else if (state.tab === "top") {
      const top = [...V].sort((a, b) => b.views - a.views).slice(0, 10);
      box.innerHTML = `<div class="box"><h3 class="yt-h">Oxirgi ${V.length} ta videodan eng ko'p ko'rilganlari</h3><div class="yt-list">${top.map(vidRow).join("") || '<p class="muted">Video yo\'q</p>'}</div></div>`;
    } else if (state.tab === "riv") {
      const all = [{ ch: c, vids: V }, ...state.rivals];
      const avgOf = x => x.vids.length ? Math.round(x.vids.reduce((a, v) => a + v.views, 0) / x.vids.length) : 0;
      box.innerHTML = `<div class="box stack"><div class="row"><input class="input grow" id="ytRiv" placeholder="Raqobatchi kanal: @nom yoki havola"><button class="btn gold" id="ytRivAdd">${icon("plus")} Qo'shish</button></div>
        <div class="err-msg" id="ytRivErr"></div>
        <div class="yt-table"><div class="yt-tr h"><span>Kanal</span><span>Obunachi</span><span>Jami ko'rish</span><span>Video</span><span>O'rtacha ko'rish</span><span></span></div>
        ${all.map((x, i) => `<div class="yt-tr${i ? "" : " me"}"><span class="nm"><img src="${esc(thumb(x.ch.snippet))}" alt="">${esc(x.ch.snippet.title)}</span><span>${K(x.ch.statistics.subscriberCount)}</span><span>${K(x.ch.statistics.viewCount)}</span><span>${N(x.ch.statistics.videoCount)}</span><span>${K(avgOf(x))}</span>
          <span>${i ? `<button class="icon-btn sm" data-rmriv="${i - 1}" title="O'chirish">${icon("trash")}</button>` : ""}</span></div>`).join("")}</div></div>`;
      $("#ytRivAdd").onclick = async () => {
        const b = $("#ytRivAdd"), err = $("#ytRivErr"); err.textContent = ""; b.disabled = true; b.innerHTML = '<span class="spin"></span>';
        try {
          if (state.rivals.length >= 5) throw new Error("Ko'pi bilan 5 ta raqobatchi.");
          const ch = await findChannel($("#ytRiv").value);
          if (ch.id === c.id || state.rivals.some(r => r.ch.id === ch.id)) throw new Error("Bu kanal ro'yxatda bor.");
          state.rivals.push({ ch, vids: await channelVideos(ch, 20) });
          app.saveSettings({ ytRivals: state.rivals.map(r => r.ch.id) }); drawTab();
        } catch (e) { err.textContent = errorText(e); b.disabled = false; b.innerHTML = `${icon("plus")} Qo'shish`; }
      };
      box.querySelectorAll("[data-rmriv]").forEach(b => { b.onclick = () => { state.rivals.splice(+b.dataset.rmriv, 1); app.saveSettings({ ytRivals: state.rivals.map(r => r.ch.id) }); drawTab(); }; });
    } else if (state.tab === "trend") {
      const tr = state.trend;
      box.innerHTML = `<div class="box stack"><div class="row"><input class="input grow" id="ytQ" placeholder="Mavzu: masalan, bayroq quiz" value="${esc(tr?.q || S().ytTrendQ || "")}">
          <div class="seg" id="ytDays">${[[7, "7 kun"], [30, "30 kun"], [90, "90 kun"]].map(([d, l]) => `<button data-d="${d}" class="${(tr?.days || 7) === d ? "on" : ""}">${l}</button>`).join("")}</div>
          <button class="btn gold" id="ytQGo">${icon("search")} Qidirish</button></div><div class="err-msg" id="ytQErr"></div>
        <div class="yt-list" id="ytTr">${tr?.list ? tr.list.map(vidRow).join("") || '<p class="muted">Hech narsa topilmadi</p>' : ""}</div></div>`;
      let days = tr?.days || 7;
      $("#ytDays").onclick = e => { const b = e.target.closest("[data-d]"); if (!b) return; days = +b.dataset.d; $$("#ytDays button").forEach(x => x.classList.toggle("on", x === b)); };
      $("#ytQGo").onclick = async () => {
        const q = $("#ytQ").value.trim(), b = $("#ytQGo"); $("#ytQErr").textContent = "";
        if (!q) { $("#ytQErr").textContent = "Mavzuni yozing."; return; }
        b.disabled = true; b.innerHTML = '<span class="spin"></span>';
        try {
          const s = await turon.yt.get("search", { part: "snippet", type: "video", q, order: "viewCount", maxResults: 15, publishedAfter: new Date(Date.now() - days * 864e5).toISOString() });
          const ids = (s.items || []).map(i => i.id.videoId).filter(Boolean);
          const v = ids.length ? await turon.yt.get("videos", { part: "snippet,statistics,contentDetails", id: ids.join(",") }) : { items: [] };
          const list = (v.items || []).map(x => ({ id: x.id, title: x.snippet.title + " — " + x.snippet.channelTitle, date: x.snippet.publishedAt, thumb: thumb(x.snippet), views: +x.statistics.viewCount || 0, sec: dur(x.contentDetails.duration) })).sort((a, b) => b.views - a.views);
          state.trend = { q, days, list }; app.saveSettings({ ytTrendQ: q }); drawTab();
        } catch (e) { $("#ytQErr").textContent = errorText(e); b.disabled = false; b.innerHTML = `${icon("search")} Qidirish`; }
      };
    } else if (state.tab === "ai") {
      box.innerHTML = `<div class="box stack"><div class="row"><button class="btn gold" id="ytAi">${icon("sparkle")} ${state.ai ? "Qayta tahlil qilish" : "AI bilan tahlil qilish"}</button></div><div class="err-msg" id="ytAiErr"></div>
        ${state.ai ? `<div class="yt-ai">${state.ai.map(x => `<div class="yt-tip"><b>${esc(x.title)}</b><p>${esc(x.text)}</p></div>`).join("")}</div>` : ""}</div>`;
      $("#ytAi").onclick = async () => {
        const b = $("#ytAi"); $("#ytAiErr").textContent = ""; b.disabled = true; b.innerHTML = '<span class="spin"></span> Tahlil qilinmoqda…';
        try {
          const top = [...V].sort((a, b) => b.views - a.views);
          const prompt = `Sen YouTube kanallari bo'yicha tajribali maslahatchisan. Quyidagi haqiqiy ma'lumot asosida kanal egasiga O'ZBEK tilida (lotin) aniq, amaliy 6 ta tavsiya ber. Umumiy gaplar yozma — raqamlarga va video nomlariga tayan.
Kanal: ${c.snippet.title}. Obunachi: ${st.subscriberCount}, jami ko'rish: ${st.viewCount}, video: ${st.videoCount}.
Oxirgi videolar (sana | davomiylik soniya | ko'rish | like | izoh | nom):
${V.slice(0, 40).map(v => `${v.date.slice(0, 10)} | ${v.sec} | ${v.views} | ${v.likes} | ${v.comments} | ${v.title}`).join("\n")}
Eng yaxshi 5 ta: ${top.slice(0, 5).map(v => v.title).join(" / ")}
Eng past 5 ta: ${top.slice(-5).map(v => v.title).join(" / ")}
Faqat JSON qaytar: {"tips":[{"title":"qisqa sarlavha","text":"2-3 gap"}]}`;
          const txt = await turon.ai.text({ ...textModel(S()), json: true, temperature: .5, prompt });
          const j = JSON.parse(String(txt).match(/\{[\s\S]*\}/)?.[0] || "{}");
          if (!Array.isArray(j.tips) || !j.tips.length) throw new Error("AI javobi bo'sh keldi. Qayta urinib ko'ring.");
          state.ai = j.tips.slice(0, 8).map(x => ({ title: String(x.title || ""), text: String(x.text || "") })); drawTab();
        } catch (e) { $("#ytAiErr").textContent = errorText(e); b.disabled = false; b.innerHTML = `${icon("sparkle")} AI bilan tahlil qilish`; }
      };
    }
  };
  const load = async (q, first) => {
    const b = $("#ytGo"); if (b) { b.disabled = true; b.innerHTML = '<span class="spin"></span>'; }
    try {
      const ch = await findChannel(q);
      state = { ...state, ch, vids: await channelVideos(ch), err: "", trend: null, ai: null, rivals: [] };
      await app.saveSettings({ ytChannel: q, ytChannelTitle: ch.snippet.title });
      for (const id of (S().ytRivals || []).slice(0, 5)) { try { const r = await findChannel(id); if (r.id !== ch.id) state.rivals.push({ ch: r, vids: await channelVideos(r, 20) }); } catch {} }
    } catch (e) { state.err = errorText(e); }
    draw();
  };
  body.onclick = e => {
    const l = e.target.closest("[data-ytlink]"); if (l) return open(l.dataset.ytlink);
    if (e.target.closest("#ytGo")) return load($("#ytCh").value.trim());
    const t = e.target.closest("[data-tab]"); if (t) { state.tab = t.dataset.tab; $$(".yt-tabs button").forEach(x => x.classList.toggle("on", x === t)); drawTab(); }
  };
  body.onkeydown = e => { if (e.key === "Enter" && e.target.id === "ytCh") load(e.target.value.trim()); };
  (async () => {
    if (!await hasKey()) { state.nokey = true; return draw(); }
    if (S().ytChannel) { draw(); await load(S().ytChannel, true); } else draw();
  })();
}

/* ================= Video joylash ================= */
export function uploadPage(view, app) {
  const S = () => app.settings;
  const d = { title: "", desc: "", tags: "", pid: "", ...(S().ytDraft || {}) };
  let step = 1, projects = [];
  view.innerHTML = `<div class="page pro">${ytHead("upload")}<div class="yt-steps" id="ytSteps"></div><div id="ytBody"></div></div>`;
  const body = $("#ytBody");
  const saveDraft = () => app.saveSettings({ ytDraft: { ...d } });
  const tagList = () => d.tags.split(",").map(x => x.trim()).filter(Boolean);
  const checks = () => {
    const tl = tagList(), tagLen = tl.join(",").length, hs = (d.desc.match(/#[\p{L}\p{N}_]+/gu) || []).length;
    return [
      [d.title.trim().length > 0, "Sarlavha yozilgan"],
      [d.title.length <= 100, `Sarlavha 100 belgidan oshmagan (${d.title.length}/100)`],
      [!/[<>]/.test(d.title + d.desc), "Sarlavha va tavsifda < > belgilari yo'q"],
      [d.desc.length <= 5000, `Tavsif 5000 belgidan oshmagan (${d.desc.length}/5000)`],
      [tagLen <= 500, `Teglar 500 belgidan oshmagan (${tagLen}/500)`],
      [hs <= 15, `Heshteglar 15 tadan ko'p emas (${hs})`]
    ];
  };
  const steps = () => { $("#ytSteps").innerHTML = [["1", "Video"], ["2", "Ma'lumotlar"], ["3", "Tekshirish"]].map(([n, l]) => `<button data-st="${n}" class="${+n === step ? "on" : ""}"><span>${n}</span>${l}</button>`).join(`<i>${icon("chevR")}</i>`); };
  const projSeo = p => p.yt ? { title: p.yt.title || "", desc: p.yt.description || "", tags: Array.isArray(p.yt.tags) ? p.yt.tags.join(", ") : p.yt.tags || "" } : p.seo ? { title: p.seo.title || "", desc: p.seo.desc || "", tags: p.seo.tags || "" } : null;
  const pcov = p => p.cover || cover(topicOf(p.template, p.topic)?.cover || "template-quiz");
  const draw = async () => {
    steps();
    if (step === 1) {
      if (!projects.length) { try { projects = await turon.projects.list(); } catch {} }
      body.innerHTML = `<div class="box stack"><h3 class="yt-h">Qaysi loyihaning videosini joylaysiz?</h3>
        ${projects.length ? `<div class="yt-pgrid">${projects.slice(0, 24).map(p => `<button class="yt-proj${d.pid === p.id ? " on" : ""}" data-pid="${p.id}"><img src="${esc(pcov(p))}" alt=""><b>${esc(p.name)}</b>${d.pid === p.id ? `<span class="ok-dot">${icon("check")}</span>` : ""}</button>`).join("")}</div>` : '<p class="muted">Hali loyiha yo\'q — ma\'lumotlarni qo\'lda yozishingiz mumkin.</p>'}
        <div class="row yt-foot"><button class="btn ghost" data-pid="">Loyihasiz davom etish</button><span class="grow"></span><button class="btn gold" data-next="2">Keyingi ${icon("chevR")}</button></div></div>`;
    } else if (step === 2) {
      body.innerHTML = `<div class="yt-2col"><div class="box stack">
          <div class="field"><label>Sarlavha <em id="cT">${d.title.length}/100</em></label><input class="input" id="uT" maxlength="100" value="${esc(d.title)}"></div>
          <div class="field"><label>Tavsif <em id="cD">${d.desc.length}/5000</em></label><textarea class="input" id="uD" rows="9" maxlength="5000">${esc(d.desc)}</textarea></div>
          <div class="field"><label>Teglar (vergul bilan) <em id="cG">${tagList().join(",").length}/500</em></label><input class="input" id="uG" value="${esc(d.tags)}"></div>
          <div class="field"><label>Video mavzusi (AI uchun)</label><div class="row"><input class="input grow" id="uS" placeholder="masalan: 30 ta davlat bayrog'i quiz" value="${esc(d.subject || "")}"><button class="btn" id="uAi">${icon("sparkle")} AI bilan yozish</button></div></div>
          <div class="err-msg" id="uErr"></div></div>
        <div class="box stack yt-prev"><h3 class="yt-h">Oldindan ko'rish</h3><div class="yt-card-prev"><img src="${esc(d.cover || UI("long-quiz"))}" alt=""><b id="pT">${esc(d.title || "Sarlavha")}</b><small>${esc(S().ytChannelTitle || "Kanalingiz")}</small></div></div></div>
        <div class="row yt-foot"><button class="btn ghost" data-next="1">${icon("chevL")} Orqaga</button><span class="grow"></span><button class="btn gold" data-next="3">Keyingi ${icon("chevR")}</button></div>`;
      body.oninput = e => {
        if (e.target.id === "uT") { d.title = e.target.value; $("#cT").textContent = d.title.length + "/100"; $("#pT").textContent = d.title || "Sarlavha"; }
        if (e.target.id === "uD") { d.desc = e.target.value; $("#cD").textContent = d.desc.length + "/5000"; }
        if (e.target.id === "uG") { d.tags = e.target.value; $("#cG").textContent = tagList().join(",").length + "/500"; }
        if (e.target.id === "uS") d.subject = e.target.value;
        saveDraft();
      };
    } else {
      const ck = checks(), ok = ck.every(c => c[0]);
      body.innerHTML = `<div class="yt-2col"><div class="box stack"><h3 class="yt-h">Yakuniy tekshiruv</h3>
          <div class="yt-checks">${ck.map(([g, l]) => `<div class="${g ? "ok" : "bad"}">${icon(g ? "check" : "x")}<span>${esc(l)}</span></div>`).join("")}</div>
          <div class="row wrap"><button class="btn" data-copy="title">${icon("copy")} Sarlavha</button><button class="btn" data-copy="desc">${icon("copy")} Tavsif</button><button class="btn" data-copy="tags">${icon("copy")} Teglar</button></div></div>
        <div class="box stack yt-prev"><h3 class="yt-h">YouTube Studio</h3><p class="muted">Studio ochilgach videoni tanlang va nusxalangan matnlarni qo'ying.</p>
          <button class="btn gold big" id="uOpen" ${ok ? "" : "disabled"}>${icon("upload")} YouTube Studio'ni ochish</button></div></div>
        <div class="row yt-foot"><button class="btn ghost" data-next="2">${icon("chevL")} Orqaga</button></div>`;
    }
  };
  body.onclick = async e => {
    const pb = e.target.closest("[data-pid]");
    if (pb) {
      const id = pb.dataset.pid; d.pid = id;
      if (id) {
        const p = projects.find(x => x.id === id); d.cover = pcov(p);
        try { const full = await turon.projects.load(id), s = projSeo(full); if (s && (s.title || s.desc)) Object.assign(d, s); if (!d.title) d.title = full.name || ""; d.subject = d.subject || full.settings?.subject || full.name || ""; } catch {}
        saveDraft(); step = 2; return draw();
      }
      d.cover = ""; saveDraft(); step = 2; return draw();
    }
    const nx = e.target.closest("[data-next]"); if (nx) { step = +nx.dataset.next; return draw(); }
    const cp = e.target.closest("[data-copy]"); if (cp) return copyText(cp.dataset.copy === "tags" ? tagList().join(", ") : d[cp.dataset.copy]);
    if (e.target.closest("#uAi")) {
      const b = $("#uAi"), err = $("#uErr"); err.textContent = "";
      const subj = (d.subject || d.title || "").trim(); if (!subj) { err.textContent = "Video mavzusini yozing."; return; }
      b.disabled = true; b.innerHTML = '<span class="spin"></span>';
      try {
        const txt = await turon.ai.text({ ...textModel(S()), json: true, temperature: .7, prompt: `Write YouTube SEO for a video about: "${subj}". Language: the same language as the topic text (Uzbek Latin if it is Uzbek).
Return only JSON {"title":"catchy, max 70 characters","description":"3 short paragraphs, then 5 hashtags on the last line, max 1500 characters","tags":["12-15 search tags"]}` });
        const j = JSON.parse(String(txt).match(/\{[\s\S]*\}/)?.[0] || "{}");
        if (!j.title) throw new Error("AI javobi bo'sh keldi. Qayta urinib ko'ring.");
        d.title = String(j.title).slice(0, 100); d.desc = String(j.description || "").slice(0, 5000); d.tags = (Array.isArray(j.tags) ? j.tags : String(j.tags || "").split(",")).map(x => String(x).trim()).filter(Boolean).join(", ");
        saveDraft(); draw();
      } catch (er) { err.textContent = errorText(er); b.disabled = false; b.innerHTML = `${icon("sparkle")} AI bilan yozish`; }
    }
    if (e.target.closest("#uOpen")) open("https://www.youtube.com/upload");
  };
  $("#ytSteps").onclick = e => { const b = e.target.closest("[data-st]"); if (b) { step = +b.dataset.st; draw(); } };
  draw();
}

/* ================= Darsliklar ================= */
export function lessonsPage(view, app) {
  view.innerHTML = `<div class="page pro">${ytHead("lessons")}<div id="ytBody"><div class="box center"><span class="spin"></span></div></div></div>`;
  const body = $("#ytBody");
  body.onclick = e => { const l = e.target.closest("[data-ytlink]"); if (l) open(l.dataset.ytlink); };
  const fallback = msg => { body.innerHTML = `<div class="box stack center"><h3 class="yt-h">Darsliklar YouTube kanalimizda</h3>${msg ? `<p class="muted">${esc(msg)}</p>` : ""}
    <button class="btn gold big" data-ytlink="https://www.youtube.com/${LESSONS_CHANNEL}/videos">${icon("youtube")} Darsliklarni ochish</button></div>`; };
  (async () => {
    if (!await hasKey()) return fallback("");
    try {
      const ch = await findChannel(LESSONS_CHANNEL), vids = await channelVideos(ch, 50);
      if (!vids.length) return fallback("");
      body.innerHTML = `<div class="yt-lessons">${vids.map(v => `<button class="yt-lesson" data-ytlink="https://www.youtube.com/watch?v=${v.id}"><span class="im"><img src="${esc(v.thumb)}" alt=""><em>${hms(v.sec)}</em></span><b>${esc(v.title)}</b></button>`).join("")}</div>`;
    } catch (e) { fallback(errorText(e)); }
  })();
}

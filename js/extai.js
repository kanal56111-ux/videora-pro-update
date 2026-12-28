// Tashqi AI orqali yozish (dasturning hamma joyida bir xil): ChatGPT, Claude, Gemini yoki nusxalash.
// Tugma bosilganda ko'rsatma nusxalanadi va o'sha AI ochiladi (ChatGPT va Claude'da chatga o'zi yoziladi).
// Javob qo'yilishi bilan apply() chaqiriladi — muvaffaqiyatli bo'lsa oyna o'zi yopiladi.
import { esc, icon, toast, copyText, modal, errorText } from "./ui.js";
import { t } from "./i18n.js";

export const AIS = [["chatgpt", "ChatGPT", "https://chatgpt.com/", q => "https://chatgpt.com/?q=" + q], ["claude", "Claude", "https://claude.ai/new", q => "https://claude.ai/new?q=" + q], ["gemini", "Gemini", "https://gemini.google.com/app", null], ["deepseek", "DeepSeek", "https://chat.deepseek.com/", null]];

// Tashqi AI (ChatGPT, Gemini, Claude…) foydalanuvchi bilan o'zbek tilida gaplashsin. Natija (JSON, ro'yxat,
// ssenariy, rasm promptlari, video matnlari) esa so'ralgan til va formatda qoladi — dastur uni o'qiy olishi uchun.
const UZ_HEAD = "MULOQOT TILI: men bilan faqat o'zbek tilida (lotin yozuvida) gaplash — salomlashsang, savol bersang, tushuntirsang yoki izoh yozsang, hammasini o'zbekcha yoz. " +
  "Lekin quyidagi topshiriqda so'ralgan natijani (JSON, ro'yxat, ssenariy, rasm promptlari, video matnlari) aynan topshiriqda ko'rsatilgan tilda va formatda ber: ularni tarjima qilma, formatini buzma.\n\n---\n\n";
export function uzChat(text) {
  const s = String(text || "");
  if (!s.trim() || s.startsWith("MULOQOT TILI:") || /^SYSTEM PROMPT/.test(s) || /faqat o'zbek tilida/i.test(s.slice(0, 600))) return s;
  return UZ_HEAD + s;
}
// AI'dagi oxirgi javobni o'qish (ChatGPT, Claude, Gemini) — oxirgi kod bloki bo'lsa o'sha, aks holda butun javob
const READ_ANSWER = `(() => {
  const all = sel => { for (const s of sel) { const n = [...document.querySelectorAll(s)]; if (n.length) return n; } return []; };
  const msgs = all(['[data-message-author-role="assistant"]', '[data-testid="assistant-message"]', '.font-claude-response', '.font-claude-message', '[data-is-streaming]', '.ds-markdown', 'model-response message-content', 'message-content', 'model-response']);
  for (let i = msgs.length - 1; i >= 0; i--) {
    const m = msgs[i], code = [...m.querySelectorAll('pre code, pre, code-block')];
    const txt = code.length ? code[code.length - 1].innerText : m.innerText;
    if (txt && txt.trim().length > 2) return txt;
  }
  return "";
})()`;
let panel = null;
let pollT = 0;
export function closeAIPanel() { clearInterval(pollT); if (panel) { panel.remove(); panel = null; } }
// Kompyuterda: AI dastur ichida ochiladi (o'ng tomonda katta oyna). onAnswer(text) → son/true = muvaffaqiyat, matn = xato
export function openAIPanel(id, text, onAnswer) {
  text = uzChat(text); copyText(text);
  closeAIPanel();
  const el = document.createElement("div"); el.className = "aipanel"; panel = el;
  const urlOf = aid => { const ai = AIS.find(x => x[0] === aid) || AIS[0], q = encodeURIComponent(text); return ai[3] && q.length < 14000 ? ai[3](q) : ai[2]; };
  el.innerHTML = `${onAnswer ? `<div class="aip-side"><div class="aip-side-h"><b id="aipSideT">AI javobi</b><span class="aip-st" id="aipSt">Javob kutilmoqda…</span></div>
      <textarea class="input" id="aipAns" placeholder="AI javob yozishi bilan shu yerda paydo bo'ladi. Xohlasangiz o'zingiz qo'yishingiz yoki tuzatishingiz mumkin."></textarea>
      <button class="btn gold" id="aipApply">${icon("check")} Javobni qo'llash</button></div>` : ""}<div class="aip-card"><div class="aip-head">
      <div class="seg sm" id="aipTabs">${AIS.map(([k, n]) => `<button data-aip="${k}" class="${k === id ? "on" : ""}"><i class="pw-dot ${k}">${n[0]}</i>${n}</button>`).join("")}</div>
      <span class="aip-hint" id="aipHint"></span><span class="grow"></span>
      <button class="btn sm" id="aipCopy">${icon("copy")} Promptni nusxalash</button>
      ${onAnswer ? `<button class="btn sm gold" id="aipGet">${icon("download")} Javobni olish</button>` : ""}
      <button class="icon-btn" id="aipX" title="Yopish">${icon("x")}</button></div>
    <webview id="aipWv" src="${esc(urlOf(id))}" partition="persist:ai" allowpopups></webview></div>`;
  document.body.appendChild(el);
  const wv = el.querySelector("#aipWv"), hint = el.querySelector("#aipHint");
  const setHint = aid => { hint.textContent = aid === "gemini" || aid === "deepseek" ? "Prompt nusxalandi — chatga Ctrl+V bilan qo'ying va yuboring" : "Prompt chatga yozildi — yuboring (Enter). Kerak bo'lsa Ctrl+V"; };
  setHint(id);
  const ans = el.querySelector("#aipAns"), st = el.querySelector("#aipSt"), sideT = el.querySelector("#aipSideT");
  let edited = false, last = "";
  const nameOf = aid => (AIS.find(x => x[0] === aid) || AIS[0])[1];
  if (sideT) sideT.textContent = nameOf(id) + " javobi";
  if (ans) {
    ans.oninput = () => { edited = true; st.textContent = "Qo'lda tahrirlandi"; };
    // AI javobini har 2 soniyada o'qib, chap tomonda ko'rsatib turamiz
    pollT = setInterval(async () => {
      if (!panel || edited) return;
      let t2 = ""; try { t2 = await wv.executeJavaScript(READ_ANSWER, true); } catch { return; }
      t2 = String(t2 || "");
      if (t2 && t2 !== last) { last = t2; ans.value = t2; ans.scrollTop = ans.scrollHeight; st.textContent = "Javob yangilandi"; }
    }, 2000);
  }
  const applyText = txt => {
    let r; try { r = onAnswer(cleanPasted(txt)); } catch (er) { r = er.message || String(er); }
    if (r === true || typeof r === "number" && r > 0) { closeAIPanel(); toast(typeof r === "number" ? `${r} ta qo'llandi` : "Javob qo'llandi"); return true; }
    toast(typeof r === "string" ? r : "Javobni o'qib bo'lmadi. AI yakuniy JSON'ni berganini tekshiring.", true); return false;
  };
  el.onclick = async e => {
    if (e.target.closest("#aipApply")) { const v = (ans?.value || "").trim(); if (!v) return toast("Javob hali yo'q. AI javob berishini kuting yoki javobni shu yerga qo'ying.", true); applyText(v); return; }
    const tb = e.target.closest("[data-aip]");
    if (tb) { el.querySelectorAll("[data-aip]").forEach(b => b.classList.toggle("on", b === tb)); copyText(text); wv.loadURL(urlOf(tb.dataset.aip)); setHint(tb.dataset.aip); if (sideT) sideT.textContent = nameOf(tb.dataset.aip) + " javobi"; edited = false; last = ""; return; }
    if (e.target.closest("#aipX")) return closeAIPanel();
    if (e.target.closest("#aipCopy")) return copyText(text);
    if (e.target.closest("#aipGet")) {
      let got = "";
      try { got = await wv.executeJavaScript(READ_ANSWER, true); } catch {}
      if ((!got || !got.trim()) && ans && ans.value.trim()) got = ans.value;
      if (!got || !got.trim()) { try { got = await navigator.clipboard.readText(); } catch {} }
      if (!got || !got.trim()) return toast("Javob topilmadi. AI javob berib bo'lganini kuting yoki javobdagi «Copy» tugmasini bosib qayta urining.", true);
      if (ans) ans.value = got;
      applyText(got);
    }
  };
}
export function openAI(id, text, onAnswer) {
  if (turon.platform !== "mobile" && document.createElement("webview").constructor !== HTMLUnknownElement) return openAIPanel(id, text, onAnswer);
  text = uzChat(text);
  copyText(text);
  const ai = AIS.find(x => x[0] === id); if (!ai) return;
  const q = encodeURIComponent(text), url = ai[3] && q.length < 14000 ? ai[3](q) : ai[2];
  if (turon.platform === "mobile") { (turon.shell.openApp || turon.shell.open)(url); return toast(`Matn nusxalandi — ${ai[1]} chatiga bosib turib «Вставить / Qo'yish» ni tanlang`); }
  turon.shell.open(url); if (url === ai[2]) toast(`${ai[1]} ochildi — chatga Ctrl+V bilan qo'ying`);
}
export const aiButtonsHtml = () => `<div class="pw-ais">${AIS.map(([id, name]) => `<button class="pw-ai ${id}" data-ai="${id}"><i class="pw-dot">${name[0]}</i>${name}</button>`).join("")}<button class="pw-ai copy" data-ai="copy">${icon("copy")} Nusxalash</button></div>`;

// blocks: [{ label, text }] (bitta bo'lsa tanlov ko'rinmaydi). apply(answer) → son yoki true (muvaffaqiyat), aks holda xato matni.
export async function externalAI({ title = "Tashqi AI orqali", intro = "", blocks, placeholder = "AI javobini shu yerga qo'ying (Ctrl+V) — o'zi qo'llanadi", apply, done }) {
  let part = 0;
  const v = await modal(`<h3>${esc(title)}</h3><p class="muted">${intro || "AI'ni tanlang — ko'rsatma nusxalanadi va o'sha sayt ochiladi. Javobni pastga qo'ying — o'zi qo'llanadi."}</p>
    ${blocks.length > 1 ? `<div class="seg" id="xaPart" style="margin-bottom:8px">${blocks.map((b, k) => `<button data-p="${k}" class="${k ? "" : "on"}">${esc(b.label)}</button>`).join("")}</div>` : ""}
    ${aiButtonsHtml()}<textarea class="input" id="xaIn" rows="7" placeholder="${esc(placeholder)}"></textarea><div class="err-msg" id="xaErr"></div>`,
    [{ v: "cancel", l: t("Yopish"), cls: "ghost" }, { v: "apply", l: "Qo'llash", cls: "gold" }],
    { mount: cc => {
        cc.addEventListener("click", ev => {
          const p = ev.target.closest("#xaPart button"); if (p) { part = +p.dataset.p; cc.querySelectorAll("#xaPart button").forEach(b => b.classList.toggle("on", b === p)); return; }
          const a = ev.target.closest("[data-ai]"); if (!a) return;
          if (a.dataset.ai === "copy") copyText(uzChat(blocks[part].text));
          else { openAI(a.dataset.ai, blocks[part].text, ans => { const r = apply(ans); if ((r === true || typeof r === "number" && r > 0) && (!done || done())) cc.querySelector('[data-mv="cancel"]')?.click(); return r; }); if (panel) cc.querySelector('[data-mv="cancel"]')?.click(); }
        });
        const ta = cc.querySelector("#xaIn");
        ta.addEventListener("paste", () => setTimeout(() => {
          let r; try { r = apply(cleanPasted(ta.value)); } catch (er) { r = er.message || String(er); }
          if (r === true || typeof r === "number" && r > 0) { ta.value = ""; cc.querySelector("#xaErr").textContent = ""; toast(typeof r === "number" ? `${r} ta qo'llandi` : "Qo'llandi"); if (!done || done()) cc.querySelector('[data-mv="cancel"]')?.click(); }
          else cc.querySelector("#xaErr").textContent = typeof r === "string" ? r : "Javobni o'qib bo'lmadi. AI'dan aynan so'ralgan formatda javob bering.";
        }, 30));
      },
      validate: (vv, cc) => {
        if (vv !== "apply") return true; const ta = cc.querySelector("#xaIn"); if (!ta.value.trim()) return true;
        let r; try { r = apply(cleanPasted(ta.value)); } catch (er) { r = er.message || String(er); }
        if (r === true || typeof r === "number" && r > 0) { toast(typeof r === "number" ? `${r} ta qo'llandi` : "Qo'llandi"); return true; }
        cc.querySelector("#xaErr").textContent = typeof r === "string" ? r : "Javobni o'qib bo'lmadi."; return false;
      } });
  return v;
}

// Chatdan nusxalangan javobni tozalash: ba'zi saytlar matnni markdown/HTML ko'rinishida beradi —
// "&#x20;" (bo'sh joy), qator oxiridagi "\", "\*" kabi qochirilgan belgilar, ```json ramkalari, ko'rinmas belgilar.
const ENT = { nbsp: " ", amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", laquo: "«", raquo: "»", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’", mdash: "—", ndash: "–", hellip: "…" };
export function cleanPasted(text) {
  let s = String(text || "");
  s = s.replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)))
       .replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d))
       .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
  s = s.replace(/[\u200b-\u200d\u2060\ufeff]/g, "").replace(/\u00a0/g, " ").replace(/\r\n?/g, "\n");
  s = s.replace(/\\[ \t]*\n/g, "\n");                                  // markdown qator uzilishi: "...\" + yangi qator
  s = s.replace(/(?<!\\)\\([*_\[\]#\-.!()>~`+{}|<])/g, "$1");           // markdown qochirishlari (JSON'da bunday escape yo'q)
  s = s.replace(/^\s*```[a-z]*\s*$/gim, "");                              // ```json ramkasi
  s = fixSmartQuotes(s);
  return s.trim();
}

// iPhone (va ba'zan ChatGPT ilovasi) JSON qo'shtirnoqlarini “chiroyli” qo'shtirnoqqa aylantiradi: { “title”: “…” } → JSON buziladi.
// Faqat JSON ko'rinishidagi matnda: tuzilmaviy qo'shtirnoqlar oddiy " ga aylanadi, matn ichidagilari \" bo'lib saqlanadi.
const SQ = /[\u201c\u201d\u201e\u201f\u2033]/;
export function fixSmartQuotes(s) {
  if (!SQ.test(s) || !/[{\[,]\s*[\u201c\u201d\u201e\u201f\u2033]|[\u201c\u201d\u201e\u201f\u2033]\s*:/.test(s)) return s;
  const a = s.search(/[{\[]/), b = Math.max(s.lastIndexOf("}"), s.lastIndexOf("]"));
  if (a < 0 || b < a) return s;
  const src = s.slice(a, b + 1), isQ = c => c === '"' || SQ.test(c);
  let out = "", inStr = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (!inStr) { if (isQ(c)) { out += '"'; inStr = true; } else out += c; continue; }
    if (c === "\\") { out += c + (src[i + 1] ?? ""); i++; continue; }
    if (c === "\n") { out += "\\n"; continue; }
    if (isQ(c)) {
      let j = i + 1; while (j < src.length && /\s/.test(src[j])) j++;
      const nx = src[j];
      if (c === '"' || nx === undefined || nx === "," || nx === "}" || nx === "]" || nx === ":") { out += '"'; inStr = false; }
      else out += '\\"';
      continue;
    }
    out += c;
  }
  return s.slice(0, a) + out + s.slice(b + 1);
}

/* ---------------- Ovoz: Google AI Studio / ElevenLabs dastur ichida ---------------- */
export const VOICE_SITES = [
  ["aistudio", "Google AI Studio", "https://aistudio.google.com/generate-speech"],
  ["eleven", "ElevenLabs", "https://elevenlabs.io/app/speech-synthesis/text-to-speech"]
];
// text — o'qiladigan matn; onFiles(files) — yuklangan/yuklab olingan ovoz fayllari ([{url,name}])
export function openVoicePanel(id, text, projectId, onFiles) {
  copyText(text);
  const site = k => (VOICE_SITES.find(x => x[0] === k) || VOICE_SITES[0]);
  const desktop = turon.platform !== "mobile" && document.createElement("webview").constructor !== HTMLUnknownElement;
  if (!desktop) { turon.shell.open(site(id)[2]); toast("Matn nusxalandi. Ovozni yaratib, yuklab oling va «Bitta ovoz faylini yuklash» bilan qo'ying."); return; }
  closeAIPanel();
  const el = document.createElement("div"); el.className = "aipanel"; panel = el;
  el.innerHTML = `<div class="aip-side">
      <div class="aip-side-h"><b>Ovoz matni</b><span class="aip-st" id="vpSt">Nusxalandi — saytga Ctrl+V bilan qo'ying</span></div>
      <textarea class="input" id="vpText" readonly>${esc(text)}</textarea>
      <button class="btn" id="vpCopy">${icon("copy")} Matnni qayta nusxalash</button>
      <div class="vp-drop" id="vpDrop">${icon("upload")}<b>Ovozni qo'yish</b><small>Saytda «Download» bossangiz, ovoz shu yerga o'zi tushadi. Yoki faylni tanlang.</small></div>
    </div>
    <div class="aip-card"><div class="aip-head">
      <div class="seg sm" id="vpTabs">${VOICE_SITES.map(([k, n]) => `<button data-vps="${k}" class="${k === id ? "on" : ""}">${n}</button>`).join("")}</div>
      <span class="aip-hint" id="vpHint"></span><span class="grow"></span>
      <button class="btn sm" id="vpExt" title="Saytni oddiy brauzeringizda ochish">${icon("ext")} Brauzerda ochish</button>
      <button class="icon-btn" id="aipX" title="Yopish">${icon("x")}</button></div>
    <div class="vp-body" id="vpBody"></div></div>`;
  document.body.appendChild(el);
  const body = el.querySelector("#vpBody"), st = el.querySelector("#vpSt"), hint = el.querySelector("#vpHint");
  let cur = id, off = null, watching = false;
  try { turon.flow.target?.(projectId); } catch {}
  const stopAll = () => { try { off?.(); } catch {} if (watching) { try { turon.flow.stopDownloads?.(); } catch {} watching = false; } };
  const done = files => { stopAll(); closeAIPanel(); onFiles(files); };
  try { off = turon.flow.onAudio?.(d => { st.textContent = "Ovoz olindi: " + d.name; done([d]); }); } catch {}
  // AI Studio dastur ichida ochiladi (main.js Google saytlariga Chrome «Client Hints» yuboradi). Ishlamasa — «Brauzerda ochish»:
  // u oddiy brauzerda ochiladi, «Yuklanmalar» papkasi kuzatiladi va yuklab olingan ovoz o'zi qo'yiladi.
  const external = async k => {
    let ok = true; try { ok = await (turon.shell.browser || turon.shell.open)(site(k)[2]); } catch { ok = false; } copyText(text);
    if (ok === false) toast("Brauzer ochilmadi — «Qayta ochish» ni bosing yoki aistudio.google.com ni o'zingiz oching", true);
    try { if (turon.flow.watchDownloads) { await turon.flow.watchDownloads(projectId); watching = true; } } catch {}
    hint.textContent = "Brauzerda ochildi";
    body.innerHTML = `<div class="vp-ext">${icon("ext")}<h3>${esc(site(k)[1])} brauzeringizda ochildi</h3>
      <ol><li>Matn nusxalangan — saytdagi matn maydoniga Ctrl+V bilan qo'ying</li><li>Ovoz yarating va yuklab oling (Download)</li><li>${watching ? "Yuklab olingan ovoz shu yerga <b>o'zi tushadi</b>" : "Yuklab olgan faylingizni chapdagi «Ovozni qo'yish» bilan tanlang"}</li></ol>
      <button class="btn" data-reopen="1">${icon("ext")} Qayta ochish</button>${watching ? `<p class="aip-st"><span class="spin"></span> «Yuklanmalar» papkasi kuzatilmoqda…</p>` : ""}</div>`;
  };
  const stopWatch = () => { if (watching) { try { turon.flow.stopDownloads?.(); } catch {} watching = false; } };
  const inside = k => {
    hint.textContent = k === "aistudio" ? "Matnni qo'ying → Run → yuklab olish. Ishlamasa — «Brauzerda ochish»" : "Matnni qo'ying → ovoz yarating → «Download»";
    body.innerHTML = `<webview id="aipWv" src="${esc(site(k)[2])}" partition="persist:ai" allowpopups></webview>`;
  };
  const show = k => { cur = k; el.querySelectorAll("[data-vps]").forEach(b => b.classList.toggle("on", b.dataset.vps === k)); copyText(text); stopWatch(); inside(k); };
  show(id);
  el.onclick = async e => {
    const tb = e.target.closest("[data-vps]"); if (tb) return show(tb.dataset.vps);
    if (e.target.closest("#vpExt") || e.target.closest("[data-reopen]")) return external(cur);
    if (e.target.closest("#aipX")) { stopAll(); return closeAIPanel(); }
    if (e.target.closest("#vpCopy")) return copyText(text);
    if (e.target.closest("#vpDrop")) {
      try { const fs = await turon.media.import(projectId, "audio", true); if (fs?.length) done(fs); } catch (er) { toast(errorText(er), true); }
    }
  };
}

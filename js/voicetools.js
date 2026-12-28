// Ovozga aylantiriladigan barcha bo'limlar uchun umumiy asboblar:
// bitta ovoz faylini yuklash (avto kesish), hamma gaplarni nusxalash, TXT faylga saqlash, har gapga alohida fayl.
import { icon, toast, errorText, copyText } from "./ui.js";
import { openVoicePanel } from "./extai.js";

export const voiceToolsHtml = (n, opts = {}) => `<div class="box vtools"${opts.style ? ` style="${opts.style}"` : ""}>
  <div class="row wrap vt-sites"><span class="faint">Ovoz yaratish:</span>
    <button class="btn vt-site" data-vt="site:aistudio"><i class="pw-dot gemini">G</i> Google AI Studio</button>
    <button class="btn vt-site" data-vt="site:eleven"><i class="pw-dot eleven">11</i> ElevenLabs</button></div>
  <div class="row wrap"><button class="btn gold" data-vt="one">${icon("upload")} Bitta ovoz faylini yuklash</button>
    <button class="btn" data-vt="copy">${icon("copy")} Hamma gaplarni nusxalash</button>
    <button class="btn" data-vt="txt">${icon("download")} TXT faylga saqlash</button></div>
  <details class="vt-more"><summary>Boshqa usul: har bir gapni alohida fayl qilib yuklash</summary>
    <div class="row wrap"><button class="btn" data-vt="many">${icon("upload")} Fayllarni tanlash (${n} ta gap)</button></div></details></div>`;

export async function saveTxt(name, text) {
  const safe = String(name || "ovoz-matni").replace(/[\\/:*?"<>|]+/g, " ").trim().slice(0, 80) || "ovoz-matni";
  try {
    if (turon.files?.saveText) { const p = await turon.files.saveText(safe + ".txt", text); if (p) toast("Saqlandi: " + p); return; }
    const file = new File([text], safe + ".txt", { type: "text/plain" });
    if (turon.platform === "mobile" && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: safe }); return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast("TXT fayl saqlandi");
  } catch (er) { if (er?.name !== "AbortError") toast(errorText(er), true); }
}
// data-vt tugmalarini ulash: h = { lines(): string[], name(): string, one(file?), many(files?), projectId }
export function bindVoiceTools(root, h) {
  root.addEventListener("click", async e => {
    const b = e.target.closest("[data-vt]"); if (!b || !root.contains(b)) return;
    const v = b.dataset.vt;
    if (v === "copy") return copyText(h.lines().join("\n"));
    if (v === "txt") return saveTxt(h.name(), h.lines().join("\n"));
    if (v.startsWith("site:")) return openSite(v.slice(5), h);
    try { if (v === "one") await h.one(); if (v === "many") await h.many(); } catch (er) { toast(errorText(er), true); }
  });
}
export const naturalByName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });

// Google AI Studio / ElevenLabs: matn nusxalanadi, sayt dastur ichida ochiladi; yuklab olingan ovoz o'zi qo'yiladi
export function openSite(id, h) {
  openVoicePanel(id, h.lines().join("\n"), h.projectId(), async files => {
    try { if (files.length === 1) await h.one(files[0]); else await h.many(files); } catch (er) { toast(errorText(er), true); }
  });
}

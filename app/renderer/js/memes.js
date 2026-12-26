// Mem bazasi — bir marta qo'shilgan mem kliplar hamma loyihalarda ishlatiladi (Tiles Hop VS, Noto'g'ri boshlar).
// Kliplar «memes-library» papkasida saqlanadi, ro'yxati dastur sozlamalarida (memeLib).
import { $, esc, icon, toast, errorText, modal } from "./ui.js";

export const MEME_CATS = [["kulgi", "Kulgi"], ["xato", "Xato / yig'i"], ["galaba", "G'alaba"], ["hayrat", "Hayrat"]];
const LIB_ID = "memes-library";
let LIB = null;
export async function memeLib() { if (!LIB) { try { LIB = (await turon.settings.get()).memeLib || []; } catch { LIB = []; } } return LIB; }
async function saveLib() { try { await turon.settings.set({ memeLib: LIB }); } catch (e) { toast(errorText(e), true); } }
// loyiha memlari + bazadagilar (toifasi bilan)
export async function memesFor(P) { const lib = P.useLib === false ? [] : await memeLib(); return [...(P.memes || []).map(m => ({ cat: "kulgi", ...m })), ...lib]; }

export async function openMemeLib(onClose) {
  await memeLib();
  const m = $("#modal"), card = $("#modalCard");
  const render = () => {
    card.innerHTML = `<h3>Mem bazasi <em class="faint">${LIB.length}</em></h3>
      <div class="ml-list">${LIB.length ? LIB.map((x, i) => `<div class="ml-it" data-i="${i}"><video src="${esc(x.url)}" muted loop playsinline preload="metadata"></video>
        <div class="stack" style="gap:6px;min-width:0"><b>${esc(x.name)}</b><select class="input" data-cat="${i}">${MEME_CATS.map(([v, l]) => `<option value="${v}" ${x.cat === v ? "selected" : ""}>${l}</option>`).join("")}</select>
        <div class="row" style="gap:6px"><button class="btn sm${x.key !== false ? " gold" : " ghost"}" data-key="${i}">Yashil fon</button><button class="btn sm ghost" data-del="${i}">×</button></div></div></div>`).join("") : `<div class="empty-state">—</div>`}</div>
      <div class="modal-actions"><button class="btn" id="mlAdd">${icon("plus")} Mem klip qo'shish</button><span class="grow"></span><button class="btn gold" id="mlOk">Tayyor</button></div>`;
    card.querySelectorAll(".ml-it video").forEach(v => { v.onmouseenter = () => v.play().catch(() => {}); v.onmouseleave = () => v.pause(); });
  };
  m.hidden = false; card.classList.add("wide"); render();
  card.onchange = async e => { const c = e.target.dataset.cat; if (c != null) { LIB[+c].cat = e.target.value; await saveLib(); } };
  card.onclick = async e => {
    const tg = e.target;
    try {
      const k = tg.closest("[data-key]"); if (k) { const x = LIB[+k.dataset.key]; x.key = x.key === false; await saveLib(); return render(); }
      const d = tg.closest("[data-del]"); if (d) { LIB.splice(+d.dataset.del, 1); await saveLib(); return render(); }
      if (tg.closest("#mlAdd")) { const fs = await turon.media.import(LIB_ID, "video", true); if (fs?.length) { LIB.push(...fs.map(f => ({ id: Math.random().toString(36).slice(2), url: f.url, name: f.name, cat: "kulgi", key: true }))); await saveLib(); render(); } return; }
      if (tg.closest("#mlOk")) { m.hidden = true; card.classList.remove("wide"); card.onclick = card.onchange = null; onClose?.(); }
    } catch (er) { toast(errorText(er), true); }
  };
}

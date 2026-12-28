// Comparison kartalari uchun qo'shimcha uslublar (har biri YouTube'dagi namunadek):
// landmark — Mashhur joylar va bayroq · lang — Tillar va davlatlar · games — Mobil o'yinlar (sahifali) ·
// timeline — Yillar bo'yicha (o'rtadagi karta kattalashadi) · death — «After …» vaqt kartalari · animals — Hayvonlar bo'yi (odam bilan)
import { langName } from "../data.js";

/* ---------- yordamchilar ---------- */
export const SANS = `"Roboto", "Segoe UI", Arial, sans-serif`;
const ease = u => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3);
const back = u => { u = Math.max(0, Math.min(1, u)); const c = 1.6; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
export function fit(x, s, max, size, weight, fam = SANS) { let fs = size; do { x.font = `${weight} ${Math.round(fs)}px ${fam}`; if (x.measureText(s).width <= max) break; fs *= 0.93; } while (fs > size * 0.35); return fs; }
export function wrap(x, s, max, maxLines) {
  const w = String(s || "").split(/\s+/).filter(Boolean), out = []; let cur = "";
  for (const p of w) { const n = cur ? cur + " " + p : p; if (x.measureText(n).width > max && cur) { out.push(cur); cur = p; } else cur = n; }
  if (cur) out.push(cur); if (out.length > maxLines) { out.length = maxLines; out[maxLines - 1] += "…"; } return out;
}
function textLines(x, s, cx, cy, max, size, weight, color, maxLines = 2, lh = 1.15) {
  x.font = `${weight} ${Math.round(size)}px ${SANS}`; let ls = wrap(x, s, max, maxLines), fs = size;
  while (ls.some(l => x.measureText(l).width > max) && fs > size * 0.5) { fs *= 0.92; x.font = `${weight} ${Math.round(fs)}px ${SANS}`; ls = wrap(x, s, max, maxLines); }
  x.fillStyle = color; x.textAlign = "center"; x.textBaseline = "middle";
  ls.forEach((l, k) => x.fillText(l, cx, cy + (k - (ls.length - 1) / 2) * fs * lh)); return fs;
}
function cover(x, im, X, Y, W, H, z = 1, ox = 0, oy = 0) {
  if (!im) return; const iw = im.width, ih = im.height, k = Math.max(W / iw, H / ih) * z, w = iw * k, h = ih * k;
  x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.drawImage(im, X + (W - w) / 2 + ox, Y + (H - h) / 2 + oy, w, h); x.restore();
}
function contain(x, im, X, Y, W, H, z = 1) {
  if (!im) return; const k = Math.min(W / im.width, H / im.height) * z, w = im.width * k, h = im.height * k;
  x.drawImage(im, X + (W - w) / 2, Y + (H - h) / 2, w, h);
}

/* ---------- bayroqlar: davlat nomi → ISO kodi → assets/flags/w/xx.png ---------- */
const FLAGS = new Map();
export function flagImg(cc) {
  cc = String(cc || "").toLowerCase(); if (!/^[a-z]{2}$/.test(cc)) return null;
  let f = FLAGS.get(cc); if (!f) { f = { im: new Image(), ok: false }; f.im.onload = () => { f.ok = true; }; f.im.src = `/videora-pro-update/assets/flags/w/${cc}.png`; FLAGS.set(cc, f); }
  return f.ok ? f.im : null;
}
export const flagsReady = codes => Promise.all(codes.map(c => { flagImg(c); const f = FLAGS.get(String(c).toLowerCase()); return f && !f.ok ? new Promise(ok => { f.im.addEventListener("load", ok, { once: true }); f.im.addEventListener("error", ok, { once: true }); setTimeout(ok, 4000); }) : null; }));
let NAMES = null;
const OLD = new Set(["DD", "FX", "CS", "YU", "SU", "ZR", "TP", "BU", "NT", "AN", "QO", "EU", "EZ", "UN", "XA", "XB", "ZZ", "DG", "EA", "IC", "CP", "TA", "AC"]);   // eskirgan / mintaqa kodlari
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const ALIAS = { "usa": "US", "us": "US", "america": "US", "united states of america": "US", "uk": "GB", "england": "GB", "great britain": "GB", "britain": "GB", "scotland": "GB", "wales": "GB", "russia": "RU", "south korea": "KR", "korea": "KR", "north korea": "KP",
  "czech republic": "CZ", "ivory coast": "CI", "cote d ivoire": "CI", "dr congo": "CD", "democratic republic of the congo": "CD", "republic of the congo": "CG", "congo": "CG", "vatican": "VA", "vatican city": "VA", "holy see": "VA", "turkey": "TR", "turkiye": "TR",
  "burma": "MM", "myanmar": "MM", "east timor": "TL", "timor leste": "TL", "eswatini": "SZ", "swaziland": "SZ", "macedonia": "MK", "north macedonia": "MK", "uae": "AE", "united arab emirates": "AE", "palestine": "PS", "taiwan": "TW", "hong kong": "HK", "macau": "MO", "macao": "MO",
  "cape verde": "CV", "cabo verde": "CV", "sao tome": "ST", "sao tome and principe": "ST", "laos": "LA", "vietnam": "VN", "viet nam": "VN", "iran": "IR", "syria": "SY", "bolivia": "BO", "venezuela": "VE", "tanzania": "TZ", "moldova": "MD", "micronesia": "FM", "brunei": "BN",
  "st kitts and nevis": "KN", "saint kitts and nevis": "KN", "st lucia": "LC", "saint lucia": "LC", "st vincent": "VC", "saint vincent and the grenadines": "VC", "antigua": "AG", "antigua and barbuda": "AG", "trinidad and tobago": "TT", "bosnia": "BA", "bosnia and herzegovina": "BA",
  "the netherlands": "NL", "holland": "NL", "the gambia": "GM", "gambia": "GM", "the bahamas": "BS", "bahamas": "BS", "papua new guinea": "PG", "p n guinea": "PG", "equatorial guinea": "GQ", "e guinea": "GQ", "guinea bissau": "GW", "kyrgyzstan": "KG", "uzbekistan": "UZ", "o zbekiston": "UZ", "uzbekiston": "UZ" };
export function codeOf(name) {
  const n = norm(name); if (!n) return ""; if (/^[a-z]{2}$/.test(n) && !ALIAS[n]) return n.toUpperCase();
  if (ALIAS[n]) return ALIAS[n];
  if (!NAMES) {
    NAMES = new Map();
    for (const lang of ["en", "ru", "uz", "tr", "es", "fr", "de"]) {
      let d; try { d = new Intl.DisplayNames([lang], { type: "region" }); } catch { continue; }
      for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) { const c = String.fromCharCode(a, b); if (OLD.has(c)) continue; let v; try { v = d.of(c); } catch { continue; } if (v && v !== c) { const k = norm(v); if (k && !NAMES.has(k)) NAMES.set(k, c); } }
    }
  }
  return NAMES.get(n) || "";
}
// «Fiji, India» + (ixtiyoriy) «FJ, IN» → [{name, cc}]
export function countryList(names, codes) {
  const ns = String(names || "").split(/\s*[,;\n]\s*/).filter(Boolean), cs = String(codes || "").split(/\s*[,;\s]\s*/).filter(Boolean);
  return ns.map((n, k) => ({ name: n, cc: (/^[A-Za-z]{2}$/.test(cs[k] || "") ? cs[k] : codeOf(n)).toUpperCase() }));
}
function shield(x, X, Y, w, h) { x.beginPath(); x.moveTo(X, Y); x.lineTo(X + w, Y); x.lineTo(X + w, Y + h * 0.8); x.lineTo(X + w / 2, Y + h); x.lineTo(X, Y + h * 0.8); x.closePath(); }
function flagRect(x, cc, X, Y, w, h, alpha = 1) {
  const f = flagImg(cc); x.save(); x.globalAlpha = alpha;
  if (f) { const k = Math.min(w / f.width, h / f.height), fw = f.width * k, fh = f.height * k; x.drawImage(f, X + (w - fw) / 2, Y + (h - fh) / 2, fw, fh); }
  else { x.fillStyle = "rgba(255,255,255,.15)"; x.fillRect(X, Y, w, h); }
  x.restore();
}

/* ---------- uslublar ---------- */
const F = (f, label, w = "1fr", ph = label) => ({ f, label, w, ph });
export const STY = {
  landmark: {
    label: "Mashhur joylar", name: "Famous Landmarks", cw: 0.333, per: [[1.6, "Tez"], [2.2, "O'rtacha"], [3, "Sekin"]], defPer: 2.2, imgRatio: "16:9", imgFmt: "landscape 16:9", search: true,
    fields: [F("name", "Joy nomi", "minmax(0,1.3fr)"), F("country", "Davlat", "minmax(0,1fr)")],
    sub: it => it.country, codes: it => [it.cc || codeOf(it.country)],
    imgPrompt: it => it.prompt || `Real travel photograph of ${it.name}${it.country ? ` in ${it.country}` : ""}, daytime, clear sky, iconic view, no text, no watermark`,
    prompt: P => `You build the list for a YouTube video "Famous Landmarks From Different Countries": photo cards slide by, each shows the LANDMARK name, the COUNTRY name and the country flag.
TOPIC: ${P.settings.subject}
Return exactly ${P.settings.count} items, one per country (no repeated countries), the most famous ones first. Real, verified facts only.
Language for "name" and "country": ${langName(P.settings.lang)}. "image_prompt" is always English.
- name: the landmark name (e.g. "Eiffel Tower").
- country: the country name. country_code: ISO 3166-1 alpha-2 code (e.g. "FR").
- image_prompt: a short description of a real photo of this landmark, no text.
Answer with JSON only: {"title":"...","items":[{"name":"...","country":"...","country_code":"..","image_prompt":"..."}]}`,
    draw(x, W, H, G, cx, i, s, it, im) {
      const cw = G.cw, d = back(s / 0.65), dy = (1 - d) * -H * 0.9, ph = H * 0.59;
      x.save(); x.beginPath(); x.rect(cx, 0, cw, H); x.clip(); x.translate(0, dy);
      x.fillStyle = "#2b2b35"; x.fillRect(cx, 0, cw, H);
      if (im) cover(x, im, cx, 0, cw, ph); else { x.fillStyle = "#3a3a46"; x.fillRect(cx, 0, cw, ph); }
      x.fillStyle = "#24242c"; x.fillRect(cx, ph, cw, H * 0.065); x.fillStyle = "#1e1e25"; x.fillRect(cx, ph + H * 0.07, cw, H * 0.058);
      x.textAlign = "center"; x.textBaseline = "middle";
      { const fs = fit(x, it.name || "", cw * 0.92, H * 0.042, 700); x.font = `700 ${Math.round(fs)}px ${SANS}`; x.fillStyle = "#fff"; x.fillText(it.name || "", cx + cw / 2, ph + H * 0.034); }
      { const fs = fit(x, it.country || "", cw * 0.9, H * 0.036, 800); x.font = `800 ${Math.round(fs)}px ${SANS}`; x.fillStyle = "#ffe14a"; x.fillText(it.country || "", cx + cw / 2, ph + H * 0.1); }
      const fh = H * 0.215, fw = Math.min(cw * 0.72, fh * 1.5); flagRect(x, it.cc || codeOf(it.country), cx + (cw - fw) / 2, H * 0.745, fw, fh);
      x.fillStyle = "#111"; x.fillRect(cx + cw - Math.max(2, W * 0.002), 0, Math.max(2, W * 0.002), H);
      x.restore();
    }
  },
  lang: {
    label: "Tillar va davlatlar", name: "Languages And Countries", cw: 0.333, per: [[1.8, "Tez"], [2.5, "O'rtacha"], [3.4, "Sekin"]], defPer: 2.5, noImages: true,
    fields: [F("name", "Til", "minmax(0,0.8fr)"), F("native", "Yozilishi", "minmax(0,0.8fr)"), F("countries", "Davlatlar (vergul bilan)", "minmax(0,2fr)")],
    sub: it => it.countries, codes: it => countryList(it.countries, it.cc).map(c => c.cc),
    prompt: P => `You build the list for a YouTube video "How Many Countries Have The Same Language": cards slide by, each shows a LANGUAGE name, the language written in its own script, and the list of countries where it is an OFFICIAL language (with flags).
TOPIC: ${P.settings.subject}
Return exactly ${P.settings.count} languages sorted from the FEWEST official countries to the MOST. Real, verified facts only (official / national language status).
Language for "name" and country names: ${langName(P.settings.lang)}.
- name: the language name (e.g. "Japanese").
- native: the language name written in its own script (e.g. "日本語", "Deutsch", "العربية"); for Latin-script languages the native word (e.g. "español").
- countries: array of {"name": country name, "code": ISO 3166-1 alpha-2}.
Answer with JSON only: {"title":"...","items":[{"name":"...","native":"...","countries":[{"name":"...","code":".."}]}]}`,
    draw(x, W, H, G, cx, i, s, it) {
      const cw = G.cw, a = ease(s / 0.5), list = countryList(it.countries, it.cc), n = list.length;
      x.save(); x.beginPath(); x.rect(cx, 0, cw, H); x.clip();
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#fde7ef"); g.addColorStop(0.45, "#fbf6d8"); g.addColorStop(1, "#e3f5d8"); x.fillStyle = g; x.fillRect(cx, 0, cw, H);
      const pk = "#e0115f", bar = H * 0.075;
      x.fillStyle = pk; x.fillRect(cx, 0, cw, bar); x.fillRect(cx, H * 0.44, cw, bar);
      x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#fff";
      { const t = String(it.name || "").toUpperCase(), fs = fit(x, t, cw * 0.9, H * 0.045, 800); x.font = `800 ${Math.round(fs)}px ${SANS}`; x.fillText(t, cx + cw / 2, bar / 2); }
      { const t = `${n} ${n === 1 ? "COUNTRY" : "COUNTRIES"}`, fs = fit(x, t, cw * 0.9, H * 0.045, 800); x.font = `800 ${Math.round(fs)}px ${SANS}`; x.fillText(t, cx + cw / 2, H * 0.44 + bar / 2); }
      x.globalAlpha = a; const nat = String(it.native || it.name || "");
      { const fs = fit(x, nat, cw * 0.88, H * 0.12, 800, `"Noto Sans", ${SANS}`); x.font = `800 ${Math.round(fs)}px "Noto Sans", ${SANS}`; x.fillStyle = "#111"; x.fillText(nat, cx + cw / 2, H * 0.28 + (1 - a) * H * 0.03); }
      // davlatlar ro'yxati: bittadan chiqadi; ko'p bo'lsa ikki ustun
      const area = H - (H * 0.44 + bar) - H * 0.04, cols = n > 6 ? 2 : 1, rows = Math.ceil(n / cols), rh = Math.min(H * 0.085, area / Math.max(1, rows));
      const y0 = H * 0.44 + bar + H * 0.02 + (area - rh * rows) / 2;
      list.forEach((c, k) => {
        const b = ease((s - 0.3 - k * 0.12) / 0.3); if (b <= 0) return;
        const col = cols === 2 ? Math.floor(k / rows) : 0, row = cols === 2 ? k % rows : k, colW = cw / cols, X = cx + col * colW, Y = y0 + row * rh;
        const fh = rh * 0.72, fw = fh * 1.5, fs = fit(x, c.name, colW - fw - colW * 0.18, rh * 0.42, 700);
        x.font = `700 ${Math.round(fs)}px ${SANS}`; const tw = Math.min(x.measureText(c.name).width, colW - fw - colW * 0.18), tot = fw + colW * 0.05 + tw, sx = X + (colW - tot) / 2;
        x.globalAlpha = b; x.save(); x.shadowColor = "rgba(0,0,0,.25)"; x.shadowBlur = fh * 0.15; flagRect(x, c.cc, sx, Y + (rh - fh) / 2, fw, fh, b); x.restore();
        x.globalAlpha = b; x.fillStyle = "#111"; x.textAlign = "left"; x.fillText(c.name, sx + fw + colW * 0.05, Y + rh / 2, colW - fw - colW * 0.18); x.textAlign = "center";
      });
      x.globalAlpha = 1; x.fillStyle = "rgba(255,255,255,.9)"; x.fillRect(cx + cw - Math.max(2, W * 0.003), 0, Math.max(2, W * 0.003), H);
      x.restore();
    }
  },
  games: {
    label: "Mobil o'yinlar", name: "Popular Mobile Games From Different Countries", cw: 0.25, paged: 4, per: [[1, "Tez"], [1.5, "O'rtacha"], [2.2, "Sekin"]], defPer: 1.5, imgRatio: "9:16", imgFmt: "vertical 9:16", search: true,
    fields: [F("name", "O'yin nomi", "minmax(0,1.2fr)"), F("country", "Davlat", "minmax(0,1fr)")],
    sub: it => it.country, codes: it => [it.cc || codeOf(it.country)],
    imgPrompt: it => it.prompt || `Poster artwork in the style of the mobile game ${it.name}, vibrant game art, no text`,
    prompt: P => `You build the list for a YouTube video "Popular Mobile Games From Different Countries": each card shows the COUNTRY (with flag) where the game studio is from, the GAME name and the game's artwork.
TOPIC: ${P.settings.subject}
Return exactly ${P.settings.count} well-known games. Real, verified facts only: the country is where the developer studio is based.
Language for "country": ${langName(P.settings.lang)}. Keep game names in their official form.
- name: the game name (e.g. "Clash of Clans").
- country: the developer's country. country_code: ISO 3166-1 alpha-2 (e.g. "FI").
Answer with JSON only: {"title":"...","items":[{"name":"...","country":"...","country_code":".."}]}`,
    draw(x, W, H, G, cx, i, s, it, im) {
      const cw = G.cw, a = ease(s / 0.45);
      x.save(); x.beginPath(); x.rect(cx, 0, cw * a, H); x.clip();
      const hb = H * 0.075, fp = H * 0.34, nb = H * 0.075;
      x.fillStyle = "#e6e6ec"; x.fillRect(cx, 0, cw, hb); x.fillStyle = "#3b3b3f"; x.fillRect(cx, hb, cw, fp); x.fillStyle = "#e6e6ec"; x.fillRect(cx, hb + fp, cw, nb);
      x.strokeStyle = "#1a1a1a"; x.lineWidth = Math.max(2, W * 0.0015); x.strokeRect(cx, 0, cw, H);
      x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#111";
      { const t = String(it.country || "").toUpperCase(), fs = fit(x, t, cw * 0.9, H * 0.045, 900); x.font = `900 ${Math.round(fs)}px ${SANS}`; x.fillText(t, cx + cw / 2, hb / 2); }
      { const t = String(it.name || "").toUpperCase(), fs = fit(x, t, cw * 0.92, H * 0.045, 900); x.font = `900 ${Math.round(fs)}px ${SANS}`; x.fillText(t, cx + cw / 2, hb + fp + nb / 2); }
      const sw = cw * 0.72, sh = fp * 0.8, sx = cx + (cw - sw) / 2, sy = hb + (fp - sh) / 2;
      x.save(); shield(x, sx, sy, sw, sh); x.fillStyle = "#fff"; x.fill(); x.clip(); const f = flagImg(it.cc || codeOf(it.country)); if (f) cover(x, f, sx, sy, sw, sh); x.restore();
      x.save(); shield(x, sx, sy, sw, sh); x.strokeStyle = "#fff"; x.lineWidth = Math.max(2, W * 0.0025); x.stroke(); x.restore();
      const iy = hb + fp + nb; if (im) cover(x, im, cx, iy, cw, H - iy); else { x.fillStyle = "#ddd"; x.fillRect(cx, iy, cw, H - iy); }
      x.restore();
    }
  },
  timeline: {
    label: "Yillar bo'yicha", name: "Timeline", cw: 0.25, focus: true, per: [[1.8, "Tez"], [2.6, "O'rtacha"], [3.5, "Sekin"]], defPer: 2.6, imgRatio: "9:16", imgFmt: "vertical 9:16",
    fields: [F("val", "Raqam", "80px"), F("unit", "Birlik", "120px"), F("name", "Nomi", "minmax(0,1fr)"), F("desc", "Izoh", "minmax(0,1.5fr)")],
    sub: it => [it.val, it.unit].filter(Boolean).join(" "),
    imgPrompt: it => `${it.prompt || `Scene: ${it.name}`}, 2D cartoon illustration, clean bold outlines, soft muted colors, the same main character in every image, vertical 9:16, no text`,
    prompt: P => `You build the list for a YouTube "Timeline" video (like "Timeline: Growing Up in Prison"): tall illustrated cards slide by in order, each shows a NUMBER with a UNIT in a red hexagon (e.g. "13" + "Years Old"), a short red TITLE and a one-line explanation.
TOPIC: ${P.settings.subject}
Return exactly ${P.settings.count} steps in chronological order. Keep facts realistic and well-founded.
Language for "unit", "title" and "description": ${langName(P.settings.lang)}. "image_prompt" is always English and describes the SAME main character every time (age changes with the timeline).
- number: e.g. "13". unit: e.g. "Years Old" (same unit for every step).
- title: 1–3 words (e.g. "Emotional Instability").
- description: one short sentence, max 10 words.
- image_prompt: one sentence describing the scene with the main character.
Answer with JSON only: {"title":"...","items":[{"number":"...","unit":"...","title":"...","description":"...","image_prompt":"..."}]}`,
    draw(x, W, H, G, cx, i, s, it, im, an, focus = 0) {
      const cw = G.cw, imgB = H * 0.765, tB = H * 0.885, a = ease(s / 0.6), sc = 1 + 0.13 * focus;
      x.save(); x.translate(cx + cw / 2, H / 2); x.scale(sc, sc); x.translate(-(cx + cw / 2), -H / 2);
      x.beginPath(); x.rect(cx, 0, cw, H); x.clip();
      x.fillStyle = "#222"; x.fillRect(cx, 0, cw, imgB);
      if (im) { x.save(); x.globalAlpha = a; cover(x, im, cx, 0, cw, imgB, 1 + (1 - a) * 0.15); x.restore(); }
      x.fillStyle = "#fff"; x.fillRect(cx, imgB, cw, tB - imgB); x.fillStyle = "#1e88e5"; x.fillRect(cx, tB, cw, H - tB);
      textLines(x, it.name, cx + cw / 2, (imgB + tB) / 2, cw * 0.92, H * 0.05, 800, "#e01010", 2, 1.0);
      if (it.desc) textLines(x, it.desc, cx + cw / 2, (tB + H) / 2, cw * 0.9, H * 0.026, 600, "#fff", 2, 1.25);
      const b2 = (s - 0.25) / 0.5;
      if (b2 > 0) {
        const r = cw * 0.3, hx = cx + cw / 2, hy = H * 0.15, e = back(b2);
        x.save(); x.translate(hx, hy); x.scale(e, e); x.beginPath(); for (let k = 0; k < 6; k++) { const ang = -Math.PI / 2 + k * Math.PI / 3; k ? x.lineTo(r * Math.cos(ang), r * Math.sin(ang)) : x.moveTo(r * Math.cos(ang), r * Math.sin(ang)); } x.closePath();
        x.shadowColor = "rgba(0,0,0,.4)"; x.shadowBlur = r * 0.15; x.fillStyle = "#e3141b"; x.fill(); x.shadowColor = "transparent";
        x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
        const nf = fit(x, String(it.val || ""), r * 1.4, r * 0.75, 800); x.font = `800 ${Math.round(nf)}px ${SANS}`; x.fillText(String(it.val || ""), 0, it.unit ? -r * 0.12 : 0);
        if (it.unit) { const uf = fit(x, it.unit, r * 1.45, r * 0.28, 600); x.font = `600 ${Math.round(uf)}px ${SANS}`; x.fillText(it.unit, 0, r * 0.45); }
        x.restore();
      }
      x.restore();
    }
  },
  death: {
    label: "Vaqt o'tishi bilan", name: "What Happens After…", cw: 0.29, per: [[1.8, "Tez"], [2.6, "O'rtacha"], [3.5, "Sekin"]], defPer: 2.6, imgRatio: "9:16", imgFmt: "square 1:1", trim: true,
    fields: [F("pre", "Oldidan", "90px"), F("val", "Vaqt", "130px"), F("name", "Nomi", "minmax(0,1fr)"), F("desc", "Izoh", "minmax(0,1.6fr)")],
    sub: it => [it.pre, it.val].filter(Boolean).join(" "),
    imgPrompt: it => `${it.prompt || `Icon of ${it.name}`}, flat cartoon sticker icon, thick dark outlines, simple shapes, centered, isolated on a plain white background, no text`,
    prompt: P => `You build the list for a YouTube video in the style of "What Happens to Your Body After Death?": cards slide by in time order, each shows a small word "After" and a big TIME (e.g. "10 Seconds", "6 Hours", "2 Weeks"), a short TITLE, a one-sentence explanation and a simple cartoon icon.
TOPIC: ${P.settings.subject}
Return exactly ${P.settings.count} steps in chronological order. Scientifically accurate, well-known facts only.
Language for "pre", "time", "title" and "description": ${langName(P.settings.lang)}. "image_prompt" is always English.
- pre: the small word above the time (e.g. "After"). time: e.g. "10 Seconds".
- title: 1–3 words. description: one sentence, max 12 words.
- image_prompt: what the simple flat icon shows (one object), no text.
Answer with JSON only: {"title":"...","items":[{"pre":"After","time":"...","title":"...","description":"...","image_prompt":"..."}]}`,
    draw(x, W, H, G, cx, i, s, it, im) {
      const cw = G.cw, hb = H * 0.25, tb = H * 0.095, a = ease(s / 0.5), b = back((s - 0.25) / 0.45);
      x.save(); x.beginPath(); x.rect(cx, 0, cw, H); x.clip();
      x.fillStyle = "#d8d1c2"; x.fillRect(cx, 0, cw, H);
      x.fillStyle = "#8c0d0f"; x.fillRect(cx, -(1 - a) * hb, cw, hb); x.fillStyle = "#ececec"; x.fillRect(cx, hb, cw, tb);
      x.textAlign = "center"; x.textBaseline = "middle";
      x.globalAlpha = a;
      { const fs = fit(x, it.pre || "", cw * 0.8, H * 0.05, 800); x.font = `800 ${Math.round(fs)}px ${SANS}`; x.fillStyle = "#fff"; x.fillText(it.pre || "", cx + cw / 2, hb * 0.26); }
      { const fs = fit(x, it.val || "", cw * 0.92, H * 0.1, 800); x.font = `800 ${Math.round(fs)}px ${SANS}`; x.fillText(it.val || "", cx + cw / 2, hb * 0.65); }
      textLines(x, it.name, cx + cw / 2, hb + tb / 2, cw * 0.92, H * 0.05, 700, "#111", 1);
      if (it.desc) textLines(x, it.desc, cx + cw / 2, hb + tb + H * 0.06, cw * 0.86, H * 0.026, 500, "#222", 2, 1.25);
      x.globalAlpha = 1;
      if (im && b > 0) {
        x.save(); x.globalCompositeOperation = "multiply";
        if (this.big) { const top = hb + tb + H * 0.13, ah = H - top - H * 0.01, k = Math.min(cw * 0.96 / im.width, ah / im.height), w = im.width * k, h = im.height * k;   // qahramon: pastga tayanib, katta
          x.translate(cx + cw / 2, H - H * 0.01); x.scale(b, b); x.drawImage(im, -w / 2, -h, w, h); }
        else { const by = H * 0.6; x.translate(cx + cw / 2, H * 0.73); x.scale(b, b); contain(x, im, -cw * 0.4, -by * 0.42, cw * 0.8, by * 0.84); }
        x.restore();
      }
      x.fillStyle = "#fff"; x.fillRect(cx + cw - Math.max(2, W * 0.003), 0, Math.max(2, W * 0.003), H);
      x.restore();
    }
  },
  animals: {
    label: "Bo'y taqqoslash", name: "Size Comparison", cw: 0.333, per: [[1.6, "Tez"], [2.2, "O'rtacha"], [3, "Sekin"]], defPer: 2.2, imgRatio: "16:9", imgFmt: "landscape 16:9",
    fields: [F("name", "Nomi", "minmax(0,1.2fr)"), F("val", "Bo'yi (ft)", "110px"), F("unit", "Bo'yi (sm)", "120px")],
    sub: it => [it.val, it.unit && `(${it.unit})`].filter(Boolean).join(" "),
    imgPrompt: it => `${it.prompt || `A ${it.name}`} standing next to a plain white featureless mannequin human (175 cm tall), both shown at true real-life scale, photorealistic 3D render, dark grey studio background, thin dashed height lines, no text`,
    prompt: P => `You build the list for a YouTube "Size Comparison" video (like "60 Animals Taller Than a Human"): cards slide by from the shortest to the tallest, each shows a 3D render of the subject next to a 175 cm human, the NAME and the HEIGHT in feet/inches and in centimetres.
TOPIC: ${P.settings.subject}
Return exactly ${P.settings.count} items sorted from SHORTEST to TALLEST. Use real, verified average maximum heights (standing height / shoulder height as commonly quoted).
Language for "name": ${langName(P.settings.lang)}. "image_prompt" is always English.
- name: e.g. "Clydesdale Horse". height_ft: e.g. "6'1\\"". height_cm: e.g. "183 cm".
- image_prompt: a short description of the subject's pose and look.
Answer with JSON only: {"title":"...","items":[{"name":"...","height_ft":"...","height_cm":"...","image_prompt":"..."}]}`,
    draw(x, W, H, G, cx, i, s, it, im, an, focus, N) {
      const cw = G.cw, ib = H * 0.715, nb = H * 0.075, a = ease(s / 0.6), b = ease((s - 0.25) / 0.45);
      x.save(); x.beginPath(); x.rect(cx, 0, cw, H); x.clip();
      x.fillStyle = "#2c2c2c"; x.fillRect(cx, 0, cw, ib);
      if (im) { x.save(); x.globalAlpha = a; cover(x, im, cx, 0, cw, ib, 1 + (1 - a) * 0.1); x.restore(); }
      const r = H * 0.03, bx = cx + r * 1.5, by = ib - r * 1.5; x.fillStyle = "#6b1015"; x.beginPath(); x.arc(bx, by, r, 0, 7); x.fill(); x.strokeStyle = "#fff"; x.lineWidth = r * 0.12; x.stroke();
      x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `800 ${Math.round(r * 0.9)}px ${SANS}`; x.fillText(String(N - i), bx, by + r * 0.04);
      const yo = (1 - b) * (H - ib);
      x.fillStyle = "#d9d9d9"; x.fillRect(cx, ib + yo, cw, nb);
      const g = x.createLinearGradient(0, ib + nb, 0, H); g.addColorStop(0, "#0a1f9e"); g.addColorStop(1, "#071463"); x.fillStyle = g; x.fillRect(cx, ib + nb + yo, cw, H - ib - nb);
      { const fs = fit(x, it.name || "", cw * 0.92, H * 0.05, 800); x.font = `800 ${Math.round(fs)}px ${SANS}`; x.fillStyle = "#111"; x.fillText(it.name || "", cx + cw / 2, ib + nb / 2 + yo); }
      { const fs = fit(x, it.val || "", cw * 0.9, H * 0.1, 900); x.font = `900 ${Math.round(fs)}px ${SANS}`; x.fillStyle = "#ffee00"; x.fillText(it.val || "", cx + cw / 2, ib + nb + (H - ib - nb) * 0.4 + yo); }
      if (it.unit) { const t = `(${it.unit})`, fs = fit(x, t, cw * 0.9, H * 0.045, 700); x.font = `700 ${Math.round(fs)}px ${SANS}`; x.fillStyle = "#fff"; x.fillText(t, cx + cw / 2, ib + nb + (H - ib - nb) * 0.78 + yo); }
      x.fillStyle = "#c9c9c9"; x.fillRect(cx + cw - Math.max(2, W * 0.003), 0, Math.max(2, W * 0.003), H);
      x.restore();
    }
  }
};

// «What Happens If Your Muscles Double Every Day?» — «After / vaqt» kartalari, pastda bitta qahramon (har kartada o'zgarib boradi)
STY.growth = { ...STY.death, label: "Har kuni o'zgarish", name: "What Happens If…", big: true,
  imgPrompt: it => `${it.prompt || it.name}, full body, the same cartoon character in every image (same face, hair and clothes), standing, front view, 2D cartoon illustration, thick outlines, isolated on a plain white background, no text`,
  prompt: P => `You build the list for a YouTube video in the style of "What Happens If Your Muscles Double Every Day?": cards slide by in time order, each shows a small word "After" and a big TIME (e.g. "1 Minute", "2 Hours", "3 Days"), a short TITLE, a one-sentence explanation and a full-body cartoon of the SAME main character showing the change at that moment.
TOPIC: ${P.settings.subject}
Return exactly ${P.settings.count} steps in chronological order, the change growing step by step until the dramatic ending. Keep the science plausible.
Language for "pre", "time", "title" and "description": ${langName(P.settings.lang)}. "image_prompt" is always English and always describes the SAME character (describe hair, clothes once and repeat them every time).
- pre: e.g. "After". time: e.g. "2 Hours". title: 1–3 words. description: one sentence, max 14 words.
- image_prompt: the character's look and pose at this step.
Answer with JSON only: {"title":"...","items":[{"pre":"After","time":"...","title":"...","description":"...","image_prompt":"..."}]}` };

// Shorts: «Brend va davlati» jadvali — o'ng ustun qizil parda bilan yopiq, qo'ldagi tayoq pastga tushib har qatorni ochadi
STY.table = { label: "Brend va davlat", name: "Brands And Their Countries", tall: true, custom: true, per: [[1.2, "Tez"], [1.8, "O'rtacha"], [2.5, "Sekin"]], defPer: 1.8, imgRatio: "9:16", imgFmt: "square 1:1", search: true, trim: true,
  fields: [F("name", "Nomi (brend)", "minmax(0,1.2fr)"), F("country", "Davlat", "minmax(0,1fr)")],
  sub: it => it.country, codes: it => [it.cc || codeOf(it.country)],
  imgPrompt: it => it.prompt || `Product photo representing ${it.name}, isolated on a plain white background, no text`,
  prompt: P => `You build the list for a YouTube Shorts video like "Laptop brands and their countries": a two-column table — left the BRAND (with a small product picture), right its COUNTRY of origin (with flag), revealed row by row.
TOPIC: ${P.settings.subject}
Return exactly ${P.settings.count} well-known items. Real, verified facts only: the country is where the company/brand is headquartered.
Language for "country" and the column titles: ${langName(P.settings.lang)}. Keep brand names official.
- name: brand name. country: country name. country_code: ISO 3166-1 alpha-2.
Also give "col_a" (left column title, e.g. "BRAND") and "col_b" (right column title, e.g. "COUNTRY").
Answer with JSON only: {"title":"...","col_a":"...","col_b":"...","items":[{"name":"...","country":"...","country_code":".."}]}`,
  plan: (N, per) => ({ T: 1.2 + N * per + 2.4 }),
  drawAll(x, W, H, tt, P, imgs, per) {
    const N = P.items.length, X0 = W * 0.06, X1 = W * 0.94, cw = (X1 - X0) / 2, rh = H * 0.072, headH = H * 0.04;
    x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
    const cur = Math.max(-1, (tt - 1.2) / per);                     // nechta qator ochilgan (kasr: hozirgisi)
    const top0 = H * 0.2, want = H * 0.56, curY = top0 + headH + Math.max(0, cur) * rh, scroll = Math.max(0, curY - want);
    // sarlavha (siljimaydi)
    const title = String(P.title || P.name || "").toUpperCase();
    x.save(); const bw = W * 0.86, bh = H * 0.085, bx = (W - bw) / 2, by = H * 0.03;
    x.fillStyle = "#f5c518"; x.strokeStyle = "#c79a00"; x.lineWidth = W * 0.006; x.beginPath(); x.roundRect(bx, by, bw, bh, bh * 0.18); x.fill(); x.stroke();
    textLines(x, title, W / 2, by + bh / 2, bw * 0.9, bh * 0.4, 900, "#1f3d99", 2, 1.05); x.restore();
    // jadval
    x.save(); x.beginPath(); x.rect(0, H * 0.12, W, H * 0.88); x.clip(); x.translate(0, -scroll);
    const y0 = top0;
    x.fillStyle = "#f5c518"; x.fillRect(X0, y0, cw * 2, headH);
    x.fillStyle = "#222"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `800 ${Math.round(headH * 0.48)}px ${SANS}`;
    x.fillText(String(P.colA || "BRAND").toUpperCase(), X0 + cw / 2, y0 + headH / 2); x.fillText(String(P.colB || "COUNTRY").toUpperCase(), X0 + cw * 1.5, y0 + headH / 2);
    const first = Math.max(0, Math.floor((scroll + H * 0.12 - y0 - headH) / rh)), last = Math.min(N - 1, Math.ceil((scroll + H - y0 - headH) / rh));
    for (let i = first; i <= last; i++) {
      const it = P.items[i], y = y0 + headH + i * rh, im = imgs[i];
      x.fillStyle = "#fff"; x.fillRect(X0, y, cw * 2, rh);
      if (im) contain(x, im, X0 + cw * 0.25, y + rh * 0.06, cw * 0.5, rh * 0.6);
      x.fillStyle = "#111"; const fs = fit(x, it.name || "", cw * 0.92, rh * 0.2, 700); x.font = `700 ${Math.round(fs)}px ${SANS}`; x.fillText(it.name || "", X0 + cw / 2, y + rh * 0.82);
      if (i < cur + 0.0001) {
        const a = Math.min(1, (cur - i) / 0.25), fh = rh * 0.52, fw = fh * 1.5;
        x.save(); x.globalAlpha = a; x.shadowColor = "rgba(0,0,0,.3)"; x.shadowBlur = fh * 0.12; flagRect(x, it.cc || codeOf(it.country), X0 + cw * 1.5 - fw / 2, y + rh * 0.08, fw, fh); x.restore();
        x.globalAlpha = a; const f2 = fit(x, it.country || "", cw * 0.92, rh * 0.2, 700); x.font = `700 ${Math.round(f2)}px ${SANS}`; x.fillStyle = "#111"; x.fillText(it.country || "", X0 + cw * 1.5, y + rh * 0.82); x.globalAlpha = 1;
      }
      x.strokeStyle = "#cfcfcf"; x.lineWidth = Math.max(1, W * 0.0015); x.beginPath(); x.moveTo(X0, y + rh); x.lineTo(X1, y + rh); x.moveTo(X0 + cw, y); x.lineTo(X0 + cw, y + rh); x.stroke();
    }
    // qizil parda: hali ochilmagan qatorlar ustida
    const ry = y0 + headH + Math.max(0, Math.ceil(cur + 0.0001)) * rh, rEnd = y0 + headH + N * rh;
    if (ry < rEnd) { x.fillStyle = "#7d0a0a"; x.fillRect(X0 + cw, ry, cw, rEnd - ry); }
    x.restore();
    // qo'l va ko'rsatkich tayoq: uchi hozirgi qatorning o'ng katagida
    if (cur > -0.6 && cur < N + 0.3) {
      const c = Math.min(N - 1, Math.max(0, cur)), tipX = X0 + cw * 1.08, tipY = y0 + headH + (Math.floor(c) + 0.5) * rh - scroll + Math.sin(tt * 9) * rh * 0.03;
      hand(x, W, H, tipX, tipY);
    }
  }
};
// tayoqli qo'l (sodda chizma): tayoq uchi (tx,ty) da, qo'l pastki o'ngda
function hand(x, W, H, tx, ty) {
  const L = H * 0.24, ang = -1.05, hx = tx + Math.cos(ang + Math.PI) * -L * 0.55, hy = ty + L * 0.85;
  x.save(); x.lineCap = "round";
  x.strokeStyle = "#1565c0"; x.lineWidth = W * 0.012; x.beginPath(); x.moveTo(tx, ty); x.lineTo(hx, hy); x.stroke();
  x.fillStyle = "#1e88e5"; x.beginPath(); x.arc(tx, ty, W * 0.016, 0, 7); x.fill(); x.strokeStyle = "#0d47a1"; x.lineWidth = W * 0.003; x.stroke();
  x.fillStyle = "#f2c4a0"; x.strokeStyle = "#c98f6b"; x.lineWidth = W * 0.003;
  x.beginPath(); x.ellipse(hx + W * 0.03, hy + H * 0.05, W * 0.07, H * 0.06, -0.5, 0, 7); x.fill(); x.stroke();          // kaft
  x.beginPath(); x.roundRect(hx + W * 0.03, hy + H * 0.08, W * 0.12, H * 0.2, W * 0.04); x.fill(); x.stroke();            // bilak
  x.beginPath(); x.ellipse(hx - W * 0.01, hy + H * 0.01, W * 0.025, H * 0.035, -0.6, 0, 7); x.fill(); x.stroke();       // bosh barmoq
  x.restore();
}

/* ---------- sahifali (Mobil o'yinlar) ko'rinish: 4 ta karta bittadan chiqadi, keyin «jalyuzi» bilan keyingi sahifa ---------- */
export const PAGED_INTRO = 3.2;
export function pagedPlan(N, per, K) { const pages = Math.ceil(N / K), pageT = K * per + 1.6; return { pages, pageT, T: PAGED_INTRO + pages * pageT + 1.2 }; }
export function drawPaged(x, W, H, tt, P, imgs, st, per, T) {
  const K = st.paged, N = P.items.length, { pageT } = pagedPlan(N, per, K);
  x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
  const intro = () => {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#14203d"); g.addColorStop(1, "#22386b"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const a = ease(tt / 0.8), t = String(P.name || st.name).toUpperCase(); x.globalAlpha = a; x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
    const ls = (() => { x.font = `900 ${Math.round(H * 0.06)}px ${SANS}`; return wrap(x, t, W * 0.7, 3); })();
    ls.forEach((l, k) => x.fillText(l, W / 2, H * 0.42 + (k - (ls.length - 1) / 2) * H * 0.075)); x.globalAlpha = 1;
  };
  if (tt < PAGED_INTRO) { intro(); blinds(x, W, H, (tt - (PAGED_INTRO - 0.8)) / 0.8); return; }
  const t2 = tt - PAGED_INTRO, pg = Math.min(Math.floor(t2 / pageT), Math.ceil(N / K) - 1), lt = t2 - pg * pageT, G = { cw: W / K };
  for (let k = 0; k < K; k++) {
    const i = pg * K + k; if (i >= N) break; const s = lt - k * per; if (s < 0) continue;
    st.draw(x, W, H, G, k * G.cw, i, s, P.items[i], imgs[i]);
  }
  if (lt > pageT - 0.8 && pg < Math.ceil(N / K) - 1) blinds(x, W, H, (lt - (pageT - 0.8)) / 0.8);
}
// jalyuzi o'tishi: vertikal tasmalar aylanib oq bo'ladi
function blinds(x, W, H, u) {
  if (u <= 0) return; const n = 16, sw = W / n;
  for (let k = 0; k < n; k++) { const v = Math.max(0, Math.min(1, u * 1.6 - k / n * 0.6)); if (v <= 0) continue; const w = sw * Math.sin(v * Math.PI / 2); x.fillStyle = k % 2 ? "#f2f2f2" : "#fff"; x.fillRect(k * sw + (sw - w) / 2, 0, w, H); x.fillStyle = "rgba(0,0,0,.25)"; x.fillRect(k * sw + (sw - w) / 2, 0, Math.max(1, w * 0.06), H); }
}

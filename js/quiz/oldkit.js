// Eski Turon Gold Quiz dvigateli bilan ko'prik.
// Dvigatel (assets/quiz/engine.html) yashirin iframe'da yuklanadi; uning chizish funksiyalari, galereyalari,
// ovoz effektlari va musiqa generatori shu yerdan chaqiriladi. Shu tufayli eski dasturdagi barcha materiallar
// (270 fon, 331 taymer, 278 soat, 125 personaj, 130 stiker, 41 o'tish, 60 intro, 30 outro, 101 huk, 117 musiqa,
// 600+ ovoz effekti, 152 shrift) asl sifatda ishlaydi.
let ow = null, ready = null;

export function loadKit() {
  if (ready) return ready;
  ready = new Promise((ok, bad) => {
    const f = document.createElement("iframe");
    f.setAttribute("aria-hidden", "true"); f.tabIndex = -1;
    f.style.cssText = "position:fixed;left:-6000px;top:0;width:1280px;height:800px;border:0;visibility:hidden;pointer-events:none";
    f.src = "/videora-pro-update/assets/quiz/engine.html";
    const timer = setTimeout(() => bad(new Error("Quiz dvigateli yuklanmadi")), 30000);
    f.onload = async () => {
      const w = f.contentWindow;
      for (let i = 0; i < 100 && !(w.GAL && w.GAL.timer && w.drawTimer); i++) await new Promise(r => setTimeout(r, 100));
      clearTimeout(timer);
      if (!w.drawTimer) { bad(new Error("Quiz dvigateli ishga tushmadi")); return; }
      try { w.musStopPreview?.(); } catch {}
      try { vpIntros(w); } catch (e) { console.warn("intro to'plami:", e); }
      ow = w; ok(w);
    };
    document.body.appendChild(f);
  });
  return ready;
}
export const K = () => ow;

// Videora Pro intro to'plami: fon — savollardagi «Quyosh nurlari» fonlari (5 xil nur × 10 rang).
// Har biri boshqacha: shrift, sarlavha rangi, sarlavha ortidagi plashka, kartochka va kichik yozuv uslubi har xil.
const VP_FONTS = ["Luckiest Guy", "Bangers", "Lilita One", "Titan One", "Bungee", "Russo One", "Anton", "Bowlby One", "Paytone One", "Sigmar One", "Rowdies", "Carter One", "Chango", "Bebas Neue"];
const VP_TITLE = ["#FFD60A", "#FFFFFF", "#00E5FF", "#FFE45C", "#FFFFFF", "#B9FF4F", "#FFFFFF", "#FF9DE2"];
const VP_PLATE = ["none", "banner", "ribbon", "glossy", "stripe", "box", "banner", "ribbon", "glossy", "box"];
const VP_PLATEC = ["#E53935", "#1E40AF", "#111827", "#7C3AED", "#059669", "#DB2777", "#F97316", "#0EA5E9"];
const VP_TST = ["cartoon", "italic", "cartoon", "shadow", "gold", "cartoon", "metal", "italic"];
const VP_SUB = ["pill", "tag", "chips", "line", "pill", "plain", "tag"];
const VP_CARD = ["white", "polaroid", "white", "dark", "glass", "white"];
const VP_LAY = ["center", "float", "gallery", "center", "persp", "mag", "center"];
const VP_ANIM = ["pop", "drop", "zoom", "slide", "rise", "track"];
function vpIntros(w) {
  const HUES = w.BGHUE, ST = w.BGSTY.rays, list = [];
  ST.forEach((stName, si) => HUES.forEach(([h, hn], hi) => {
    const v = si * 10 + hi, n = si * 7 + hi * 3, light = w.in86Lum(w.hsl2hex(h, 92, 56)) >= 0.55;   // fon yorqinligi o'lchanadi (yashil, firuza, sariq, apelsin, limon, moviy — och)
    const id = si === 0 && h === 135 ? "classic" : "vp-rays-" + v;
    // och fonlarda (sariq, limon, apelsin, firuza) oq yozuv ko'rinmaydi: plashka faqat yo'q yoki yaltiroq, matn to'q rangda
    const plate = id === "classic" ? "none" : light ? (v % 2 ? "glossy" : "none") : VP_PLATE[(v * 3 + si) % VP_PLATE.length];
    // ranglar fonga mos: och fonda yozuv — fon rangining to'q tusi, ajratilgan so'z — oq (to'q chiziq bilan);
    // to'q fonda yozuv oq, ajratilgan so'z — fonga qarama-qarshi yorqin rang
    const BRIGHT = VP_TITLE.filter(c => c !== "#FFFFFF");
    let acc = light ? "#FFFFFF" : BRIGHT[(n + (h > 180 && h < 280 ? 1 : 0)) % BRIGHT.length];
    const txt = plate === "glossy" ? "#0D1B4C" : light ? w.hsl2hex(h, 85, 17) : "#FFFFFF";
    const pal = [w.hsl2hex(h, 92, 56), w.hsl2hex(h, 90, 40), id === "classic" ? "#FFD60A" : acc, id === "classic" ? "#FFFFFF" : txt, light ? w.hsl2hex(h, 85, 17) : "#FFFFFF"];
    const ex0 = VP_PLATEC[(v + si) % VP_PLATEC.length]; if (plate === "glossy") pal[2] = ex0;
    const ex = { font: id === "classic" ? "Luckiest Guy" : VP_FONTS[(v * 5 + 3) % VP_FONTS.length], plate, pc: VP_PLATEC[(v + si) % VP_PLATEC.length] };
    const tst = id === "classic" ? "cartoon" : plate === "glossy" ? "clean" : light ? (v % 2 ? "italic" : "cartoon") : VP_TST[(v + 2 * si) % VP_TST.length];
    list.push([id, stName + ", " + hn, "rays" + si, "vprays:" + v,
      id === "classic" ? "center" : VP_LAY[(v * 2 + si) % VP_LAY.length], id === "classic" ? "pop" : VP_ANIM[v % VP_ANIM.length],
      tst, id === "classic" ? "white" : VP_CARD[(v + hi) % VP_CARD.length], "rise",
      id === "classic" ? "pill" : VP_SUB[(v * 3 + 1) % VP_SUB.length], "fade", "head", pal, ex]);
  }));
  list.sort((a, b) => (b[0] === "classic") - (a[0] === "classic"));
  w.IN86 = list; w.IN86_BY = {}; list.forEach(d => { w.IN86_BY[d[0]] = d; });
  w.IN86_SETS.car = [list, [["all", "Hammasi"]]];
  [...new Set(list.map(d => d[13].font))].forEach(f => { try { w.loadFont(f); } catch {} });
  const prevBg = w.in86Bg;
  w.in86Bg = function (c, k, P, u) {
    const m = /^vprays:(\d+)$/.exec(String(k)); if (!m) return prevBg.apply(this, arguments);
    const o = [w.ctx, w.W, w.H, w.U, w.BASE];
    w.ctx = c; w.W = w.IN86_W; w.H = w.IN86_H; w.U = Math.min(w.W, w.H) / 1080; w.BASE = 1;
    try { c.save(); w.background(u, "rays:" + m[1]); } finally { c.restore(); w.ctx = o[0]; w.W = o[1]; w.H = o[2]; w.U = o[3]; w.BASE = o[4]; }
  };
  // Sarlavha ortidagi plashka (banner, lenta, yaltiroq, chiziq, quti)
  const prevTitle = w.in86Title;
  w.in86Title = function (c, p, d, P, text, x, y, maxW, px, align, u, t0, maxLines) {
    const ex = d[13];
    if (ex && ex.plate && ex.plate !== "none") {
      try {
        let size = px, L;
        for (let tr = 0; tr < 9; tr++) { c.font = w.in86Font(p, d, size); L = w.gcWrap(c, w.gcTok(text), maxW); if (L.lines.length <= (maxLines || 3)) break; size = Math.round(size * 0.9); }
        const lw = Math.max(...L.lines.map(l => l.reduce((a, t, i) => a + t.mw + (i && !t.glue ? L.sp : 0), 0)));
        const lh = 1.1 * size, hh = L.lines.length * lh + size * 0.55, ww = lw + size * 1.1;
        const cx = align === "left" ? x + lw / 2 : x, a = w.gcEO((u - t0 + 0.15) / 0.45);
        if (a > 0) {
          c.save(); c.globalAlpha *= a; c.translate(cx, y); c.scale(0.85 + 0.15 * a, 0.85 + 0.15 * a);
          const X = -ww / 2, Y = -hh / 2, pc = ex.pc;
          c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 24; c.shadowOffsetY = 10;
          if (ex.plate === "banner") { w.gcRR(c, X, Y, ww, hh, hh * 0.22); c.fillStyle = pc; c.fill(); c.shadowColor = "transparent"; c.lineWidth = 8; c.strokeStyle = "rgba(255,255,255,.95)"; c.stroke(); }
          else if (ex.plate === "ribbon") { const k = hh * 0.35; c.beginPath(); c.moveTo(X - k, Y); c.lineTo(X + ww + k, Y); c.lineTo(X + ww, Y + hh / 2); c.lineTo(X + ww + k, Y + hh); c.lineTo(X - k, Y + hh); c.lineTo(X, Y + hh / 2); c.closePath(); c.fillStyle = pc; c.fill(); c.shadowColor = "transparent"; c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(X, Y + hh * 0.82, ww, hh * 0.18); }
          else if (ex.plate === "glossy") { const g = c.createLinearGradient(0, Y, 0, Y + hh); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.55, "#EEF1F8"); g.addColorStop(1, "#C9D0E2"); w.gcRR(c, X, Y, ww, hh, hh / 2); c.fillStyle = g; c.fill(); c.shadowColor = "transparent"; c.lineWidth = 6; c.strokeStyle = pc; c.stroke(); w.gcRR(c, X + 14, Y + 8, ww - 28, hh * 0.4, hh * 0.2); c.fillStyle = "rgba(255,255,255,.7)"; c.fill(); }
          else if (ex.plate === "stripe") { c.shadowColor = "transparent"; c.fillStyle = "rgba(0,0,0,.42)"; c.fillRect(-w.IN86_W, Y, w.IN86_W * 2, hh); c.fillStyle = pc; c.fillRect(-w.IN86_W, Y - 8, w.IN86_W * 2, 8); c.fillRect(-w.IN86_W, Y + hh, w.IN86_W * 2, 8); }
          else if (ex.plate === "box") { w.gcRR(c, X, Y, ww, hh, 18); c.fillStyle = "rgba(10,8,30,.82)"; c.fill(); c.shadowColor = pc; c.shadowBlur = 26; c.shadowOffsetY = 0; c.lineWidth = 7; c.strokeStyle = pc; c.stroke(); }
          c.restore();
        }
      } catch (e) { /* plashka chizilmasa ham sarlavha chiqadi */ }
    }
    return prevTitle.apply(this, arguments);
  };
}
export const introId = id => ow?.IN86_BY?.[id] ? id : "classic";

// Dvigatel hujjatiga tegishli canvas (shriftlar shu hujjatda yuklanadi)
export function canvas(w, h) { const c = ow.document.createElement("canvas"); c.width = w; c.height = h; return c; }
export function withCtx(c, fn) { return ow.withCtx(c, fn); }

const SKIP = new Set(["custom", "own", "auto"]);
export function gal(id) { return ow?.GAL?.[id]?.o || null; }
export function items(id) {
  const o = gal(id); if (!o) return [];
  return o.items.filter(i => !SKIP.has(i.id) && i.cat !== "mine" && i.cat !== "special");
}
export function cats(id) { return (gal(id)?.cats || []).filter(c => c[0] !== "mine" && c[0] !== "special"); }

// Galereya kartochkasi rasmini chizish (e — animatsiya vaqti, bo'lmasa sokin rasm)
const thumbCache = new Map();
export function thumb(galId, itemId, target, e) {
  const o = gal(galId); if (!o || (!o.draw && !o.anim)) return;
  const w = o.w || 240, h = o.h || 150;
  const key = galId + "|" + w + "x" + h;
  let c = thumbCache.get(key);
  if (!c) { c = canvas(w, h); thumbCache.set(key, c); }
  try {
    ow.withCtx(c, () => {
      ow.ctx.clearRect(0, 0, w, h);
      if (e != null && o.anim) o.anim(itemId, e); else o.draw(itemId);
    });
  } catch (er) { const g = c.getContext("2d"); g.fillStyle = "#2a233d"; g.fillRect(0, 0, w, h); }
  if (target.width !== w) { target.width = w; target.height = h; }
  const g = target.getContext("2d"); g.clearRect(0, 0, w, h); g.drawImage(c, 0, 0);
}

// Intro dizayni kartochkasi
export function introThumb(id, target, P, imgs, e = 1.6) {
  const c = canvas(target.width || 320, target.height || 180);
  drawIntro(c, id, P, imgs, e, 4.5);
  target.getContext("2d").drawImage(c, 0, 0, target.width, target.height);
}

/* ---------------- ovoz ---------------- */
export async function sfxBuffer(kind, name) {
  if (!name || name === "none") return null;
  if (/^tt-/.test(name)) return null; // TikTok taymerlari fayl sifatida alohida o'ynaladi
  try { await ow.sfxRender(kind, name, undefined); } catch { return null; }
  const r = ow.SFXC[ow.sfxKey(kind, name, undefined)];
  return r && r.buf ? { buf: r.buf, lead: r.lead || 0 } : null;
}
export function sfxPreview(kind, id) { try { ow.ensureAudio(); ow.sfxPreview(kind, id); } catch (e) { console.warn(e); } }
export function musicBuffer(id) { if (!id || id === "none") return Promise.resolve(null); return Promise.resolve(ow.musGet(id)).catch(() => null); }
export function musicPreview(id) { try { ow.ensureAudio(); ow.musPreview(id); } catch (e) { console.warn(e); } }
export function musicStop() { try { ow.musStopPreview(); } catch {} }
export function sfxLabel(kind, id) { const it = (gal("sfx-" + kind)?.items || []).find(x => x.id === id); return it ? it.label : id; }
export const SFX_PLACES = () => ow.SFXORDER.map(k => [k, ow.SFXLABEL[k]]);

/* ---------------- rasmli taymer/soatlarni oldindan yuklash ---------------- */
export function kitWait(ids) {
  const ps = [];
  ids.filter(x => /^k:/.test(String(x || ""))).forEach(id => {
    const it = ow.kitItem(id); if (!it) return;
    if (/^bar_/.test(it.n)) ps.push(ow.kitImg(it.n + "_e").p, ow.kitImg(it.n + "_f").p); else ps.push(ow.kitImg(it.n).p);
  });
  return Promise.all(ps);
}
export function ttBuffer(id) { try { return Promise.resolve(ow.ttLoad(id)).catch(() => null); } catch { return Promise.resolve(null); } }
// Taymerning yarim enini o'lchash (s=100 da) — o'lchamni moslash uchun
const hwCache = new Map();
export function timerRatio(id) {
  if (hwCache.has(id)) return hwCache.get(id);
  const c = canvas(64, 64); let hw = 280;
  try { ow.withCtx(c, () => { hw = ow.drawTimer(id, 32, 32, 100, .5, 3, 5, 0) || 280; }); } catch {}
  const r = Math.max(.5, hw / 100); hwCache.set(id, r); return r;
}

/* ---------------- intro matnlari (hamma yo'nalish va tillar uchun) ---------------- */
const INTRO_TX = {
  uz: { tag: "Bilimingizni sinab ko'ring!", sub: "{N} TA SAVOL • HAR BIRIGA {T} SONIYA", head: "*QUIZ*", next: "KEYINGI *VIDEO*", subs: "OBUNA BO'LING" },
  "uz-Cyrl": { tag: "Билимингизни синаб кўринг!", sub: "{N} ТА САВОЛ • ҲАР БИРИГА {T} СОНИЯ", head: "*КВИЗ*", next: "КЕЙИНГИ *ВИДЕО*", subs: "ОБУНА БЎЛИНГ" },
  kaa: { tag: "Bilimińizdi sınap kóriń!", sub: "{N} SORAW • HÁR BIRINE {T} SEKUND", head: "*QUIZ*", next: "KELESI *VIDEO*", subs: "JAZILIŃ" },
  ru: { tag: "Проверь свои знания!", sub: "{N} ВОПРОСОВ • {T} СЕКУНД НА КАЖДЫЙ", head: "*КВИЗ*", next: "СЛЕДУЮЩЕЕ *ВИДЕО*", subs: "ПОДПИШИСЬ" },
  en: { tag: "Test your knowledge!", sub: "{N} QUESTIONS • {T} SECONDS EACH", head: "*QUIZ*", next: "WATCH *NEXT*", subs: "SUBSCRIBE" },
  kk: { tag: "Біліміңізді сынап көріңіз!", sub: "{N} СҰРАҚ • ӘРҚАЙСЫСЫНА {T} СЕКУНД", head: "*КВИЗ*", next: "КЕЛЕСІ *ВИДЕО*", subs: "ЖАЗЫЛЫҢЫЗ" },
  ky: { tag: "Билимиңизди сынап көрүңүз!", sub: "{N} СУРОО • АР БИРИНЕ {T} СЕКУНД", head: "*КВИЗ*", next: "КИЙИНКИ *ВИДЕО*", subs: "ЖАЗЫЛЫҢЫЗ" },
  tg: { tag: "Донишатонро санҷед!", sub: "{N} САВОЛ • БАРОИ ҲАР ЯК {T} СОНИЯ", head: "*КВИЗ*", next: "ВИДЕОИ *НАВБАТӢ*", subs: "ОБУНА ШАВЕД" },
  tk: { tag: "Bilimiňizi synap görüň!", sub: "{N} SORAG • HER BIRINE {T} SEKUNT", head: "*QUIZ*", next: "INDIKI *WIDEO*", subs: "ÝAZYLYŇ" },
  de: { tag: "Teste dein Wissen!", sub: "{N} FRAGEN • JE {T} SEKUNDEN", head: "*QUIZ*", next: "NÄCHSTES *VIDEO*", subs: "ABONNIEREN" },
  fr: { tag: "Teste tes connaissances !", sub: "{N} QUESTIONS • {T} SECONDES CHACUNE", head: "*QUIZ*", next: "VIDÉO *SUIVANTE*", subs: "ABONNE-TOI" },
  pt: { tag: "Teste seus conhecimentos!", sub: "{N} PERGUNTAS • {T} SEGUNDOS CADA", head: "*QUIZ*", next: "PRÓXIMO *VÍDEO*", subs: "INSCREVA-SE" },
  es: { tag: "¡Pon a prueba tus conocimientos!", sub: "{N} PREGUNTAS • {T} SEGUNDOS CADA UNA", head: "*QUIZ*", next: "MIRA EL *SIGUIENTE*", subs: "SUSCRÍBETE" },
  tr: { tag: "Bilgini test et!", sub: "{N} SORU • HER BİRİNE {T} SANİYE", head: "*QUIZ*", next: "SONRAKİ *VİDEO*", subs: "ABONE OL" },
  az: { tag: "Biliyinizi yoxlayın!", sub: "{N} SUAL • HƏR BİRİNƏ {T} SANİYƏ", head: "*QUIZ*", next: "NÖVBƏTİ *VİDEO*", subs: "ABUNƏ OLUN" }
};
function ensureIntroTexts(P) {
  // Kartochkalarga rasm qo'yish faqat "car" turida ishlaydi, shuning uchun uning matnlarini o'zimiznikiga almashtiramiz
  const lang = P.settings.lang, base = INTRO_TX[lang] || INTRO_TX.en, car = ow.GC_TXS.car;
  if (!ow.__tgCarEn) ow.__tgCarEn = { ...car.en };
  car[lang] = { ...ow.__tgCarEn, ...base, intro: P.introTitle || P.name || "QUIZ" };
  return lang;
}

/* ---------------- shrift ---------------- */
export function loadFont(name) { try { return Promise.resolve(ow.loadFont(name)); } catch { return Promise.resolve(); } }
export const FONT_STACK = name => `'${name}', 'Luckiest Guy', Impact, 'Segoe UI', sans-serif`;

/* ---------------- intro / huk / outro ---------------- */
// Intro: eski "IN86" dizaynlari. imgs — savol rasmlari (HTMLImageElement yoki null)
export function drawIntro(c, id, P, imgs, u, dur) {
  const d = ow.IN86_BY[id] || ow.IN86_BY.classic; if (!d) return;
  const vert = P.settings.ratio === "9:16";
  ow.IN86_W = vert ? 1080 : 1920; ow.IN86_H = vert ? 1920 : 1080;
  const lang = ensureIntroTexts(P);
  const p = { sub: "car", set: { fontH: d[13]?.font || undefined, introT: P.introTitle || P.name, introS: (INTRO_TX[P.settings.lang] || INTRO_TX.en).tag, introC: "", lang, ar: P.settings.ratio, n: P.questions.length, timer: P.look.T, sec: P.look.T }, qs: P.questions };
  const A = { car: {} }, list = [];
  // Introdagi «?» belgisi logoni yopishi kerak: savolda belgilangan logo joyi (q.mask) beriladi.
  // Avval berilmasdi — belgi har rasmda bir xil nuqtaga (o'rtadan pastroq) tushib, mashinaning turli joyida turib qolardi.
  const stOf = (q, im) => q.mask && im ? { u: q.mask.cx, v: q.mask.cy, s: q.mask.size * Math.min(im.naturalWidth || im.width, im.naturalHeight || im.height) / Math.max(1, im.naturalWidth || im.width) } : undefined;
  P.questions.slice(0, 6).forEach((q, i) => { list.push({ id: "q" + i, st: stOf(q, imgs[i]) }); if (imgs[i]) A.car["q" + i] = imgs[i]; });
  const sg = { dur, type: "intro" }, TL = { list, n: P.questions.length, segs: [sg], total: dur };
  const g = c.getContext("2d");
  g.save();
  g.setTransform(c.width / ow.IN86_W, 0, 0, c.height / ow.IN86_H, 0, 0);
  try { ow.withCtx(c, () => { ow.ctx.setTransform(c.width / ow.IN86_W, 0, 0, c.height / ow.IN86_H, 0, 0); ow.in86Draw(ow.ctx, p, A, TL, sg, u, d); }); }
  catch (e) { console.warn("intro", e); }
  g.restore();
}
function setPuzzles(P, imgs) {
  ow.S.puzzles = P.questions.map((q, i) => ({ img: imgs[i] || null, thumb: "", q: q.q, ans: null, clue: null, note: "", mode: "ans" }));
}
function setHookText(lines) {
  const d = ow.document;
  ["hookText1", "hookText2"].forEach((id, i) => { const el = d.getElementById(id); if (el) el.value = lines[i] || ""; });
}
export function drawHook(c, id, P, imgs, l, abs, dur) {
  setPuzzles(P, imgs);
  const lines = String(P.hook || "").split(/\n|\|/).map(s => s.trim()).filter(Boolean);
  setHookText([lines[0] || "", lines[1] || ""]);
  ow.S.hook = id || "classic";
  ow.withCtx(c, () => { try { ow.segHook({ dur, type: "hook" }, l, abs); } catch (e) { console.warn("hook", e); } });
}
// Outro va stiker yozuvlari video tilida chiqishi uchun qo'shimcha tarjimalar
const KEYS = ["THANKS FOR *WATCHING!*", "HOW MANY DID YOU *SOLVE?*", "COMMENT YOUR *SCORE* BELOW!", "GENIUS", "DETECTIVE", "ROOKIE", "SUBSCRIBE", "SUBSCRIBED", "COMMENT", "COMMENT BELOW", "CORRECT!"];
const EXTRA_L10N = {
  ru: ["СПАСИБО ЗА *ПРОСМОТР!*", "СКОЛЬКО ВЫ *УГАДАЛИ?*", "НАПИШИТЕ *РЕЗУЛЬТАТ* В КОММЕНТАРИЯХ!", "ГЕНИЙ", "ЗНАТОК", "НОВИЧОК", "ПОДПИШИСЬ", "ВЫ ПОДПИСАНЫ", "КОММЕНТИРУЙ", "ПИШИТЕ В КОММЕНТАРИЯХ", "ВЕРНО!"],
  "uz-Cyrl": ["КЎРГАНИНГИЗ УЧУН *РАҲМАТ!*", "НЕЧТАСИНИ *ТОПДИНГИЗ?*", "НАТИЖАНГИЗНИ *ИЗОҲДА* ЁЗИНГ!", "ДАҲО", "ДЕТЕКТИВ", "ЯНГИ БОШЛОВЧИ", "ОБУНА БЎЛИНГ", "ОБУНА БЎЛИНДИ", "ИЗОҲ ҚОЛДИРИНГ", "ИЗОҲДА ЁЗИНГ", "ТЎҒРИ!"],
  kaa: ["KÓRGENIŃIZ USHÍN *RAXMET!*", "NESHEWIN *TAPTIŃÍZ?*", "NÁTIYJEŃIZDI *PIKIRDE* JAZÍŃ!", "DANÍSHPAN", "DETEKTIV", "JAŃA BASLAWSHÍ", "JAZÍLÍŃ", "JAZÍLDÍŃÍZ", "PIKIR QALDÍRÍŃ", "PIKIRDE JAZÍŃ", "DURÍS!"],
  kk: ["КӨРГЕНІҢІЗГЕ *РАХМЕТ!*", "НЕШЕУІН *ТАПТЫҢЫЗ?*", "НӘТИЖЕҢІЗДІ *ПІКІРГЕ* ЖАЗЫҢЫЗ!", "ДАНЫШПАН", "БІЛГІР", "ЖАҢАДАН БАСТАУШЫ", "ЖАЗЫЛЫҢЫЗ", "ЖАЗЫЛДЫҢЫЗ", "ПІКІР ҚАЛДЫРЫҢЫЗ", "ПІКІРГЕ ЖАЗЫҢЫЗ", "ДҰРЫС!"],
  ky: ["КӨРГӨНҮҢҮЗ ҮЧҮН *РАХМАТ!*", "КАНЧАСЫН *ТАПТЫҢЫЗ?*", "ЖЫЙЫНТЫГЫҢЫЗДЫ *КОММЕНТКЕ* ЖАЗЫҢЫЗ!", "ГЕНИЙ", "БИЛЕРМАН", "ЖАҢЫ БАШТООЧУ", "ЖАЗЫЛЫҢЫЗ", "ЖАЗЫЛДЫҢЫЗ", "КОММЕНТ КАЛТЫРЫҢЫЗ", "КОММЕНТКЕ ЖАЗЫҢЫЗ", "ТУУРА!"],
  tg: ["ТАШАККУР БАРОИ *ТАМОШО!*", "ЧАНДТОРО *ЁФТЕД?*", "НАТИҶАРО ДАР *ШАРҲ* НАВИСЕД!", "ДОҲӢ", "ДОНО", "НАВОМӮЗ", "ОБУНА ШАВЕД", "ОБУНА ШУДЕД", "ШАРҲ НАВИСЕД", "ДАР ШАРҲ НАВИСЕД", "ДУРУСТ!"],
  tk: ["TOMAŞA EDENIŇIZ ÜÇIN *SAG BOLUŇ!*", "NÄÇESINI *TAPDYŇYZ?*", "NETIJÄŇIZI *TESWIRDE* ÝAZYŇ!", "ZEHINLI", "BILERMEN", "TÄZE BAŞLAÝJY", "ÝAZYLYŇ", "ÝAZYLDYŇYZ", "TESWIR ÝAZYŇ", "TESWIRDE ÝAZYŇ", "DOGRY!"],
  de: ["DANKE FÜRS *ZUSCHAUEN!*", "WIE VIELE HAST DU *GELÖST?*", "SCHREIB DEIN *ERGEBNIS* IN DIE KOMMENTARE!", "GENIE", "DETEKTIV", "ANFÄNGER", "ABONNIEREN", "ABONNIERT", "KOMMENTIEREN", "SCHREIB ES UNTEN", "RICHTIG!"],
  fr: ["MERCI D'AVOIR *REGARDÉ !*", "COMBIEN AS-TU *TROUVÉ ?*", "ÉCRIS TON *SCORE* EN COMMENTAIRE !", "GÉNIE", "DÉTECTIVE", "DÉBUTANT", "ABONNE-TOI", "ABONNÉ", "COMMENTE", "ÉCRIS EN COMMENTAIRE", "CORRECT !"],
  pt: ["OBRIGADO POR *ASSISTIR!*", "QUANTAS VOCÊ *ACERTOU?*", "ESCREVA SUA *PONTUAÇÃO* NOS COMENTÁRIOS!", "GÊNIO", "DETETIVE", "INICIANTE", "INSCREVA-SE", "INSCRITO", "COMENTE", "COMENTE ABAIXO", "CORRETO!"],
  tr: ["İZLEDİĞİN İÇİN *TEŞEKKÜRLER!*", "KAÇINI *BİLDİN?*", "SKORUNU *YORUMA* YAZ!", "DAHİ", "DEDEKTİF", "ÇAYLAK", "ABONE OL", "ABONE OLUNDU", "YORUM YAP", "YORUMA YAZ", "DOĞRU!"],
  az: ["İZLƏDİYİNİZ ÜÇÜN *TƏŞƏKKÜRLƏR!*", "NEÇƏSİNİ *TAPDINIZ?*", "NƏTİCƏNİZİ *ŞƏRHƏ* YAZIN!", "DAHİ", "DETEKTİV", "YENİ BAŞLAYAN", "ABUNƏ OLUN", "ABUNƏ OLDUNUZ", "ŞƏRH YAZIN", "ŞƏRHƏ YAZIN", "DOĞRU!"]
};
export function setVideoLang(lang) {
  if (EXTRA_L10N[lang] && !ow.L10N[lang]) ow.L10N[lang] = Object.fromEntries(KEYS.map((k, i) => [k, EXTRA_L10N[lang][i]]));
  ow.LANG = ow.L10N[lang] ? lang : "en";
}
export function drawOutro(c, id, P, imgs, l, abs, bg) {
  setPuzzles(P, imgs);
  setVideoLang(P.settings.lang);
  ow.withCtx(c, () => { try { ow.endDraw({ bg, type: "outro" }, l, abs, id); } catch (e) { console.warn("outro", e); } });
}

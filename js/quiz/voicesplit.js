// Bitta umumiy ovoz yozuvini gaplarga bo'lish (Videora usuli, har qanday tilda).
// a) 10 ms bo'laklarda RMS. Chegara = shovqin (10-persentil) + (95-persentil − shovqin) × 0.06.
//    Kamida 60 ms chegaradan past joy — pauza.
// b) Bo'g'inlar sanaladi: tezlik = gapirilgan vaqt / bo'g'inlar soni.
// c) Gap oxirlari pauzalarga dinamik dasturlash bilan moslanadi (gap ichidagi . ! ? , joylari ham hisobga olinadi).
// d) Moslanmasa: bo'g'inlar bo'yicha bo'linadi va har kesim ±1.2 s ichidagi eng yaqin pauzaga suriladi.
// e) Kesishda 0.11 s joy qoldiriladi (uchlaridagi 12 ms fade — ijroda, audio.js).
// Natija: har gap uchun { off, dur } soniyalarda.
const VOW = /[aeiouyаеёиоуыэюяўөүіäöüéèáíóúəɪʊ]/giu;
export function syllables(s) {
  const t = String(s || "").toLowerCase().replace(/o['ʻ‘’`]/g, "o").replace(/g['ʻ‘’`]/g, "g");
  const n = (t.match(VOW) || []).length;
  const digits = (t.match(/\d/g) || []).length * 2;
  return Math.max(1, n + digits);
}

export function rmsFrames(buf) {
  const sr = buf.sampleRate, ch = buf.numberOfChannels, hop = Math.round(sr * 0.01), frames = Math.floor(buf.length / hop);
  const data = [...Array(ch)].map((_, c) => buf.getChannelData(c)), rms = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    let s = 0; const a = f * hop;
    for (let i = a; i < a + hop; i++) { let v = 0; for (let c = 0; c < ch; c++) v += data[c][i]; v /= ch; s += v * v; }
    rms[f] = Math.sqrt(s / hop);
  }
  return rms;
}

export function findPauses(buf) {
  const rms = rmsFrames(buf), n = rms.length;
  if (!n) return { start: 0, end: buf.duration, gaps: [], thr: 0 };
  const so = Float32Array.from(rms).sort();
  const noise = so[Math.floor(n * 0.10)], loud = so[Math.min(n - 1, Math.floor(n * 0.95))];
  const thr = noise + (loud - noise) * 0.06, low = f => rms[f] < thr;
  let first = 0, last = n - 1;
  while (first < n && low(first)) first++;
  while (last > first && low(last)) last--;
  const gaps = [];
  for (let f = first; f <= last;) {
    if (low(f)) { const s = f; while (f <= last && low(f)) f++; if (f - s >= 6) gaps.push({ a: s * 0.01, b: f * 0.01, len: (f - s) * 0.01 }); }
    else f++;
  }
  return { start: first * 0.01, end: (last + 1) * 0.01, gaps, thr };
}

export function splitAudio(buf, lines) {
  const N = lines.length;
  if (!N) return [];
  const { start, end, gaps: G } = findPauses(buf);
  if (N === 1) return [seg(buf, start, end)];
  // b) bo'g'in tezligi: gapirilgan vaqt (pauzalarsiz) / bo'g'inlar
  const syl = lines.map(syllables), S = syl.reduce((a, b) => a + b, 0);
  const inner = lines.map(l => (String(l).trim().replace(/[.!?…,;:]+$/, "").match(/[.!?…,;:]/g) || []).length);
  const innerAll = inner.reduce((a, b) => a + b, 0);
  const pauseSum = G.reduce((a, g) => a + g.len, 0);
  const spoken = Math.max(0.1, end - start - pauseSum);
  const rate = spoken / S;
  // gap oxiridagi pauza va gap ichidagi tinish belgisi pauzasi — o'rtacha pauza uzunligidan
  const avgP = G.length ? pauseSum / G.length : 0, endP = avgP, inP = innerAll ? avgP * 0.5 : 0;
  const expect = []; let acc = start;
  for (let k = 0; k < N - 1; k++) { acc += syl[k] * rate + inner[k] * inP; expect.push(acc + endP / 2); acc += endP; }
  // tekislash: kutilgan vaqtlar oxiri haqiqiy oxirga to'g'ri kelsin
  const lastEnd = acc + syl[N - 1] * rate + inner[N - 1] * inP, k0 = (end - start) / Math.max(0.1, lastEnd - start);
  for (let k = 0; k < N - 1; k++) expect[k] = start + (expect[k] - start) * k0;
  // c) dinamik dasturlash: N−1 ta kesim, har biri boshqa pauzaga, tartib saqlanadi
  let cuts = null;
  if (G.length >= N - 1) {
    const maxLen = Math.max(...G.map(g => g.len)), span = end - start;
    const cost = (k, g) => { const mid = (G[g].a + G[g].b) / 2, d = (mid - expect[k]) / span; return d * d * 60 - (G[g].len / maxLen) * 0.5; };
    const K = N - 1, M = G.length, dp = [...Array(K)].map(() => new Float64Array(M).fill(Infinity)), from = [...Array(K)].map(() => new Int32Array(M).fill(-1));
    for (let g = 0; g < M; g++) dp[0][g] = cost(0, g);
    for (let k = 1; k < K; k++) {
      let best = Infinity, bi = -1;
      for (let g = k; g < M; g++) {
        if (dp[k - 1][g - 1] < best) { best = dp[k - 1][g - 1]; bi = g - 1; }
        if (bi >= 0) { dp[k][g] = best + cost(k, g); from[k][g] = bi; }
      }
    }
    let g = -1, bv = Infinity;
    for (let i = 0; i < M; i++) if (dp[K - 1][i] < bv) { bv = dp[K - 1][i]; g = i; }
    const out = [];
    for (let k = K - 1; k >= 0 && g >= 0; k--) { out.unshift(G[g]); g = from[k][g]; }
    // moslik tekshiruvi: har kesim kutilgan joydan 1.2 s dan (uzun ovozda — 8% dan) uzoq bo'lmasin
    if (out.length === K && out.every((c, k) => Math.abs((c.a + c.b) / 2 - expect[k]) <= Math.max(1.2, span * 0.08))) cuts = out;
  }
  // d) moslanmasa: matn bo'yicha bo'lib, ±1.2 s ichidagi eng yaqin pauzaga suramiz
  if (!cuts) {
    let prev = start; cuts = [];
    for (let k = 0; k < N - 1; k++) {
      const e = expect[k];
      const near = G.filter(g => g.a > prev && Math.abs((g.a + g.b) / 2 - e) <= 1.2).sort((x, y) => Math.abs((x.a + x.b) / 2 - e) - Math.abs((y.a + y.b) / 2 - e))[0];
      const c = near || { a: e - 0.02, b: e + 0.02, len: 0.04 };
      cuts.push(c); prev = c.b;
    }
  }
  const out = [];
  for (let i = 0; i < N; i++) out.push(seg(buf, i === 0 ? start : cuts[i - 1].b, i === N - 1 ? end : cuts[i].a));
  return out;
}
// e) 0.11 s joy qoldirib kesish
const PAD = 0.11;
function seg(buf, a, b) { const off = Math.max(0, a - PAD), e = Math.min(buf.duration, b + PAD); return { off, dur: Math.max(0.2, e - off) }; }

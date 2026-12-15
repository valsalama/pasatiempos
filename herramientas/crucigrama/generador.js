// Generador de crucigramas densos (offline). Uso: node gen.js config.json
'use strict';
const fs = require('fs');
const LETRAS = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ';
const LI = {}; [...LETRAS].forEach((l, i) => { LI[l] = i; });

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function pop(x) { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0F0F0F0F) * 0x01010101) >>> 24; }

class Dic {
  constructor(palabras) {
    this.porL = {};
    for (const p of palabras) { const L = [...p].length; (this.porL[L] = this.porL[L] || []).push(p); }
    this.idx = {}; this.todo = {}; this.W = {};
    for (const L in this.porL) {
      const ws = this.porL[L], n = ws.length, W = Math.ceil(n / 32);
      this.W[L] = W;
      const t = new Uint32Array(W); for (let i = 0; i < n; i++) t[i >> 5] |= 1 << (i & 31);
      this.todo[L] = t;
      const ix = [];
      for (let k = 0; k < L; k++) { ix.push([]); for (let c = 0; c < 27; c++) ix[k].push(new Uint32Array(W)); }
      ws.forEach((p, i) => { [...p].forEach((ch, k) => { ix[k][LI[ch]][i >> 5] |= 1 << (i & 31); }); });
      this.idx[L] = ix;
    }
  }
}

function slotsDe(N, neg) {
  const S = [];
  for (const d of ['h', 'v']) for (let a = 0; a < N; a++) {
    let b = 0;
    while (b < N) {
      const cel = (k) => d === 'h' ? a * N + k : k * N + a;
      if (neg[cel(b)]) { b++; continue; }
      let e = b; while (e < N && !neg[cel(e)]) e++;
      const cells = []; for (let k = b; k < e; k++) cells.push(cel(k));
      S.push({ d, cells }); b = e;
    }
  }
  return S;
}
function conexo(N, neg) {
  let ini = -1, total = 0;
  for (let i = 0; i < N * N; i++) if (!neg[i]) { total++; if (ini < 0) ini = i; }
  if (ini < 0) return false;
  const vis = new Uint8Array(N * N); const st = [ini]; vis[ini] = 1; let n = 1;
  while (st.length) {
    const i = st.pop(), r = Math.floor(i / N), c = i % N;
    for (const [rr, cc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue;
      const j = rr * N + cc; if (neg[j] || vis[j]) continue; vis[j] = 1; n++; st.push(j);
    }
  }
  return n === total;
}
function plantilla(N, ratio, maxL, rnd) {
  const ok = (neg, final) => slotsDe(N, neg).every((s) => (s.cells.length >= 3 || s.cells.length === 0) && (!final || s.cells.length <= maxL));
  const largas = (neg) => slotsDe(N, neg).reduce((a, s) => a + Math.max(0, s.cells.length - maxL), 0);
  for (let t = 0; t < 3000; t++) {
    let neg = new Uint8Array(N * N); let cnt = 0; const obj = Math.round(N * N * ratio);
    const pos = []; for (let i = 0; i < N * N; i++) pos.push(i);
    for (let i = pos.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pos[i], pos[j]] = [pos[j], pos[i]]; }
    for (const i of pos.concat(pos)) {
      if (cnt >= obj && ok(neg, true)) break;
      if (neg[i]) continue;
      const n2 = neg.slice(); n2[i] = 1; n2[N * N - 1 - i] = 1;
      if (!ok(n2, false) || !conexo(N, n2)) continue;
      if (cnt >= obj && largas(n2) >= largas(neg)) continue;
      neg = n2; cnt = neg.reduce((a, b) => a + b, 0);
    }
    if (ok(neg, true) && conexo(N, neg) && cnt <= obj + 4) return neg;
  }
  return null;
}

function llenar(N, neg, D, prio, rnd, limite, semillas) {
  const S = slotsDe(N, neg).filter((s) => s.cells.length >= 3);
  const grid = new Array(N * N).fill('');
  const celSlots = Array.from({ length: N * N }, () => []);
  S.forEach((s, si) => s.cells.forEach((c) => celSlots[c].push(si)));
  const asig = new Array(S.length).fill(null); const usadas = new Set();
  let nodos = 0;
  function cands(si) {
    const s = S[si], L = s.cells.length; const base = D.todo[L]; if (!base) return null;
    let m = null;
    s.cells.forEach((c, k) => { const ch = grid[c]; if (!ch) return; const b = D.idx[L][k][LI[ch]]; if (!m) m = b.slice(); else for (let w = 0; w < m.length; w++) m[w] &= b[w]; });
    if (!m) m = base.slice();
    return m;
  }
  function cuenta(m) { let n = 0; for (let w = 0; w < m.length; w++) if (m[w]) n += pop(m[w]); return n; }
  function poner(si, p) { const puestas = []; [...p].forEach((ch, k) => { const c = S[si].cells[k]; if (!grid[c]) { grid[c] = ch; puestas.push(c); } }); asig[si] = p; usadas.add(p); return puestas; }
  function sacar(si, puestas) { puestas.forEach((c) => { grid[c] = ''; }); usadas.delete(asig[si]); asig[si] = null; }
  function vivo(si) { const m = cands(si); if (!m) return false; for (let w = 0; w < m.length; w++) if (m[w]) return true; return false; }
  // semillas: palabras que queremos meter primero (cobertura)
  for (const p of semillas || []) {
    const L = [...p].length;
    const libres = S.map((s, si) => si).filter((si) => asig[si] === null && S[si].cells.length === L);
    for (let i = libres.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [libres[i], libres[j]] = [libres[j], libres[i]]; }
    for (const si of libres) {
      if (usadas.has(p)) break;
      const ok = S[si].cells.every((c, k) => !grid[c] || grid[c] === [...p][k]);
      if (!ok) continue;
      const puestas = poner(si, p);
      let vive = true; for (const c of puestas) for (const sj of celSlots[c]) if (asig[sj] === null && !vivo(sj)) vive = false;
      if (!vive) sacar(si, puestas); else break;
    }
  }
  function rec() {
    if (++nodos > limite) return false;
    let best = -1, bm = null, bc = Infinity;
    for (let si = 0; si < S.length; si++) {
      if (asig[si] !== null) continue;
      const m = cands(si); if (!m) return false;
      const c = cuenta(m); if (!c) return false;
      if (c < bc) { bc = c; best = si; bm = m; }
    }
    if (best < 0) return true;
    const L = S[best].cells.length; const ws = D.porL[L];
    let ids = [];
    for (let w = 0; w < bm.length; w++) { let x = bm[w]; while (x) { const b = x & -x; const i = (w << 5) + (31 - Math.clz32(b)); x ^= b; if (!usadas.has(ws[i])) ids.push(ws[i]); } }
    ids = ids.map((p) => [p, prio(p) + rnd() * 0.6]).sort((a, b) => b[1] - a[1]).slice(0, 25).map((x) => x[0]);
    for (const p of ids) {
      const puestas = poner(best, p);
      let vive = true;
      for (const c of puestas) { for (const sj of celSlots[c]) if (asig[sj] === null && !vivo(sj)) { vive = false; break; } if (!vive) break; }
      if (vive && rec()) return true;
      sacar(best, puestas);
      if (nodos > limite) return false;
    }
    return false;
  }
  if (!rec()) return null;
  return { sol: grid.map((ch, i) => neg[i] ? '#' : ch).join(''), palabras: asig.slice() };
}

module.exports = { Dic, plantilla, llenar, mulberry };

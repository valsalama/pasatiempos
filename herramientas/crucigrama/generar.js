// node final.js N ratio objetivo lim seed salida [cubiertas.json]
const { Dic, plantilla, llenar, mulberry } = require('./generador.js');
const fs = require('fs');
const [N, ratio, objetivo, lim, seed] = process.argv.slice(2, 7).map(Number);
const salida = process.argv[7]; const modoCobertura = process.argv[8];
const lista = JSON.parse(fs.readFileSync(__dirname + '/lista.json')).map((e) => e[0]);
const D = new Dic(lista);
const rnd = mulberry(seed);
const usos = {};
let previas = [];
if (modoCobertura) { // contar usos de todas las grillas ya hechas
  for (const f of modoCobertura.split(',')) for (const g of JSON.parse(fs.readFileSync(f))) g.p.forEach((p) => { usos[p] = (usos[p] || 0) + 1; });
}
const prio = (p) => (usos[p] ? -0.08 * usos[p] : 2);
const grillas = [];
const t0 = Date.now(); let intentos = 0;
const faltan = () => lista.filter((p) => !usos[p] && [...p].length <= Math.min(9, N));
while (true) {
  const pend = faltan();
  if (modoCobertura ? (!pend.length || intentos > objetivo) : grillas.length >= objetivo) break;
  intentos++;
  const neg = plantilla(N, ratio, 9, rnd); if (!neg) continue;
  // largos de las casillas disponibles
  const largos = new Set();
  for (let a = 0; a < N; a++) for (const d of [0, 1]) { let run = 0; for (let b = 0; b <= N; b++) { const i = d ? b * N + a : a * N + b; if (b < N && !neg[i]) run++; else { if (run >= 3) largos.add(run); run = 0; } } }
  const cand = pend.filter((p) => largos.has([...p].length));
  const semillas = [];
  for (let k = 0; k < (modoCobertura ? 1 : 2) && cand.length; k++) semillas.push(cand.splice(Math.floor(rnd() * cand.length), 1)[0]);
  const r = llenar(N, neg, D, prio, rnd, lim, semillas);
  if (!r) continue;
  r.palabras.forEach((p) => { usos[p] = (usos[p] || 0) + 1; });
  grillas.push({ s: r.sol, p: r.palabras });
  if (grillas.length % 25 === 0) console.log(N, grillas.length, 'faltan', faltan().length, Math.round((Date.now() - t0) / 1000) + 's');
}
fs.writeFileSync(salida, JSON.stringify(grillas));
console.log('fin', N, grillas.length, 'faltan', faltan().length, intentos);

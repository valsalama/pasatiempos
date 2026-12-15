// node armar.js salida.js g7.json g9.json ...  -> arma js/grillas-crucigrama.js y verifica cobertura
const fs = require('fs');
const [salida, ...archivos] = process.argv.slice(2);
const lista = JSON.parse(fs.readFileSync(__dirname + '/lista.json')).map((e) => e[0]);
const dic = new Set(lista);
const por = {}; const usos = {};
for (const f of archivos) for (const g of JSON.parse(fs.readFileSync(f))) {
  const N = Math.round(Math.sqrt(g.s.length));
  g.p.forEach((p) => { if (!dic.has(p)) throw new Error('palabra fuera del diccionario: ' + p); usos[p] = (usos[p] || 0) + 1; });
  (por[N] = por[N] || new Set()).add(g.s);
}
const faltan = lista.filter((p) => !usos[p]);
const total = Object.values(por).reduce((a, s) => a + s.size, 0);
let js = '/* grillas-crucigrama.js · Grillas resueltas del Crucigrama (generadas aparte, no editar a mano)\n' +
  '   Cada grilla es un texto de N×N letras, fila por fila, con # en las casillas negras.\n' +
  '   Entre todas usan cada palabra de palabras.js al menos una vez.\n' +
  '   Para regenerarlas: herramientas/crucigrama/LEEME.md */\n' +
  'window.GrillasCrucigrama = {\n';
js += Object.keys(por).sort((a, b) => a - b).map((N) => '  ' + N + ': [\n' + [...por[N]].map((s) => "    '" + s + "'").join(',\n') + '\n  ]').join(',\n');
js += '\n};\n';
fs.writeFileSync(salida, js);
console.log('grillas', total, Object.fromEntries(Object.entries(por).map(([k, v]) => [k, v.size])), 'palabras usadas', Object.keys(usos).length, '/', lista.length, 'faltan', faltan.length, faltan.slice(0, 80).join(' '));

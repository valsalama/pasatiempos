/* aldea.js · Menú principal: una aldea isométrica que ocupa toda la pantalla
   Expone: Aldea.montar(contenedor, { el, infoJuego }) → { destruir() }

   - Cada juego es una plataforma con su propio edificio (casas, torre, molino, granero...).
   - Están ordenadas de más a menos jugado y unidas por un camino de piedra que zigzaguea.
   - La cantidad de columnas se adapta al ancho de la pantalla (2 en celular, hasta 6 en compu).
   - De noche (modo oscuro) se encienden las ventanas y los faroles.
   - Todo el dibujo es SVG hecho en código. No hay innerHTML con datos de la persona:
     el SVG sale solo de constantes de este archivo y el nombre del juego va con textContent. */
(function (global) {
  'use strict';

  /* Orden de popularidad (de más a menos jugado) y edificio de cada juego */
  const ALDEA = [
    ['wordle', 'casona'], ['sudoku', 'torre'], ['solitario', 'taberna'], ['sopa-de-letras', 'casa'],
    ['crucigrama', 'tienda'], ['buscaminas', 'granero'], ['2048', 'molino'], ['ahorcado', 'plaza'],
    ['conexiones', 'mercado'], ['mahjong', 'casona'], ['memoria', 'invernadero'], ['spelling-bee', 'colmenar'],
    ['tateti', 'casa'], ['cuatro-en-linea', 'torre'], ['nonogramas', 'tienda'], ['sort-liquid', 'plaza'],
    ['flow', 'molino'], ['laberinto', 'setos'], ['tangram', 'casa'], ['puzzle-deslizante', 'granero'],
    ['reversi', 'casona'], ['anagramas', 'taberna'], ['simon', 'torre'], ['mastermind', 'tienda'],
    ['parking-jam', 'granero'], ['torres-de-hanoi', 'torre'], ['criptograma', 'casona'], ['sokoban', 'mercado'],
    ['lights-out', 'plaza'], ['escalera', 'casa'], ['piramide', 'molino'], ['loop-line', 'invernadero']
  ];

  const PAREDES = ['#efe4cf', '#e6d2ae', '#dcc2aa', '#d5dac6', '#eadcc6', '#d2d7d6'];
  const TECHOS = ['#b5603c', '#8c4b3b', '#5b6b7f', '#6f7f52', '#9a6a45', '#a8553f'];
  const MADERA = '#6b4a35';

  // Medidas del dibujo de cada plataforma (unidades del viewBox)
  const VB = { x: -104, y: -150, w: 208, h: 232 };
  const CENTRO_Y = -VB.y / VB.h;
  const ESCALA = 1.22; // los edificios se dibujan un poco más grandes que la plataforma // dónde cae el centro de la plataforma, en proporción del alto

  /* ---------- Colores ---------- */
  function rgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function hex(c) { return '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
  function mezclar(a, b, t) { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); }
  const luz = (c, t) => mezclar(c, '#fffaf0', t);
  const sombra = (c, t) => mezclar(c, '#2a2620', t);

  /* Números al azar pero siempre iguales para cada juego (así la aldea no cambia en cada visita) */
  function azar(semilla) {
    let a = semilla >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- Proyección isométrica 2:1 ---------- */
  const P = (gx, gy, z) => [gx - gy, (gx + gy) / 2 - (z || 0)];
  const f = (n) => n.toFixed(1);
  const pt = (p) => f(p[0]) + ',' + f(p[1]);
  const poli = (pts) => pts.map(pt).join(' ');
  const pol = (pts, color, extra) => '<polygon points="' + poli(pts) + '" fill="' + color + '"' + (extra || '') + '/>';
  const linea = (a, b, color, ancho) => '<line x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b[0]) + '" y2="' + f(b[1]) + '" stroke="' + color + '" stroke-width="' + ancho + '" stroke-linecap="round"/>';
  const suave = (color) => ' stroke="' + color + '" stroke-width="1.2" stroke-linejoin="round"';

  /* ---------- Dibujo de una plataforma ---------- */
  function dibujar(indice, tipo) {
    const r = azar(indice * 7919 + 17);
    const elegir = (lista) => lista[Math.floor(r() * lista.length)];
    const items = []; // { p: profundidad, b: dibujo base, l: luces de noche }
    const agregar = (p, b, l) => items.push({ p, b, l: l || '' });
    const pared = PAREDES[(indice * 5 + 1) % PAREDES.length];
    const techo = TECHOS[(indice * 7 + 2) % TECHOS.length];

    /* Caja con tres caras visibles */
    function caja(gx, gy, z, w, d, h, color) {
      const top = [P(gx, gy, z + h), P(gx + w, gy, z + h), P(gx + w, gy + d, z + h), P(gx, gy + d, z + h)];
      const izq = [P(gx, gy + d, z + h), P(gx + w, gy + d, z + h), P(gx + w, gy + d, z), P(gx, gy + d, z)];
      const der = [P(gx + w, gy, z + h), P(gx + w, gy + d, z + h), P(gx + w, gy + d, z), P(gx + w, gy, z)];
      const ci = sombra(color, 0.1), cd = sombra(color, 0.26), ct = luz(color, 0.12);
      return pol(izq, ci, suave(ci)) + pol(der, cd, suave(cd)) + pol(top, ct, suave(ct));
    }

    /* Ventana en la cara izquierda (gy fijo) o derecha (gx fijo); también va a la capa de luces */
    function ventana(cara, a, b, z, ancho, alto) {
      let pts;
      if (cara === 'izq') pts = [P(a, b, z + alto), P(a + ancho, b, z + alto), P(a + ancho, b, z), P(a, b, z)];
      else pts = [P(a, b, z + alto), P(a, b + ancho, z + alto), P(a, b + ancho, z), P(a, b, z)];
      const marco = cara === 'izq' ? '#5a4030' : '#4a3426';
      return {
        b: pol(pts, '#8fa6ad', ' stroke="' + marco + '" stroke-width="1.6" stroke-linejoin="round"'),
        l: pol(pts, '#ffd27a', ' class="al-ventana"')
      };
    }
    function puerta(cara, a, b, z, ancho, alto) {
      const pts = cara === 'izq'
        ? [P(a, b, z + alto), P(a + ancho, b, z + alto), P(a + ancho, b, z), P(a, b, z)]
        : [P(a, b, z + alto), P(a, b + ancho, z + alto), P(a, b + ancho, z), P(a, b, z)];
      return pol(pts, '#5c3f2c', suave('#4b3324'));
    }

    /* Casa con techo a dos aguas. eje 'x': cumbrera paralela a x (el triángulo se ve a la derecha) */
    function casa(o) {
      const { x, y, w, d, h, R } = o;
      const ov = 4;
      let s = '', l = '';
      const cP = o.pared || pared, cT = o.techo || techo;
      const izqC = sombra(cP, 0.06), derC = sombra(cP, 0.2);
      const muroIzq = [P(x, y + d, h), P(x + w, y + d, h), P(x + w, y + d, 0), P(x, y + d, 0)];
      const muroDer = [P(x + w, y, h), P(x + w, y + d, h), P(x + w, y + d, 0), P(x + w, y, 0)];
      let triangulo, atras, frente;
      if (o.eje === 'x') {
        triangulo = [P(x + w, y, h), P(x + w, y + d, h), P(x + w, y + d / 2, h + R)];
        atras = [P(x - ov, y - ov, h), P(x + w + ov, y - ov, h), P(x + w + ov, y + d / 2, h + R), P(x - ov, y + d / 2, h + R)];
        frente = [P(x - ov, y + d / 2, h + R), P(x + w + ov, y + d / 2, h + R), P(x + w + ov, y + d + ov, h), P(x - ov, y + d + ov, h)];
      } else {
        triangulo = [P(x, y + d, h), P(x + w, y + d, h), P(x + w / 2, y + d, h + R)];
        atras = [P(x - ov, y - ov, h), P(x + w / 2, y - ov, h + R), P(x + w / 2, y + d + ov, h + R), P(x - ov, y + d + ov, h)];
        frente = [P(x + w / 2, y - ov, h + R), P(x + w + ov, y - ov, h), P(x + w + ov, y + d + ov, h), P(x + w / 2, y + d + ov, h + R)];
      }
      // Chimenea (atrás, para que el techo de adelante la tape abajo)
      let chimenea = '';
      if (o.chimenea) {
        const cx = x + w * 0.7, cy = y + d * 0.25;
        chimenea = caja(cx, cy, h + R * 0.35, 6, 6, R * 0.75, '#8a7a6a');
        const boca = P(cx + 3, cy + 3, h + R * 1.1 + 2);
        for (let k = 0; k < 3; k++) {
          chimenea += '<circle class="al-humo" cx="' + f(boca[0]) + '" cy="' + f(boca[1]) + '" r="3" fill="#f4f1ea" opacity="0">' +
            '<animate attributeName="cy" dur="4.5s" begin="' + (k * 1.5) + 's" repeatCount="indefinite" values="' + f(boca[1]) + ';' + f(boca[1] - 26) + '"/>' +
            '<animate attributeName="cx" dur="4.5s" begin="' + (k * 1.5) + 's" repeatCount="indefinite" values="' + f(boca[0]) + ';' + f(boca[0] + 7) + '"/>' +
            '<animate attributeName="r" dur="4.5s" begin="' + (k * 1.5) + 's" repeatCount="indefinite" values="2.5;6"/>' +
            '<animate attributeName="opacity" dur="4.5s" begin="' + (k * 1.5) + 's" repeatCount="indefinite" values="0;.7;0"/></circle>';
        }
      }
      s += pol(atras, sombra(cT, 0.18), suave(sombra(cT, 0.18)));
      if (o.eje !== 'x') s += chimenea;
      s += pol(muroIzq, izqC, suave(izqC)) + pol(muroDer, derC, suave(derC)) + pol(triangulo, o.eje === 'x' ? derC : izqC, suave(o.eje === 'x' ? derC : izqC));
      // Entramado de madera
      if (o.entramado) {
        s += linea(P(x, y + d, h * 0.52), P(x + w, y + d, h * 0.52), MADERA, 1.6);
        s += linea(P(x + w, y, h * 0.52), P(x + w, y + d, h * 0.52), sombra(MADERA, 0.2), 1.6);
        s += linea(P(x, y + d, 0), P(x, y + d, h), MADERA, 1.8);
        s += linea(P(x + w, y + d, 0), P(x + w, y + d, h), sombra(MADERA, 0.1), 1.8);
      }
      // Ventanas y puerta
      (o.ventanas || []).forEach((v) => { const vv = ventana(...v); s += vv.b; l += vv.l; });
      if (o.puerta) s += puerta(...o.puerta);
      if (o.eje === 'x') s += chimenea;
      s += pol(frente, cT, suave(luz(cT, 0.1)));
      // Línea de la cumbrera
      if (o.eje === 'x') s += linea(P(x - ov, y + d / 2, h + R), P(x + w + ov, y + d / 2, h + R), luz(cT, 0.25), 1.6);
      else s += linea(P(x + w / 2, y - ov, h + R), P(x + w / 2, y + d + ov, h + R), luz(cT, 0.25), 1.6);
      if (o.eje === 'x' && o.chimenea) { /* la chimenea ya quedó atrás del techo de adelante */ }
      return { b: s, l };
    }

    function arbol(gx, gy, t, verde) {
      const v = verde || elegir(['#6f8f4e', '#7c9a57', '#5f7f47']);
      const base = P(gx, gy, 0);
      let s = '<ellipse cx="' + f(base[0]) + '" cy="' + f(base[1] + 1) + '" rx="' + f(9 * t) + '" ry="' + f(4 * t) + '" fill="rgba(40,50,25,.22)"/>';
      s += linea(base, P(gx, gy, 12 * t), '#6b4f38', 3 * t);
      const c = P(gx, gy, 22 * t);
      s += '<g class="al-copa"><circle cx="' + f(c[0] - 4 * t) + '" cy="' + f(c[1] + 3 * t) + '" r="' + f(8 * t) + '" fill="' + sombra(v, 0.1) + '"/>' +
        '<circle cx="' + f(c[0] + 4 * t) + '" cy="' + f(c[1] + 2 * t) + '" r="' + f(8 * t) + '" fill="' + sombra(v, 0.18) + '"/>' +
        '<circle cx="' + f(c[0]) + '" cy="' + f(c[1] - 4 * t) + '" r="' + f(9 * t) + '" fill="' + v + '"/>' +
        '<circle cx="' + f(c[0] - 3 * t) + '" cy="' + f(c[1] - 7 * t) + '" r="' + f(4 * t) + '" fill="' + luz(v, 0.22) + '"/></g>';
      agregar(gx + gy, s);
    }
    function pino(gx, gy, t) {
      const base = P(gx, gy, 0);
      let s = '<ellipse cx="' + f(base[0]) + '" cy="' + f(base[1] + 1) + '" rx="' + f(7 * t) + '" ry="' + f(3.2 * t) + '" fill="rgba(40,50,25,.22)"/>';
      s += linea(base, P(gx, gy, 6 * t), '#5e4431', 2.6 * t);
      const verde = '#4f6f45';
      [[6, 11, 9], [14, 9, 8], [21, 6.5, 7]].forEach(([z, ancho, alto]) => {
        const b = P(gx, gy, z * t);
        s += '<path d="M' + f(b[0] - ancho * t) + ' ' + f(b[1]) + 'L' + f(b[0]) + ' ' + f(b[1] - (alto + 6) * t) + 'L' + f(b[0] + ancho * t) + ' ' + f(b[1]) + 'Z" fill="' + verde + '" stroke="' + sombra(verde, 0.15) + '" stroke-width="1" stroke-linejoin="round"/>';
      });
      agregar(gx + gy, s);
    }
    function farol(gx, gy) {
      const base = P(gx, gy, 0), arriba = P(gx, gy, 24);
      const s = linea(base, arriba, '#3b3530', 1.8) + '<rect x="' + f(arriba[0] - 2.6) + '" y="' + f(arriba[1] - 6) + '" width="5.2" height="6" rx="1" fill="#3b3530"/>' +
        '<rect x="' + f(arriba[0] - 1.6) + '" y="' + f(arriba[1] - 5) + '" width="3.2" height="4" fill="#d9cfa8"/>';
      const l = '<circle class="al-farol" cx="' + f(arriba[0]) + '" cy="' + f(arriba[1] - 3) + '" r="9" fill="#ffd27a"/>' +
        '<rect class="al-ventana" x="' + f(arriba[0] - 1.6) + '" y="' + f(arriba[1] - 5) + '" width="3.2" height="4" fill="#fff1c4"/>';
      agregar(gx + gy, s, l);
    }
    function barril(gx, gy) {
      const b = P(gx, gy, 0), a = P(gx, gy, 8);
      const s = '<path d="M' + f(b[0] - 4) + ' ' + f(a[1]) + 'V' + f(b[1]) + 'A4 2 0 0 0 ' + f(b[0] + 4) + ' ' + f(b[1]) + 'V' + f(a[1]) + 'Z" fill="#8a6142"/>' +
        '<ellipse cx="' + f(a[0]) + '" cy="' + f(a[1]) + '" rx="4" ry="2" fill="#a77b57"/>' + linea([b[0] - 4, b[1] - 4], [b[0] + 4, b[1] - 4], '#4b3324', 1);
      agregar(gx + gy, s);
    }
    function cajon(gx, gy, color) { agregar(gx + gy + 3, caja(gx, gy, 0, 6, 6, 6, color || '#b08355')); }
    function flores(gx, gy, color) {
      let s = '';
      for (let k = 0; k < 5; k++) {
        const p = P(gx + (r() - 0.5) * 10, gy + (r() - 0.5) * 10, 0);
        s += '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="1.6" fill="' + (k % 2 ? color : luz(color, 0.4)) + '"/>';
      }
      agregar(gx + gy, s);
    }
    function cerco(gx1, gy1, gx2, gy2) {
      const n = 5;
      let s = linea(P(gx1, gy1, 5), P(gx2, gy2, 5), '#8a6a4c', 1.4) + linea(P(gx1, gy1, 2.5), P(gx2, gy2, 2.5), '#8a6a4c', 1.4);
      for (let k = 0; k <= n; k++) {
        const gx = gx1 + ((gx2 - gx1) * k) / n, gy = gy1 + ((gy2 - gy1) * k) / n;
        s += linea(P(gx, gy, 0), P(gx, gy, 7), '#7a5a3e', 1.8);
      }
      agregar((gx1 + gy1 + gx2 + gy2) / 2, s);
    }

    /* ---------- Edificios ---------- */
    const v = (cara, a, b, z, w, h) => [cara, a, b, z, w, h];
    const E = {
      casa() {
        const c = casa({ x: -30, y: -32, w: 30, d: 26, h: 20, R: 15, eje: r() < 0.5 ? 'x' : 'y', chimenea: true, entramado: r() < 0.6,
          ventanas: [v('izq', -26, -6, 8, 7, 7), v('der', 0, -28, 9, 7, 7)], puerta: ['izq', -12, -6, 0, 7, 12] });
        agregar(-30, c.b, c.l);
        arbol(30, -36, 0.9);
        flores(-36, 10, '#d98f6a');
        farol(16, 4);
      },
      casona() {
        const c = casa({ x: -34, y: -36, w: 40, d: 30, h: 32, R: 18, eje: 'x', chimenea: true, entramado: true,
          ventanas: [v('izq', -30, -6, 6, 6, 7), v('izq', -16, -6, 20, 6, 7), v('izq', -4, -6, 20, 6, 7), v('der', 6, -32, 20, 7, 7), v('der', 6, -18, 20, 7, 7)],
          puerta: ['izq', -18, -6, 0, 8, 13] });
        agregar(-30, c.b, c.l);
        pino(30, -38, 1);
        farol(20, 6);
        cajon(-42, 8, '#9c7a52');
      },
      taberna() {
        const c = casa({ x: -32, y: -32, w: 34, d: 28, h: 22, R: 14, eje: 'y', chimenea: true, entramado: true,
          ventanas: [v('izq', -28, -4, 8, 7, 7), v('der', 2, -26, 8, 8, 7)], puerta: ['izq', -14, -4, 0, 8, 13] });
        agregar(-30, c.b, c.l);
        // Cartel colgante
        const cp = P(-32, -4, 18);
        agregar(-2, linea(cp, [cp[0] - 8, cp[1] + 4], '#3b3530', 1.6) + '<rect x="' + f(cp[0] - 14) + '" y="' + f(cp[1] + 4) + '" width="12" height="8" rx="1.5" fill="#c9a25e" stroke="#6b4a35" stroke-width="1"/>');
        barril(14, -6); barril(20, 0);
        arbol(-40, 16, 0.8);
        farol(24, 14);
      },
      tienda() {
        const c = casa({ x: -30, y: -32, w: 32, d: 26, h: 22, R: 13, eje: 'x', chimenea: false,
          ventanas: [v('der', 2, -26, 9, 8, 7)], puerta: ['izq', -14, -6, 0, 7, 12] });
        agregar(-30, c.b, c.l);
        // Toldo a rayas sobre la vidriera
        const c1 = elegir(['#b5603c', '#5b6b7f', '#6f7f52']);
        let toldo = '';
        for (let k = 0; k < 6; k++) {
          const a = -30 + k * 5;
          toldo += pol([P(a, -6, 16), P(a + 5, -6, 16), P(a + 5, 2, 11), P(a, 2, 11)], k % 2 ? '#f1e8d6' : c1);
        }
        const vid = ventana('izq', -28, -6, 3, 11, 8);
        agregar(-4, vid.b + toldo, vid.l);
        cajon(8, 4, '#c58b4c'); cajon(14, 8, '#7f9a52');
        pino(32, -30, 0.85);
      },
      torre() {
        const x = -22, y = -24, w = 20, d = 20, h = 52;
        let s = caja(x, y, 0, w, d, h, pared);
        // Reloj en la cara izquierda
        const cr = P(x + w / 2, y + d, h - 12);
        s += '<ellipse cx="' + f(cr[0]) + '" cy="' + f(cr[1]) + '" rx="6" ry="6.6" fill="#f6efdc" stroke="#4a3426" stroke-width="1.4"/>' +
          linea(cr, [cr[0], cr[1] - 4], '#2e2a24', 1.2) + linea(cr, [cr[0] + 3, cr[1] + 1], '#2e2a24', 1.2);
        const vv = ventana('der', x + w, y + 6, 18, 8, 10);
        s += vv.b + puerta('izq', x + 6, y + d, 0, 8, 13);
        // Techo puntiagudo
        const a = P(x - 3, y - 3, h), b = P(x + w + 3, y - 3, h), c = P(x + w + 3, y + d + 3, h), e = P(x - 3, y + d + 3, h);
        const cima = P(x + w / 2, y + d / 2, h + 30);
        s += pol([a, e, cima], sombra(techo, 0.1)) + pol([e, c, cima], techo) + pol([b, c, cima], sombra(techo, 0.28));
        s += linea(cima, [cima[0], cima[1] - 8], '#3b3530', 1.4) + '<path d="M' + f(cima[0]) + ' ' + f(cima[1] - 8) + 'l7 2.5-7 2.5z" fill="#b5603c"/>';
        agregar(-20, s, vv.l);
        arbol(26, -34, 0.95);
        arbol(-42, 14, 0.75);
        farol(18, 8);
      },
      molino() {
        const c = P(-12, -12, 0);
        const alto = 46;
        const top = [c[0], c[1] - alto];
        let s = '<ellipse cx="' + f(c[0]) + '" cy="' + f(c[1] + 1) + '" rx="22" ry="10" fill="rgba(40,50,25,.2)"/>';
        s += '<path d="M' + f(c[0] - 17) + ' ' + f(c[1]) + 'L' + f(top[0] - 11) + ' ' + f(top[1]) + 'L' + f(top[0] + 11) + ' ' + f(top[1]) + 'L' + f(c[0] + 17) + ' ' + f(c[1]) + 'A17 8 0 0 1 ' + f(c[0] - 17) + ' ' + f(c[1]) + 'Z" fill="' + pared + '"/>';
        s += '<path d="M' + f(c[0] + 2) + ' ' + f(c[1] + 7.6) + 'L' + f(top[0] + 1) + ' ' + f(top[1] + 4) + 'L' + f(top[0] + 11) + ' ' + f(top[1]) + 'L' + f(c[0] + 17) + ' ' + f(c[1]) + 'A17 8 0 0 1 ' + f(c[0] + 2) + ' ' + f(c[1] + 7.6) + 'Z" fill="' + sombra(pared, 0.18) + '"/>';
        // Techo cónico
        s += '<path d="M' + f(top[0] - 14) + ' ' + f(top[1]) + 'L' + f(top[0]) + ' ' + f(top[1] - 22) + 'L' + f(top[0] + 14) + ' ' + f(top[1]) + 'A14 6 0 0 1 ' + f(top[0] - 14) + ' ' + f(top[1]) + 'Z" fill="' + techo + '"/>';
        s += '<path d="M' + f(top[0]) + ' ' + f(top[1] - 22) + 'L' + f(top[0] + 14) + ' ' + f(top[1]) + 'A14 6 0 0 1 ' + f(top[0] + 2) + ' ' + f(top[1] + 6) + 'Z" fill="' + sombra(techo, 0.25) + '"/>';
        const pv = [c[0] - 4, c[1] - 26];
        s += '<rect x="' + f(pv[0] - 3) + '" y="' + f(pv[1] - 4) + '" width="6" height="7" rx="3" fill="#8fa6ad" stroke="#4a3426" stroke-width="1.4"/>';
        s += '<path d="M' + f(c[0] - 5) + ' ' + f(c[1] + 6) + 'v-11a4 4 0 0 1 8 0v11z" fill="#5c3f2c"/>';
        const luces = '<rect class="al-ventana" x="' + f(pv[0] - 3) + '" y="' + f(pv[1] - 4) + '" width="6" height="7" rx="3" fill="#ffd27a"/>';
        // Aspas que giran
        const eje = [top[0] + 4, top[1] + 2];
        let aspas = '';
        for (let k = 0; k < 4; k++) {
          const ang = k * 90;
          aspas += '<g transform="rotate(' + ang + ' ' + f(eje[0]) + ' ' + f(eje[1]) + ')">' +
            linea(eje, [eje[0], eje[1] - 40], '#5a4030', 2) +
            '<rect x="' + f(eje[0] + 1) + '" y="' + f(eje[1] - 38) + '" width="8" height="30" fill="#efe6d2" stroke="#7a5a3e" stroke-width="1"/>' +
            linea([eje[0] + 5, eje[1] - 38], [eje[0] + 5, eje[1] - 8], '#b9a98a', 0.8) + '</g>';
        }
        s += '<g class="al-aspas">' + aspas + '<animateTransform attributeName="transform" type="rotate" dur="14s" repeatCount="indefinite" from="0 ' + f(eje[0]) + ' ' + f(eje[1]) + '" to="360 ' + f(eje[0]) + ' ' + f(eje[1]) + '"/></g>';
        s += '<circle cx="' + f(eje[0]) + '" cy="' + f(eje[1]) + '" r="3" fill="#3b3530"/>';
        agregar(-24, s, luces);
        cajon(18, 2, '#c9a25e'); cajon(24, 8, '#c9a25e');
        flores(-38, 14, '#e2b65c');
        pino(32, -36, 0.9);
      },
      granero() {
        const color = elegir(['#9a4b3a', '#8c5a3c', '#7a4a3a']);
        const c = casa({ x: -36, y: -32, w: 42, d: 28, h: 22, R: 14, eje: 'y', pared: color, techo: '#5b5148', chimenea: false,
          ventanas: [v('der', 6, -26, 12, 8, 6)] });
        let s = c.b;
        // Portón con cruz blanca en la cara izquierda
        const a = P(-24, -4, 0), b = P(-8, -4, 0), cc = P(-8, -4, 15), d = P(-24, -4, 15);
        s += pol([d, cc, b, a], sombra(color, 0.25), ' stroke="#f1e8d6" stroke-width="1.6" stroke-linejoin="round"') + linea(a, cc, '#f1e8d6', 1.4) + linea(d, b, '#f1e8d6', 1.4);
        agregar(-30, s, c.l);
        // Fardo de heno
        const hp = P(16, 4, 0);
        agregar(20, '<ellipse cx="' + f(hp[0]) + '" cy="' + f(hp[1] - 5) + '" rx="9" ry="7" fill="#d9b768"/><ellipse cx="' + f(hp[0] - 3) + '" cy="' + f(hp[1] - 6) + '" rx="4" ry="4" fill="#e8cf8a"/>');
        cerco(22, -40, 40, -10);
        arbol(-44, 18, 0.8);
      },
      plaza() {
        // Aljibe de piedra con techito
        const c = P(-10, -10, 0);
        let s = '<ellipse cx="' + f(c[0]) + '" cy="' + f(c[1]) + '" rx="30" ry="15" fill="#d8cdb6" stroke="#b7aa90" stroke-width="1.4"/>';
        s += '<path d="M' + f(c[0] - 12) + ' ' + f(c[1] - 10) + 'V' + f(c[1]) + 'A12 6 0 0 0 ' + f(c[0] + 12) + ' ' + f(c[1]) + 'V' + f(c[1] - 10) + 'Z" fill="#a89c86"/>';
        s += '<ellipse cx="' + f(c[0]) + '" cy="' + f(c[1] - 10) + '" rx="12" ry="6" fill="#bfb39c"/><ellipse cx="' + f(c[0]) + '" cy="' + f(c[1] - 10) + '" rx="8" ry="4" fill="#4d6a78"/>';
        s += linea([c[0] - 11, c[1] - 10], [c[0] - 11, c[1] - 32], MADERA, 2.2) + linea([c[0] + 11, c[1] - 10], [c[0] + 11, c[1] - 32], MADERA, 2.2);
        s += '<path d="M' + f(c[0] - 17) + ' ' + f(c[1] - 30) + 'L' + f(c[0]) + ' ' + f(c[1] - 42) + 'L' + f(c[0] + 17) + ' ' + f(c[1] - 30) + 'Z" fill="' + techo + '" stroke="' + sombra(techo, 0.2) + '" stroke-width="1.2" stroke-linejoin="round"/>';
        s += linea([c[0] - 11, c[1] - 24], [c[0] + 11, c[1] - 24], '#5a4030', 1.6);
        agregar(-20, s);
        farol(-36, 6); farol(14, -40);
        arbol(30, -30, 0.9); arbol(-42, -18, 0.75);
        // Banco
        agregar(20, caja(12, 4, 0, 12, 4, 4, '#8a6a4c'));
      },
      mercado() {
        // Dos puestos con toldo
        [[-36, -30, '#b5603c'], [-6, -36, '#5b6b7f']].forEach(([x, y, color]) => {
          let s = caja(x, y, 0, 20, 12, 8, '#a77b57');
          ['#d98f3a', '#8fa760', '#c0573a'].forEach((fc, k) => {
            const p = P(x + 4 + k * 6, y + 6, 9);
            s += '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="2.6" fill="' + fc + '"/>';
          });
          s += linea(P(x, y + 12, 0), P(x, y + 12, 20), MADERA, 1.6) + linea(P(x + 20, y + 12, 0), P(x + 20, y + 12, 20), MADERA, 1.6);
          for (let k = 0; k < 4; k++) {
            const a = x + k * 5;
            s += pol([P(a, y - 2, 22), P(a + 5, y - 2, 22), P(a + 5, y + 14, 17), P(a, y + 14, 17)], k % 2 ? '#f1e8d6' : color);
          }
          agregar(x + y + 20, s);
        });
        barril(18, -4); cajon(-20, 6, '#c58b4c');
        farol(26, 10);
        pino(-40, 16, 0.8);
      },
      invernadero() {
        const x = -32, y = -30, w = 36, d = 26, h = 18, R = 12;
        let s = caja(x, y, 0, w, d, 3, '#a89c86');
        const vidrio = 'rgba(196, 224, 226, .72)';
        s += pol([P(x, y + d, h), P(x + w, y + d, h), P(x + w, y + d, 3), P(x, y + d, 3)], vidrio, ' stroke="#f4f6ef" stroke-width="1.2"');
        s += pol([P(x + w, y, h), P(x + w, y + d, h), P(x + w, y + d, 3), P(x + w, y, 3)], 'rgba(170, 204, 208, .78)', ' stroke="#f4f6ef" stroke-width="1.2"');
        s += pol([P(x + w, y, h), P(x + w, y + d, h), P(x + w, y + d / 2, h + R)], 'rgba(170, 204, 208, .78)', ' stroke="#f4f6ef" stroke-width="1.2"');
        s += pol([P(x, y + d / 2, h + R), P(x + w, y + d / 2, h + R), P(x + w, y + d, h), P(x, y + d, h)], 'rgba(214, 236, 236, .8)', ' stroke="#f4f6ef" stroke-width="1.2"');
        for (let k = 1; k < 4; k++) s += linea(P(x + (w * k) / 4, y + d, 3), P(x + (w * k) / 4, y + d, h), '#f4f6ef', 1);
        // Plantas adentro
        for (let k = 0; k < 4; k++) { const p = P(x + 6 + k * 8, y + d - 6, 8); s += '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="4" fill="#6f8f4e" opacity=".85"/>'; }
        const l = pol([P(x, y + d, h), P(x + w, y + d, h), P(x + w, y + d, 3), P(x, y + d, 3)], '#ffe2a0', ' class="al-ventana" opacity=".55"');
        agregar(-26, s, l);
        flores(14, -6, '#d98f6a'); flores(20, 4, '#c26a7a');
        arbol(30, -34, 0.85);
        farol(-40, 14);
      },
      colmenar() {
        const c = casa({ x: -34, y: -34, w: 26, d: 22, h: 18, R: 13, eje: 'x', chimenea: true,
          ventanas: [v('izq', -30, -12, 6, 6, 6), v('der', -8, -28, 7, 6, 6)], puerta: ['izq', -20, -12, 0, 6, 11] });
        agregar(-34, c.b, c.l);
        [[6, -16], [14, -8], [22, 0]].forEach(([gx, gy]) => {
          agregar(gx + gy + 4, caja(gx, gy, 0, 7, 7, 6, '#e2c06a') + caja(gx, gy, 6, 7, 7, 4, '#d4ad52'));
        });
        flores(-38, 14, '#e2b65c'); flores(-26, 20, '#c26a7a');
        pino(32, -36, 0.9);
      },
      setos() {
        // Pequeño laberinto de setos
        const verde = '#5f7f47';
        const muros = [[-40, -40, 44, 5], [-40, -40, 5, 30], [-40, -14, 22, 5], [-24, -30, 5, 20], [-10, -30, 5, 34], [-10, 0, 18, 5], [4, -40, 5, 22]];
        muros.forEach(([x, y, w, d]) => agregar(x + y + w + d, caja(x, y, 0, w, d, 8, verde)));
        pino(30, -34, 1); farol(18, 10);
        arbol(-44, 22, 0.7);
      }
    };
    (E[tipo] || E.casa)();

    items.sort((a, b) => a.p - b.p);
    return {
      base: items.map((i) => i.b).join(''),
      luces: items.map((i) => i.l).join('')
    };
  }

  /* Plataforma: bloque de pasto con borde de piedra */
  function plataforma() {
    const L = 50, alto = 14;
    const top = [P(-L, -L, 0), P(L, -L, 0), P(L, L, 0), P(-L, L, 0)];
    const izqPasto = [P(-L, L, 0), P(L, L, 0), P(L, L, -3), P(-L, L, -3)];
    const derPasto = [P(L, -L, 0), P(L, L, 0), P(L, L, -3), P(L, -L, -3)];
    const izqPiedra = [P(-L, L, -3), P(L, L, -3), P(L, L, -alto), P(-L, L, -alto)];
    const derPiedra = [P(L, -L, -3), P(L, L, -3), P(L, L, -alto), P(L, -L, -alto)];
    let s = '<ellipse class="al-sombra" cx="4" cy="' + (L + alto + 2) + '" rx="70" ry="12"/>';
    s += pol(izqPiedra, '#b3a78f', suave('#b3a78f')) + pol(derPiedra, '#968a73', suave('#968a73'));
    // Juntas de las piedras
    for (let k = 1; k < 5; k++) {
      const t = -L + (2 * L * k) / 5;
      s += linea(P(t, L, -3), P(t, L, -alto), '#9d917a', 0.9) + linea(P(L, t, -3), P(L, t, -alto), '#837861', 0.9);
    }
    s += linea(P(-L, L, -8.5), P(L, L, -8.5), '#9d917a', 0.9) + linea(P(L, -L, -8.5), P(L, L, -8.5), '#837861', 0.9);
    s += pol(izqPasto, '#7f9a57', suave('#7f9a57')) + pol(derPasto, '#6f8a4c', suave('#6f8a4c'));
    s += pol(top, 'url(#al-pasto)', ' stroke="#b9cc8e" stroke-width="1.4" stroke-linejoin="round"');
    // Camino de lajas hacia adelante (debajo del cartel)
    for (let k = 0; k < 4; k++) {
      const p = P(8 + k * 10, 8 + k * 10, 0);
      s += '<ellipse cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" rx="6" ry="3" fill="#d6cbb3" opacity=".9"/>';
    }
    return s;
  }

  const DEFS = '<defs><linearGradient id="al-pasto" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#b9cd8b"/><stop offset="1" stop-color="#9fb873"/></linearGradient></defs>';

  function svgPlataforma(indice, tipo) {
    const d = dibujar(indice, tipo);
    return '<svg class="al-svg" viewBox="' + VB.x + ' ' + VB.y + ' ' + VB.w + ' ' + VB.h + '" aria-hidden="true" focusable="false">' +
      '<g class="al-base">' + plataforma() + '<g transform="scale(' + ESCALA + ')">' + d.base + '</g></g>' +
      '<g class="al-luces"><g transform="scale(' + ESCALA + ')">' + d.luces + '</g></g></svg>';
  }

  /* ---------- Distribución en pantalla ---------- */
  function columnasPara(ancho) {
    if (ancho < 520) return 2;
    if (ancho < 820) return 3;
    if (ancho < 1100) return 4;
    if (ancho < 1440) return 5;
    return 6;
  }

  function montar(contenedor, opciones) {
    const el = opciones.el;
    const infoJuego = opciones.infoJuego;

    const raiz = el('div', { clase: 'al' });
    // Sin títulos a la vista: el encabezado queda solo para lectores de pantalla
    const cab = el('h2', { clase: 'solo-lectores', texto: 'Juegos' });
    const mapa = el('div', { clase: 'al__mapa' });
    const camino = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    camino.setAttribute('class', 'al__camino');
    camino.setAttribute('aria-hidden', 'true');
    camino.setAttribute('focusable', 'false');
    // Degradados que comparten todas las plataformas (una sola vez en la página)
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    defs.setAttribute('class', 'al__defs');
    defs.setAttribute('aria-hidden', 'true');
    defs.innerHTML = DEFS;
    mapa.append(defs, camino);

    const lista = el('ol', { clase: 'al__lista' });
    const plataformas = [];
    ALDEA.forEach(([id, tipo], k) => {
      const j = infoJuego(id);
      if (!j) return;
      const a = el('a', { clase: 'al-plat', attrs: { href: '#/' + j.id } });
      a.innerHTML = svgPlataforma(k, tipo); // SVG propio, sin datos de la persona
      const cartel = el('span', { clase: 'al-cartel' }, el('span', { clase: 'al-cartel__nombre', texto: j.nombre }));
      if (j.enCurso) cartel.append(el('span', { clase: 'al-cartel__estado', texto: 'Partida en curso' }));
      else if (!j.listo) cartel.append(el('span', { clase: 'al-cartel__estado', texto: 'Muy pronto' }));
      a.append(cartel);
      a.setAttribute('aria-label', j.nombre + (j.enCurso ? ', partida en curso' : ''));
      const li = el('li', { clase: 'al__item' }, a);
      lista.append(li);
      plataformas.push(li);
    });
    mapa.append(lista);
    raiz.append(cab, mapa);
    contenedor.append(raiz);

    // Luciérnagas de noche (solo decoración)
    const bichitos = el('div', { clase: 'al__luciernagas', attrs: { 'aria-hidden': 'true' } });
    for (let k = 0; k < 14; k++) {
      const b = el('span');
      b.style.setProperty('--lx', (Math.random() * 100).toFixed(1) + '%');
      b.style.setProperty('--ly', (Math.random() * 100).toFixed(1) + '%');
      b.style.setProperty('--ld', (Math.random() * 6).toFixed(2) + 's');
      bichitos.append(b);
    }
    mapa.append(bichitos);

    let ultimoAncho = 0;
    function distribuir() {
      const ancho = mapa.clientWidth;
      if (!ancho || ancho === ultimoAncho) return;
      ultimoAncho = ancho;
      const C = columnasPara(ancho);
      const paso = ancho / (C + 0.5);           // distancia entre centros en una fila
      const tw = Math.min(paso * 0.78, 250);   // ancho de cada plataforma (con aire entre una y otra)
      const ty = tw * (VB.h / VB.w);
      const dy = tw * 0.64;                     // distancia entre filas (deja aire entre plataformas)
      const margenX = (ancho - paso * (C + 0.5)) / 2;
      const arriba = tw * 0.72;                 // lugar para los edificios de la primera fila
      const centros = [];
      plataformas.forEach((li, k) => {
        const fila = Math.floor(k / C);
        let col = k % C;
        if (fila % 2 === 1) col = C - 1 - col; // el camino va y vuelve
        const cx = margenX + paso * (col + 0.5 + (fila % 2) * 0.5);
        const cy = arriba + fila * dy;
        centros.push([cx, cy]);
        li.style.setProperty('--x', (cx - tw / 2).toFixed(1) + 'px');
        li.style.setProperty('--y', (cy - ty * CENTRO_Y).toFixed(1) + 'px');
        li.style.setProperty('--w', tw.toFixed(1) + 'px');
        li.style.setProperty('--fila', fila);
      });
      const altoTotal = centros.length ? centros[centros.length - 1][1] + tw * 0.4 : 0;
      mapa.style.setProperty('--alto', altoTotal.toFixed(0) + 'px');
      mapa.style.setProperty('--tw', tw.toFixed(1) + 'px');

      // Camino de piedras que une las plataformas en orden
      camino.setAttribute('viewBox', '0 0 ' + ancho.toFixed(0) + ' ' + altoTotal.toFixed(0));
      let d = '';
      centros.forEach((c, k) => { d += (k ? 'L' : 'M') + c[0].toFixed(1) + ' ' + (c[1] + tw * 0.06).toFixed(1); });
      camino.replaceChildren();
      const NS = 'http://www.w3.org/2000/svg';
      const borde = document.createElementNS(NS, 'path');
      borde.setAttribute('d', d);
      borde.setAttribute('class', 'al__camino-borde');
      const lajas = document.createElementNS(NS, 'path');
      lajas.setAttribute('d', d);
      lajas.setAttribute('class', 'al__camino-lajas');
      camino.append(borde, lajas);
    }

    distribuir();
    let espera = null;
    const observador = global.ResizeObserver ? new ResizeObserver(() => {
      clearTimeout(espera);
      espera = setTimeout(distribuir, 80);
    }) : null;
    if (observador) observador.observe(mapa);
    else global.addEventListener('resize', distribuir);

    /* Con efectos livianos o la pestaña oculta, se frenan las animaciones SVG */
    function svgs() { return raiz.querySelectorAll('.al-svg'); }
    function aplicarEfectos() {
      const quieto = document.documentElement.dataset.efectos === 'bajos' || document.hidden;
      svgs().forEach((s) => { if (s.pauseAnimations) { if (quieto) s.pauseAnimations(); else s.unpauseAnimations(); } });
    }
    document.addEventListener('efectos:cambio', aplicarEfectos);
    document.addEventListener('visibilitychange', aplicarEfectos);
    aplicarEfectos();

    return {
      destruir() {
        clearTimeout(espera);
        if (observador) observador.disconnect();
        else global.removeEventListener('resize', distribuir);
        document.removeEventListener('efectos:cambio', aplicarEfectos);
        document.removeEventListener('visibilitychange', aplicarEfectos);
        raiz.remove();
      }
    };
  }

  global.Aldea = { montar, orden: () => ALDEA.map(([id]) => id) };
})(window);

/* parque.js · Menú principal como parque de juegos isométrico (hoja 4, diseño 07)
   Expone: Parque.montar(contenedor, opciones) → { destruir() }

   - Siete zonas del parque, cada una es un grupo de juegos. Tocar una zona la hace saltar
     y muestra sus juegos en el panel.
   - Todo el dibujo es SVG hecho en código (sin imágenes): pesa poco y se ve nítido en cualquier pantalla.
   - Los carteles con el nombre de cada zona son botones HTML: se usan con teclado y lector de pantalla.
   - Con efectos bajos (Diseno.efectos) se frenan las animaciones y se sacan las sombras difusas.
   - No usa innerHTML con datos de la persona: el SVG sale solo de constantes de este archivo. */
(function (global) {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const CLAVE_ZONA = 'parque:zona';

  /* ---------- Zonas (celda = posición en la grilla isométrica de 3 × 3) ---------- */
  const ZONAS = [
    { id: 'caballitos', celda: [0, 0], nombre: 'Los caballitos', tema: 'Juegos de mesa',
      desc: 'Para jugar contra la compu o poner a prueba la memoria.',
      juegos: ['tateti', 'cuatro-en-linea', 'reversi', 'simon', 'memoria'], suelo: 'rosa', cartel: 'atras' },
    { id: 'tobogan', celda: [0, 1], nombre: 'El tobogán', tema: 'Números y lógica',
      desc: 'Grillas, cuentas y deducción.',
      juegos: ['sudoku', '2048', 'piramide', 'mastermind', 'buscaminas', 'nonogramas'], suelo: 'pasto' },
    { id: 'casita', celda: [1, 0], nombre: 'La casita', tema: 'Palabras',
      desc: 'Crucigramas, sopas y palabras escondidas.',
      juegos: ['crucigrama', 'sopa-de-letras', 'conexiones', 'criptograma', 'spelling-bee'], suelo: 'agua' },
    { id: 'fuente', celda: [1, 1], nombre: 'La fuente', tema: 'Cartas y fichas',
      desc: 'Solitarios tranquilos. También podés dejar que el parque elija por vos.',
      juegos: ['solitario', 'mahjong'], suelo: 'plaza', bajo: 8, sorpresa: true },
    { id: 'hamacas', celda: [2, 1], nombre: 'Las hamacas', tema: 'Adiviná la palabra',
      desc: 'Pocas pistas y una palabra por descubrir.',
      juegos: ['wordle', 'ahorcado', 'anagramas', 'escalera'], suelo: 'pasto' },
    { id: 'trepador', celda: [1, 2], nombre: 'El trepador', tema: 'Caminos y luces',
      desc: 'Uní, recorré y apagá.',
      juegos: ['laberinto', 'flow', 'loop-line', 'lights-out'], suelo: 'pasto' },
    { id: 'arenero', celda: [2, 2], nombre: 'El arenero', tema: 'Piezas para mover',
      desc: 'Deslizá, empujá y acomodá.',
      juegos: ['tangram', 'puzzle-deslizante', 'sokoban', 'parking-jam', 'torres-de-hanoi', 'sort-liquid'], suelo: 'arena' }
  ];

  const SUELOS = {
    pasto: { top: '#8fd468', lado: '#6cbb4a', tierra: '#b07a50' },
    rosa: { top: '#f4cdbd', lado: '#e8ae97', tierra: '#c58a6a' },
    agua: { top: '#9fd8ec', lado: '#6fbfdd', tierra: '#a9774f' },
    plaza: { top: '#93d2ea', lado: '#63b6d8', tierra: '#a9774f' },
    arena: { top: '#f8dd92', lado: '#ecc566', tierra: '#b8804f' }
  };

  const CELDA = 100;   // tamaño de cada celda de la grilla
  const MARGEN = 9;    // hueco entre islas (por donde pasan los puentes)
  const LADO = CELDA - 2 * MARGEN;
  const VISTA = { x: -210, y: -74, w: 420, h: 404 };

  /* ---------- Colores ---------- */
  function rgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function hex(c) {
    return '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  }
  function mezclar(a, b, t) {
    const x = rgb(a), y = rgb(b);
    return hex(x.map((v, i) => v + (y[i] - v) * t));
  }
  const luz = (c, t) => mezclar(c, '#ffffff', t);
  const sombra = (c, t) => mezclar(c, '#3a2f55', t);

  /* ---------- Proyección isométrica 2:1 ---------- */
  function P(gx, gy, z) {
    return [gx - gy, (gx + gy) / 2 - (z || 0)];
  }
  const pt = (p) => p[0].toFixed(1) + ',' + p[1].toFixed(1);
  const poli = (pts) => pts.map(pt).join(' ');

  /* ---------- Constructor de SVG (strings con valores propios, nunca datos de afuera) ---------- */
  function crearDibujo() {
    const defs = [];
    const gradientes = new Map();

    // Degradado radial "de plastilina" para cada color (se crea una vez por color)
    function bola(color) {
      const id = 'pq-b' + color.slice(1);
      if (!gradientes.has(id)) {
        gradientes.set(id, 1);
        defs.push('<radialGradient id="' + id + '" cx="35%" cy="30%" r="75%">' +
          '<stop offset="0" stop-color="' + luz(color, 0.55) + '"/>' +
          '<stop offset=".45" stop-color="' + color + '"/>' +
          '<stop offset="1" stop-color="' + sombra(color, 0.28) + '"/></radialGradient>');
      }
      return 'url(#' + id + ')';
    }
    // Degradado horizontal para cilindros
    function tubo(color) {
      const id = 'pq-t' + color.slice(1);
      if (!gradientes.has(id)) {
        gradientes.set(id, 1);
        defs.push('<linearGradient id="' + id + '" x1="0" x2="1" y1="0" y2="0">' +
          '<stop offset="0" stop-color="' + sombra(color, 0.12) + '"/>' +
          '<stop offset=".35" stop-color="' + luz(color, 0.35) + '"/>' +
          '<stop offset="1" stop-color="' + sombra(color, 0.3) + '"/></linearGradient>');
      }
      return 'url(#' + id + ')';
    }
    // Degradado de la cara de arriba (luz desde arriba a la izquierda)
    function cara(color) {
      const id = 'pq-c' + color.slice(1);
      if (!gradientes.has(id)) {
        gradientes.set(id, 1);
        defs.push('<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0" stop-color="' + luz(color, 0.3) + '"/>' +
          '<stop offset="1" stop-color="' + color + '"/></linearGradient>');
      }
      return 'url(#' + id + ')';
    }

    /* Caja: de (gx, gy, z) a (gx + w, gy + d, z + h). Caras visibles: arriba, frente izquierdo y frente derecho. */
    function caja(gx, gy, z, w, d, h, color, extra) {
      const top = [P(gx, gy, z + h), P(gx + w, gy, z + h), P(gx + w, gy + d, z + h), P(gx, gy + d, z + h)];
      const izq = [P(gx, gy + d, z + h), P(gx + w, gy + d, z + h), P(gx + w, gy + d, z), P(gx, gy + d, z)];
      const der = [P(gx + w, gy, z + h), P(gx + w, gy + d, z + h), P(gx + w, gy + d, z), P(gx + w, gy, z)];
      const r = (extra && extra.r) || 2.5;
      const attrs = ' stroke-linejoin="round" stroke-width="' + r + '"';
      return '<g>' +
        '<polygon points="' + poli(izq) + '" fill="' + sombra(color, 0.12) + '" stroke="' + sombra(color, 0.12) + '"' + attrs + '/>' +
        '<polygon points="' + poli(der) + '" fill="' + sombra(color, 0.26) + '" stroke="' + sombra(color, 0.26) + '"' + attrs + '/>' +
        '<polygon points="' + poli(top) + '" fill="' + cara(color) + '" stroke="' + luz(color, 0.15) + '"' + attrs + '/>' +
        '</g>';
    }

    /* Techo a cuatro aguas */
    function techo(gx, gy, z, w, d, h, color) {
      const a = P(gx, gy, z), b = P(gx + w, gy, z), c = P(gx + w, gy + d, z), e = P(gx, gy + d, z);
      const cima = P(gx + w / 2, gy + d / 2, z + h);
      const s = ' stroke-linejoin="round" stroke-width="3"';
      return '<g>' +
        '<polygon points="' + poli([a, b, cima]) + '" fill="' + luz(color, 0.2) + '" stroke="' + luz(color, 0.2) + '"' + s + '/>' +
        '<polygon points="' + poli([a, e, cima]) + '" fill="' + luz(color, 0.1) + '" stroke="' + luz(color, 0.1) + '"' + s + '/>' +
        '<polygon points="' + poli([e, c, cima]) + '" fill="' + color + '" stroke="' + color + '"' + s + '/>' +
        '<polygon points="' + poli([b, c, cima]) + '" fill="' + sombra(color, 0.22) + '" stroke="' + sombra(color, 0.22) + '"' + s + '/>' +
        '</g>';
    }

    /* Cilindro parado en (gx, gy, z) */
    function cilindro(gx, gy, z, r, h, color) {
      const [cx, cyB] = P(gx, gy, z);
      const cyT = cyB - h;
      const rx = r * 1.414, ry = r * 0.707;
      return '<g>' +
        '<path d="M' + (cx - rx).toFixed(1) + ' ' + cyT.toFixed(1) + 'V' + cyB.toFixed(1) +
        'A' + rx.toFixed(1) + ' ' + ry.toFixed(1) + ' 0 0 0 ' + (cx + rx).toFixed(1) + ' ' + cyB.toFixed(1) +
        'V' + cyT.toFixed(1) + 'Z" fill="' + tubo(color) + '"/>' +
        '<ellipse cx="' + cx.toFixed(1) + '" cy="' + cyT.toFixed(1) + '" rx="' + rx.toFixed(1) + '" ry="' + ry.toFixed(1) + '" fill="' + luz(color, 0.28) + '"/>' +
        '</g>';
    }

    function esfera(gx, gy, z, r, color) {
      const [cx, cy] = P(gx, gy, z);
      return '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + bola(color) + '"/>';
    }

    function linea(a, b, color, ancho) {
      return '<line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) +
        '" stroke="' + color + '" stroke-width="' + ancho + '" stroke-linecap="round"/>';
    }

    /* Sombra blanda en el piso */
    function sombraPiso(gx, gy, z, r) {
      const [cx, cy] = P(gx, gy, z);
      return '<ellipse class="pq-sombra-obj" cx="' + cx.toFixed(1) + '" cy="' + (cy + 1).toFixed(1) + '" rx="' + (r * 1.5).toFixed(1) + '" ry="' + (r * 0.75).toFixed(1) + '"/>';
    }

    function arbol(gx, gy, z, tam, color) {
      const t = tam || 1;
      const verde = color || '#5cbf5a';
      return '<g class="pq-arbol">' + sombraPiso(gx, gy, z, 9 * t) +
        cilindro(gx, gy, z, 2.6 * t, 14 * t, '#a86d43') +
        '<g class="pq-copa">' +
        esfera(gx, gy, z + 26 * t, 12 * t, verde) +
        esfera(gx - 3 * t, gy + 3 * t, z + 18 * t, 9 * t, verde) +
        esfera(gx + 4 * t, gy - 2 * t, z + 34 * t, 8 * t, verde) +
        '</g></g>';
    }

    /* Rotación de ida y vuelta alrededor de un punto (SMIL: se puede pausar con pauseAnimations) */
    function vaiven(grados, centro, dur, retraso) {
      const c = centro[0].toFixed(1) + ' ' + centro[1].toFixed(1);
      return '<animateTransform attributeName="transform" type="rotate" dur="' + dur + 's" begin="' + (retraso || 0) + 's" repeatCount="indefinite" ' +
        'values="' + (-grados) + ' ' + c + ';' + grados + ' ' + c + ';' + (-grados) + ' ' + c + '" keyTimes="0;.5;1" calcMode="spline" ' +
        'keySplines=".45 0 .55 1;.45 0 .55 1"/>';
    }

    return { defs, bola, tubo, cara, caja, techo, cilindro, esfera, linea, sombraPiso, arbol, vaiven };
  }

  /* ---------- Isla (suelo con borde de pasto y tierra) ---------- */
  function isla(d, x0, y0, z, suelo) {
    const x1 = x0 + LADO, y1 = y0 + LADO;
    const borde = 6, tierra = 20;
    const s = ' stroke-linejoin="round" stroke-width="7"';
    const banda = (z1, z2, cIzq, cDer) => {
      const izq = [P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z2), P(x0, y1, z2)];
      const der = [P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z2), P(x1, y0, z2)];
      return '<polygon points="' + poli(izq) + '" fill="' + cIzq + '" stroke="' + cIzq + '"' + s + '/>' +
        '<polygon points="' + poli(der) + '" fill="' + cDer + '" stroke="' + cDer + '"' + s + '/>';
    };
    const top = [P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)];
    return banda(z - borde, z - borde - tierra, suelo.tierra, sombra(suelo.tierra, 0.2)) +
      banda(z, z - borde, suelo.lado, sombra(suelo.lado, 0.14)) +
      '<polygon class="pq-suelo" points="' + poli(top) + '" fill="' + d.cara(suelo.top) + '" stroke="' + luz(suelo.top, 0.2) + '"' + s + '/>';
  }

  function sombraIsla(x0, y0, z) {
    const x1 = x0 + LADO, y1 = y0 + LADO;
    const pts = [P(x0 + 10, y0 + 14, z - 40), P(x1 + 10, y0 + 14, z - 40), P(x1 + 10, y1 + 14, z - 40), P(x0 + 10, y1 + 14, z - 40)];
    return '<polygon class="pq-sombra-isla" points="' + poli(pts) + '"/>';
  }

  /* ---------- Objetos de cada zona (coordenadas locales u, v de 0 a LADO) ---------- */
  const OBJETOS = {
    caballitos(d, o, z) {
      const L = (u, v) => [o[0] + u, o[1] + v];
      let s = '';
      s += d.arbol(...L(8, 62), z, 0.9);
      s += d.arbol(...L(72, 10), z, 0.8, '#6cc76a');
      // Sube y baja
      const sb = L(22, 46);
      s += d.caja(sb[0] - 3, sb[1] - 3, z, 6, 6, 8, '#f08a3c');
      const ext1 = P(sb[0] - 18, sb[1] + 0, z + 9), ext2 = P(sb[0] + 18, sb[1] + 0, z + 9), cen = P(sb[0], sb[1], z + 9);
      s += '<g>' + d.vaiven(9, cen, 3.2) +
        d.linea(ext1, ext2, '#e84b5a', 5) +
        '<circle cx="' + ext1[0].toFixed(1) + '" cy="' + (ext1[1] - 3).toFixed(1) + '" r="3.5" fill="' + d.bola('#ffd34d') + '"/>' +
        '<circle cx="' + ext2[0].toFixed(1) + '" cy="' + (ext2[1] - 3).toFixed(1) + '" r="3.5" fill="' + d.bola('#ffd34d') + '"/></g>';
      // Dos caballitos de resorte
      [[L(48, 30), '#e8504f', 0], [L(62, 54), '#4f9be8', 0.7]].forEach(([p, color, ret]) => {
        const base = P(p[0], p[1], z);
        s += d.sombraPiso(p[0], p[1], z, 7);
        s += '<path d="M' + base[0].toFixed(1) + ' ' + base[1].toFixed(1) + 'l-3 -3 6 -3 -6 -3 6 -3 -3 -2" fill="none" stroke="#8a8fa3" stroke-width="1.8" stroke-linejoin="round"/>';
        const piv = P(p[0], p[1], z + 2);
        s += '<g>' + d.vaiven(7, piv, 1.6, ret) +
          d.caja(p[0] - 6, p[1] - 3, z + 13, 12, 6, 6, color, { r: 4 }) +
          d.esfera(p[0] - 7, p[1], z + 24, 5, color) +
          d.esfera(p[0] - 10, p[1], z + 25, 2.4, '#ffd34d') +
          d.linea(P(p[0] + 4, p[1], z + 19), P(p[0] + 7, p[1], z + 27), sombra(color, 0.2), 2.5) +
          '</g>';
      });
      // Arco de colores
      const ar = L(30, 72);
      const a1 = P(ar[0] - 10, ar[1], z), a2 = P(ar[0] + 10, ar[1], z);
      s += '<path d="M' + pt(a1) + 'C' + a1[0].toFixed(1) + ' ' + (a1[1] - 26).toFixed(1) + ' ' + a2[0].toFixed(1) + ' ' + (a2[1] - 26).toFixed(1) + ' ' + pt(a2) +
        '" fill="none" stroke="#b07ce8" stroke-width="6" stroke-linecap="round"/>';
      return s;
    },

    tobogan(d, o, z) {
      const L = (u, v) => [o[0] + u, o[1] + v];
      let s = '';
      s += d.arbol(...L(8, 8), z, 1.05);
      s += d.arbol(...L(10, 52), z, 0.95, '#52b356');
      // Torre: postes, plataforma y techo
      const t = L(26, 14), w = 22, alto = 30;
      s += d.sombraPiso(t[0] + 11, t[1] + 11, z, 18);
      [[0, 0], [w - 3, 0], [0, w - 3]].forEach(([a, b]) => { s += d.caja(t[0] + a, t[1] + b, z, 3, 3, alto + 22, '#3f7fe0', { r: 1.5 }); });
      // Escalera (atrás, a la izquierda)
      for (let k = 0; k < 5; k++) {
        s += d.linea(P(t[0] - 6 + k * 1.2, t[1] + 4, z + k * 6), P(t[0] - 6 + k * 1.2, t[1] + 16, z + k * 6), '#e8504f', 2.4);
      }
      s += d.linea(P(t[0] - 7, t[1] + 4, z), P(t[0], t[1] + 4, z + alto), '#e8504f', 2.6);
      s += d.linea(P(t[0] - 7, t[1] + 16, z), P(t[0], t[1] + 16, z + alto), '#e8504f', 2.6);
      s += d.caja(t[0], t[1], z + alto, w, w, 4, '#ffd34d');
      s += d.caja(t[0] + w - 3, t[1] + w - 3, z, 3, 3, alto + 22, '#3f7fe0', { r: 1.5 });
      s += d.techo(t[0] - 2, t[1] - 2, z + alto + 22, w + 4, w + 4, 16, '#ee4f4f');
      // Tobogán hacia adelante a la derecha
      const x0 = t[0] + w, y0 = t[1] + 5, ancho = 11, largo = 34;
      const rampa = [P(x0, y0, z + alto + 2), P(x0, y0 + ancho, z + alto + 2), P(x0 + largo, y0 + ancho, z + 3), P(x0 + largo, y0, z + 3)];
      const labio = [P(x0, y0 + ancho, z + alto + 2), P(x0 + largo, y0 + ancho, z + 3), P(x0 + largo + 5, y0 + ancho, z), P(x0 + largo + 5, y0 + ancho, z + 3)];
      s += '<polygon points="' + poli(labio) + '" fill="#d14b40" stroke="#d14b40" stroke-width="2" stroke-linejoin="round"/>';
      s += '<polygon points="' + poli(rampa) + '" fill="' + d.cara('#ff6b5b') + '" stroke="#ff8a7c" stroke-width="2.5" stroke-linejoin="round"/>';
      s += d.linea(P(x0, y0 + ancho, z + alto + 6), P(x0 + largo, y0 + ancho, z + 7), '#c93f36', 2.4);
      // Banco
      s += d.caja(...L(56, 62), z, 14, 6, 5, '#f2a03d');
      return s;
    },

    casita(d, o, z) {
      const L = (u, v) => [o[0] + u, o[1] + v];
      let s = '';
      s += d.arbol(...L(70, 6), z, 0.85);
      // Casita
      const c = L(14, 10);
      s += d.sombraPiso(c[0] + 15, c[1] + 15, z, 22);
      s += d.caja(c[0], c[1], z, 30, 28, 28, '#f3c24f');
      // Puerta y ventana (sobre las caras visibles)
      const pu = [P(c[0] + 9, c[1] + 28, z), P(c[0] + 19, c[1] + 28, z), P(c[0] + 19, c[1] + 28, z + 17), P(c[0] + 9, c[1] + 28, z + 17)];
      s += '<polygon points="' + poli(pu) + '" fill="#a05a2c" stroke="#a05a2c" stroke-width="2.5" stroke-linejoin="round"/>';
      const ve = [P(c[0] + 30, c[1] + 8, z + 12), P(c[0] + 30, c[1] + 19, z + 12), P(c[0] + 30, c[1] + 19, z + 22), P(c[0] + 30, c[1] + 8, z + 22)];
      s += '<polygon points="' + poli(ve) + '" fill="#7cc7ef" stroke="#e9f6ff" stroke-width="2" stroke-linejoin="round"/>';
      s += d.techo(c[0] - 4, c[1] - 4, z + 28, 38, 36, 24, '#9a6ae0');
      // Xilofón de postes de colores
      ['#e8504f', '#f2a03d', '#ffd34d', '#6cc76a', '#4f9be8', '#b07ce8'].forEach((color, k) => {
        s += d.cilindro(o[0] + 56 + k * 4, o[1] + 34 + k * 6, z, 3, 10 + (k % 3) * 6, color);
      });
      s += d.caja(...L(18, 58), z, 9, 9, 9, '#e8504f', { r: 3 });
      s += d.caja(...L(30, 64), z, 7, 7, 13, '#f2a03d', { r: 3 });
      return s;
    },

    fuente(d, o, z) {
      const L = (u, v) => [o[0] + u, o[1] + v];
      let s = '';
      s += d.caja(...L(20, 20), z, 42, 42, 4, '#7ccf63');
      s += d.caja(...L(27, 27), z + 4, 28, 28, 4, '#f2d58a');
      const c = L(41, 41);
      s += d.cilindro(c[0], c[1], z + 8, 9, 6, '#7fc8ea');
      const sup = P(c[0], c[1], z + 14);
      s += '<ellipse cx="' + sup[0].toFixed(1) + '" cy="' + sup[1].toFixed(1) + '" rx="10" ry="5" fill="#bfe9fb"/>';
      // Chorritos de agua
      for (let k = 0; k < 3; k++) {
        s += '<circle class="pq-gota" cx="' + (sup[0] - 4 + k * 4).toFixed(1) + '" cy="' + (sup[1] - 2).toFixed(1) + '" r="1.8" fill="#e6f8ff">' +
          '<animate attributeName="cy" dur="1.4s" begin="' + (k * 0.45) + 's" repeatCount="indefinite" values="' + (sup[1] - 2).toFixed(1) + ';' + (sup[1] - 14).toFixed(1) + ';' + (sup[1] - 2).toFixed(1) + '"/>' +
          '<animate attributeName="opacity" dur="1.4s" begin="' + (k * 0.45) + 's" repeatCount="indefinite" values="0;1;0"/></circle>';
      }
      // Poste y sol dorado que gira
      s += d.cilindro(c[0], c[1], z + 14, 2, 26, '#e0a92a');
      const sol = P(c[0], c[1], z + 54);
      let rayos = '';
      for (let k = 0; k < 12; k++) {
        const ang = (k / 12) * Math.PI * 2;
        const x1 = sol[0] + Math.cos(ang) * 14, y1 = sol[1] + Math.sin(ang) * 14;
        const x2 = sol[0] + Math.cos(ang) * 21, y2 = sol[1] + Math.sin(ang) * 21;
        rayos += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#f4b92e" stroke-width="5" stroke-linecap="round"/>';
      }
      s += '<g>' + rayos + '<animateTransform attributeName="transform" type="rotate" dur="18s" repeatCount="indefinite" from="0 ' +
        sol[0].toFixed(1) + ' ' + sol[1].toFixed(1) + '" to="360 ' + sol[0].toFixed(1) + ' ' + sol[1].toFixed(1) + '"/></g>';
      s += '<circle cx="' + sol[0].toFixed(1) + '" cy="' + sol[1].toFixed(1) + '" r="15" fill="' + d.bola('#ffcf3f') + '" stroke="#e7a51f" stroke-width="2"/>';
      // Estrella en el centro del sol
      const est = [];
      for (let k = 0; k < 10; k++) {
        const r = k % 2 ? 3.6 : 8, ang = -Math.PI / 2 + (k / 10) * Math.PI * 2;
        est.push([sol[0] + Math.cos(ang) * r, sol[1] + Math.sin(ang) * r]);
      }
      s += '<polygon points="' + poli(est) + '" fill="#fff2b8" stroke="#e7a51f" stroke-width="1.4" stroke-linejoin="round"/>';
      s += d.arbol(...L(8, 70), z, 0.7, '#6cc76a');
      return s;
    },

    hamacas(d, o, z) {
      const L = (u, v) => [o[0] + u, o[1] + v];
      let s = '';
      s += d.arbol(...L(66, 8), z, 0.9);
      // Estructura en A
      const v = 34, u1 = 12, u2 = 74, alto = 44;
      const top1 = P(o[0] + u1, o[1] + v, z + alto), top2 = P(o[0] + u2, o[1] + v, z + alto);
      [u1, u2].forEach((u) => {
        s += d.linea(P(o[0] + u, o[1] + v - 9, z), P(o[0] + u, o[1] + v, z + alto), '#e8504f', 4);
      });
      s += d.linea(top1, top2, '#e8504f', 4.5);
      // Asientos que se hamacan
      [[26, '#4f9be8', 0], [43, '#ffd34d', 0.5], [60, '#6cc76a', 1]].forEach(([u, color, ret]) => {
        const piv = P(o[0] + u, o[1] + v, z + alto);
        const asiento = P(o[0] + u, o[1] + v, z + 12);
        s += '<g>' + d.vaiven(16, piv, 2.4 + ret * 0.3, ret) +
          d.linea(piv, [asiento[0] - 4, asiento[1]], '#7d8596', 1.3) +
          d.linea(piv, [asiento[0] + 4, asiento[1]], '#7d8596', 1.3) +
          '<rect x="' + (asiento[0] - 6).toFixed(1) + '" y="' + (asiento[1] - 1).toFixed(1) + '" width="12" height="4" rx="2" fill="' + d.bola(color) + '"/></g>';
      });
      [u1, u2].forEach((u) => {
        s += d.linea(P(o[0] + u, o[1] + v + 9, z), P(o[0] + u, o[1] + v, z + alto), '#d53f44', 4);
      });
      // Hongos y rodillos de colores
      s += d.cilindro(...L(22, 66), z, 5, 9, '#f2a03d');
      s += d.cilindro(...L(36, 72), z, 4, 14, '#ffd34d');
      s += d.esfera(...L(56, 68), z + 6, 6, '#e8504f');
      return s;
    },

    trepador(d, o, z) {
      const L = (u, v) => [o[0] + u, o[1] + v];
      let s = '';
      s += d.arbol(...L(6, 8), z, 1);
      s += d.arbol(...L(52, 6), z, 0.9, '#52b356');
      const t = L(16, 20), w = 20, alto = 26;
      s += d.sombraPiso(t[0] + 10, t[1] + 10, z, 16);
      [[0, 0], [w - 3, 0], [0, w - 3]].forEach(([a, b]) => { s += d.caja(t[0] + a, t[1] + b, z, 3, 3, alto + 20, '#3f7fe0', { r: 1.5 }); });
      // Paredes de barrotes naranjas
      for (let k = 0; k < 4; k++) s += d.linea(P(t[0] + 3 + k * 4, t[1] + w, z + alto), P(t[0] + 3 + k * 4, t[1] + w, z + alto + 10), '#f2a03d', 2.4);
      s += d.caja(t[0], t[1], z + alto, w, w, 4, '#f2a03d');
      s += d.caja(t[0] + w - 3, t[1] + w - 3, z, 3, 3, alto + 20, '#3f7fe0', { r: 1.5 });
      s += d.techo(t[0] - 2, t[1] - 2, z + alto + 20, w + 4, w + 4, 15, '#3f7fe0');
      // Tobogán amarillo hacia adelante a la izquierda
      const x0 = t[0] + 4, y0 = t[1] + w, ancho = 11, largo = 36;
      const rampa = [P(x0, y0, z + alto + 2), P(x0 + ancho, y0, z + alto + 2), P(x0 + ancho, y0 + largo, z + 3), P(x0, y0 + largo, z + 3)];
      const labio = [P(x0 + ancho, y0, z + alto + 2), P(x0 + ancho, y0 + largo, z + 3), P(x0 + ancho, y0 + largo + 5, z), P(x0 + ancho, y0 + largo + 5, z + 3)];
      s += '<polygon points="' + poli(rampa) + '" fill="' + d.cara('#ffd34d') + '" stroke="#ffe27e" stroke-width="2.5" stroke-linejoin="round"/>';
      s += '<polygon points="' + poli(labio) + '" fill="#e2ac22" stroke="#e2ac22" stroke-width="2" stroke-linejoin="round"/>';
      // Trepadora de arco
      const ar = L(58, 50);
      const a1 = P(ar[0], ar[1] - 12, z), a2 = P(ar[0], ar[1] + 12, z);
      s += '<path d="M' + pt(a1) + 'C' + a1[0].toFixed(1) + ' ' + (a1[1] - 30).toFixed(1) + ' ' + a2[0].toFixed(1) + ' ' + (a2[1] - 30).toFixed(1) + ' ' + pt(a2) +
        '" fill="none" stroke="#6cc76a" stroke-width="5" stroke-linecap="round"/>';
      s += d.esfera(...L(70, 70), z + 5, 5, '#4f9be8');
      return s;
    },

    arenero(d, o, z) {
      const L = (u, v) => [o[0] + u, o[1] + v];
      let s = '';
      // Bloques apilados
      s += d.sombraPiso(o[0] + 38, o[1] + 22, z, 12);
      s += d.caja(...L(30, 14), z, 16, 16, 7, '#6cc76a', { r: 3 });
      s += d.caja(...L(32, 16), z + 7, 12, 12, 12, '#f06a8a', { r: 3 });
      const dado = (gx, gy, zz) => { const p = P(gx, gy, zz); return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="1.5" fill="#fff"/>'; };
      s += dado(o[0] + 38, o[1] + 22, z + 19) + dado(o[0] + 35, o[1] + 19, z + 19) + dado(o[0] + 41, o[1] + 25, z + 19);
      s += d.caja(...L(62, 30), z, 12, 12, 12, '#e8504f', { r: 3 });
      s += dado(o[0] + 74, o[1] + 36, z + 6) + dado(o[0] + 74, o[1] + 33, z + 9);
      // Arco azul
      const ar = L(18, 48);
      const a1 = P(ar[0], ar[1] - 9, z), a2 = P(ar[0], ar[1] + 9, z);
      s += '<path d="M' + pt(a1) + 'C' + a1[0].toFixed(1) + ' ' + (a1[1] - 26).toFixed(1) + ' ' + a2[0].toFixed(1) + ' ' + (a2[1] - 26).toFixed(1) + ' ' + pt(a2) +
        '" fill="none" stroke="#3f7fe0" stroke-width="8" stroke-linecap="round"/>';
      // Torre de aros
      const ta = L(50, 60);
      s += d.sombraPiso(ta[0], ta[1], z, 6);
      ['#4f9be8', '#6cc76a', '#ffd34d', '#e8504f'].forEach((color, k) => {
        s += d.cilindro(ta[0], ta[1], z + k * 5, 6 - k * 1.1, 5, color);
      });
      s += d.esfera(ta[0], ta[1], z + 23, 2.6, '#f06a8a');
      // Balde y pala
      s += d.cilindro(...L(72, 66), z, 4, 7, '#b07ce8');
      return s;
    }
  };

  /* ---------- Puentes ---------- */
  function puente(d, a, b, za, zb) {
    // a y b son celdas vecinas; el puente cruza el hueco entre las dos
    const [ai, aj] = a, [bi, bj] = b;
    let s = '';
    const tablones = 5;
    if (ai !== bi) { // cruza en x
      const x0 = Math.min(ai, bi) * CELDA + CELDA - MARGEN - 2, x1 = x0 + 2 * MARGEN + 4;
      const y = aj * CELDA + CELDA / 2 - 7;
      for (let k = 0; k < tablones; k++) {
        const gx = x0 + (k * (x1 - x0)) / tablones;
        const zz = za + ((zb - za) * k) / (tablones - 1);
        s += d.caja(gx, y, zz - 3, (x1 - x0) / tablones - 1, 14, 3, '#f3cf8e', { r: 1.5 });
      }
      s += d.linea(P(x0, y + 14, za + 6), P(x1, y + 14, zb + 6), '#e0b26a', 2.2);
      s += d.linea(P(x0, y + 14, za), P(x0, y + 14, za + 6), '#e0b26a', 2.2) + d.linea(P(x1, y + 14, zb), P(x1, y + 14, zb + 6), '#e0b26a', 2.2);
    } else { // cruza en y
      const y0 = Math.min(aj, bj) * CELDA + CELDA - MARGEN - 2, y1 = y0 + 2 * MARGEN + 4;
      const x = ai * CELDA + CELDA / 2 - 7;
      for (let k = 0; k < tablones; k++) {
        const gy = y0 + (k * (y1 - y0)) / tablones;
        const zz = za + ((zb - za) * k) / (tablones - 1);
        s += d.caja(x, gy, zz - 3, 14, (y1 - y0) / tablones - 1, 3, '#f3cf8e', { r: 1.5 });
      }
      s += d.linea(P(x + 14, y0, za + 6), P(x + 14, y1, zb + 6), '#e0b26a', 2.2);
      s += d.linea(P(x + 14, y0, za), P(x + 14, y0, za + 6), '#e0b26a', 2.2) + d.linea(P(x + 14, y1, zb), P(x + 14, y1, zb + 6), '#e0b26a', 2.2);
    }
    return '<g class="pq-puente">' + s + '</g>';
  }

  const PUENTES = [
    ['caballitos', 'tobogan'], ['caballitos', 'casita'],
    ['tobogan', 'fuente'], ['casita', 'fuente'],
    ['fuente', 'hamacas'], ['fuente', 'trepador'],
    ['trepador', 'arenero'], ['hamacas', 'arenero']
  ];

  /* ---------- Chicos que pasean (personajes propios, simples) ---------- */
  // Camino que pasa por el medio de cada puente entre zonas seguidas (y vuelve al principio)
  function caminoPor(ids) {
    const pts = ids.map((id, k) => {
      const a = ZONAS.find((x) => x.id === id), b = ZONAS.find((x) => x.id === ids[(k + 1) % ids.length]);
      const gx = ((a.celda[0] + b.celda[0]) / 2) * CELDA + CELDA / 2;
      const gy = ((a.celda[1] + b.celda[1]) / 2) * CELDA + CELDA / 2;
      return P(gx, gy, -((a.bajo || 0) + (b.bajo || 0)) / 2);
    });
    return 'M' + pts.map(pt).join('L') + 'Z';
  }
  const PASEOS = [
    { camino: ['fuente', 'tobogan', 'caballitos', 'casita'], ropa: '#e8504f', pelo: '#5b3a29', dur: 34 },
    { camino: ['fuente', 'hamacas', 'arenero', 'trepador'], ropa: '#4f9be8', pelo: '#2d2a33', dur: 30 },
    { camino: ['fuente', 'trepador', 'arenero', 'hamacas'], ropa: '#b07ce8', pelo: '#c98a3c', dur: 40 }
  ];
  function chico(d, paseo, k) {
    // Personaje propio: cuerpo de cápsula, cabeza redonda, sin rasgos de ningún personaje conocido
    return '<g class="pq-chico">' +
      '<ellipse cx="0" cy="0" rx="5" ry="2.2" fill="rgba(58,47,85,.22)"/>' +
      '<g class="pq-chico__cuerpo">' +
      '<rect x="-4" y="-15" width="8" height="12" rx="4" fill="' + d.bola(paseo.ropa) + '"/>' +
      '<rect x="-3.4" y="-5" width="2.6" height="5" rx="1.3" fill="#3a3f5c"/><rect x=".8" y="-5" width="2.6" height="5" rx="1.3" fill="#3a3f5c"/>' +
      '<circle cx="0" cy="-20" r="5.4" fill="' + d.bola('#f6c9a0') + '"/>' +
      '<path d="M-5.2 -21a5.3 5.3 0 0 1 10.4 0c-2-1.6-6-2.2-10.4 0z" fill="' + paseo.pelo + '"/>' +
      '<circle cx="-1.8" cy="-19.6" r=".8" fill="#2d2a33"/><circle cx="1.8" cy="-19.6" r=".8" fill="#2d2a33"/>' +
      '</g>' +
      '<animateMotion dur="' + paseo.dur + 's" begin="' + (-k * 7) + 's" repeatCount="indefinite" path="' + caminoPor(paseo.camino) + '"/>' +
      '</g>';
  }

  /* ---------- Nubes del fondo ---------- */
  function nubes() {
    const nube = (x, y, e, clase) =>
      '<g transform="translate(' + x + ' ' + y + ') scale(' + e + ')"><g class="pq-nube ' + clase + '">' +
      '<ellipse cx="0" cy="0" rx="30" ry="12"/><circle cx="-10" cy="-8" r="12"/><circle cx="9" cy="-10" r="15"/></g></g>';
    return '<g class="pq-nubes" aria-hidden="true">' +
      nube(-160, -40, 0.85, 'pq-nube--a') + nube(160, -52, 0.65, 'pq-nube--b') + nube(-165, 300, 0.55, 'pq-nube--c') + nube(168, 292, 0.7, 'pq-nube--a') +
      '</g>';
  }

  /* ---------- Armar el SVG completo ---------- */
  function construirSVG() {
    const d = crearDibujo();
    const capas = [];
    const zonaPorCelda = {};
    ZONAS.forEach((z) => { zonaPorCelda[z.celda.join(',')] = z; });

    // Sombras de las islas, primero (quedan debajo de todo)
    let sombras = '';
    ZONAS.forEach((z) => { sombras += sombraIsla(z.celda[0] * CELDA + MARGEN, z.celda[1] * CELDA + MARGEN, -(z.bajo || 0)); });

    // De atrás hacia adelante: por diagonal (i + j); los puentes van después de su isla de atrás
    const orden = ZONAS.slice().sort((a, b) => (a.celda[0] + a.celda[1]) - (b.celda[0] + b.celda[1]) || a.celda[0] - b.celda[0]);
    const puestos = new Set();
    orden.forEach((zona) => {
      const x0 = zona.celda[0] * CELDA + MARGEN, y0 = zona.celda[1] * CELDA + MARGEN;
      const zz = -(zona.bajo || 0);
      const grupo = '<g class="pq-zona" data-zona="' + zona.id + '"><g class="pq-zona__mueve">' +
        isla(d, x0, y0, zz, SUELOS[zona.suelo]) + OBJETOS[zona.id](d, [x0, y0], zz) + '</g></g>';
      capas.push(grupo);
      PUENTES.forEach(([a, b], k) => {
        if (puestos.has(k)) return;
        const za = ZONAS.find((x) => x.id === a), zb = ZONAS.find((x) => x.id === b);
        const atras = (za.celda[0] + za.celda[1]) <= (zb.celda[0] + zb.celda[1]) ? za : zb;
        const otra = atras === za ? zb : za;
        if (atras !== zona) return;
        // El puente se dibuja recién cuando ya están las dos islas de atrás de la otra punta
        puestos.add(k);
        capas.push(puente(d, atras.celda, otra.celda, -(atras.bajo || 0), -(otra.bajo || 0)));
      });
    });

    let chicos = '';
    PASEOS.forEach((p, k) => { chicos += chico(d, p, k); });

    const filtros =
      '<filter id="pq-difuso" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>';

    return '<svg class="parque__svg" xmlns="' + NS + '" viewBox="' + VISTA.x + ' ' + VISTA.y + ' ' + VISTA.w + ' ' + VISTA.h + '" ' +
      'role="img" aria-label="Parque de juegos con siete zonas" focusable="false">' +
      '<defs>' + filtros + d.defs.join('') + '</defs>' +
      nubes() +
      '<g class="pq-sombras">' + sombras + '</g>' +
      capas.join('') +
      '<g class="pq-chicos" aria-hidden="true">' + chicos + '</g>' +
      '</svg>';
  }

  /* Posición (en %) del cartel de cada zona: en la punta de adelante de su isla, sobre el hueco */
  function posicionCartel(zona) {
    const atras = zona.cartel === 'atras'; // la isla de más atrás lleva el cartel arriba (para no tapar la fuente)
    const borde = atras ? MARGEN : CELDA - MARGEN;
    const [x, y] = P(zona.celda[0] * CELDA + borde, zona.celda[1] * CELDA + borde, -(zona.bajo || 0));
    return {
      x: ((x - VISTA.x) / VISTA.w) * 100,
      y: ((y + (atras ? -16 : 6) - VISTA.y) / VISTA.h) * 100
    };
  }

  /* ---------- Montaje en la página ---------- */
  function montar(contenedor, opciones) {
    const op = opciones || {};
    const el = op.el;
    const infoJuego = op.infoJuego; // (id) → { id, nombre, icono, listo, enCurso }
    let zonaActiva = null;

    const escena = el('div', { clase: 'parque__escena' });
    const lienzo = el('div', { clase: 'parque__lienzo' });
    // El SVG sale solo de constantes de este archivo (ningún dato de la persona)
    lienzo.innerHTML = construirSVG();
    const svg = lienzo.querySelector('svg');
    escena.append(lienzo);

    const carteles = el('div', { clase: 'parque__carteles', attrs: { role: 'group', 'aria-label': 'Zonas del parque' } });
    const botones = {};
    ZONAS.forEach((zona) => {
      const pos = posicionCartel(zona);
      const b = el('button', { clase: 'cartel', attrs: { type: 'button', 'data-zona': zona.id, 'aria-pressed': 'false', 'aria-controls': 'parque-panel' } },
        el('span', { clase: 'cartel__nombre', texto: zona.nombre }),
        el('span', { clase: 'cartel__tema', texto: zona.tema + ' · ' + zona.juegos.length }));
      b.setAttribute('aria-label', zona.nombre + ': ' + zona.tema + ', ' + zona.juegos.length + ' juegos');
      b.style.setProperty('--x', pos.x.toFixed(2) + '%');
      b.style.setProperty('--y', pos.y.toFixed(2) + '%');
      b.addEventListener('click', () => elegir(zona.id, true));
      b.addEventListener('pointerenter', () => resaltar(zona.id, true));
      b.addEventListener('pointerleave', () => resaltar(zona.id, false));
      b.addEventListener('focus', () => resaltar(zona.id, true));
      b.addEventListener('blur', () => resaltar(zona.id, false));
      botones[zona.id] = b;
      carteles.append(b);
    });
    escena.append(carteles);

    // Las islas también se tocan (para mouse y dedo; el teclado usa los carteles)
    const zonasSvg = {};
    svg.querySelectorAll('.pq-zona').forEach((g) => {
      const id = g.getAttribute('data-zona');
      zonasSvg[id] = g;
      g.addEventListener('click', () => elegir(id, true));
      g.addEventListener('pointerenter', () => resaltar(id, true));
      g.addEventListener('pointerleave', () => resaltar(id, false));
    });

    const panel = el('section', { clase: 'parque__panel', attrs: { id: 'parque-panel', 'aria-live': 'polite', 'aria-labelledby': 'parque-panel-titulo' } });

    function resaltar(id, si) {
      if (zonasSvg[id]) zonasSvg[id].classList.toggle('pq-zona--sobre', si);
      if (botones[id]) botones[id].classList.toggle('cartel--sobre', si);
    }

    function saltar(id) {
      const g = zonasSvg[id];
      if (!g || document.documentElement.dataset.efectos === 'bajos') return;
      g.classList.remove('pq-zona--salta');
      void g.getBoundingClientRect(); // reinicia la animación
      g.classList.add('pq-zona--salta');
    }

    function pintarPanel() {
      panel.replaceChildren();
      const zona = ZONAS.find((z) => z.id === zonaActiva);
      if (!zona) {
        panel.append(
          el('h2', { clase: 'parque__panel-titulo', texto: 'Elegí una zona del parque', attrs: { id: 'parque-panel-titulo' } }),
          el('p', { clase: 'parque__panel-desc', texto: 'Cada zona tiene un tipo de juego. Tocá un cartel o una isla para ver sus juegos.' })
        );
        const lista = el('ul', { clase: 'parque__resumen' });
        ZONAS.forEach((z) => {
          const b = el('button', { clase: 'parque__resumen-op', attrs: { type: 'button' } },
            el('span', { texto: z.nombre }), el('span', { clase: 'parque__resumen-tema', texto: z.tema }));
          b.addEventListener('click', () => elegir(z.id, true));
          lista.append(el('li', {}, b));
        });
        panel.append(lista);
        return;
      }
      panel.dataset.zona = zona.id;
      const cab = el('div', { clase: 'parque__panel-cab' },
        el('div', {},
          el('p', { clase: 'parque__panel-tema', texto: zona.tema }),
          el('h2', { clase: 'parque__panel-titulo', texto: zona.nombre, attrs: { id: 'parque-panel-titulo', tabindex: '-1' } })));
      const cerrar = el('button', { clase: 'parque__todas', texto: 'Ver zonas', attrs: { type: 'button' } });
      cerrar.addEventListener('click', () => elegir(null, false));
      cab.append(cerrar);
      panel.append(cab, el('p', { clase: 'parque__panel-desc', texto: zona.desc }));

      const lista = el('ul', { clase: 'parque__juegos' });
      zona.juegos.forEach((id, k) => {
        const j = infoJuego(id);
        if (!j) return;
        const a = el('a', { clase: 'pq-juego', attrs: { href: '#/' + j.id } },
          el('span', { clase: 'pq-juego__icono', html: j.icono || '' }),
          el('span', { clase: 'pq-juego__nombre', texto: j.nombre }),
          j.enCurso ? el('span', { clase: 'pq-juego__chip', texto: 'En curso' }) : (!j.listo ? el('span', { clase: 'pq-juego__chip pq-juego__chip--pronto', texto: 'Pronto' }) : null));
        a.style.setProperty('--i', k);
        lista.append(el('li', {}, a));
      });
      panel.append(lista);

      if (zona.sorpresa) {
        const azar = el('button', { clase: 'pq-azar', texto: 'Que el parque elija un juego', attrs: { type: 'button' } });
        azar.addEventListener('click', () => {
          const listos = ZONAS.flatMap((z) => z.juegos).map(infoJuego).filter((j) => j && j.listo);
          if (!listos.length) return;
          const j = listos[Math.floor(Math.random() * listos.length)];
          global.location.hash = '#/' + j.id;
        });
        panel.append(azar);
      }
    }

    function elegir(id, desdePersona) {
      zonaActiva = id;
      Almacen.escribir(CLAVE_ZONA, id || '');
      Object.keys(botones).forEach((k) => {
        botones[k].setAttribute('aria-pressed', String(k === id));
        if (zonasSvg[k]) zonasSvg[k].classList.toggle('pq-zona--activa', k === id);
      });
      if (!id) delete panel.dataset.zona;
      pintarPanel();
      if (id && desdePersona) {
        saltar(id);
        // En celular el panel queda abajo del parque: se lo trae a la vista
        if (global.matchMedia && global.matchMedia('(max-width: 819px)').matches) {
          const suave = document.documentElement.dataset.efectos !== 'bajos';
          panel.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' });
        }
      }
    }

    function aplicarEfectos() {
      const bajos = document.documentElement.dataset.efectos === 'bajos';
      if (!svg.pauseAnimations) return;
      if (bajos) { svg.pauseAnimations(); svg.setCurrentTime && svg.setCurrentTime(0); } else svg.unpauseAnimations();
    }
    document.addEventListener('efectos:cambio', aplicarEfectos);
    // Si la pestaña no se ve, se frenan las animaciones (ahorra batería)
    function alCambiarVisibilidad() {
      if (document.hidden) svg.pauseAnimations && svg.pauseAnimations();
      else aplicarEfectos();
    }
    document.addEventListener('visibilitychange', alCambiarVisibilidad);

    const raiz = el('div', { clase: 'parque' }, escena, panel);
    contenedor.append(raiz);

    const guardada = Almacen.leer(CLAVE_ZONA, '');
    elegir(ZONAS.some((z) => z.id === guardada) ? guardada : null, false);
    aplicarEfectos();

    return {
      destruir() {
        document.removeEventListener('efectos:cambio', aplicarEfectos);
        document.removeEventListener('visibilitychange', alCambiarVisibilidad);
        raiz.remove();
      }
    };
  }

  global.Parque = { montar, zonas: () => ZONAS.map((z) => ({ id: z.id, nombre: z.nombre, juegos: z.juegos.slice() })) };
})(window);

/* parking-jam.js · Parking Jam
   Estacionamiento lleno de autos. Tocá un auto y avanza hacia donde mira:
   si el camino hasta el borde está libre, sale; si no, choca y vuelve.
   Se gana cuando salieron todos. Cada toque cuenta como un movimiento. */
(function (global) {
  'use strict';

  const ID = 'parking-jam';
  const NIVELES = {
    chico: { nombre: 'Chico', n: 10 },
    mediano: { nombre: 'Mediano', n: 16 },
    grande: { nombre: 'Grande', n: 22 },
    gigante: { nombre: 'Gigante', n: 30 }
  };
  const ORDEN = ['chico', 'mediano', 'grande', 'gigante'];
  const DIRS = { E: [0, 1], O: [0, -1], S: [1, 0], N: [-1, 0] };
  const COLORES = 8;

  /* ---------- Lógica pura ----------
     auto: { f, c, d, k }  f, c = casilla de arriba o de la izquierda; d = hacia dónde mira; k = color.
     Todos miden 2 casillas. */
  const horizontal = (a) => a.d === 'E' || a.d === 'O';
  function celdas(a) { return horizontal(a) ? [[a.f, a.c], [a.f, a.c + 1]] : [[a.f, a.c], [a.f + 1, a.c]]; }
  function punta(a) { return a.d === 'E' ? [a.f, a.c + 1] : a.d === 'S' ? [a.f + 1, a.c] : [a.f, a.c]; }

  function mapa(n, autos, fuera) {
    const m = new Int16Array(n * n).fill(-1);
    autos.forEach((a, i) => { if (!fuera[i]) celdas(a).forEach(([f, c]) => { m[f * n + c] = i; }); });
    return m;
  }
  // Casillas libres delante del auto antes de chocar, y con quién choca (-1 si llega al borde)
  function camino(n, m, a) {
    const [df, dc] = DIRS[a.d];
    let [f, c] = punta(a);
    let libres = 0;
    for (;;) {
      f += df; c += dc;
      if (f < 0 || c < 0 || f >= n || c >= n) return { libres, choca: -1 };
      const o = m[f * n + c];
      if (o >= 0) return { libres, choca: o };
      libres++;
    }
  }
  // Sacar autos nunca estorba, así que alcanza con sacar en orden los que tienen el camino libre
  function quedanTrabados(n, autos, fuera0) {
    const fuera = fuera0.slice();
    let cambio = true;
    while (cambio) {
      cambio = false;
      const m = mapa(n, autos, fuera);
      autos.forEach((a, i) => {
        if (!fuera[i] && camino(n, m, a).choca < 0) { fuera[i] = true; cambio = true; m.fill(-1); autos.forEach((b, j) => { if (!fuera[j]) celdas(b).forEach(([f, c]) => { m[f * n + c] = j; }); }); }
      });
    }
    return autos.map((_, i) => i).filter((i) => !fuera[i]);
  }

  /* Se arma al revés de como se juega: cada auto nuevo tiene que tener el camino libre hasta el borde
     con los que ya estaban. Así, sacándolos del último al primero, siempre hay solución. */
  function generar(nivel, rnd = Math.random) {
    const n = NIVELES[nivel].n;
    const m = new Int16Array(n * n).fill(-1);
    const autos = [];
    const mezclar = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
    const formas = [['h', 'E'], ['h', 'O'], ['v', 'S'], ['v', 'N']];
    let puso = true;
    while (puso) {
      puso = false;
      // de adentro hacia afuera: los de afuera se ponen después y no tapan a los de adentro
      const centro = (n - 1) / 2;
      const orden = mezclar(Array.from({ length: n * n }, (_, i) => i))
        .map((i) => [i, Math.max(Math.abs(Math.floor(i / n) - centro), Math.abs((i % n) - centro)) + rnd() * 2.5])
        .sort((x, y) => x[1] - y[1]).map((x) => x[0]);
      for (const k of orden) {
        if (m[k] >= 0) continue;
        const f = Math.floor(k / n), c = k % n;
        for (const [o, d] of mezclar(formas.slice())) {
          if (o === 'h' && (c + 1 >= n || m[k + 1] >= 0)) continue;
          if (o === 'v' && (f + 1 >= n || m[k + n] >= 0)) continue;
          const a = { f, c, d, k: Math.floor(rnd() * COLORES) };
          if (camino(n, m, a).choca >= 0) continue;
          celdas(a).forEach(([ff, cc]) => { m[ff * n + cc] = autos.length; });
          autos.push(a);
          puso = true;
          break;
        }
      }
    }
    return { n, autos };
  }

  /* ---------- Autos: imagen generada con IA vista desde arriba (img/parking/auto-<color>.webp), girada según hacia dónde mira ---------- */
  function imgAuto(k, d) {
    const i = document.createElement('img');
    i.className = 'pk__img pk__img--' + d;
    i.src = 'img/parking/auto-' + (k + 1) + '.webp';
    i.alt = ''; i.draggable = false; i.decoding = 'async';
    return i;
  }

  function crear(contenedor) {
    const { el, notificar } = global.Pasatiempos;
    let n = 10;
    let autos = [];
    let fuera = [];
    let hist = [];
    let nodos = [];
    let ocupado = null; // mapa de casillas, se rehace al sacar o devolver un auto
    let animando = 0;

    const tablero = el('div', { clase: 'pk__tablero', attrs: { role: 'group', 'aria-label': 'Estacionamiento' } });
    const aviso = el('p', { clase: 'pk__aviso', attrs: { role: 'status', 'aria-live': 'polite' } });
    /* Zoom: en tableros grandes y pantallas chicas el estacionamiento se agranda y se recorre con el dedo.
       Botones + y −, y pellizco con dos dedos. */
    const vista = el('div', { clase: 'pk__vista' }, tablero);
    const btnMenos = el('button', { clase: 'btn btn-icono pk__zoom-b', texto: '−', attrs: { type: 'button', 'aria-label': 'Alejar' } });
    const btnMas = el('button', { clase: 'btn btn-icono pk__zoom-b', texto: '+', attrs: { type: 'button', 'aria-label': 'Acercar' } });
    const zoomCaja = el('div', { clase: 'pk__zoom' }, btnMenos, btnMas);
    let zoom = 1;
    const ZMAX = 4;
    function ponerZoom(z, cx, cy) {
      const viejo = zoom;
      zoom = Math.min(ZMAX, Math.max(1, Math.round(z * 100) / 100));
      const w = vista.clientWidth, h = vista.clientHeight;
      const px = cx == null ? w / 2 : cx, py = cy == null ? h / 2 : cy;
      const fx = (vista.scrollLeft + px) / viejo, fy = (vista.scrollTop + py) / viejo;
      tablero.style.width = (zoom * 100) + '%';
      vista.scrollLeft = fx * zoom - px;
      vista.scrollTop = fy * zoom - py;
      btnMenos.disabled = zoom <= 1;
      btnMas.disabled = zoom >= ZMAX;
      vista.classList.toggle('pk__vista--zoom', zoom > 1);
    }
    function zoomInicial() {
      // que cada casilla mida al menos 26 px
      const w = vista.clientWidth || 300;
      ponerZoom(Math.max(1, (26 * n) / w));
    }
    btnMenos.addEventListener('click', () => ponerZoom(zoom / 1.4));
    btnMas.addEventListener('click', () => ponerZoom(zoom * 1.4));
    let pellizco = null;
    const distancia = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    vista.addEventListener('touchstart', (ev) => {
      if (ev.touches.length === 2) {
        const r = vista.getBoundingClientRect();
        pellizco = { d: distancia(ev.touches), z: zoom, cx: (ev.touches[0].clientX + ev.touches[1].clientX) / 2 - r.left, cy: (ev.touches[0].clientY + ev.touches[1].clientY) / 2 - r.top };
      }
    }, { passive: true });
    vista.addEventListener('touchmove', (ev) => {
      if (pellizco && ev.touches.length === 2) {
        ev.preventDefault();
        ponerZoom(pellizco.z * distancia(ev.touches) / pellizco.d, pellizco.cx, pellizco.cy);
      }
    }, { passive: false });
    vista.addEventListener('touchend', (ev) => { if (ev.touches.length < 2) pellizco = null; });
    const reducido = () => !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const base = global.BaseJuego.montar({
      id: ID,
      contenedor,
      clase: 'pk',
      niveles: NIVELES,
      orden: ORDEN,
      metrica: 'cantidad',
      conTiempo: false,
      etiquetaNivel: 'Tamaño',
      datos: [{ id: 'quedan', etq: 'Autos' }, { id: 'mov', etq: 'Movimientos' }],
      formato: (v) => v + (v === 1 ? ' movimiento' : ' movimientos'),
      acciones: [
        { id: 'deshacer', texto: 'Deshacer', alClick: () => deshacer() },
        { id: 'pista', texto: 'Pista', alClick: () => pista() }
      ],
      cuerpo: [el('div', { clase: 'pk__marco' }, el('div', { clase: 'pk__borde' }, vista, zoomCaja)), aviso],
      hayAvance: () => base.mov() > 0,
      nueva(nivel) {
        const g = generar(nivel);
        poner(g.n, g.autos, g.autos.map(() => false), []);
        base.ponerMov(0);
      },
      cargar(nivel, ex) { poner(NIVELES[nivel].n, ex.autos.map((a) => ({ f: a[0], c: a[1], d: a[2], k: a[3] })), Array.from(ex.fuera, (x) => x === '1'), ex.hist.slice()); base.ponerMov(ex.mov); },
      serializar() {
        return { autos: autos.map((a) => [a.f, a.c, a.d, a.k]), fuera: fuera.map((x) => (x ? '1' : '0')).join(''), hist: hist.slice(), mov: base.mov() };
      },
      validar(ex, nivel) {
        const nn = NIVELES[nivel] && NIVELES[nivel].n;
        if (!nn || !Array.isArray(ex.autos) || !ex.autos.length || ex.autos.length > nn * nn / 2) return false;
        if (typeof ex.fuera !== 'string' || ex.fuera.length !== ex.autos.length || !/^[01]+$/.test(ex.fuera)) return false;
        if (!Number.isInteger(ex.mov) || ex.mov < 0 || !Array.isArray(ex.hist) || ex.hist.length > ex.autos.length) return false;
        if (!ex.hist.every((i) => Number.isInteger(i) && i >= 0 && i < ex.autos.length && ex.fuera[i] === '1')) return false;
        const m = new Uint8Array(nn * nn);
        for (const a of ex.autos) {
          if (!Array.isArray(a) || a.length !== 4 || !Number.isInteger(a[0]) || !Number.isInteger(a[1]) || !DIRS[a[2]] || !Number.isInteger(a[3]) || a[3] < 0 || a[3] >= COLORES) return false;
          const au = { f: a[0], c: a[1], d: a[2] };
          for (const [f, c] of celdas(au)) {
            if (f < 0 || c < 0 || f >= nn || c >= nn || m[f * nn + c]) return false;
            m[f * nn + c] = 1;
          }
        }
        return ex.fuera.includes('0');
      }
    });

    function poner(nn, a, fu, h) {
      n = nn; autos = a.map((x) => ({ ...x })); fuera = fu.slice(); hist = h.slice();
      animando = 0;
      tablero.replaceChildren();
      tablero.style.setProperty('--n', String(n));
      requestAnimationFrame(zoomInicial);
      nodos = autos.map((au, i) => {
        const hz = horizontal(au);
        const b = el('button', { clase: 'pk__auto pk__auto--c' + (au.k + 1), attrs: { type: 'button' } });
        b.style.setProperty('--f', String(au.f));
        b.style.setProperty('--c', String(au.c));
        b.style.setProperty('--w', hz ? '2' : '1');
        b.style.setProperty('--h', hz ? '1' : '2');
        b.append(imgAuto(au.k, au.d));
        b.addEventListener('click', () => tocar(i));
        tablero.append(b);
        return b;
      });
      aviso.textContent = '';
      rehacerMapa();
      pintar();
    }

    function rehacerMapa() { ocupado = mapa(n, autos, fuera); }

    const nombreDir = { E: 'derecha', O: 'izquierda', S: 'abajo', N: 'arriba' };
    function pintar() {
      autos.forEach((a, i) => {
        const b = nodos[i];
        b.hidden = !!fuera[i];
        b.classList.remove('pk__auto--pista');
        b.setAttribute('aria-label', 'Auto que mira hacia ' + nombreDir[a.d] + ', fila ' + (a.f + 1) + ', columna ' + (a.c + 1));
      });
      const quedan = fuera.filter((x) => !x).length;
      base.dato('quedan', quedan);
      base.dato('mov', base.mov());
      const fin = base.fase() === 'ganado';
      if (base.accion('deshacer')) base.accion('deshacer').disabled = fin || !hist.length;
      if (base.accion('pista')) base.accion('pista').disabled = fin;
    }

    function tocar(i) {
      if (base.fase() === 'ganado' || fuera[i]) return;
      const a = autos[i];
      const b = nodos[i];
      const { libres, choca } = camino(n, ocupado, a);
      const [df, dc] = DIRS[a.d];
      const hz = horizontal(a);
      // el desplazamiento se mide en tamaños del propio auto (2 casillas en el sentido largo)
      const tr = (k) => 'translate(' + (dc * k * (hz ? 50 : 100)) + '%,' + (df * k * (hz ? 100 : 50)) + '%)';
      base.empezar();
      base.sumarMov();
      aviso.textContent = '';
      if (choca < 0) {
        fuera[i] = true;
        hist.push(i);
        rehacerMapa();
        const dist = libres + 3;
        if (reducido() || !b.animate) { pintar(); revisarFin(); return; }
        animando++;
        b.classList.add('pk__auto--sale');
        const an = b.animate([{ transform: 'none', opacity: 1 }, { transform: tr(dist), opacity: 1, offset: 0.85 }, { transform: tr(dist + 1), opacity: 0 }],
          { duration: 160 + dist * 28, easing: 'cubic-bezier(.4,0,.9,.6)' });
        an.onfinish = an.oncancel = () => { animando--; b.classList.remove('pk__auto--sale'); pintar(); };
        pintar();
        b.hidden = false; // se oculta al terminar la animación
        revisarFin();
        return;
      }
      // choca: avanza hasta el otro auto y rebota
      global.Sonidos && global.Sonidos.efecto('error');
      pintar();
      if (reducido() || !b.animate) { aviso.textContent = 'Ese auto está trabado.'; return; }
      b.animate([{ transform: 'none' }, { transform: tr(libres + 0.18), offset: 0.55 }, { transform: tr(libres), offset: 0.7 }, { transform: 'none' }],
        { duration: 220 + libres * 45, easing: 'ease-out' });
      const otro = nodos[choca];
      if (otro && otro.animate) otro.animate([{ transform: 'none' }, { transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 200, delay: 90 + libres * 30 });
    }

    function revisarFin() {
      if (fuera.every(Boolean)) {
        const mv = base.mov();
        base.ganar({ titulo: 'Estacionamiento vacío', mensaje: 'Sacaste todos los autos en ' + mv + (mv === 1 ? ' movimiento.' : ' movimientos.'), valor: mv });
      }
    }

    function deshacer() {
      if (!hist.length || base.fase() === 'ganado') return;
      const i = hist.pop();
      fuera[i] = false;
      rehacerMapa();
      pintar();
    }

    function pista() {
      if (base.fase() === 'ganado') return;
      const libres = autos.map((a, i) => i).filter((i) => !fuera[i] && camino(n, ocupado, autos[i]).choca < 0);
      if (!libres.length) return;
      base.empezar();
      base.sumarPista();
      pintar();
      nodos[libres[Math.floor(Math.random() * libres.length)]].classList.add('pk__auto--pista');
      notificar('Con pista, esta partida no suma a tus mejores marcas.');
    }

    base.arrancar();
    return {
      pruebas: { tocar, deshacer, pista, autos: () => autos.map((a) => ({ ...a })), fuera: () => fuera.slice(), n: () => n,
        libres: () => autos.map((a, i) => i).filter((i) => !fuera[i] && camino(n, ocupado, autos[i]).choca < 0) },
      destruir() { base.destruir(); }
    };
  }

  let instancia = null;
  global.Pasatiempos.registrar({
    id: ID,
    iniciar(contenedor) { instancia = crear(contenedor); },
    destruir() { if (instancia) { instancia.destruir(); instancia = null; } }
  });
  global.ParkingJam = { pruebas: () => (instancia ? instancia.pruebas : null), generar, quedanTrabados };
})(window);

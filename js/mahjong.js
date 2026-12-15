/* mahjong.js · Mahjong solitario
   - Hay fichas apiladas en capas. Se sacan de a pares de fichas iguales.
   - Una ficha se puede sacar si está libre: no tiene otra encima y tiene libre el costado izquierdo o el derecho.
   - Las caras son los dibujos de la Memoria (animales, comida y objetos).
   - Tres niveles según la cantidad de fichas. Todos los tableros se arman "sacando" de a pares desde el final,
     así que siempre tienen solución. Si te quedás sin jugadas, el juego mezcla las fichas que quedan.
   - Pista (con pista no entra en las mejores marcas), deshacer, cronómetro, guardado automático y mejores marcas por nivel. */
(function (global) {
  'use strict';

  const ID = 'mahjong';
  const { el, notificar, celebrar } = global.Pasatiempos;

  /* Cada capa: columnas, filas y posición de la esquina (en casillas de ficha) */
  /* Cada capa: [columnas, filas, x0, y0, sin esquinas]. x0 e y0 van en medias fichas, así las capas de arriba
     quedan corridas media ficha y apoyan sobre dos de abajo. Los tableros son más altos que anchos, para el celular. */
  const NIVELES = {
    facil: { nombre: 'Fácil', tipos: 10, capas: [[4, 5, 0, 0], [3, 4, 1, 1], [2, 3, 2, 2], [1, 2, 3, 3]] },
    medio: { nombre: 'Medio', tipos: 18, capas: [[6, 7, 0, 0, true], [5, 6, 1, 1], [2, 2, 4, 5]] },
    dificil: { nombre: 'Difícil', tipos: 28, capas: [[7, 8, 0, 0, true], [6, 7, 1, 1], [4, 4, 3, 4], [2, 1, 5, 7]] }
  };
  const ORDEN = ['facil', 'medio', 'dificil'];

  /* Caras clásicas hechas con IA (img/mahjong/fNN.webp): círculos, bambúes y caracteres del 1 al 9,
     los cuatro vientos, los tres dragones, flor y estación. */
  const CARAS = [];
  ['círculos', 'bambúes', 'caracteres'].forEach((palo) => { for (let i = 1; i <= 9; i++) CARAS.push(i + ' de ' + palo); });
  CARAS.push('viento este', 'viento sur', 'viento oeste', 'viento norte', 'dragón rojo', 'dragón verde', 'dragón blanco', 'flor', 'estación');
  const nombreTipo = (t) => CARAS[t];

  const mezclar = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  /* ---------------------------------------------------------
     Motor. Una ficha es { x, y, z, t, vivo }. x e y están en medias casillas: cada ficha ocupa 2×2.
     --------------------------------------------------------- */
  function posiciones(nivel) {
    const lista = [];
    NIVELES[nivel].capas.forEach(([cols, filas, ox, oy, sinEsq], z) => {
      for (let f = 0; f < filas; f++) for (let c = 0; c < cols; c++) {
        if (sinEsq && (f === 0 || f === filas - 1) && (c === 0 || c === cols - 1)) continue;
        lista.push({ x: ox + c * 2, y: oy + f * 2, z });
      }
    });
    return lista;
  }

  function libre(fichas, i) {
    const a = fichas[i];
    if (!a.vivo) return false;
    let izq = false, der = false;
    for (let k = 0; k < fichas.length; k++) {
      if (k === i) continue;
      const b = fichas[k];
      if (!b.vivo) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      if (Math.abs(dy) >= 2) continue;
      if (b.z === a.z + 1 && Math.abs(dx) < 2) return false;
      if (b.z === a.z) {
        if (dx === -2) izq = true;
        else if (dx === 2) der = true;
      }
    }
    return !(izq && der);
  }

  function libres(fichas) {
    const r = [];
    for (let i = 0; i < fichas.length; i++) if (libre(fichas, i)) r.push(i);
    return r;
  }

  function parejasLibres(fichas) {
    const l = libres(fichas);
    const r = [];
    for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) {
      if (fichas[l[a]].t === fichas[l[b]].t) r.push([l[a], l[b]]);
    }
    return r;
  }

  /* Reparte una lista de tipos de pareja sobre las fichas vivas, sacándolas de a dos al azar.
     Devuelve true si pudo (el tablero queda resoluble por construcción). */
  function repartir(fichas, tiposPareja) {
    const vivos = [];
    fichas.forEach((f, i) => { if (f.vivo) vivos.push(i); });
    for (let intento = 0; intento < 200; intento++) {
      const copia = fichas.map((f) => ({ x: f.x, y: f.y, z: f.z, vivo: f.vivo, t: f.t }));
      const pares = mezclar(tiposPareja.slice());
      let ok = true;
      for (let p = 0; p < pares.length; p++) {
        const l = libres(copia);
        if (l.length < 2) { ok = false; break; }
        const a = l.splice(Math.floor(Math.random() * l.length), 1)[0];
        const b = l[Math.floor(Math.random() * l.length)];
        copia[a].t = pares[p]; copia[b].t = pares[p];
        copia[a].vivo = false; copia[b].vivo = false;
      }
      if (ok) {
        vivos.forEach((i) => { fichas[i].t = copia[i].t; });
        return true;
      }
    }
    return false;
  }

  function generar(nivel) {
    const pos = posiciones(nivel);
    const fichas = pos.map((p) => ({ x: p.x, y: p.y, z: p.z, t: 0, vivo: true }));
    const T = NIVELES[nivel].tipos;
    const elegidos = mezclar(Array.from({ length: CARAS.length }, (_, i) => i)).slice(0, T);
    const pares = [];
    for (let i = 0; i < fichas.length / 2; i++) pares.push(elegidos[i % T]);
    if (!repartir(fichas, pares)) return generar(nivel);
    return fichas;
  }

  function tiposRestantes(fichas) {
    const cuenta = {};
    fichas.forEach((f) => { if (f.vivo) cuenta[f.t] = (cuenta[f.t] || 0) + 1; });
    const pares = [];
    Object.keys(cuenta).forEach((t) => { for (let k = 0; k < cuenta[t] / 2; k++) pares.push(Number(t)); });
    return pares;
  }

  function crear(contenedor) {
    let nivel = 'facil';
    let fichas = [];
    let botones = [];
    let sel = -1;
    let pistaPar = null;
    let historial = [];
    let mov = 0;
    let pistas = 0;
    let mezclas = 0;
    let fase = 'listo'; // 'listo' | 'jugando' | 'ganado'
    let destruido = false;
    const temporizadores = new Set();

    function despues(fn, ms) {
      const id = setTimeout(() => { temporizadores.delete(id); if (!destruido) fn(); }, ms);
      temporizadores.add(id);
    }

    const valFichas = el('span', { clase: 'dato__valor', texto: '0' });
    const valPares = el('span', { clase: 'dato__valor', texto: '0' });
    const valReloj = el('span', { clase: 'dato__valor', texto: '00:00' });
    const crono = new Cronometro({ onTick: (ms) => { valReloj.textContent = Cronometro.formatear(ms); } });

    const botonesNivel = {};
    const seg = el('div', { clase: 'seg', attrs: { role: 'group', 'aria-label': 'Nivel' } });
    ORDEN.forEach((id) => {
      const b = el('button', { texto: NIVELES[id].nombre, attrs: { type: 'button', 'aria-pressed': 'false' } });
      b.addEventListener('click', () => pedirNueva(id));
      botonesNivel[id] = b;
      seg.append(b);
    });
    const btnNuevo = el('button', { clase: 'btn btn--primario', texto: 'Nuevo juego', attrs: { type: 'button' } });
    btnNuevo.addEventListener('click', () => pedirNueva(nivel));
    const btnPista = el('button', { clase: 'btn btn--chico', texto: 'Pista', attrs: { type: 'button' } });
    btnPista.addEventListener('click', () => pista());
    const btnDeshacer = el('button', { clase: 'btn btn--chico', texto: 'Deshacer', attrs: { type: 'button' } });
    btnDeshacer.addEventListener('click', () => deshacer());
    const btnMezclar = el('button', { clase: 'btn btn--chico', texto: 'Mezclar', attrs: { type: 'button' } });
    btnMezclar.addEventListener('click', () => mezclarAhora());

    const tablero = el('div', { clase: 'mj__tablero', attrs: { role: 'group', 'aria-label': 'Fichas' } });
    const raiz = el('div', { clase: 'jg mj' },
      el('div', { clase: 'jg__fila' }, seg, btnNuevo),
      el('div', { clase: 'jg__fila' },
        el('div', { clase: 'datos' },
          el('div', { clase: 'dato' }, el('span', { clase: 'dato__etq', texto: 'Fichas' }), valFichas),
          el('div', { clase: 'dato' }, el('span', { clase: 'dato__etq', texto: 'Parejas libres' }), valPares),
          el('div', { clase: 'dato' }, el('span', { clase: 'dato__etq', texto: 'Tiempo' }), valReloj)),
        el('div', { clase: 'jg__acciones jg__acciones--fila' }, btnPista, btnMezclar, btnDeshacer)),
      el('div', { clase: 'mj__marco' }, tablero)
    );
    contenedor.append(raiz);

    /* --- Dibujo --- */
    function svgFicha(t) {
      const s = el('span', { clase: 'mj__forma', attrs: { 'aria-hidden': 'true' } });
      s.append(el('img', { attrs: { src: 'img/mahjong/f' + String(t).padStart(2, '0') + '.webp', alt: '', width: '150', height: '200', draggable: 'false', decoding: 'async' } }));
      return s;
    }

    function construir() {
      tablero.replaceChildren();
      botones = [];
      const W = Math.max(...fichas.map((f) => f.x)) + 2;
      const H = Math.max(...fichas.map((f) => f.y)) + 2;
      tablero.style.aspectRatio = (3 * W) + ' / ' + (4 * H);
      fichas.forEach((f, i) => {
        const b = el('button', { clase: 'mj__ficha', attrs: { type: 'button', 'data-i': String(i) } });
        b.style.left = (f.x / W * 100) + '%';
        b.style.top = (f.y / H * 100) + '%';
        b.style.width = (2 / W * 100) + '%';
        b.style.height = (2 / H * 100) + '%';
        b.style.zIndex = String(f.z * 1000 + f.y * 20 + f.x + 1);
        b.style.setProperty('--z', String(f.z));
        b.append(svgFicha(f.t));
        b.addEventListener('click', () => tocar(i));
        botones.push(b);
        tablero.append(b);
      });
      ORDEN.forEach((id) => botonesNivel[id].setAttribute('aria-pressed', String(id === nivel)));
      pintar();
    }

    function pintar() {
      const hayLibres = new Set(libres(fichas));
      let vivas = 0;
      fichas.forEach((f, i) => {
        const b = botones[i];
        if (!b) return;
        if (!b.classList.contains('mj__ficha--sale')) b.hidden = !f.vivo;
        if (!f.vivo) return;
        vivas++;
        const esLibre = hayLibres.has(i);
        b.classList.toggle('bloq', !esLibre);
        b.classList.toggle('sel', i === sel);
        b.classList.toggle('pista', !!pistaPar && (pistaPar[0] === i || pistaPar[1] === i));
        b.setAttribute('aria-label', nombreTipo(f.t) + (esLibre ? ', libre' : ', trabada') + (i === sel ? ', elegida' : ''));
        b.setAttribute('aria-pressed', String(i === sel));
      });
      valFichas.textContent = String(vivas);
      valPares.textContent = String(parejasLibres(fichas).length);
      btnDeshacer.disabled = historial.length === 0 || fase === 'ganado';
      btnMezclar.disabled = fase === 'ganado' || vivas < 4;
    }

    /* --- Guardado --- */
    function serializar() {
      if (fase !== 'jugando') return null;
      return { v: 3, nivel, tipos: fichas.map((f) => (f.vivo ? f.t : -1)), mov, pistas, mezclas, ms: Math.round(crono.transcurrido) };
    }
    function guardarYa() {
      const s = serializar();
      if (s) Guardado.guardar(ID, s);
    }
    const auto = Guardado.autoguardar(ID, serializar, { cada: 5000 });

    /* --- Partidas --- */
    function nueva(id) {
      nivel = id;
      fichas = generar(id);
      sel = -1; pistaPar = null; historial = [];
      mov = 0; pistas = 0; mezclas = 0;
      fase = 'listo';
      Guardado.borrar(ID);
      Almacen.escribir('mahjong:nivel', id);
      crono.reiniciar(0);
      construir();
    }

    async function pedirNueva(id) {
      if (fase === 'jugando' && mov > 0 && !await global.Pasatiempos.confirmar('Si empezás un juego nuevo, perdés la partida actual. ¿Seguimos?')) return;
      nueva(id);
    }

    function cargar(s) {
      nivel = s.nivel;
      const pos = posiciones(nivel);
      fichas = pos.map((p, i) => ({ x: p.x, y: p.y, z: p.z, t: s.tipos[i] < 0 ? 0 : s.tipos[i], vivo: s.tipos[i] >= 0 }));
      sel = -1; pistaPar = null; historial = [];
      mov = Number(s.mov) || 0; pistas = Number(s.pistas) || 0; mezclas = Number(s.mezclas) || 0;
      fase = 'jugando';
      construir();
      crono.reiniciar(s.ms);
      crono.iniciar();
    }

    /* --- Jugada --- */
    const reducido = () => !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    function sacudir(i) {
      const b = botones[i];
      if (!b || reducido() || !b.animate) return;
      b.animate([{ translate: '0 0' }, { translate: '-6% 0' }, { translate: '6% 0' }, { translate: '-3% 0' }, { translate: '0 0' }], { duration: 260 });
    }
    // Las dos fichas se juntan en el medio y desaparecen
    function animarPareja(a, b) {
      const ba = botones[a], bb = botones[b];
      if (reducido() || !ba.animate) return;
      const ra = ba.getBoundingClientRect(), rb = bb.getBoundingClientRect();
      const mx = (ra.left + rb.left) / 2, my = (ra.top + rb.top) / 2;
      [[ba, ra], [bb, rb]].forEach(([n, r]) => {
        n.classList.add('mj__ficha--sale');
        n.hidden = false;
        const an = n.animate([
          { translate: '0 0', scale: '1', opacity: 1, filter: 'drop-shadow(0 0 0 rgba(255, 216, 79, 0))' },
          { translate: '0 -8px', scale: '1.08', opacity: 1, filter: 'drop-shadow(0 0 10px rgba(255, 216, 79, .9))', offset: 0.25 },
          { translate: (mx - r.left) + 'px ' + (my - r.top - 12) + 'px', scale: '1.12', opacity: 1, filter: 'drop-shadow(0 0 16px rgba(255, 236, 150, 1))', offset: 0.7 },
          { translate: (mx - r.left) + 'px ' + (my - r.top - 30) + 'px', scale: '.4', opacity: 0, filter: 'drop-shadow(0 0 22px rgba(255, 255, 220, 1))' }
        ], { duration: 520, easing: 'cubic-bezier(.3,.7,.4,1)' });
        an.onfinish = an.oncancel = () => { n.classList.remove('mj__ficha--sale'); n.hidden = true; };
      });
    }

    function tocar(i) {
      if (fase === 'ganado' || !fichas[i].vivo) return;
      if (!libre(fichas, i)) { sacudir(i); global.Sonidos && global.Sonidos.efecto('error'); return; }
      if (fase === 'listo') { fase = 'jugando'; crono.iniciar(); }
      pistaPar = null;
      if (sel === i) { sel = -1; pintar(); return; }
      if (sel >= 0 && fichas[sel].t === fichas[i].t) {
        const a = sel;
        fichas[a].vivo = false; fichas[i].vivo = false;
        historial.push([a, i]);
        sel = -1; mov++;
        animarPareja(a, i);
        global.Sonidos && global.Sonidos.efecto('acierto');
        despues(revisarFinal, 0);
        pintar();
        return;
      }
      if (sel >= 0) sacudir(sel);
      sel = i;
      pintar();
    }

    function refrescarCaras() {
      fichas.forEach((f, i) => { if (f.vivo && botones[i]) { const viejo = botones[i].querySelector('.mj__forma'); if (viejo) viejo.replaceWith(svgFicha(f.t)); } });
    }
    function mezclarAhora() {
      if (fase === 'ganado') return;
      if (!repartir(fichas, tiposRestantes(fichas))) { notificar('No se pudo mezclar.'); return; }
      if (fase === 'listo') { fase = 'jugando'; crono.iniciar(); }
      mezclas++; sel = -1; pistaPar = null; historial = [];
      refrescarCaras();
      if (!reducido()) botones.forEach((b, i) => { if (fichas[i].vivo && b.animate) b.animate([{ rotate: '0deg' }, { rotate: (i % 2 ? 6 : -6) + 'deg' }, { rotate: '0deg' }], { duration: 300 }); });
      pintar();
      guardarYa();
    }

    function revisarFinal() {
      const vivas = fichas.filter((f) => f.vivo).length;
      if (vivas === 0) { ganar(); return; }
      if (parejasLibres(fichas).length === 0) {
        let rep = repartir(fichas, tiposRestantes(fichas));
        let atras = 0;
        // Si ni mezclando hay salida (por ejemplo, quedaron dos fichas una sobre otra), se vuelve unas jugadas atrás
        while (!rep && historial.length) {
          const [a, b] = historial.pop();
          fichas[a].vivo = true; fichas[b].vivo = true;
          atras++;
          rep = parejasLibres(fichas).length > 0 || repartir(fichas, tiposRestantes(fichas));
        }
        if (rep) {
          if (atras === 0) historial = [];
          mezclas++;
          refrescarCaras();
          notificar(atras ? 'Te quedaste sin salida: volvimos ' + atras + (atras === 1 ? ' jugada' : ' jugadas') + ' atrás y mezclamos las fichas.' : 'No quedaban jugadas. Mezclamos las fichas que faltan.');
        }
        pintar();
      }
      guardarYa();
    }

    function deshacer() {
      if (fase === 'ganado' || !historial.length) return;
      const [a, b] = historial.pop();
      fichas[a].vivo = true; fichas[b].vivo = true;
      sel = -1; pistaPar = null;
      pintar();
      guardarYa();
    }

    function pista() {
      if (fase === 'ganado') return;
      const ps = parejasLibres(fichas);
      if (!ps.length) return;
      pistaPar = ps[Math.floor(Math.random() * ps.length)];
      sel = -1;
      pistas++;
      pintar();
      notificar('Esas dos fichas se pueden sacar. Con pistas no entra en las mejores marcas.');
      if (fase === 'jugando') guardarYa();
    }

    function ganar() {
      fase = 'ganado';
      const ms = Math.round(crono.detener());
      Guardado.borrar(ID);
      let detalle;
      if (pistas > 0) {
        detalle = 'Usaste ' + pistas + (pistas === 1 ? ' pista' : ' pistas') + ': esta vez no entra en las mejores marcas.';
      } else {
        const r = Records.agregar(ID, nivel, ms, { modo: 'menor' });
        if (r.esRecord) detalle = 'Nueva mejor marca en el nivel ' + NIVELES[nivel].nombre.toLowerCase();
        else if (r.enTop) detalle = 'Quedaste en el puesto ' + r.posicion + ' de tus mejores marcas.';
        else detalle = 'Tu mejor marca en este nivel es ' + Cronometro.formatear(Records.mejor(ID, nivel)) + '.';
      }
      pintar();
      despues(() => celebrar({
        titulo: 'Tablero despejado',
        mensaje: NIVELES[nivel].nombre + ' en ' + Cronometro.formatear(ms) + ' y ' + mov + ' parejas.',
        detalle,
        botones: [
          { texto: 'Nuevo juego', primario: true, alClick: () => nueva(nivel) },
          { texto: 'Cerrar' }
        ]
      }), 350);
    }

    /* --- Inicio --- */
    const guardado = Guardado.cargar(ID);
    let ok = false;
    if (guardado && NIVELES[guardado.nivel] && Array.isArray(guardado.tipos)) {
      const n = posiciones(guardado.nivel).length;
      const vivas = guardado.tipos.filter((t) => t >= 0);
      ok = guardado.tipos.length === n && vivas.length > 0 && vivas.length % 2 === 0
        && guardado.tipos.every((t) => Number.isInteger(t) && t >= -1 && t < CARAS.length) && guardado.v === 3;
      if (ok) {
        const c = {};
        vivas.forEach((t) => { c[t] = (c[t] || 0) + 1; });
        ok = Object.keys(c).every((t) => c[t] % 2 === 0);
      }
    }
    if (ok) {
      cargar(guardado);
      notificar('Seguís con la partida que dejaste.');
    } else {
      if (guardado) Guardado.borrar(ID);
      const ultimo = String(Almacen.leer('mahjong:nivel', 'facil'));
      nueva(NIVELES[ultimo] ? ultimo : 'facil');
    }

    return {
      pruebas: { tocar, pista, deshacer, mezclar: mezclarAhora, fichas: () => fichas, libres: () => libres(fichas), parejas: () => parejasLibres(fichas), nivel: () => nivel },
      destruir() {
        destruido = true;
        temporizadores.forEach((id) => clearTimeout(id));
        temporizadores.clear();
        auto.detener(true);
        crono.destruir();
      }
    };
  }

  let instancia = null;
  global.Pasatiempos.registrar({
    id: ID,
    iniciar(contenedor) { instancia = crear(contenedor); },
    destruir() {
      if (instancia) { instancia.destruir(); instancia = null; }
    }
  });
  global.Mahjong = { pruebas: () => (instancia && instancia.pruebas) || null, generar, libres, parejasLibres, repartir, posiciones };
})(window);

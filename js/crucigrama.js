/* crucigrama.js · Etapa 6: Crucigrama de grilla llena (estilo americano)
   - Casi todas las casillas son letras y cada letra forma parte de una palabra horizontal y de una vertical.
     Las casillas negras son pocas y simétricas. Cada palabra lleva un número en su primera casilla y su
     definición se lee arriba del tablero y en la lista. Se mezclan definiciones fáciles y difíciles.
   - Las grillas no se arman en el navegador: vienen ya resueltas de js/grillas-crucigrama.js (generadas aparte,
     con todas las palabras de palabras.js) y el juego elige una al azar. A veces la muestra traspuesta
     (filas por columnas), que también es válida. Las definiciones salen de palabras.js en cada partida.
   - Se juega tocando una casilla (si tocás de nuevo cambia de dirección) y escribiendo con el teclado de la compu
     o con el teclado en pantalla. También podés tocar una definición de la lista.
   - Con la tecla Tab pasás a la definición siguiente (Shift + Tab, a la anterior).
   - Revisar, borrar errores, pista (una letra), revelar palabra, pausa, cronómetro, guardado automático y mejores marcas. */
(function (global) {
  'use strict';

  const BASE = 'crucigrama';
  let ID = BASE;            // 'crucigrama', 'crucigrama-diario' o 'crucigrama-practica'
  let MODO = 'libre';       // 'libre' | 'diario' | 'practica'
  let soloDificiles = false; // el desafío del día prefiere las definiciones difíciles
  const { el, notificar, celebrar } = global.Pasatiempos;

  const TAMANOS = {
    chico7: { nombre: 'Chico', f: 7, c: 7 },
    mediano9: { nombre: 'Mediano', f: 9, c: 9 },
    grande11: { nombre: 'Grande', f: 11, c: 11 },
    // Solo para el desafío del día: 11×11 con definiciones difíciles. No aparece en los botones.
    diario: { nombre: 'Desafío del día', f: 11, c: 11 }
  };
  const ORDEN = ['chico7', 'mediano9', 'grande11'];
  const FILAS_TECLADO = ['QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNM'];
  const VERSION_GUARDADO = 2;

  const azar = (k) => Math.floor(Math.random() * k);

  // Mezcla definiciones fáciles y difíciles (las difíciles empiezan con * en palabras.js)
  function elegirDefinicion(e) {
    const dif = e.dificiles || [];
    const faciles = e.d || [];
    if (dif.length && (soloDificiles || !faciles.length || Math.random() < 0.55)) return dif[azar(dif.length)];
    return faciles[azar(faciles.length)];
  }

  /* ---------------------------------------------------------
     Grillas: cada una es un texto de F×C letras, con # en las casillas negras
     --------------------------------------------------------- */
  let diccionario = null;
  function definicionesDe(p) {
    if (!diccionario) {
      diccionario = new Map();
      global.PalabrasCrucigrama.lista.forEach((e) => diccionario.set(e.p, e));
    }
    return diccionario.get(p) || null;
  }

  // Palabras de una grilla: corridas de 2 o más letras, horizontales y verticales
  function corridas(sol, F, C) {
    const out = [];
    for (const dir of ['h', 'v']) {
      const A = dir === 'h' ? F : C, B = dir === 'h' ? C : F;
      for (let a = 0; a < A; a++) {
        let b = 0;
        while (b < B) {
          const idx = (k) => (dir === 'h' ? a * C + k : k * C + a);
          if (!sol[idx(b)]) { b++; continue; }
          let e = b;
          while (e < B && sol[idx(e)]) e++;
          if (e - b >= 2) {
            const celdas = [];
            for (let k = b; k < e; k++) celdas.push(idx(k));
            out.push({ r: dir === 'h' ? a : b, c: dir === 'h' ? b : a, dir, celdas });
          }
          b = e;
        }
      }
    }
    return out;
  }

  // Las últimas grillas jugadas de cada tamaño, para no repetirlas enseguida
  function recientes(tamId) {
    const v = Almacen.leer('crucigrama:vistas:' + tamId, []);
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(-40) : [];
  }

  function generarCrucigrama(tamId) {
    const cfg = TAMANOS[tamId];
    const F = cfg.f, C = cfg.c;
    const todas = (global.GrillasCrucigrama && global.GrillasCrucigrama[F]) || [];
    if (!todas.length) throw new Error('No hay grillas de ' + F + '×' + C);
    const diario = global.Diario && global.Diario.generando;
    const vistas = diario ? [] : recientes(tamId);
    const libres = todas.map((g, k) => k).filter((k) => !vistas.includes(F + ':' + k));
    const opciones = libres.length ? libres : todas.map((g, k) => k);
    for (let intento = 0; intento < 20; intento++) {
      const k = opciones[azar(opciones.length)];
      const plano = todas[k];
      const trasponer = azar(2) === 1;
      const sol = new Array(F * C);
      for (let r = 0; r < F; r++) {
        for (let c = 0; c < C; c++) {
          const ch = trasponer ? plano[c * F + r] : plano[r * C + c];
          sol[r * C + c] = ch === '#' ? '' : ch;
        }
      }
      const slots = [];
      let ok = true;
      for (const s of corridas(sol, F, C)) {
        const e = definicionesDe(s.celdas.map((i) => sol[i]).join(''));
        if (!e) { ok = false; break; }
        slots.push({ r: s.r, c: s.c, dir: s.dir, d: elegirDefinicion(e) });
      }
      if (!ok || !slots.length) continue;
      if (!diario) Almacen.escribir('crucigrama:vistas:' + tamId, vistas.concat(F + ':' + k).slice(-40));
      return { f: F, c: C, sol, slots };
    }
    throw new Error('No encontré una grilla válida de ' + F + '×' + C);
  }

  global.CrucigramaMotor = { generarCrucigrama, TAMANOS };

  /* Datos derivados de un crucigrama (sol + slots) */
  function preparar(puz) {
    const { f: F, c: C } = puz;
    const slots = puz.slots.map((s) => {
      const dr = s.dir === 'h' ? 0 : 1, dc = s.dir === 'h' ? 1 : 0;
      const celdas = [];
      for (let k = 0; ; k++) {
        const r = s.r + dr * k, c = s.c + dc * k;
        if (r >= F || c >= C || !puz.sol[r * C + c]) break;
        celdas.push(r * C + c);
      }
      return { r: s.r, c: s.c, dir: s.dir, d: s.d, celdas, inicio: celdas[0], palabra: celdas.map((i) => puz.sol[i]).join('') };
    });
    // numeración clásica: por orden de lectura de la primera casilla; la horizontal y la vertical que
    // empiezan en la misma casilla comparten el número
    const numeros = new Map();
    slots.map((s) => s.inicio).sort((a, b) => a - b).forEach((i) => { if (!numeros.has(i)) numeros.set(i, numeros.size + 1); });
    slots.forEach((s) => { s.n = numeros.get(s.inicio); });
    const celdaSlots = new Array(F * C).fill(null);
    slots.forEach((s) => s.celdas.forEach((i) => {
      celdaSlots[i] = celdaSlots[i] || { h: null, v: null };
      celdaSlots[i][s.dir] = s;
    }));
    const orden = slots.slice().sort((a, b) => (a.n - b.n) || (a.dir === 'h' ? -1 : 1));
    return { slots, celdaSlots, numeros, orden };
  }

  /* ---------------------------------------------------------
     Guardado
     --------------------------------------------------------- */
  function validoGuardado(s) {
    if (!s || s.v !== VERSION_GUARDADO || !TAMANOS[s.tam] || typeof s.sol !== 'string' || typeof s.usuario !== 'string' || !Array.isArray(s.slots)) return false;
    const { f: F, c: C } = TAMANOS[s.tam];
    if (s.sol.length !== F * C || s.usuario.length !== F * C) return false;
    if (!/^[A-ZÑ.]+$/.test(s.sol) || !/^[A-ZÑ.]+$/.test(s.usuario)) return false;
    for (let i = 0; i < s.sol.length; i++) if (s.sol[i] === '.' && s.usuario[i] !== '.') return false;
    if (!Number.isFinite(s.ms) || s.ms < 0 || !s.slots.length || s.slots.length > F * C) return false;
    return s.slots.every((q) => {
      if (!q || (q.dir !== 'h' && q.dir !== 'v') || typeof q.d !== 'string' || q.d.length > 200) return false;
      if (!Number.isInteger(q.r) || !Number.isInteger(q.c) || q.r < 0 || q.c < 0 || q.r >= F || q.c >= C) return false;
      if (s.sol[q.r * C + q.c] === '.') return false;
      const dr = q.dir === 'h' ? 0 : 1, dc = q.dir === 'h' ? 1 : 0;
      const pr = q.r - dr, pc = q.c - dc;
      if (pr >= 0 && pc >= 0 && s.sol[pr * C + pc] !== '.') return false;
      let largo = 0;
      while (q.r + dr * largo < F && q.c + dc * largo < C && s.sol[(q.r + dr * largo) * C + q.c + dc * largo] !== '.') largo++;
      return largo >= 2;
    });
  }

  /* ---------------------------------------------------------
     Interfaz
     --------------------------------------------------------- */
  function crear(contenedor) {
    let tam = 'chico7';
    let F = 7, C = 7;
    let puz = null;
    let info = null;
    let usuario = [];
    let sel = { i: -1, dir: 'h' };
    let pistasUsadas = 0;
    let fase = 'listo'; // 'listo' | 'jugando' | 'ganado'
    let pausado = false;
    let celdasEl = [];
    let itemsEl = [];
    let destruido = false;
    const temporizadores = new Set();

    function despues(fn, ms) {
      const id = setTimeout(() => { temporizadores.delete(id); if (!destruido) fn(); }, ms);
      temporizadores.add(id);
    }

    const valReloj = el('span', { clase: 'dato__valor', texto: '00:00' });
    const valFalta = el('span', { clase: 'dato__valor', texto: '0' });
    const crono = new Cronometro({ onTick: (ms) => { valReloj.textContent = Cronometro.formatear(ms); } });

    /* --- Estructura --- */
    const botonesTam = {};
    const seg = el('div', { clase: 'seg', attrs: { role: 'group', 'aria-label': 'Tamaño' } });
    ORDEN.forEach((id) => {
      const t = TAMANOS[id];
      const b = el('button', { texto: t.nombre + '\n' + t.f + '×' + t.c, attrs: { type: 'button', 'aria-pressed': 'false' } });
      b.addEventListener('click', () => pedirNueva(id));
      botonesTam[id] = b;
      seg.append(b);
    });
    const btnNuevo = el('button', { clase: 'btn btn--primario', texto: 'Nuevo juego', attrs: { type: 'button' } });
    btnNuevo.addEventListener('click', () => pedirNueva(tam));

    // después de tocar un botón con el mouse o el dedo, sacamos el foco para que Tab siga cambiando de palabra
    const soltarFoco = (b) => b.addEventListener('click', (ev) => { if (ev.detail > 0) b.blur(); });
    const mk = (texto, fn) => {
      const b = el('button', { clase: 'btn btn--chico', texto, attrs: { type: 'button' } });
      b.addEventListener('click', fn);
      soltarFoco(b);
      return b;
    };
    const btnRevisar = mk('Revisar', revisar);
    const btnBorrarErr = mk('Borrar errores', borrarErrores);
    const btnPista = mk('Pista (una letra)', pistaLetra);
    const btnPalabra = mk('Revelar palabra', pistaPalabra);
    const btnPausa = mk('Pausa', alternarPausa);

    const barra = el('div', { clase: 'cru__barra', attrs: { role: 'status', 'aria-live': 'polite' } });
    const tablero = el('div', { clase: 'cru__tablero', attrs: { role: 'grid', 'aria-label': 'Crucigrama' } });
    const velo = el('div', { clase: 'jg__velo', attrs: { hidden: '' } },
      el('div', { texto: 'En pausa' }),
      (() => { const b = el('button', { clase: 'btn btn--primario', texto: 'Seguir', attrs: { type: 'button' } }); b.addEventListener('click', alternarPausa); return b; })());
    const marco = el('div', { clase: 'cru__marco' }, tablero, velo);

    const teclado = el('div', { clase: 'ah__teclado cru__teclado', attrs: { role: 'group', 'aria-label': 'Teclado' } });
    FILAS_TECLADO.forEach((fila, k) => {
      const f = el('div', { clase: 'ah__fila-teclas' });
      for (const l of fila) {
        const b = el('button', { clase: 'ah__tecla', texto: l, attrs: { type: 'button', 'data-l': l, 'aria-label': 'Letra ' + l } });
        b.addEventListener('click', () => escribir(l));
        soltarFoco(b);
        f.append(b);
      }
      if (k === 2) {
        const b = el('button', { clase: 'ah__tecla cru__borrar', texto: '⌫', attrs: { type: 'button', 'aria-label': 'Borrar letra' } });
        b.addEventListener('click', borrarLetra);
        soltarFoco(b);
        f.append(b);
      }
      teclado.append(f);
    });

    const listaH = el('ul', { clase: 'cru__lista', attrs: { 'aria-label': 'Definiciones horizontales' } });
    const listaV = el('ul', { clase: 'cru__lista', attrs: { 'aria-label': 'Definiciones verticales' } });
    const listas = el('div', { clase: 'cru__listas' },
      el('div', {}, el('h3', { texto: 'Horizontales →' }), listaH),
      el('div', {}, el('h3', { texto: 'Verticales ↓' }), listaV));

    const esDiario = MODO !== 'libre';
    if (MODO === 'practica') btnNuevo.textContent = 'Reiniciar';
    const raiz = el('div', { clase: 'jg jg--ancho cru' },
      esDiario ? global.Diario.cartel(MODO) : null,
      esDiario ? (MODO === 'practica' ? el('div', { clase: 'jg__fila' }, btnNuevo) : null) : el('div', { clase: 'jg__fila' }, seg, btnNuevo),
      el('div', { clase: 'jg__fila' },
        el('div', { clase: 'datos' },
          el('div', { clase: 'dato' }, el('span', { clase: 'dato__etq', texto: 'Faltan' }), valFalta),
          el('div', { clase: 'dato' }, el('span', { clase: 'dato__etq', texto: 'Tiempo' }), valReloj)),
        el('div', { clase: 'jg__acciones cru__acciones' }, btnRevisar, btnBorrarErr, btnPausa)),
      barra,
      marco,
      MODO === 'diario' ? null : el('div', { clase: 'jg__acciones' }, btnPista, btnPalabra),
      teclado,
      listas
    );
    contenedor.append(raiz);

    /* --- Dibujo --- */
    function construir() {
      tablero.replaceChildren();
      tablero.style.setProperty('--f', String(F));
      tablero.style.setProperty('--c', String(C));
      celdasEl = [];
      for (let i = 0; i < F * C; i++) {
        let nodo;
        if (puz.sol[i]) {
          nodo = el('div', { clase: 'cru__celda letra', attrs: { role: 'gridcell', 'data-i': String(i) } });
          if (info.numeros.has(i)) nodo.append(el('span', { clase: 'cru__num', texto: String(info.numeros.get(i)), attrs: { 'aria-hidden': 'true' } }));
          nodo.append(el('span', { clase: 'cru__letra' }));
        } else {
          nodo = el('div', { clase: 'cru__celda bloque', attrs: { 'aria-hidden': 'true' } });
        }
        celdasEl.push(nodo);
        tablero.append(nodo);
      }
      construirListas();
      ORDEN.forEach((id) => botonesTam[id].setAttribute('aria-pressed', String(id === tam)));
      pintar();
    }

    function construirListas() {
      listaH.replaceChildren();
      listaV.replaceChildren();
      itemsEl = [];
      info.orden.forEach((s) => {
        const b = el('button', { clase: 'cru__item', attrs: { type: 'button' } },
          el('span', { clase: 'cru__itemn', texto: s.n + '.' }),
          el('span', { texto: ' ' + s.d + ' (' + s.celdas.length + ')' }));
        b.addEventListener('click', (ev) => { seleccionar(s.celdas.find((i) => !usuario[i]) ?? s.celdas[0], s.dir); if (ev.detail > 0) b.blur(); });
        const li = el('li', {}, b);
        itemsEl.push({ slot: s, b });
        (s.dir === 'h' ? listaH : listaV).append(li);
      });
    }

    function slotActivo() {
      if (sel.i < 0) return null;
      const s = info.celdaSlots[sel.i];
      return s ? (s[sel.dir] || s.h || s.v) : null;
    }

    function pintar() {
      const act = slotActivo();
      const enAct = new Set(act ? act.celdas : []);
      for (let i = 0; i < F * C; i++) {
        if (!puz.sol[i]) continue;
        const c = celdasEl[i];
        c.querySelector('.cru__letra').textContent = usuario[i] || '';
        c.classList.toggle('sel', i === sel.i);
        c.classList.toggle('activa', enAct.has(i) && i !== sel.i);
      }
      itemsEl.forEach(({ slot, b }) => {
        b.classList.toggle('activo', slot === act);
        b.classList.toggle('hecho', slot.celdas.every((i) => usuario[i]));
      });
      if (act) {
        barra.textContent = (act.dir === 'h' ? '→ ' : '↓ ') + act.n + '. ' + act.d + ' (' + act.celdas.length + ' letras)';
      } else {
        barra.textContent = 'Tocá una casilla para empezar.';
      }
      valFalta.textContent = String(puz.sol.filter((l, i) => l && usuario[i] !== l).length);
    }

    /* --- Guardado --- */
    function serializar() {
      if (fase === 'ganado' || !puz) return null;
      return {
        v: VERSION_GUARDADO,
        tam,
        sol: puz.sol.map((l) => l || '.').join(''),
        usuario: puz.sol.map((l, i) => (l ? (usuario[i] || '.') : '.')).join(''),
        slots: puz.slots.map((s) => ({ r: s.r, c: s.c, dir: s.dir, d: s.d })),
        pistas: pistasUsadas,
        ms: Math.round(crono.transcurrido),
        fecha: MODO === 'libre' ? undefined : global.Diario.hoy()
      };
    }
    function guardarYa() {
      if (fase !== 'jugando') return;
      const s = serializar();
      if (s) Guardado.guardar(ID, s);
    }
    const auto = Guardado.autoguardar(ID, () => (fase === 'jugando' ? serializar() : null), { cada: 5000 });

    /* --- Partidas --- */
    function empezar(p, ms, usuarioInicial, pistas, jugando) {
      puz = p;
      F = p.f; C = p.c;
      info = preparar(p);
      usuario = usuarioInicial || new Array(F * C).fill('');
      pistasUsadas = pistas || 0;
      fase = jugando ? 'jugando' : 'listo';
      pausado = false;
      velo.hidden = true;
      btnPausa.textContent = 'Pausa';
      tablero.classList.remove('resuelto');
      crono.reiniciar(ms || 0);
      if (jugando) crono.iniciar();
      // la primera casilla del primer horizontal
      const primero = info.orden[0];
      sel = { i: primero.celdas[0], dir: primero.dir };
      construir();
    }

    function nueva(id) {
      tam = id;
      Guardado.borrar(ID);
      if (MODO !== 'libre') {
        const puzDia = global.Diario.conSemilla(global.Diario.semilla(BASE), () => {
          soloDificiles = true;
          try { return generarCrucigrama('diario'); } finally { soloDificiles = false; }
        });
        empezar(puzDia, 0, null, 0, false);
        return;
      }
      Almacen.escribir('crucigrama:tamano', id);
      empezar(generarCrucigrama(id), 0, null, 0, false);
    }

    async function pedirNueva(id) {
      const enCurso = fase === 'jugando' && usuario.some(Boolean);
      if (enCurso && !await global.Pasatiempos.confirmar('Si empezás un juego nuevo, perdés la partida actual. ¿Seguimos?')) return;
      nueva(id);
    }

    function cargar(s) {
      tam = s.tam;
      const F2 = TAMANOS[tam].f, C2 = TAMANOS[tam].c;
      const p = { f: F2, c: C2, sol: Array.from(s.sol, (ch) => (ch === '.' ? '' : ch)), slots: s.slots };
      empezar(p, s.ms, Array.from(s.usuario, (ch) => (ch === '.' ? '' : ch)), Number(s.pistas) || 0, true);
    }

    /* --- Selección y escritura --- */
    function seleccionar(i, dir) {
      if (fase === 'ganado' || pausado) return;
      sel = { i, dir };
      pintar();
    }

    function arrancar() {
      if (fase === 'listo') { fase = 'jugando'; crono.iniciar(); }
    }

    function cambio() {
      pintar();
      if (fase === 'jugando' && puz.sol.every((l, i) => !l || usuario[i] === l)) ganar();
      else guardarYa();
    }

    function escribir(l) {
      if (fase === 'ganado' || pausado || sel.i < 0) return;
      arrancar();
      usuario[sel.i] = l;
      const act = slotActivo();
      if (act) {
        const k = act.celdas.indexOf(sel.i);
        if (k >= 0 && k < act.celdas.length - 1) sel = { i: act.celdas[k + 1], dir: act.dir };
      }
      cambio();
    }

    function borrarLetra() {
      if (fase === 'ganado' || pausado || sel.i < 0) return;
      const act = slotActivo();
      if (usuario[sel.i]) usuario[sel.i] = '';
      else if (act) {
        const k = act.celdas.indexOf(sel.i);
        if (k > 0) { sel = { i: act.celdas[k - 1], dir: act.dir }; usuario[sel.i] = ''; }
      }
      cambio();
    }

    // Tab / Shift + Tab: pasar a la definición siguiente o anterior
    function cambiarPalabra(paso) {
      if (fase === 'ganado' || pausado) return;
      const orden = info.orden;
      const act = slotActivo();
      const k = act ? orden.indexOf(act) : -1;
      const sig = orden[(k + paso + orden.length) % orden.length];
      sel = { i: sig.celdas.find((i) => !usuario[i]) ?? sig.celdas[0], dir: sig.dir };
      pintar();
    }

    function alternarDir() {
      const s = info.celdaSlots[sel.i];
      if (s && s.h && s.v) { sel = { i: sel.i, dir: sel.dir === 'h' ? 'v' : 'h' }; pintar(); }
    }

    function mover(df, dc) {
      if (sel.i < 0) return;
      let f = Math.floor(sel.i / C) + df, c = (sel.i % C) + dc;
      while (f >= 0 && f < F && c >= 0 && c < C) {
        const i = f * C + c;
        if (puz.sol[i]) {
          const s = info.celdaSlots[i];
          const dir = df !== 0 ? 'v' : 'h';
          sel = { i, dir: s && s[dir] ? dir : (s && s.h ? 'h' : 'v') };
          pintar();
          return;
        }
        f += df; c += dc;
      }
    }

    tablero.addEventListener('click', (ev) => {
      if (fase === 'ganado' || pausado) return;
      const nodo = ev.target.closest('.cru__celda');
      if (!nodo || nodo.dataset.i === undefined) return;
      const i = Number(nodo.dataset.i);
      if (puz.sol[i]) {
        const s = info.celdaSlots[i];
        let dir = sel.dir;
        if (sel.i === i && s.h && s.v) dir = dir === 'h' ? 'v' : 'h';
        else if (!s[dir]) dir = dir === 'h' ? 'v' : 'h';
        seleccionar(i, dir);
      }
    });

    function alTecla(ev) {
      if (document.querySelector('dialog[open]')) return;
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const t = ev.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
      const k = ev.key;
      if (k === 'Tab') {
        // dentro de un botón o menú, Tab sigue funcionando como siempre (así se puede llegar a los botones con el teclado)
        if (t && /^(BUTTON|SELECT|A)$/.test(t.tagName) && ev.detail !== -1) return;
        ev.preventDefault();
        cambiarPalabra(ev.shiftKey ? -1 : 1);
        return;
      }
      if (k === 'ArrowUp') mover(-1, 0);
      else if (k === 'ArrowDown') mover(1, 0);
      else if (k === 'ArrowLeft') mover(0, -1);
      else if (k === 'ArrowRight') mover(0, 1);
      else if (k === 'Backspace' || k === 'Delete') borrarLetra();
      else if (k === ' ' && !(t && t.tagName === 'BUTTON')) alternarDir();
      else if (k.length === 1 && /[a-zñáéíóúü]/i.test(k)) {
        const l = global.PalabrasCrucigrama.limpiar(k);
        if (l.length !== 1) return;
        escribir(l);
      } else return;
      if (!(t && t.tagName === 'BUTTON' && (k === ' ' || k === 'Enter'))) ev.preventDefault();
    }
    document.addEventListener('keydown', alTecla);

    /* --- Ayudas --- */
    let marcadas = [];
    function limpiarMarcas() {
      marcadas.forEach((i) => celdasEl[i] && celdasEl[i].classList.remove('error'));
      marcadas = [];
    }
    function malas() {
      const out = [];
      puz.sol.forEach((l, i) => { if (l && usuario[i] && usuario[i] !== l) out.push(i); });
      return out;
    }

    function revisar() {
      if (fase === 'ganado' || pausado) return;
      limpiarMarcas();
      const m = malas();
      if (!m.length) {
        notificar(usuario.some(Boolean) ? 'Hasta ahora no hay errores.' : 'Todavía no escribiste nada.');
        return;
      }
      marcadas = m;
      m.forEach((i) => celdasEl[i].classList.add('error'));
      notificar(m.length === 1 ? 'Hay 1 letra mal.' : 'Hay ' + m.length + ' letras mal.');
      despues(limpiarMarcas, 2800);
    }

    function borrarErrores() {
      if (fase === 'ganado' || pausado) return;
      limpiarMarcas();
      const m = malas();
      if (!m.length) { notificar('No encontré errores para borrar.'); return; }
      m.forEach((i) => { usuario[i] = ''; });
      notificar(m.length === 1 ? 'Borré 1 letra incorrecta.' : 'Borré ' + m.length + ' letras incorrectas.');
      cambio();
    }

    function pistaLetra() {
      if (fase === 'ganado' || pausado || sel.i < 0) return;
      if (usuario[sel.i] === puz.sol[sel.i]) { notificar('Esa letra ya está bien. Elegí otra casilla.'); return; }
      arrancar();
      usuario[sel.i] = puz.sol[sel.i];
      pistasUsadas++;
      notificar('Te puse la letra. Con pistas no entra en las mejores marcas.');
      cambio();
    }

    function pistaPalabra() {
      if (fase === 'ganado' || pausado) return;
      const act = slotActivo();
      if (!act) return;
      arrancar();
      act.celdas.forEach((i) => { usuario[i] = puz.sol[i]; });
      pistasUsadas++;
      notificar('Te mostré la palabra. Con pistas no entra en las mejores marcas.');
      cambio();
    }

    function alternarPausa() {
      if (fase !== 'jugando') return;
      pausado = !pausado;
      if (pausado) {
        crono.pausar();
        velo.hidden = false;
        btnPausa.textContent = 'Seguir';
        guardarYa();
      } else {
        crono.iniciar();
        velo.hidden = true;
        btnPausa.textContent = 'Pausa';
      }
    }

    function ganar() {
      fase = 'ganado';
      const ms = Math.round(crono.detener());
      Guardado.borrar(ID);
      limpiarMarcas();
      tablero.classList.add('resuelto');
      let detalle;
      if (MODO === 'diario') {
        const rd = global.Diario.registrar(BASE, ms);
        celebrar({
          titulo: 'Desafío del día resuelto',
          mensaje: 'Crucigrama del día en ' + Cronometro.formatear(ms) + '.',
          detalle: rd.primera ? 'Quedó registrado en tu desafío de hoy. Racha: ' + rd.racha + (rd.racha === 1 ? ' día.' : ' días.') : 'Hoy ya habías registrado un resultado.',
          botones: [{ texto: 'Ver el menú', primario: true, alClick: () => { global.location.hash = '#/'; } }, { texto: 'Cerrar' }]
        });
        return;
      }
      if (MODO === 'practica') {
        celebrar({ titulo: 'Crucigrama completo', mensaje: 'Práctica en ' + Cronometro.formatear(ms) + '. No suma al ranking.', botones: [{ texto: 'Cerrar', primario: true }] });
        return;
      }
      if (pistasUsadas > 0) {
        detalle = 'Usaste ' + pistasUsadas + (pistasUsadas === 1 ? ' pista' : ' pistas') + ': esta vez no entra en las mejores marcas.';
      } else {
        const r = Records.agregar(ID, tam, ms, { modo: 'menor' });
        if (r.esRecord) detalle = 'Nueva mejor marca en el crucigrama ' + TAMANOS[tam].nombre.toLowerCase();
        else if (r.enTop) detalle = 'Quedaste en el puesto ' + r.posicion + ' de tus mejores marcas.';
        else detalle = 'Tu mejor marca en este tamaño es ' + Cronometro.formatear(Records.mejor(ID, tam)) + '.';
      }
      celebrar({
        titulo: 'Crucigrama completo',
        mensaje: 'Crucigrama ' + TAMANOS[tam].nombre.toLowerCase() + ' en ' + Cronometro.formatear(ms) + '.',
        detalle,
        botones: [
          { texto: 'Nuevo juego', primario: true, alClick: () => nueva(tam) },
          { texto: 'Cerrar' }
        ]
      });
    }

    /* --- Arranque --- */
    const guardado = Guardado.cargar(ID);
    const esDeHoy = MODO === 'libre' || (guardado && guardado.fecha === global.Diario.hoy());
    if (validoGuardado(guardado) && esDeHoy) {
      cargar(guardado);
    } else if (MODO !== 'libre') {
      nueva('diario');
    } else {
      const ultimo = Almacen.leer('crucigrama:tamano', 'chico7');
      nueva(TAMANOS[ultimo] && ultimo !== 'diario' ? ultimo : 'chico7');
    }

    return {
      destruir() {
        destruido = true;
        document.removeEventListener('keydown', alTecla);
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
    iniciar(contenedor) { MODO = 'libre'; ID = BASE; instancia = crear(contenedor); },
    iniciarDiario(contenedor, practica) {
      const res = global.Diario.resultadoDeHoy(BASE);
      if (res && !practica) {
        instancia = global.Diario.panelCompletado(contenedor, { base: BASE, texto: 'Tu tiempo: ' + Cronometro.formatear(res.valor) });
        return;
      }
      MODO = practica ? 'practica' : 'diario';
      ID = BASE + (practica ? '-practica' : '-diario');
      instancia = crear(contenedor);
    },
    destruir() {
      if (instancia) { instancia.destruir(); instancia = null; }
    }
  });
})(window);

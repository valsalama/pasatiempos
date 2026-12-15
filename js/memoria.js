/* memoria.js · Memoria
   - Cartas boca abajo: das vuelta dos por vez y buscás las parejas.
   - Cuatro niveles (de 6 a 15 parejas). Las figuras son formas con color, sin letras ni dibujos de moda.
   - Cronómetro (arranca con la primera carta), movimientos, guardado automático y mejores marcas por nivel. */
(function (global) {
  'use strict';

  const ID = 'memoria';
  const { el, notificar, celebrar } = global.Pasatiempos;

  const NIVELES = {
    facil: { nombre: 'Fácil', pares: 6, cols: 4 },
    medio: { nombre: 'Medio', pares: 8, cols: 4 },
    dificil: { nombre: 'Difícil', pares: 10, cols: 5 },
    experto: { nombre: 'Experto', pares: 15, cols: 6 }
  };
  const ORDEN = ['facil', 'medio', 'dificil', 'experto'];

  // Dibujos hechos con IA (Figma), en img/memoria/<categoría>/<id>.webp. Cada partida usa una categoría.
  const CATEGORIAS = {
    animales: ['gato:Gato', 'perro:Perro', 'zorro:Zorro', 'buho:Búho', 'conejo:Conejo', 'oso:Oso', 'panda:Panda', 'pinguino:Pingüino',
      'rana:Rana', 'tortuga:Tortuga', 'elefante:Elefante', 'leon:León', 'koala:Koala', 'erizo:Erizo', 'ballena:Ballena', 'vaquita:Vaquita de San Antonio'],
    comida: ['frutilla:Frutilla', 'sandia:Sandía', 'banana:Banana', 'anana:Ananá', 'cerezas:Cerezas', 'palta:Palta', 'limon:Limón', 'uvas:Uvas',
      'cupcake:Cupcake', 'dona:Dona', 'helado:Helado', 'medialuna:Medialuna', 'torta:Torta', 'galletita:Galletita', 'pera:Pera', 'durazno:Durazno'],
    objetos: ['globo:Globo aerostático', 'paraguas:Paraguas', 'tetera:Tetera', 'barrilete:Barrilete', 'velero:Velero', 'bici:Bicicleta', 'cactus:Cactus', 'girasol:Girasol',
      'casita:Casita hongo', 'cohete:Cohete', 'guitarra:Guitarra', 'camara:Cámara', 'reloj:Despertador', 'arcoiris:Arcoíris', 'faro:Faro', 'avioncito:Avión de papel']
  };
  const figura = (cat, k) => { const [id, n] = CATEGORIAS[cat][k].split(':'); return { id, n }; };

  function mezclar(lista) {
    for (let i = lista.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lista[i], lista[j]] = [lista[j], lista[i]];
    }
    return lista;
  }

  /* Elige `pares` figuras distintas, las duplica y las mezcla */
  function generarMazo(pares, cat) {
    const figuras = mezclar(CATEGORIAS[cat].map((_, k) => k)).slice(0, pares);
    return mezclar(figuras.concat(figuras));
  }

  function mazoValido(s) {
    const nv = NIVELES[s && s.nivel];
    if (!nv || !CATEGORIAS[s.cat] || !Array.isArray(s.mazo) || s.mazo.length !== nv.pares * 2) return false;
    if (typeof s.halladas !== 'string' || s.halladas.length !== s.mazo.length) return false;
    const cuenta = {};
    for (const f of s.mazo) {
      if (!Number.isInteger(f) || f < 0 || f >= CATEGORIAS[s.cat].length) return false;
      cuenta[f] = (cuenta[f] || 0) + 1;
    }
    return Object.keys(cuenta).length === nv.pares && Object.keys(cuenta).every((f) => cuenta[f] === 2);
  }

  function crear(contenedor) {
    let nivel = 'facil';
    let cat = 'animales';
    let mazo = [];
    let halladas = [];   // true si la carta ya tiene pareja
    let abiertas = [];   // índices dados vuelta y todavía sin resolver (0, 1 o 2)
    let mov = 0;
    let fase = 'listo';  // 'listo' | 'jugando' | 'ganado'
    let bloqueado = false;
    let cartas = [];
    let destruido = false;
    const temporizadores = new Set();

    function despues(fn, ms) {
      const id = setTimeout(() => { temporizadores.delete(id); if (!destruido) fn(); }, ms);
      temporizadores.add(id);
    }

    const valMov = el('span', { clase: 'dato__valor', texto: '0' });
    const valReloj = el('span', { clase: 'dato__valor', texto: '00:00' });
    const crono = new Cronometro({ onTick: (ms) => { valReloj.textContent = Cronometro.formatear(ms); } });

    const botonesNivel = {};
    const seg = el('div', { clase: 'seg', attrs: { role: 'group', 'aria-label': 'Nivel' } });
    ORDEN.forEach((id) => {
      const b = el('button', { texto: NIVELES[id].nombre + '\n' + NIVELES[id].pares + ' parejas', attrs: { type: 'button', 'aria-pressed': 'false' } });
      b.addEventListener('click', () => pedirNueva(id));
      botonesNivel[id] = b;
      seg.append(b);
    });
    const btnNuevo = el('button', { clase: 'btn btn--primario', texto: 'Nuevo juego', attrs: { type: 'button' } });
    btnNuevo.addEventListener('click', () => pedirNueva(nivel));

    const tablero = el('div', { clase: 'mem__tablero', attrs: { role: 'group', 'aria-label': 'Cartas' } });

    const raiz = el('div', { clase: 'jg mem' },
      el('div', { clase: 'jg__fila' }, seg, btnNuevo),
      el('div', { clase: 'jg__fila' },
        el('div', { clase: 'datos' },
          el('div', { clase: 'dato' }, el('span', { clase: 'dato__etq', texto: 'Movimientos' }), valMov),
          el('div', { clase: 'dato' }, el('span', { clase: 'dato__etq', texto: 'Tiempo' }), valReloj))),
      tablero
    );
    contenedor.append(raiz);

    function etiquetaCarta(k) {
      const fila = Math.floor(k / NIVELES[nivel].cols) + 1;
      const col = (k % NIVELES[nivel].cols) + 1;
      const visible = halladas[k] || abiertas.includes(k);
      return visible
        ? 'Carta ' + figura(cat, mazo[k]).n + (halladas[k] ? ', con pareja' : '')
        : 'Carta boca abajo, fila ' + fila + ', columna ' + col;
    }

    function pintarCarta(k) {
      const c = cartas[k];
      const visible = halladas[k] || abiertas.includes(k);
      c.classList.toggle('abierta', visible);
      c.classList.toggle('hallada', !!halladas[k]);
      c.setAttribute('aria-label', etiquetaCarta(k));
      c.disabled = !!halladas[k];
    }

    function construir() {
      tablero.replaceChildren();
      tablero.style.setProperty('--cols', String(NIVELES[nivel].cols));
      cartas = [];
      mazo.forEach((f, k) => {
        const cara = el('span', { clase: 'mem__cara' });
        const img = el('img', { attrs: { src: 'img/memoria/' + cat + '/' + figura(cat, f).id + '.webp', alt: '', width: '160', height: '160', draggable: 'false', decoding: 'async' } });
        cara.append(img);
        const c = el('button', { clase: 'mem__carta', attrs: { type: 'button', 'data-k': String(k) } },
          el('span', { clase: 'mem__dorso', attrs: { 'aria-hidden': 'true' } }), cara);
        c.addEventListener('click', () => dar(k));
        cartas.push(c);
        tablero.append(c);
      });
      mazo.forEach((_, k) => pintarCarta(k));
      ORDEN.forEach((id) => botonesNivel[id].setAttribute('aria-pressed', String(id === nivel)));
      valMov.textContent = String(mov);
    }

    /* --- Guardado --- */
    function serializar() {
      if (fase !== 'jugando') return null;
      return { nivel, cat, mazo, halladas: halladas.map((h) => (h ? '1' : '0')).join(''), mov, ms: Math.round(crono.transcurrido) };
    }
    function guardarYa() {
      const s = serializar();
      if (s) Guardado.guardar(ID, s);
    }
    const auto = Guardado.autoguardar(ID, serializar, { cada: 5000 });

    /* --- Partidas --- */
    function nueva(id) {
      nivel = id;
      // otra categoría que la de la partida anterior
      const previa = Almacen.leer('memoria:categoria');
      const opciones = Object.keys(CATEGORIAS).filter((c) => c !== previa);
      cat = opciones[Math.floor(Math.random() * opciones.length)];
      Almacen.escribir('memoria:categoria', cat);
      mazo = generarMazo(NIVELES[id].pares, cat);
      halladas = mazo.map(() => false);
      abiertas = [];
      mov = 0;
      fase = 'listo';
      bloqueado = false;
      Guardado.borrar(ID);
      Almacen.escribir('memoria:nivel', id);
      crono.reiniciar(0);
      construir();
    }

    async function pedirNueva(id) {
      if (fase === 'jugando' && mov > 0 && !await global.Pasatiempos.confirmar('Si empezás un juego nuevo, perdés la partida actual. ¿Seguimos?')) return;
      nueva(id);
    }

    function cargar(s) {
      nivel = s.nivel;
      cat = s.cat;
      mazo = s.mazo.slice();
      halladas = Array.from(s.halladas, (ch) => ch === '1');
      abiertas = [];
      mov = Number(s.mov) || 0;
      fase = 'jugando';
      bloqueado = false;
      construir();
      crono.reiniciar(s.ms);
      crono.iniciar();
    }

    /* --- Jugada --- */
    function dar(k) {
      if (fase === 'ganado' || bloqueado || halladas[k] || abiertas.includes(k)) return;
      if (fase === 'listo') { fase = 'jugando'; crono.iniciar(); }
      abiertas.push(k);
      pintarCarta(k);
      if (abiertas.length < 2) return;

      mov++;
      valMov.textContent = String(mov);
      const [a, b] = abiertas;
      if (mazo[a] === mazo[b]) {
        halladas[a] = halladas[b] = true;
        if (!halladas.every(Boolean)) global.Sonidos && global.Sonidos.efecto('acierto');
        abiertas = [];
        pintarCarta(a);
        pintarCarta(b);
        if (halladas.every(Boolean)) ganar();
        else guardarYa();
      } else {
        global.Sonidos && global.Sonidos.efecto('error');
        bloqueado = true;
        despues(() => {
          abiertas = [];
          bloqueado = false;
          pintarCarta(a);
          pintarCarta(b);
          guardarYa();
        }, 950);
      }
    }

    function ganar() {
      fase = 'ganado';
      const ms = Math.round(crono.detener());
      Guardado.borrar(ID);
      const r = Records.agregar(ID, nivel, ms, { modo: 'menor' });
      let detalle;
      if (r.esRecord) detalle = 'Nueva mejor marca en el nivel ' + NIVELES[nivel].nombre.toLowerCase();
      else if (r.enTop) detalle = 'Quedaste en el puesto ' + r.posicion + ' de tus mejores marcas.';
      else detalle = 'Tu mejor marca en este nivel es ' + Cronometro.formatear(Records.mejor(ID, nivel)) + '.';
      despues(() => celebrar({
        titulo: 'Encontraste todas las parejas',
        mensaje: NIVELES[nivel].nombre + ' en ' + Cronometro.formatear(ms) + ' y ' + mov + ' movimientos.',
        detalle,
        botones: [
          { texto: 'Nuevo juego', primario: true, alClick: () => nueva(nivel) },
          { texto: 'Cerrar' }
        ]
      }), 500);
    }

    /* --- Inicio --- */
    const guardado = Guardado.cargar(ID);
    if (guardado && mazoValido(guardado)) {
      cargar(guardado);
      notificar('Seguís con la partida que dejaste.');
    } else {
      if (guardado) Guardado.borrar(ID);
      const ultimo = Almacen.leer('memoria:nivel', 'facil');
      nueva(NIVELES[ultimo] ? ultimo : 'facil');
    }

    return {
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
})(window);

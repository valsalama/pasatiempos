/* disenos.js · Diseños completos (temas) y modo de efectos
   Expone: Diseno

   Cómo funciona:
   - Cada diseño es un tema aparte: css/temas/<id>.css y, si hace falta, js/temas/<id>.js.
   - Se cargan recién cuando alguien elige ese diseño (no pesan nada si nadie los usa).
   - El diseño activo queda en <html data-diseno="<id>">. Todo el CSS de un tema va dentro de
     html[data-diseno="<id>"], así que no toca a los demás ni a la lógica de los juegos.
   - "clasico" es la aldea, el estilo base del sitio (con día y noche).
   - Cada diseño tiene su propio tono (claro u oscuro) y mientras está puesto no hay botón de día y noche.
   - Algunos diseños no le quedan bien a ciertos juegos (campo evitar). En esos juegos se ve la aldea
     y al volver al menú el diseño vuelve solo.
   - Los diseños de una familia comparten un CSS (css/temas/<familia>.css) y a veces un script.
   - Efectos: "auto" (por defecto), "completos" o "bajos". En auto se usan efectos bajos si el
     sistema pide menos movimiento, si el celu ahorra datos o si es un equipo con poca memoria.
     Queda en <html data-efectos="completos|bajos">.
   - Eventos en document: "diseno:cambio" (detail.id), "diseno:error" (detail.id, detail.mensaje)
     y "efectos:cambio" (detail.bajos).

   Para sumar un diseño terminado: poner listo: true en su fila de DISENOS y subir su CSS a css/temas/ (ver README).

   Este archivo va sin defer, después de storage.js y theme.js, para aplicar el diseño antes de pintar. */
(function (global) {
  'use strict';

  const VERSION = '3'; // subir este número cuando cambie el CSS de un tema, para que no quede viejo en caché
  const CLAVE = 'diseno';
  const CLAVE_EFECTOS = 'efectos';
  const ID_OK = /^[a-z0-9-]{3,30}$/;
  const html = document.documentElement;

  const FAMILIAS = [
    { id: 'rustico', nombre: 'Rústico' },
    { id: 'pixel', nombre: 'Pixel arcade' },
    { id: 'cozy', nombre: 'Café y prensa cozy' },
    { id: 'clay', nombre: 'Claymorphic' },
    { id: 'zen', nombre: 'Minimalista zen' },
    { id: 'neon', nombre: 'Neón cyberpunk' },
    { id: 'galaxia', nombre: 'Galaxia cósmica' },
    { id: 'comic', nombre: 'Cómic y pop art' }
  ];

  /* muestra: tres colores para la vista previa del selector.
     tono: 'claro' u 'oscuro', la base de colores sobre la que se arma el diseño.
     js: nombre del script de js/temas/ que necesita (false si no usa ninguno).
     comun: true si carga primero el CSS de su familia (css/temas/<familia>.css).
     evitar: juegos donde el diseño choca con la lectura del tablero; ahí se ve la aldea. */
  const DISENOS = [
    { id: 'rustico-01', familia: 'rustico', hoja: '1.01', nombre: 'Carpintería y madera tallada', muestra: ['#e9d3ad', '#8a5a33', '#4a2e1a'], listo: true, tono: 'claro', comun: true, evitar: [] },
    { id: 'rustico-02', familia: 'rustico', hoja: '1.02', nombre: 'Fieltro de taberna y latón', muestra: ['#2f5a3c', '#c9a14a', '#5a2a1e'], listo: true, tono: 'claro', comun: true, evitar: [] },
    { id: 'rustico-03', familia: 'rustico', hoja: '1.03', nombre: 'Cuero repujado y pergamino', muestra: ['#efe0bd', '#9a5b2e', '#3d2313'], listo: true, tono: 'claro', comun: true, evitar: [] },
    { id: 'rustico-06', familia: 'rustico', hoja: '1.06', nombre: 'Biblioteca victoriana y terciopelo', muestra: ['#5b1a2a', '#c9a45c', '#1f2b24'], listo: true, tono: 'claro', comun: true, evitar: ['buscaminas', 'lights-out'] },

    { id: 'pixel-01', familia: 'pixel', hoja: '2.01', nombre: 'Cabina arcade clásica', muestra: ['#101018', '#ffd23f', '#e8402e'], listo: true, tono: 'oscuro', comun: true, js: 'pixel', evitar: [] },
    { id: 'pixel-03', familia: 'pixel', hoja: '2.03', nombre: 'Neón vaporwave arcade', muestra: ['#2a0b4a', '#ff4fd8', '#33e1ff'], listo: true, tono: 'oscuro', comun: true, js: 'pixel', evitar: [] },
    { id: 'pixel-10', familia: 'pixel', hoja: '2.10', nombre: 'Cyberpunk pixel de los 90', muestra: ['#0d0f1e', '#00f0c8', '#ff3a6e'], listo: true, tono: 'oscuro', comun: true, js: 'pixel', evitar: [] },

    { id: 'cozy-01-06', familia: 'cozy', hoja: '3.01 + 3.06', nombre: 'Café mañanero y pastelería', muestra: ['#f6ead6', '#c98b5a', '#6b3f2a'], listo: true, tono: 'claro', comun: true, evitar: ['mahjong'] },
    { id: 'cozy-02-09', familia: 'cozy', hoja: '3.02 + 3.09', nombre: 'Herbario y domingo en el jardín', muestra: ['#eef0dc', '#8aa66a', '#4f6b3a'], listo: true, tono: 'claro', comun: true, evitar: ['buscaminas', 'lights-out'] },
    { id: 'cozy-04-10', familia: 'cozy', hoja: '3.04 + 3.10', nombre: 'Librería y diario de viaje', muestra: ['#f1e4c8', '#a0623b', '#2f3e4f'], listo: true, tono: 'claro', comun: true, evitar: ['parking-jam', 'sort-liquid', 'flow'] },

    { id: 'clay-05', familia: 'clay', hoja: '4.05', nombre: 'Bloques de madera pintada', muestra: ['#f3dfb8', '#e8453c', '#2f7fd8'], listo: true, tono: 'claro', evitar: [] },

    { id: 'zen-03', familia: 'zen', hoja: '5.03', nombre: 'Tinta sumi-e y acuarela', muestra: ['#f7f3ea', '#2b2b2b', '#b8463a'], listo: true, tono: 'claro', comun: true, evitar: ['sort-liquid', 'simon'] },
    { id: 'zen-08', familia: 'zen', hoja: '5.08', nombre: 'Silencio botánico', muestra: ['#eef1ea', '#7d9a7a', '#3c4a3b'], listo: true, tono: 'claro', comun: true, evitar: [] },

    { id: 'neon-03', familia: 'neon', hoja: '6.03', nombre: 'Vaporwave cyber-grid', muestra: ['#1a0730', '#ff3fd0', '#3ff4ff'], listo: true, tono: 'oscuro', comun: true, evitar: [] },
    { id: 'neon-07', familia: 'neon', hoja: '6.07', nombre: 'Neón underground', muestra: ['#0b0b10', '#ff2d55', '#39ff88'], listo: true, tono: 'oscuro', comun: true, evitar: [] },
    { id: 'neon-02-10', familia: 'neon', hoja: '6.02 + 6.10', nombre: 'Neo-Tokyo y megalópolis nocturna', muestra: ['#090d1f', '#ff4f9a', '#4fd8ff'], listo: true, tono: 'oscuro', comun: true, evitar: [] },

    { id: 'galaxia-02', familia: 'galaxia', hoja: '8.02', nombre: 'Nebulosa profunda', muestra: ['#0a0820', '#8b5cf6', '#f472b6'], listo: true, tono: 'oscuro', comun: true, evitar: [] },
    { id: 'galaxia-03', familia: 'galaxia', hoja: '8.03', nombre: 'Retro sci-fi pulp', muestra: ['#14213d', '#fca311', '#e63946'], listo: true, tono: 'claro', comun: true, evitar: [] },
    { id: 'galaxia-04', familia: 'galaxia', hoja: '8.04', nombre: 'Observatorio astronómico', muestra: ['#0f1a2e', '#c8a85a', '#e9e4d4'], listo: true, tono: 'oscuro', comun: true, evitar: [] },

    { id: 'comic-04', familia: 'comic', hoja: '10.04', nombre: 'Animación retro de los años 30', muestra: ['#efe6cf', '#1a1a1a', '#c23a2b'], listo: true, tono: 'claro', comun: true, evitar: [] },
    { id: 'comic-05', familia: 'comic', hoja: '10.05', nombre: 'Novela gráfica noir', muestra: ['#111111', '#e9e9e9', '#d1252b'], listo: true, tono: 'claro', comun: true, evitar: [] },
    { id: 'comic-09', familia: 'comic', hoja: '10.09', nombre: 'Publicidad vintage pop', muestra: ['#f4e6c4', '#e0452f', '#2a6f8f'], listo: true, tono: 'claro', comun: true, evitar: [] }
  ].map((d) => Object.assign({ listo: false, js: false, tono: 'claro', comun: false, evitar: [] }, d));

  const porId = (id) => DISENOS.find((d) => d.id === id) || null;
  const disponible = (id) => { const d = porId(id); return !!(d && d.listo); };

  function emitir(nombre, detail) {
    document.dispatchEvent(new CustomEvent(nombre, { detail }));
  }

  /* ---------- Carga de archivos (una sola vez por tema) ---------- */
  const cargas = new Map();

  function cargarArchivo(tipo, url, bloquear) {
    const clave = tipo + ':' + url;
    if (cargas.has(clave)) return cargas.get(clave);
    const promesa = new Promise((resolver, rechazar) => {
      const nodo = document.createElement(tipo === 'css' ? 'link' : 'script');
      if (tipo === 'css') {
        nodo.rel = 'stylesheet';
        nodo.href = url;
        // Al entrar con un tema ya elegido, el navegador espera este CSS antes de pintar (evita el parpadeo)
        if (bloquear) nodo.setAttribute('blocking', 'render');
      } else {
        nodo.src = url;
        nodo.async = true;
      }
      nodo.dataset.tema = '1';
      const reloj = setTimeout(() => fallo(new Error('tiempo agotado')), 10000);
      function fallo(err) {
        clearTimeout(reloj);
        nodo.remove();
        cargas.delete(clave);
        rechazar(err);
      }
      nodo.addEventListener('load', () => { clearTimeout(reloj); resolver(); }, { once: true });
      nodo.addEventListener('error', () => fallo(new Error('no se pudo cargar ' + url)), { once: true });
      document.head.append(nodo);
    });
    cargas.set(clave, promesa);
    return promesa;
  }

  function cargarTema(d, bloquear) {
    const pasos = [];
    if (d.comun) pasos.push(cargarArchivo('css', 'css/temas/' + d.familia + '.css?v=' + VERSION, bloquear));
    pasos.push(cargarArchivo('css', 'css/temas/' + d.id + '.css?v=' + VERSION, bloquear));
    if (d.js) pasos.push(cargarArchivo('js', 'js/temas/' + d.js + '.js?v=' + VERSION, false));
    return Promise.all(pasos);
  }

  /* Los scripts de temas se registran en window.TemasJS[nombre] = { activar(id, op), desactivar() } */
  function scriptDe(id) {
    const d = porId(id);
    const t = d && d.js && global.TemasJS && global.TemasJS[d.js];
    return t && typeof t === 'object' ? t : null;
  }

  /* El diseño pone su propio tono; al volver a la aldea vuelve el día o la noche que había */
  function ponerTono(id) {
    const d = porId(id);
    if (d) html.dataset.tema = d.tono;
    else if (global.Tema && global.Tema.restaurar) global.Tema.restaurar();
  }

  /* ---------- Diseño activo ---------- */
  let actual = 'clasico';
  let pedido = 0; // para ignorar cargas viejas si alguien cambia rápido de diseño
  let juegoAbierto = null; // juego en pantalla (null en el menú)
  let enPausa = false;     // true si el juego abierto está en "evitar" del diseño

  /* Pone en la página lo que corresponde: el diseño elegido o, si el juego abierto lo evita, la aldea */
  function pintar() {
    const d = porId(actual);
    enPausa = !!(d && juegoAbierto && d.evitar.indexOf(juegoAbierto) >= 0);
    const visible = d && !enPausa ? actual : 'clasico';
    if (visible === 'clasico') delete html.dataset.diseno;
    else html.dataset.diseno = visible;
    ponerTono(visible);
    if (enPausa) html.dataset.disenoPausa = actual;
    else delete html.dataset.disenoPausa;
  }

  function poner(id) {
    const anterior = actual;
    if (anterior !== id) {
      const viejo = scriptDe(anterior);
      if (viejo && viejo.desactivar) { try { viejo.desactivar(); } catch (e) { console.error(e); } }
    }
    actual = id;
    pintar();
    const nuevo = scriptDe(id);
    if (nuevo && nuevo.activar) { try { nuevo.activar(id, { bajos: efectosBajos() }); } catch (e) { console.error(e); } }
    // El color de la barra del navegador sigue al fondo del diseño
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      const color = global.getComputedStyle(html).getPropertyValue('--hoja').trim();
      if (color) meta.setAttribute('content', color);
    }
    emitir('diseno:cambio', { id });
  }

  /* Elige un diseño. Devuelve una promesa que dice si se pudo.
     opciones.guardar (por defecto true): lo deja guardado en este navegador.
     opciones.origen: 'nube' cuando viene de la cuenta (así no se vuelve a mandar). */
  function establecer(id, opciones) {
    const op = Object.assign({ guardar: true, origen: 'persona' }, opciones || {});
    if (id !== 'clasico' && !disponible(id)) return Promise.resolve(false);
    const mio = ++pedido;
    if (op.guardar) Almacen.escribir(CLAVE, id);

    if (id === 'clasico') {
      poner(id);
      if (op.origen === 'persona') emitir('diseno:elegido', { id });
      return Promise.resolve(true);
    }
    html.dataset.disenoCargando = id;
    return cargarTema(porId(id), false).then(() => {
      if (mio !== pedido) return false;
      delete html.dataset.disenoCargando;
      poner(id);
      if (op.origen === 'persona') emitir('diseno:elegido', { id });
      return true;
    }, (err) => {
      if (mio !== pedido) return false;
      delete html.dataset.disenoCargando;
      console.error('[Diseño]', err && err.message);
      if (op.guardar) Almacen.escribir(CLAVE, actual); // queda el que estaba
      emitir('diseno:error', { id, mensaje: 'No se pudo cargar el diseño. Revisá la conexión y probá de nuevo.' });
      return false;
    });
  }

  /* ---------- Efectos (modo liviano) ---------- */
  const MODOS_EFECTOS = ['auto', 'completos', 'bajos'];
  const consultaMovimiento = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function modoEfectos() {
    const m = Almacen.leer(CLAVE_EFECTOS, 'auto');
    return MODOS_EFECTOS.indexOf(m) >= 0 ? m : 'auto';
  }

  /* Motivo por el que el modo automático elige efectos bajos ('' si no hay ninguno) */
  function motivoAuto() {
    if (consultaMovimiento && consultaMovimiento.matches) return 'tu sistema pide menos movimiento';
    const red = global.navigator.connection;
    if (red && red.saveData) return 'el ahorro de datos está activado';
    if (red && /(^|-)2g$/.test(red.effectiveType || '')) return 'la conexión es lenta';
    const memoria = global.navigator.deviceMemory;
    if (typeof memoria === 'number' && memoria <= 2) return 'el equipo tiene poca memoria';
    const nucleos = global.navigator.hardwareConcurrency;
    if (typeof nucleos === 'number' && nucleos <= 2) return 'el equipo es poco potente';
    return '';
  }

  function efectosBajos() {
    const m = modoEfectos();
    if (m === 'bajos') return true;
    if (m === 'completos') return false;
    return motivoAuto() !== '';
  }

  function aplicarEfectos() {
    const bajos = efectosBajos();
    html.dataset.efectos = bajos ? 'bajos' : 'completos';
    emitir('efectos:cambio', { bajos });
  }

  if (consultaMovimiento) {
    const alCambiar = () => { if (modoEfectos() === 'auto') aplicarEfectos(); };
    if (consultaMovimiento.addEventListener) consultaMovimiento.addEventListener('change', alCambiar);
    else if (consultaMovimiento.addListener) consultaMovimiento.addListener(alCambiar);
  }

  /* ---------- Arranque ---------- */
  aplicarEfectos();
  (function inicial() {
    const guardado = Almacen.leer(CLAVE, 'clasico');
    if (guardado !== 'clasico' && disponible(guardado)) {
      actual = guardado;
      pintar();
      cargarTema(porId(guardado), true).then(() => poner(guardado), () => {
        // Si el tema no carga (sin conexión, archivo borrado), se vuelve al clásico sin romper nada
        Almacen.escribir(CLAVE, 'clasico');
        poner('clasico');
      });
    }
  })();

  global.Diseno = {
    familias() { return FAMILIAS.slice(); },
    lista() { return DISENOS.map((d) => Object.assign({}, d)); },
    actual() { return actual; },
    /* Lo llama app.js al abrir un juego (id) o al volver al menú (null) */
    alAbrir(idJuego) {
      juegoAbierto = typeof idJuego === 'string' ? idJuego : null;
      const antes = enPausa;
      pintar();
      if (antes !== enPausa) emitir('diseno:pausa', { pausa: enPausa, id: actual });
    },
    enPausa() { return enPausa; },
    valido(id) { return typeof id === 'string' && ID_OK.test(id) && (id === 'clasico' || disponible(id)); },
    establecer,
    efectos: {
      modo: modoEfectos,
      bajos: efectosBajos,
      motivo: motivoAuto,
      establecer(m) {
        if (MODOS_EFECTOS.indexOf(m) < 0) return;
        Almacen.escribir(CLAVE_EFECTOS, m);
        aplicarEfectos();
      }
    }
  };
})(window);

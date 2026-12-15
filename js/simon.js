/* simon.js · Simon dice
   La máquina ilumina una secuencia de colores y la repetís en el mismo orden.
   Cada ronda suma un color más. El puntaje es la cantidad de rondas completas.
   El nivel es la cantidad de colores (4, 6 u 8: las marcas se guardan por nivel);
   la velocidad se elige aparte y queda guardada en el navegador. */
(function (global) {
  'use strict';

  const ID = 'simon';
  const NIVELES = {
    c4: { nombre: '4 colores', n: 4 },
    c6: { nombre: '6 colores', n: 6 },
    c8: { nombre: '8 colores', n: 8 }
  };
  const ORDEN = ['c4', 'c6', 'c8'];
  const VELOCIDADES = {
    lento: { nombre: 'Lento', luz: 750, pausa: 300 },
    normal: { nombre: 'Normal', luz: 520, pausa: 220 },
    rapido: { nombre: 'Rápido', luz: 340, pausa: 150 }
  };
  const CLAVE_VEL = ID + ':velocidad';
  const PADS = ['Verde', 'Rojo', 'Amarillo', 'Azul', 'Violeta', 'Celeste', 'Naranja', 'Rosa'];
  const TECLAS = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 7 };

  function crear(contenedor) {
    const { el } = global.Pasatiempos;
    let secuencia = [];
    let pos = 0;
    let turnoPersona = false;
    let ocupado = false;
    let cantidad = 4;
    let velocidad = String(Almacen.leer(CLAVE_VEL, 'normal'));
    if (!VELOCIDADES[velocidad]) velocidad = 'normal';

    const pads = PADS.map((n, i) => {
      const b = el('button', { clase: 'sm__pad sm__pad--' + (i + 1), attrs: { type: 'button', 'aria-label': n + ', tecla ' + (i + 1) } });
      b.addEventListener('click', () => tocar(i));
      return b;
    });
    const tablero = el('div', { clase: 'sm__tablero', attrs: { role: 'group', 'aria-label': 'Colores' } }, ...pads);
    function ponerCantidad(n) {
      cantidad = n;
      tablero.dataset.n = n;
      pads.forEach((p, i) => { p.hidden = i >= n; });
    }

    // Velocidad: aparte del nivel
    const segVel = el('div', { clase: 'seg sm__vel', attrs: { role: 'group', 'aria-label': 'Velocidad' } });
    const botonesVel = Object.keys(VELOCIDADES).map((id) => {
      const b = el('button', { texto: VELOCIDADES[id].nombre, attrs: { type: 'button', 'aria-pressed': String(id === velocidad) } });
      b.addEventListener('click', () => {
        if (ocupado || turnoPersona) return; // no se cambia a mitad de una secuencia
        velocidad = id;
        Almacen.escribir(CLAVE_VEL, id);
        botonesVel.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      });
      segVel.append(b);
      return b;
    });
    const btnEmpezar = el('button', { clase: 'btn btn--primario sm__empezar', texto: 'Empezar', attrs: { type: 'button' } });
    const estado = el('p', { clase: 'sm__estado', attrs: { role: 'status', 'aria-live': 'polite' } });

    const base = global.BaseJuego.montar({
      id: ID,
      contenedor,
      clase: 'sm',
      niveles: NIVELES,
      orden: ORDEN,
      metrica: 'puntaje',
      conTiempo: false,
      etiquetaNivel: 'Colores',
      textoNuevo: 'Reiniciar',
      datos: [{ id: 'rondas', etq: 'Rondas' }],
      formato: (v) => v + (v === 1 ? ' ronda' : ' rondas'),
      cuerpo: [el('div', { clase: 'jg__fila sm__fila-vel' }, segVel), tablero, el('div', { clase: 'sm__pie' }, btnEmpezar, estado)],
      hayAvance: () => false,
      nueva(nivel) {
        ponerCantidad((NIVELES[nivel] || NIVELES.c4).n);
        secuencia = []; pos = 0; turnoPersona = false; ocupado = false;
        base.dato('rondas', 0);
        btnEmpezar.hidden = false;
        estado.textContent = '';
        marcar(null);
        habilitar(false);
      },
      cargar() {},
      serializar() { return null; },
      validar() { return false; }
    });

    function habilitar(si) { pads.forEach((p) => { p.disabled = !si; }); }
    function marcar(i) { pads.forEach((p, k) => p.classList.toggle('sm__pad--on', k === i)); }

    function agregarColor() {
      secuencia.push(Math.floor(Math.random() * cantidad));
    }

    function mostrar() {
      const cfg = VELOCIDADES[velocidad];
      ocupado = true; turnoPersona = false; pos = 0;
      habilitar(false);
      estado.textContent = 'Mirá la secuencia...';
      let t = 500;
      secuencia.forEach((c) => {
        base.despues(() => marcar(c), t);
        base.despues(() => marcar(null), t + cfg.luz);
        t += cfg.luz + cfg.pausa;
      });
      base.despues(() => {
        ocupado = false; turnoPersona = true;
        habilitar(true);
        estado.textContent = 'Ahora vos: repetí los ' + secuencia.length + (secuencia.length === 1 ? ' color.' : ' colores.');
      }, t);
    }

    function empezar() {
      if (ocupado || turnoPersona || base.fase() === 'ganado') return;
      base.empezar();
      btnEmpezar.hidden = true;
      agregarColor();
      mostrar();
    }

    function tocar(i) {
      if (!turnoPersona || base.fase() === 'ganado') return;
      marcar(i);
      base.despues(() => marcar(null), 180);
      if (i !== secuencia[pos]) { fallar(); return; }
      pos++;
      if (pos === secuencia.length) {
        turnoPersona = false;
        habilitar(false);
        base.dato('rondas', secuencia.length);
        estado.textContent = 'Bien. Ronda ' + secuencia.length + ' completa.';
        base.despues(() => { agregarColor(); mostrar(); }, 900);
      }
    }

    function fallar() {
      turnoPersona = false;
      habilitar(false);
      const rondas = secuencia.length - 1;
      estado.textContent = 'Te equivocaste.';
      if (rondas > 0) {
        base.ganar({ titulo: 'Se cortó la secuencia', mensaje: 'Completaste ' + rondas + (rondas === 1 ? ' ronda.' : ' rondas.'), valor: rondas });
      } else {
        base.terminar({ titulo: 'Se cortó la secuencia', mensaje: 'No llegaste a completar ninguna ronda. Probá de nuevo.' });
      }
    }

    btnEmpezar.addEventListener('click', empezar);
    const teclas = (ev) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (TECLAS[ev.key] !== undefined && TECLAS[ev.key] < cantidad && turnoPersona) { ev.preventDefault(); tocar(TECLAS[ev.key]); }
    };
    document.addEventListener('keydown', teclas);

    base.arrancar();
    return {
      pruebas: { tocar, empezar, secuencia: () => secuencia.slice(), puedeJugar: () => turnoPersona },
      destruir() { document.removeEventListener('keydown', teclas); base.destruir(); }
    };
  }

  let instancia = null;
  global.Pasatiempos.registrar({
    id: ID,
    iniciar(contenedor) { instancia = crear(contenedor); },
    destruir() { if (instancia) { instancia.destruir(); instancia = null; } }
  });
  global.Simon = { pruebas: () => (instancia ? instancia.pruebas : null) };
})(window);

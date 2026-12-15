/* tutorial.js · Mini partidas guiadas ("Cómo se juega")
   Cada juego registra un tutorial con Tutorial.registrar(id, fabrica).
   `fabrica()` devuelve una descripción nueva cada vez que se abre o se reinicia:

     {
       grupos: [ { id, cols, clase?, rotulo?, plana?, celdas: [ { id?, t?, c?, hijos?, inerte? } ] } ],
       pasos:  [ { texto, pista?, bien?, clic: [id | [id, id]], tras?(e, i, idTocado) } ],
       fin:    'texto final'
     }

   - `clic` es la lista ordenada de toques que completan el paso. Un elemento puede ser un
     arreglo de ids si sirve cualquiera de ellos. Las celdas que hay que tocar se resaltan.
   - `tras` se ejecuta después de cada toque correcto y recibe `e`, con estas funciones:
       e.t(id, texto)      cambia el texto de la celda
       e.c(id, clases)     reemplaza las clases
       e.mas(id, clases)   agrega clases       e.menos(id, clases)  saca clases
       e.hijos(id, lista)  cambia las piezas internas
       e.ver(grupo, bool)  muestra u oculta un grupo (con `oculto: true` en el grupo arranca oculto)
       e.cel(id)           devuelve la celda
   - El resto del dibujo (ancho, colores, resaltado) lo resuelve css/tutorial.css. */
(function (global) {
  'use strict';

  const fabricas = new Map();

  function el(etiqueta, { clase, texto, attrs } = {}, ...hijos) {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto != null) nodo.textContent = texto;
    if (attrs) Object.keys(attrs).forEach((k) => nodo.setAttribute(k, attrs[k]));
    hijos.forEach((h) => { if (h) nodo.append(h); });
    return nodo;
  }

  function registrar(id, fabrica) { fabricas.set(id, fabrica); }
  function hay(id) { return fabricas.has(id); }
  function lista() { return Array.from(fabricas.keys()); }

  /* ---------- Escena: grupos de celdas que se redibujan después de cada toque ---------- */
  function crearEscena(def) {
    const celdas = new Map();
    const ocultos = new Set();
    def.grupos.forEach((g) => { if (g.oculto) ocultos.add(g.id); });
    def.grupos.forEach((g) => g.celdas.forEach((c, i) => {
      if (c.id == null) c.id = g.id + '#' + i;
      celdas.set(c.id, c);
    }));
    const apiCelda = (id) => {
      const c = celdas.get(id);
      if (!c) throw new Error('Tutorial: no existe la celda ' + id);
      return c;
    };
    const e = {
      cel: apiCelda,
      t(id, t) { apiCelda(id).t = t; },
      c(id, c) { apiCelda(id).c = c; },
      mas(id, c) {
        const x = apiCelda(id);
        const set = new Set((x.c || '').split(/\s+/).filter(Boolean));
        c.split(/\s+/).filter(Boolean).forEach((k) => set.add(k));
        x.c = Array.from(set).join(' ');
      },
      menos(id, c) {
        const x = apiCelda(id);
        const quitar = new Set(c.split(/\s+/).filter(Boolean));
        x.c = (x.c || '').split(/\s+/).filter((k) => k && !quitar.has(k)).join(' ');
      },
      hijos(id, h) { apiCelda(id).hijos = h; },
      ver(g, visible) { if (visible) ocultos.delete(g); else ocultos.add(g); }
    };
    return { e, celdas, ocultos };
  }

  function dibujarCelda(c, objetivos, alTocar) {
    const clases = 'tc' + (c.c ? ' ' + c.c : '') + (objetivos.has(c.id) ? ' tut-objetivo' : '');
    const interna = (c.hijos || []).map((h) => el('span', { clase: h.c || '', texto: h.t || '' }));
    if (c.inerte) {
      const s = el('span', { clase: clases + ' tc--inerte', texto: c.t || '' }, ...interna);
      if (c.aria) s.setAttribute('aria-label', c.aria);
      return s;
    }
    const b = el('button', { clase: clases, texto: c.t || '', attrs: { type: 'button', 'data-id': c.id } }, ...interna);
    if (c.aria) b.setAttribute('aria-label', c.aria);
    b.addEventListener('click', () => alTocar(c.id));
    return b;
  }

  /* ---------- Diálogo ---------- */
  function abrir(idJuego, nombreJuego, devolverFoco) {
    const fabrica = fabricas.get(idJuego);
    if (!fabrica) return null;

    let escena, def, paso, toque, fallos, bien, aviso, verPista;

    // Voz de cada diseño: título, rótulos, presentación, muletillas entre pasos, festejos y cierre.
    // Así el "Cómo se juega" de cada juego se lee distinto en cada diseño.
    const VOCES = {
      clasico: { titulo: 'Cómo se juega', paso: (a, b) => 'Paso ' + a + ' de ' + b, fin: 'Terminaste', listo: 'Listo, a jugar', salir: 'Salir',
        intro: (n) => 'Bienvenida a la aldea. Te cuento de a poco cómo se juega ' + n + '. ',
        abre: ['', 'Ahora: ', 'Seguimos. ', 'Último detalle: '], bien: ['Muy bien. ', 'Eso es. ', 'Perfecto. '],
        cierre: (n) => ' Ya sabés jugar ' + n + '. Cuando quieras, empezá una partida.' },
      'rustico-01': { titulo: 'Manual del taller', paso: (a, b) => 'Pieza ' + a + ' de ' + b, fin: 'Obra terminada', listo: 'Al banco de trabajo', salir: 'Dejar la herramienta',
        intro: (n) => 'En el taller, ' + n + ' se trabaja con paciencia, como la madera. ', abre: ['', 'Lijá este detalle: ', 'Ahora, con el formón: ', 'Ajustá la última pieza: '],
        bien: ['Quedó a escuadra. ', 'Buen corte. ', 'Encastre perfecto. '], cierre: (n) => ' Con esto ya podés tallar tu propia partida de ' + n + '.' },
      'rustico-02': { titulo: 'Reglas de la taberna', paso: (a, b) => 'Ronda ' + a + ' de ' + b, fin: 'Ronda ganada', listo: 'A la mesa', salir: 'Volver a la barra',
        intro: (n) => 'Arrimá una silla, que el tabernero te explica ' + n + '. ', abre: ['', 'Otra ronda: ', 'Mirá bien la mesa: ', 'La última, prometido: '],
        bien: ['Salud por eso. ', 'Jugada de la casa. ', 'Eso se festeja. '], cierre: (n) => ' La mesa de ' + n + ' es tuya. Que corra la próxima ronda.' },
      'rustico-03': { titulo: 'Pergamino de instrucciones', paso: (a, b) => 'Folio ' + a + ' de ' + b, fin: 'Pergamino sellado', listo: 'Abrir el juego', salir: 'Enrollar',
        intro: (n) => 'Este pergamino guarda el arte de ' + n + '. Leelo con calma. ', abre: ['', 'Dice el siguiente folio: ', 'Más abajo, en tinta vieja: ', 'Y al pie del pergamino: '],
        bien: ['Bien leído. ', 'Así está escrito. ', 'Correcto, viajera. '], cierre: (n) => ' El secreto de ' + n + ' ya es tuyo.' },
      'rustico-06': { titulo: 'Tratado de la biblioteca', paso: (a, b) => 'Capítulo ' + a + ' de ' + b, fin: 'Fin del tratado', listo: 'Pasar al salón', salir: 'Cerrar el libro',
        intro: (n) => 'Tome asiento junto a la chimenea: este tratado explica ' + n + '. ', abre: ['', 'Prosigamos. ', 'Nótese lo siguiente: ', 'Para concluir: '],
        bien: ['Impecable. ', 'Muy distinguido. ', 'Brillante deducción. '], cierre: (n) => ' Queda usted instruida en el noble arte de ' + n + '.' },
      'pixel-01': { titulo: 'Instrucciones', paso: (a, b) => 'NIVEL ' + a + '/' + b, fin: 'STAGE CLEAR', listo: 'PRESS START', salir: 'EXIT',
        intro: (n) => 'INSERT COIN. Bienvenida a ' + n + '. ', abre: ['', 'NEXT: ', 'BONUS: ', 'FINAL STAGE: '],
        bien: ['+100 PTS. ', 'COMBO. ', 'HIGH SCORE. '], cierre: (n) => ' Ya estás lista para ' + n + '. Player 1, tu turno.' },
      'pixel-10': { titulo: 'Manual de la red', paso: (a, b) => 'ESTACIÓN ' + a + '/' + b, fin: 'ACCESO CONCEDIDO', listo: 'SUBIR AL TREN', salir: 'DESCONECTAR',
        intro: (n) => 'Último tren de la noche. El sistema carga ' + n + '. ', abre: ['', 'Próxima estación: ', 'Señal recibida: ', 'Terminal: '],
        bien: ['Hackeo limpio. ', 'Paquete entregado. ', 'Puerta abierta. '], cierre: (n) => ' ' + n + ' desbloqueado en tu terminal.' },
      'cozy-01-06': { titulo: 'Receta del juego', paso: (a, b) => 'Paso ' + a + ' de ' + b, fin: 'Recién salido del horno', listo: 'Servir', salir: 'Guardar para después',
        intro: (n) => 'Con un café caliente, preparamos ' + n + ' juntas. ', abre: ['', 'Sumá este ingrediente: ', 'Ahora, a fuego lento: ', 'Para decorar: '],
        bien: ['Qué rico. ', 'Punto justo. ', 'Esponjoso. '], cierre: (n) => ' Tu ' + n + ' está listo para disfrutar con una medialuna.' },
      'cozy-02-09': { titulo: 'Cuaderno del jardín', paso: (a, b) => 'Hoja ' + a + ' de ' + b, fin: 'Floreció', listo: 'Al jardín', salir: 'Cerrar el cuaderno',
        intro: (n) => 'Un domingo tranquilo para aprender ' + n + ' entre flores. ', abre: ['', 'Regá esto: ', 'Con cuidado, como una semilla: ', 'Y para que florezca: '],
        bien: ['Brotó. ', 'Qué lindo. ', 'Va creciendo. '], cierre: (n) => ' Tu ' + n + ' ya tiene raíces. Que florezca.' },
      'cozy-04-10': { titulo: 'Diario de viaje', paso: (a, b) => 'Parada ' + a + ' de ' + b, fin: 'Destino alcanzado', listo: 'Seguir viaje', salir: 'Marcar la página',
        intro: (n) => 'Querido diario: hoy aprendí ' + n + '. ', abre: ['', 'En la siguiente parada: ', 'Anoté también esto: ', 'Antes de llegar: '],
        bien: ['Buena ruta. ', 'Otro sello en el pasaporte. ', 'Bien encaminada. '], cierre: (n) => ' Una página más del viaje: ' + n + ' aprendido.' },
      'clay-05': { titulo: 'Cómo se arma', paso: (a, b) => 'Bloque ' + a + ' de ' + b, fin: 'Torre terminada', listo: 'A construir', salir: 'Guardar los bloques',
        intro: (n) => '¡A jugar con bloques! Así se arma ' + n + '. ', abre: ['', 'Apilá este: ', 'Otro bloquecito: ', 'El de arriba de todo: '],
        bien: ['Encaja. ', 'Bien apilado. ', 'Qué torre. '], cierre: (n) => ' Ya sabés armar ' + n + ' bloque por bloque.' },
      'zen-03': { titulo: 'El camino', paso: (a, b) => a + ' · ' + b, fin: 'En calma', listo: 'Comenzar', salir: 'Respirar',
        intro: (n) => 'Respirá hondo. ' + n + ' se aprende sin apuro. ', abre: ['', 'Un trazo más: ', 'Con la mente quieta: ', 'Por último: '],
        bien: ['Así. ', 'Fluye. ', 'Sereno. '], cierre: (n) => ' El camino de ' + n + ' está abierto.' },
      'neon-03': { titulo: 'Manual retro', paso: (a, b) => 'TRACK ' + a + '/' + b, fin: 'PLAYBACK COMPLETO', listo: 'PLAY', salir: 'EJECT',
        intro: (n) => 'Sintonizá la frecuencia: suena ' + n + '. ', abre: ['', 'Rebobiná y mirá: ', 'Subí el volumen: ', 'Último track: '],
        bien: ['Aesthetic. ', 'Qué vibra. ', 'Totalmente radical. '], cierre: (n) => ' ' + n + ' en loop, cuando quieras.' },
      'neon-02-10': { titulo: 'Briefing nocturno', paso: (a, b) => 'CALLE ' + a + '/' + b, fin: 'MISIÓN CUMPLIDA', listo: 'SALIR A LA CALLE', salir: 'VOLVER AL REFUGIO',
        intro: (n) => 'Llueve en la ciudad y los carteles encienden ' + n + '. ', abre: ['', 'Doblá en la esquina: ', 'Bajo el cartel rojo: ', 'Al final del callejón: '],
        bien: ['Limpio. ', 'Nadie te vio. ', 'Así se mueve la noche. '], cierre: (n) => ' La ciudad es tuya: ' + n + ' te espera.' },
      'galaxia-02': { titulo: 'Bitácora estelar', paso: (a, b) => 'Órbita ' + a + ' de ' + b, fin: 'Misión cumplida', listo: 'Despegar', salir: 'Volver a la nave',
        intro: (n) => 'Bitácora, día estelar: exploramos ' + n + '. ', abre: ['', 'Coordenadas nuevas: ', 'En la nebulosa: ', 'Aproximación final: '],
        bien: ['Contacto. ', 'Señal estable. ', 'Órbita perfecta. '], cierre: (n) => ' Sistema ' + n + ' cartografiado.' },
      'galaxia-03': { titulo: 'Manual del cohete', paso: (a, b) => 'Etapa ' + a + ' de ' + b, fin: '¡Aterrizaje!', listo: '¡Ignición!', salir: 'Abortar misión',
        intro: (n) => '¡Atención, cadete! Hoy se entrena ' + n + '. ', abre: ['', 'Cuenta regresiva: ', 'Activá los propulsores: ', 'Última etapa: '],
        bien: ['¡Bravo, cadete! ', '¡Propulsión total! ', '¡Rumbo correcto! '], cierre: (n) => ' ¡Ya pilotás ' + n + ' como una heroína del espacio!' },
      'galaxia-04': { titulo: 'Cuaderno del observatorio', paso: (a, b) => 'Observación ' + a + ' de ' + b, fin: 'Registro completo', listo: 'Abrir la cúpula', salir: 'Cerrar el telescopio',
        intro: (n) => 'Ajustemos el telescopio para estudiar ' + n + '. ', abre: ['', 'Se observa: ', 'Anotá en el cuaderno: ', 'Última medición: '],
        bien: ['Medición precisa. ', 'Bien calibrado. ', 'Hallazgo confirmado. '], cierre: (n) => ' ' + n + ' queda registrado en tus cartas celestes.' },
      'comic-04': { titulo: 'Función de dibujos', paso: (a, b) => 'Cuadro ' + a + ' de ' + b, fin: '¡Eso es todo, amigos!', listo: '¡Que empiece la función!', salir: 'Salir del cine',
        intro: (n) => '¡Se apagan las luces y empieza el corto de ' + n + '! ', abre: ['', 'Siguiente cuadro: ', '¡Atención al saltito!: ', 'Gran final: '],
        bien: ['¡Boing! ', '¡Ja, ja! ', '¡Qué gracia! '], cierre: (n) => ' Ya sos la estrella de ' + n + '.' },
      'comic-05': { titulo: 'Expediente', paso: (a, b) => 'Pista ' + a + ' de ' + b, fin: 'Caso cerrado', listo: 'Tomar el caso', salir: 'Archivar',
        intro: (n) => 'Era una noche lluviosa cuando el caso de ' + n + ' cayó en mi escritorio. ', abre: ['', 'Siguiente pista: ', 'Algo no cerraba: ', 'La verdad era esta: '],
        bien: ['Buena deducción. ', 'Nada se te escapa. ', 'Elemental. '], cierre: (n) => ' El caso ' + n + ' está resuelto. Por ahora.' },
      'comic-09': { titulo: '¡Instrucciones de uso!', paso: (a, b) => 'Paso ' + a + ' de ' + b, fin: '¡Satisfacción garantizada!', listo: '¡Probalo ya!', salir: 'Más tarde',
        intro: (n) => '¡Nuevo y mejorado! Descubrí ' + n + ' en simples pasos. ', abre: ['', '¡Y eso no es todo!: ', '¡Atención!: ', '¡Lo mejor al final!: '],
        bien: ['¡Increíble! ', '¡Así de fácil! ', '¡Como en la tele! '], cierre: (n) => ' ¡' + n + ', la diversión de toda la familia!' }
    };
    // Tras dos puntos, el texto del paso sigue en minúscula
    const unir = (a, t) => (a.endsWith(': ') && t ? a + t.charAt(0).toLowerCase() + t.slice(1) : a + t);
    const voz = () => VOCES[document.documentElement.getAttribute('data-diseno') || 'clasico'] || VOCES.clasico;
    const dlg = el('dialog', { clase: 'tut', attrs: { 'aria-labelledby': 'tut-titulo' } });
    const titulo = el('h2', { texto: 'Cómo se juega: ' + nombreJuego, attrs: { id: 'tut-titulo' } });
    const cerrar = el('button', { clase: 'btn-icono', attrs: { type: 'button', 'aria-label': 'Cerrar' } });
    cerrar.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    const cab = el('div', { clase: 'dlg__cab' }, titulo, cerrar);

    const lblPaso = el('p', { clase: 'tut-paso' });
    const txtPaso = el('p', { clase: 'tut-texto' });
    const txtBien = el('p', { clase: 'tut-bien' });
    const txtAviso = el('p', { clase: 'tut-aviso' });
    const guia = el('div', { clase: 'tut-guia', attrs: { 'aria-live': 'polite' } }, lblPaso, txtPaso, txtBien, txtAviso);
    const lienzo = el('div', { clase: 'tut-escena' });
    const barra = el('div', { clase: 'tut-barra' });
    const btnPista = el('button', { clase: 'btn btn--chico', texto: 'Pista', attrs: { type: 'button' } });
    const btnReiniciar = el('button', { clase: 'btn btn--chico', texto: 'Reiniciar', attrs: { type: 'button' } });
    const btnListo = el('button', { clase: 'btn btn--chico btn--primario', texto: 'Listo, a jugar', attrs: { type: 'button' } });
    barra.append(btnPista, btnReiniciar, btnListo);
    const cuerpo = el('div', { clase: 'dlg__cuerpo tut-cuerpo' }, guia, lienzo);
    dlg.append(el('div', { clase: 'dlg__caja' }, cab, cuerpo, el('div', { clase: 'dlg__pie tut-pie' }, barra)));

    function objetivosActuales() {
      if (!def || paso >= def.pasos.length) return new Set();
      const t = def.pasos[paso].clic[toque];
      return new Set(Array.isArray(t) ? t : [t]);
    }

    function dibujar(idFoco) {
      const objetivos = objetivosActuales();
      lienzo.replaceChildren();
      def.grupos.forEach((g) => {
        if (escena.ocultos.has(g.id)) return;
        const caja = el('div', { clase: 'tut-grupo' + (g.clase ? ' ' + g.clase : '') + (g.plana ? ' tut-grupo--plana' : '') });
        if (g.rotulo) caja.append(el('p', { clase: 'tut-rotulo', texto: g.rotulo }));
        const rej = el('div', { clase: 'tut-rej', attrs: g.etiqueta ? { role: 'group', 'aria-label': g.etiqueta } : {} });
        rej.style.setProperty('--n', String(g.cols));
        g.celdas.forEach((c) => rej.append(dibujarCelda(c, objetivos, alTocar)));
        caja.append(rej);
        lienzo.append(caja);
      });
      if (idFoco) {
        const b = lienzo.querySelector('[data-id="' + (global.CSS && CSS.escape ? CSS.escape(idFoco) : idFoco) + '"]');
        if (b) {
          b.focus({ preventScroll: true });
          if (typeof b.scrollIntoView === 'function') b.scrollIntoView({ block: 'nearest' });
        }
      }
    }

    function textos() {
      const total = def.pasos.length;
      const terminado = paso >= total;
      const v = voz();
      titulo.textContent = v.titulo + ': ' + nombreJuego;
      lblPaso.textContent = terminado ? v.fin : v.paso(paso + 1, total);
      const base = terminado ? '' : def.pasos[paso].texto;
      txtPaso.textContent = terminado ? def.fin + v.cierre(nombreJuego)
        : (paso === 0 ? v.intro(nombreJuego) + base : unir(v.abre[paso % v.abre.length], base));
      txtBien.textContent = bien ? v.bien[paso % v.bien.length] + bien : '';
      txtBien.hidden = !bien;
      const pista = !terminado && verPista ? (def.pasos[paso].pista || 'Tocá lo que tiene el contorno grueso.') : '';
      txtAviso.textContent = aviso || pista;
      txtAviso.hidden = !(aviso || pista);
      btnPista.hidden = terminado;
      btnListo.textContent = terminado ? v.listo : v.salir;
      btnListo.classList.toggle('btn--primario', terminado);
    }

    function empezar() {
      def = fabrica();
      escena = crearEscena(def);
      paso = 0; toque = 0; fallos = 0; bien = ''; aviso = ''; verPista = false;
      textos();
      dibujar();
    }

    function alTocar(id) {
      if (paso >= def.pasos.length) return;
      const actual = def.pasos[paso];
      const objetivos = objetivosActuales();
      if (!objetivos.has(id)) {
        fallos += 1;
        aviso = fallos >= 2 ? '' : 'Probá con la pieza que tiene el contorno grueso.';
        if (fallos >= 2) verPista = true;
        textos();
        return;
      }
      fallos = 0; aviso = ''; verPista = false;
      if (typeof actual.tras === 'function') actual.tras(escena.e, toque, id);
      toque += 1;
      if (toque >= actual.clic.length) {
        bien = actual.bien || '';
        paso += 1; toque = 0;
      }
      textos();
      const siguiente = objetivosActuales();
      dibujar(siguiente.size ? Array.from(siguiente)[0] : null);
    }

    function cerrarTodo() {
      if (typeof dlg.close === 'function' && dlg.open) dlg.close();
      else alCerrar();
    }
    function alCerrar() {
      dlg.remove();
      if (devolverFoco && typeof devolverFoco.focus === 'function') devolverFoco.focus();
    }

    cerrar.addEventListener('click', cerrarTodo);
    btnListo.addEventListener('click', cerrarTodo);
    btnReiniciar.addEventListener('click', () => { empezar(); });
    btnPista.addEventListener('click', () => { verPista = true; aviso = ''; textos(); });
    dlg.addEventListener('close', alCerrar);
    dlg.addEventListener('click', (ev) => { if (ev.target === dlg) cerrarTodo(); });

    document.body.append(dlg);
    empezar();
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    return { dlg, estado: () => ({ paso, total: def.pasos.length }) };
  }

  global.Tutorial = { registrar, hay, lista, abrir };
})(window);

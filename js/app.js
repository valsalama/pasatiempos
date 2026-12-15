/* app.js · Menú principal, navegación y base para los juegos
   Expone: Pasatiempos

   Cómo se suma un juego (cada juego va en su propio archivo, cargado en index.html
   DESPUÉS de app.js):

     Pasatiempos.registrar({
       id: 'sudoku',                       // tiene que coincidir con el id del catálogo de abajo
       iniciar(contenedor) { ... },        // dibuja el juego dentro de `contenedor`
       iniciarDiario(contenedor) { ... },  // opcional: el desafío del día (ruta #/sudoku/diario)
       destruir() { ... }                  // opcional: limpia timers y listeners al salir
     });

   Ayudas para los juegos:
     Pasatiempos.el(...)         crea elementos del DOM
     Pasatiempos.notificar(txt)  aviso emergente corto
     Pasatiempos.celebrar({ titulo, mensaje, detalle, botones, confeti })
     Pasatiempos.volverAlMenu() */
(function (global) {
  'use strict';

  /* ---------- Íconos de las tarjetas ---------- */
  const SVG = (cuerpo) =>
    '<svg class="icono-svg" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" ' +
    'aria-hidden="true">' + cuerpo + '</svg>';

  const ICONOS = {
    'sudoku': SVG(
      '<rect x="6" y="6" width="36" height="36"/>' +
      '<path d="M18 6v36M30 6v36M6 18h36M6 30h36"/>' +
      '<circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/>' +
      '<circle cx="24" cy="24" r="1.7" fill="currentColor" stroke="none"/>' +
      '<circle cx="36" cy="36" r="1.7" fill="currentColor" stroke="none"/>'),
    'crucigrama': SVG(
      '<rect x="6" y="6" width="36" height="36"/>' +
      '<path d="M24 6v36M6 24h36"/><path d="M11 15h8M16 11l4 4-4 4"/>'),
    'sopa-de-letras': SVG(
      '<rect x="6" y="6" width="36" height="36"/>' +
      '<rect x="9" y="19" width="30" height="10" transform="rotate(-38 24 24)"/>' +
      '<circle cx="13" cy="13" r="1.7" fill="currentColor" stroke="none"/>' +
      '<circle cx="35" cy="35" r="1.7" fill="currentColor" stroke="none"/>'),
    'buscaminas': SVG(
      '<circle cx="24" cy="24" r="9" fill="currentColor" stroke="none"/>' +
      '<path d="M24 7v8M24 33v8M7 24h8M33 24h8M12 12l5.5 5.5M30.5 30.5L36 36M36 12l-5.5 5.5M17.5 30.5L12 36"/>'),
    '2048': SVG(
      '<rect x="6" y="6" width="36" height="36"/>' +
      '<text x="24" y="29.5" text-anchor="middle" font-size="12.5" fill="currentColor" ' +
      'stroke="none" font-weight="700" font-family="Fraunces, Georgia, serif">2048</text>'),
    'nonogramas': SVG(
      '<rect x="6" y="6" width="36" height="36"/>' +
      '<path d="M18 6v36M30 6v36M6 18h36M6 30h36"/>' +
      '<rect class="pt" x="9" y="9" width="6" height="6" fill="currentColor" stroke="none"/>' +
      '<rect class="pt" x="21" y="21" width="6" height="6" fill="currentColor" stroke="none"/>' +
      '<rect class="pt" x="33" y="9" width="6" height="6" fill="currentColor" stroke="none"/>' +
      '<rect class="pt" x="9" y="33" width="6" height="6" fill="currentColor" stroke="none"/>'),
    'laberinto': SVG('<path d="M6 42V6h36v36H18V18h12v12"/>'),
    'ahorcado': SVG(
      '<path d="M9 42h30M17 42V7h17v8"/><circle cx="34" cy="20" r="5"/>' +
      '<path d="M34 25v10M34 29l-5 4M34 29l5 4"/>'),
    'memoria': SVG(
      '<rect x="5" y="9" width="17" height="30"/><rect x="26" y="9" width="17" height="30"/>' +
      '<path d="M13.5 20l5 5-5 5-5-5z" fill="currentColor"/><path d="M34.5 20l5 5-5 5-5-5z"/>'),
    'puzzle-deslizante': SVG(
      '<rect x="6" y="6" width="36" height="36"/>' +
      '<rect class="pt" x="9" y="9" width="10" height="10" fill="currentColor" stroke="none"/>' +
      '<rect class="pt" x="21" y="9" width="10" height="10" fill="currentColor" stroke="none"/>' +
      '<rect class="pt" x="33" y="9" width="6" height="10" fill="currentColor" stroke="none"/>' +
      '<rect class="pt" x="9" y="21" width="10" height="10" fill="currentColor" stroke="none"/>' +
      '<rect class="pt" x="33" y="21" width="6" height="10" fill="currentColor" stroke="none"/>' +
      '<rect class="pt" x="9" y="33" width="10" height="6" fill="currentColor" stroke="none"/>' +
      '<rect class="pt" x="21" y="33" width="10" height="6" fill="currentColor" stroke="none"/>'),
    'torres-de-hanoi': SVG(
      '<path d="M6 42h36M24 8v34"/>' +
      '<rect class="pt" x="12" y="34" width="24" height="5" fill="currentColor" stroke="none"/>' +
      '<rect class="pt" x="16" y="26" width="16" height="5" fill="currentColor" stroke="none"/>' +
      '<rect class="pt" x="20" y="18" width="8" height="5" fill="currentColor" stroke="none"/>'),
    'mastermind': SVG(
      '<circle cx="14" cy="14" r="6"/><circle cx="34" cy="14" r="6" fill="currentColor" stroke="none"/>' +
      '<circle cx="14" cy="34" r="6" fill="currentColor" stroke="none"/><circle cx="34" cy="34" r="6"/>'),
    'lights-out': SVG(
      '<rect x="6" y="6" width="36" height="36"/>' +
      '<path d="M18 6v36M30 6v36M6 18h36M6 30h36"/>' +
      '<rect class="pt" x="20" y="20" width="8" height="8" fill="currentColor" stroke="none"/>' +
      '<rect class="pt" x="20" y="8" width="8" height="8" fill="currentColor" stroke="none"/>' +
      '<rect class="pt" x="8" y="20" width="8" height="8" fill="currentColor" stroke="none"/>' +
      '<rect class="pt" x="32" y="20" width="8" height="8" fill="currentColor" stroke="none"/>' +
      '<rect class="pt" x="20" y="32" width="8" height="8" fill="currentColor" stroke="none"/>'),
    'tateti': SVG(
      '<path d="M18 6v36M30 6v36M6 18h36M6 30h36"/>' +
      '<path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/><circle cx="24" cy="24" r="4.5"/>' +
      '<path d="M32.5 32.5l7 7M39.5 32.5l-7 7"/>'),
    'wordle': SVG(
      '<rect x="5" y="9" width="10" height="10"/><rect x="19" y="9" width="10" height="10" fill="currentColor"/><rect x="33" y="9" width="10" height="10"/>' +
      '<rect x="5" y="23" width="10" height="10" fill="currentColor"/><rect x="19" y="23" width="10" height="10"/><rect x="33" y="23" width="10" height="10" fill="currentColor"/>' +
      '<rect x="5" y="37" width="10" height="6"/><rect x="19" y="37" width="10" height="6"/>'),
    'anagramas': SVG(
      '<rect x="5" y="7" width="12" height="12"/><rect x="31" y="7" width="12" height="12"/>' +
      '<path d="M17 13h14"/><path d="M27 9l4 4-4 4"/>' +
      '<rect x="5" y="29" width="12" height="12"/><rect x="31" y="29" width="12" height="12"/>' +
      '<path d="M31 35H17"/><path d="M21 31l-4 4 4 4"/>'),
    'spelling-bee': SVG(
      '<path d="M24 5l8 4.6v9.2L24 23.4l-8-4.6V9.6z"/>' +
      '<path d="M13 24l8 4.6v9.2L13 42.4l-8-4.6v-9.2z"/>' +
      '<path d="M35 24l8 4.6v9.2L35 42.4l-8-4.6v-9.2z"/>'),
    'conexiones': SVG(
      '<rect x="5" y="7" width="38" height="8" fill="currentColor"/>' +
      '<rect x="5" y="20" width="38" height="8"/>' +
      '<rect x="5" y="33" width="9" height="8"/><rect x="16" y="33" width="9" height="8"/><rect x="27" y="33" width="9" height="8"/>' ),
    'solitario': SVG(
      '<rect x="6" y="9" width="17" height="25" rx="2"/><rect x="25" y="14" width="17" height="25" rx="2"/>' +
      '<path d="M33.5 21.5c-3 3-4 4.3-4 5.8a2 2 0 0 0 3.6 1.1c0 1-.3 1.7-1 2.4h3c-.7-.7-1-1.4-1-2.4a2 2 0 0 0 3.6-1.1c0-1.5-1-2.8-4-5.8z" fill="currentColor" stroke="none"/>'),
    'mahjong': SVG(
      '<rect x="7" y="13" width="20" height="28"/><rect x="15" y="7" width="20" height="28"/>' +
      '<path d="M25 15l5 6-5 6-5-6z" fill="currentColor" stroke="none"/>'),
    'criptograma': SVG(
      '<rect x="5" y="8" width="11" height="14" fill="currentColor"/><rect x="18.5" y="8" width="11" height="14"/><rect x="32" y="8" width="11" height="14"/>' +
      '<path d="M5 31h11M18.5 31h11M32 31h11M5 40h11M18.5 40h11M32 40h11"/>'),
    'cuatro-en-linea': SVG(
      '<rect x="5" y="9" width="38" height="32"/>' +
      '<rect x="10" y="14" width="8" height="8" fill="currentColor"/><rect x="20" y="14" width="8" height="8"/><rect x="30" y="14" width="8" height="8"/>' +
      '<rect x="10" y="28" width="8" height="8"/><rect x="20" y="28" width="8" height="8" fill="currentColor"/><rect x="30" y="28" width="8" height="8" fill="currentColor"/>'),
    'reversi': SVG(
      '<rect x="5" y="5" width="38" height="38"/><path d="M24 5v38M5 24h38"/>' +
      '<rect x="11" y="11" width="9" height="9" fill="currentColor"/><rect x="28" y="28" width="9" height="9" fill="currentColor"/>'),
    'simon': SVG(
      '<rect x="6" y="6" width="17" height="17" fill="currentColor"/><rect x="25" y="6" width="17" height="17"/>' +
      '<rect x="6" y="25" width="17" height="17"/><rect x="25" y="25" width="17" height="17"/>'),
    'piramide': SVG(
      '<rect x="18" y="5" width="12" height="9" fill="currentColor"/>' +
      '<rect x="12" y="15" width="12" height="9"/><rect x="25" y="15" width="12" height="9"/>' +
      '<rect x="6" y="25" width="12" height="9"/><rect x="19" y="25" width="12" height="9"/><rect x="32" y="25" width="12" height="9"/>' +
      '<path d="M6 40h36"/>'),
    'escalera': SVG(
      '<rect x="5" y="6" width="11" height="9"/><rect x="18" y="6" width="11" height="9"/><rect x="31" y="6" width="11" height="9"/>' +
      '<rect x="5" y="19" width="11" height="9"/><rect x="18" y="19" width="11" height="9" fill="currentColor"/><rect x="31" y="19" width="11" height="9"/>' +
      '<rect x="5" y="32" width="11" height="9"/><rect x="18" y="32" width="11" height="9"/><rect x="31" y="32" width="11" height="9" fill="currentColor"/>'),
    'sort-liquid': SVG(
      '<path d="M7 8v32h10V8"/><path d="M19 8v32h10V8"/><path d="M31 8v32h10V8"/>' +
      '<rect x="9" y="30" width="6" height="8" fill="currentColor" stroke="none"/><rect x="9" y="22" width="6" height="8" fill="currentColor" stroke="none"/>' +
      '<rect x="21" y="30" width="6" height="8" fill="currentColor" stroke="none"/><rect x="33" y="30" width="6" height="8" fill="currentColor" stroke="none"/><rect x="33" y="22" width="6" height="8" fill="currentColor" stroke="none"/>'),
    'sokoban': SVG(
      '<rect x="5" y="5" width="38" height="38"/>' +
      '<rect x="12" y="12" width="12" height="12" fill="currentColor"/>' +
      '<rect x="29" y="29" width="9" height="9"/><rect x="31.5" y="31.5" width="4" height="4" fill="currentColor" stroke="none"/>'),
    'parking-jam': SVG(
      '<rect x="5" y="5" width="38" height="38"/>' +
      '<rect x="9" y="19" width="16" height="9" fill="currentColor"/><rect x="29" y="9" width="8" height="17"/><rect x="11" y="31" width="22" height="8"/>' +
      '<path d="M43 23.5h-0"/>'),
    'loop-line': SVG(
      '<path d="M12 12h16v8h8v16H20v-8h-8z" stroke-linejoin="miter" stroke-width="4"/>' +
      '<rect x="10" y="10" width="4" height="4" fill="currentColor" stroke="none"/><rect x="34" y="34" width="4" height="4" fill="currentColor" stroke="none"/>'),
    'tangram': SVG(
      '<path d="M6 6h36L24 24z" fill="currentColor"/><path d="M6 6l18 18L6 42z"/><path d="M42 6v18L33 33z"/><path d="M24 24l9 9-9 9z"/><path d="M33 33l9-9v18H24z"/>'),
    'flow': SVG(
      '<rect x="6" y="6" width="36" height="36"/>' +
      '<path d="M15 15v10h10v10h8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="15" cy="15" r="4.5" fill="currentColor" stroke="none"/><circle cx="33" cy="35" r="4.5" fill="currentColor" stroke="none"/>')
  };

  /* ---------- Catálogo ----------
     metrica: 'tiempo' (gana el menor), 'puntaje' (gana el mayor) o 'cantidad' (gana la menor)
     hue: matiz de color de la tarjeta (0 a 360)
     categoria: para los filtros del menú ('logica', 'palabras' o 'mesa')
     unidad: solo si metrica es 'cantidad' (gana la menor): [singular, plural]
     etapa: en qué etapa del plan se construye */
  const JUEGOS = [
    { id: 'sudoku', categoria: 'logica', nombre: 'Sudoku', hue: 330, etapa: 2, metrica: 'tiempo',
      desc: 'Completá la grilla de 9×9 sin repetir números. Cuatro dificultades.',
      variantes: { facil: 'Fácil', medio: 'Medio', dificil: 'Difícil', experto: 'Experto' } },
    { id: 'crucigrama', categoria: 'palabras', nombre: 'Crucigrama', hue: 270, etapa: 6, metrica: 'tiempo',
      desc: 'Grilla llena: cada letra cruza una palabra horizontal y una vertical.',
      variantes: { chico7: 'Chico 7×7', mediano9: 'Mediano 9×9', grande11: 'Grande 11×11' } },
    { id: 'sopa-de-letras', categoria: 'palabras', nombre: 'Sopa de letras', hue: 170, etapa: 4, metrica: 'tiempo',
      desc: 'Encontrá todas las palabras escondidas. Elegí el tema y el tamaño.',
      variantes: { chica: 'Chica 10×10', mediana: 'Mediana 14×14', grande: 'Grande 18×18',
        'chica-dificil': 'Chica 10×10 · difícil', 'mediana-dificil': 'Mediana 14×14 · difícil', 'grande-dificil': 'Grande 18×18 · difícil' } },
    { id: 'buscaminas', categoria: 'logica', nombre: 'Buscaminas', hue: 5, etapa: 3, metrica: 'tiempo',
      desc: 'Despejá el tablero sin pisar ninguna mina.',
      variantes: { facil: 'Fácil', medio: 'Medio', dificil: 'Difícil' } },
    { id: '2048', categoria: 'logica', nombre: '2048', hue: 35, etapa: 3, metrica: 'puntaje',
      desc: 'Deslizá las fichas y fusioná números hasta llegar a 2048.',
      variantes: { general: 'Puntaje' } },
    { id: 'nonogramas', categoria: 'logica', nombre: 'Nonogramas', hue: 295, etapa: 5, metrica: 'tiempo',
      desc: 'Pintá las casillas siguiendo los números y descubrí el dibujo.',
      variantes: { 5: 'Chico 5×5', 10: 'Mediano 10×10', 15: 'Grande 15×15' } },
    { id: 'laberinto', categoria: 'logica', nombre: 'Laberinto', hue: 150, etapa: 5, metrica: 'tiempo',
      desc: 'Encontrá la salida de laberintos generados al azar.',
      variantes: { chico: 'Chico 12×12', mediano: 'Mediano 20×20', grande: 'Grande 30×30' } },
    { id: 'ahorcado', categoria: 'palabras', nombre: 'Ahorcado', hue: 210, etapa: 4, metrica: 'puntaje',
      desc: 'Adiviná la palabra antes de que se complete el muñeco.',
      variantes: { general: 'Puntaje' } },
    { id: 'memoria', categoria: 'mesa', nombre: 'Memoria', hue: 190, etapa: 8, metrica: 'tiempo',
      desc: 'Encontrá todas las parejas dando vuelta las cartas de a dos.',
      variantes: { facil: 'Fácil · 6 parejas', medio: 'Medio · 8 parejas', dificil: 'Difícil · 10 parejas', experto: 'Experto · 15 parejas' } },
    { id: 'puzzle-deslizante', categoria: 'logica', nombre: 'Puzzle deslizante', hue: 45, etapa: 8, metrica: 'tiempo',
      desc: 'Deslizá las fichas hasta ordenarlas del 1 en adelante.',
      variantes: { 3: 'Chico 3×3', 4: 'Mediano 4×4', 5: 'Grande 5×5' } },
    { id: 'torres-de-hanoi', categoria: 'logica', nombre: 'Torres de Hanoi', hue: 20, etapa: 8, metrica: 'tiempo',
      desc: 'Pasá todos los discos a otra torre sin poner uno grande sobre uno chico.',
      variantes: { 3: '3 discos', 4: '4 discos', 5: '5 discos', 6: '6 discos', 7: '7 discos', 8: '8 discos' } },
    { id: 'mastermind', categoria: 'logica', nombre: 'Mastermind', hue: 250, etapa: 8, metrica: 'cantidad', unidad: ['intento', 'intentos'],
      desc: 'Descubrí el código secreto de colores con la menor cantidad de intentos.',
      variantes: { facil: 'Fácil', medio: 'Medio', dificil: 'Difícil' } },
    { id: 'lights-out', categoria: 'logica', nombre: 'Lights Out', hue: 55, etapa: 8, metrica: 'tiempo',
      desc: 'Apagá todas las luces. Cada toque cambia también a las vecinas.',
      variantes: { 4: 'Chico 4×4', 5: 'Mediano 5×5', 7: 'Grande 7×7' } },
    { id: 'tateti', categoria: 'mesa', nombre: 'Ta-te-ti', hue: 310, etapa: 8, metrica: 'puntaje',
      desc: 'Jugá contra la compu. Sumá partidas seguidas sin perder.',
      variantes: { facil: 'Fácil', medio: 'Medio', imbatible: 'Imbatible' } },
    { id: 'wordle', categoria: 'palabras', nombre: 'Wordle', hue: 125, etapa: 9, metrica: 'cantidad', unidad: ['intento', 'intentos'],
      desc: 'Adiviná la palabra de 5 letras en 6 intentos.',
      variantes: { general: 'General' } },
    { id: 'anagramas', categoria: 'palabras', nombre: 'Anagramas', hue: 330, etapa: 9, metrica: 'puntaje',
      desc: 'Ordená las letras mezcladas para formar la palabra. Rondas de 10.',
      variantes: { facil: 'Fácil · 4 y 5 letras', medio: 'Medio · 6 y 7 letras', dificil: 'Difícil · 8 y 9 letras' } },
    { id: 'spelling-bee', categoria: 'palabras', nombre: 'Spelling Bee', hue: 48, etapa: 9, metrica: 'puntaje',
      desc: 'Armá todas las palabras que puedas con siete letras. Una es obligatoria.',
      variantes: { general: 'General' } },
    { id: 'conexiones', categoria: 'palabras', nombre: 'Conexiones', hue: 290, etapa: 9, metrica: 'cantidad', unidad: ['intento', 'intentos'],
      desc: 'Agrupá 16 palabras en 4 grupos con algo en común.',
      variantes: { general: 'General' } },
    { id: 'solitario', categoria: 'mesa', nombre: 'Solitario Klondike', hue: 140, etapa: 10, metrica: 'tiempo',
      desc: 'El solitario clásico de cartas. Subí todo el mazo a las pilas.',
      variantes: { 1: 'Robar de a 1', 3: 'Robar de a 3' } },
    { id: 'flow', categoria: 'logica', nombre: 'Flow', hue: 235, etapa: 10, metrica: 'tiempo',
      desc: 'Unilos puntos de colores con tuberías y llená todo el tablero.',
      variantes: { 5: 'Chico 5×5', 6: 'Mediano 6×6', 7: 'Grande 7×7', 8: 'Muy grande 8×8', 9: 'Enorme 9×9' } },
    { id: 'mahjong', categoria: 'mesa', nombre: 'Mahjong solitario', hue: 100, etapa: 11, metrica: 'tiempo',
      desc: 'Sacá de a pares las fichas iguales que estén libres hasta despejar el tablero.',
      variantes: { facil: 'Fácil', medio: 'Medio', dificil: 'Difícil' } },
    { id: 'criptograma', categoria: 'palabras', nombre: 'Criptograma', hue: 200, etapa: 11, metrica: 'tiempo',
      desc: 'Descubrí el refrán escondido detrás de un código de letras.',
      variantes: { facil: 'Fácil', medio: 'Medio', dificil: 'Difícil' } },
    { id: 'cuatro-en-linea', categoria: 'mesa', nombre: 'Cuatro en línea', hue: 5, etapa: 12, metrica: 'cantidad', unidad: ['jugada', 'jugadas'],
      desc: 'Alineá cuatro fichas antes que la máquina.',
      variantes: { facil: 'Fácil', medio: 'Medio', dificil: 'Difícil' } },
    { id: 'reversi', categoria: 'mesa', nombre: 'Reversi', hue: 160, etapa: 12, metrica: 'puntaje',
      desc: 'Encerrá las fichas rivales para darlas vuelta y quedate con más fichas.',
      variantes: { facil: 'Fácil', medio: 'Medio', dificil: 'Difícil' } },
    { id: 'simon', categoria: 'mesa', nombre: 'Simon dice', hue: 25, etapa: 12, metrica: 'puntaje',
      desc: 'Repetí la secuencia de colores cada vez más larga.',
      variantes: { lento: 'Lento', normal: 'Normal', rapido: 'Rápido' } },
    { id: 'piramide', categoria: 'logica', nombre: 'Pirámide matemática', hue: 75, etapa: 12, metrica: 'tiempo',
      desc: 'Cada casilla es la suma de las dos de abajo. Completá la pirámide.',
      variantes: { facil: 'Fácil', medio: 'Medio', dificil: 'Difícil', experto: 'Experto', maestro: 'Maestro' } },
    { id: 'escalera', categoria: 'palabras', nombre: 'Escalera de palabras', hue: 255, etapa: 12, metrica: 'cantidad', unidad: ['paso', 'pasos'],
      desc: 'Llegá de una palabra a otra cambiando una letra por vez.',
      variantes: { facil: 'Fácil', medio: 'Medio', dificil: 'Difícil' } },
    { id: 'sort-liquid', categoria: 'logica', nombre: 'Sort Liquid', hue: 190, etapa: 12, metrica: 'cantidad', unidad: ['movimiento', 'movimientos'],
      desc: 'Volcá los líquidos entre tubos hasta que cada uno tenga un solo color.',
      variantes: { facil: 'Fácil', medio: 'Medio', dificil: 'Difícil' } },
    { id: 'sokoban', categoria: 'logica', nombre: 'Sokoban', hue: 40, etapa: 12, metrica: 'cantidad', unidad: ['paso', 'pasos'],
      desc: 'Empujá las cajas hasta dejarlas sobre las marcas.',
      variantes: { facil: 'Fácil', medio: 'Medio', dificil: 'Difícil' } },
    { id: 'parking-jam', categoria: 'logica', nombre: 'Parking Jam', hue: 345, etapa: 12, metrica: 'cantidad', unidad: ['movimiento', 'movimientos'],
      desc: 'Tocá los autos para que salgan del estacionamiento lleno.',
      variantes: { chico: 'Chico', mediano: 'Mediano', grande: 'Grande', gigante: 'Gigante' } },
    { id: 'loop-line', categoria: 'logica', nombre: 'Loop Line', hue: 120, etapa: 12, metrica: 'tiempo',
      desc: 'Dibujá una sola línea cerrada que respete los números.',
      variantes: { facil: 'Fácil', medio: 'Medio', dificil: 'Difícil' } },
    { id: 'tangram', categoria: 'logica', nombre: 'Tangram', hue: 275, etapa: 12, metrica: 'tiempo',
      desc: 'Armá la silueta con las siete piezas.',
      variantes: { facil: 'Fácil', medio: 'Medio', dificil: 'Difícil' } }
  ];
  JUEGOS.forEach((j) => { j.icono = ICONOS[j.id]; });

  /* ---------- Utilidades ---------- */
  const $ = (selector, raiz = document) => raiz.querySelector(selector);

  // `html` solo se usa con contenido propio (íconos), nunca con datos de la persona
  function el(etiqueta, { clase, texto, html, attrs } = {}, ...hijos) {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto !== undefined) nodo.textContent = texto;
    if (html !== undefined) nodo.innerHTML = html;
    if (attrs) Object.keys(attrs).forEach((k) => nodo.setAttribute(k, attrs[k]));
    hijos.forEach((h) => { if (h) nodo.append(h); });
    return nodo;
  }

  const FLECHA_VOLVER =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
    'stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';

  function formatearValor(juego, valor) {
    if (juego.metrica === 'tiempo') return Cronometro.formatear(valor);
    if (juego.metrica === 'cantidad' && juego.unidad) return valor + ' ' + (Number(valor) === 1 ? juego.unidad[0] : juego.unidad[1]);
    return Number(valor).toLocaleString('es-AR');
  }

  function fechaCorta(ts) {
    return new Date(ts).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
  }

  function etiquetaVariante(juego, clave) {
    if (juego.variantes && juego.variantes[clave]) return juego.variantes[clave];
    return clave.charAt(0).toUpperCase() + clave.slice(1);
  }

  function abrirDialogo(dlg) {
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute('open', '');
    }
  }

  function cerrarDialogo(dlg) {
    if (typeof dlg.close === 'function') dlg.close();
    else dlg.removeAttribute('open');
  }

  /* ---------- Aviso emergente ---------- */
  let temporizadorToast = null;
  function notificar(texto, ms = 2600) {
    const toast = $('#toast');
    toast.textContent = texto;
    toast.classList.add('visible');
    clearTimeout(temporizadorToast);
    temporizadorToast = setTimeout(() => toast.classList.remove('visible'), ms);
  }

  /* ---------- Celebración (ganaste, fin de partida, etc.) ---------- */
  /* Animación de "ganaste": cada diseño la pinta a su manera con su CSS
     (.ganaste, .ganaste__ilus, .ganaste__palabra, .ganaste__letra, .ganaste__p, .ganaste__x1..x3).
     El texto se puede cambiar por diseño con la variable --ganaste-texto. */
  function crearGanaste(capa) {
    const estilos = global.getComputedStyle(document.documentElement);
    let texto = estilos.getPropertyValue('--ganaste-texto').trim().replace(/^["']|["']$/g, '');
    if (!texto || texto.length > 16) texto = '¡Ganaste!';
    const propios = estilos.getPropertyValue('--confeti').trim();
    let colores = propios ? propios.split(/\s*,\s*/).filter((c) => /^#[0-9a-f]{3,8}$/i.test(c)) : [];
    if (!colores.length) colores = ['#c0673f', '#6f8f4e', '#d9a441', '#56657a', '#e8d9b8'];

    const palabra = el('p', { clase: 'ganaste__palabra' });
    Array.from(texto).forEach((letra, i) => {
      const s = el('span', { clase: 'ganaste__letra', texto: letra === ' ' ? '\u00A0' : letra });
      s.style.setProperty('--i', i);
      palabra.append(s);
    });
    const parts = el('div', { clase: 'ganaste__parts' });
    for (let k = 0; k < 24; k++) {
      const p = el('span', { clase: 'ganaste__p' });
      const ang = (k / 24) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 90 + Math.random() * 110;
      p.style.setProperty('--i', k);
      p.style.setProperty('--x', Math.round(Math.random() * 96) + '%');
      p.style.setProperty('--y', Math.round(Math.random() * 90) + '%');
      p.style.setProperty('--dx', Math.round(Math.cos(ang) * dist) + 'px');
      p.style.setProperty('--dy', Math.round(Math.sin(ang) * dist * 0.75) + 'px');
      p.style.setProperty('--d', (0.3 + Math.random() * 1.1).toFixed(2) + 's');
      p.style.setProperty('--t', (1.8 + Math.random() * 1.8).toFixed(2) + 's');
      p.style.setProperty('--c', colores[k % colores.length]);
      p.style.setProperty('--s', (0.6 + Math.random() * 0.9).toFixed(2));
      p.style.setProperty('--r', Math.round(Math.random() * 360) + 'deg');
      parts.append(p);
    }
    capa.append(
      el('div', { clase: 'ganaste__luz' }),
      el('div', { clase: 'ganaste__x1' }),
      el('div', { clase: 'ganaste__x2' }),
      el('div', { clase: 'ganaste__ilus' }),
      parts,
      palabra,
      el('div', { clase: 'ganaste__x3' })
    );
  }

  /* Al ganar (confeti: true) se muestra solo la animación y los botones; el título queda
     para lectores de pantalla. En los demás finales (perder, empatar) queda el cartel con texto. */
  function celebrar({ titulo, mensaje = '', detalle = '', botones = null, confeti = true, pregunta = false }) {
    const dlg = $('#dlg-celebracion');
    const gano = !!confeti;
    dlg.classList.toggle('celeb--ganaste', gano);
    dlg.classList.toggle('celeb--pregunta', !!pregunta);
    $('#celebracion-titulo').textContent = titulo;
    const msj = $('#celebracion-mensaje');
    msj.textContent = gano ? '' : mensaje;
    msj.hidden = gano || !mensaje;
    const det = $('#celebracion-detalle');
    det.textContent = gano ? '' : detalle;
    det.hidden = gano || !detalle;

    const cont = $('#celebracion-botones');
    cont.replaceChildren();
    const lista = botones && botones.length ? botones : [{ texto: 'Cerrar', primario: true }];
    lista.forEach((b) => {
      const btn = el('button', { clase: 'btn' + (b.primario ? ' btn--primario' : ''), texto: b.texto, attrs: { type: 'button' } });
      btn.addEventListener('click', () => {
        cerrarDialogo(dlg);
        if (b.alClick) b.alClick();
      });
      cont.append(btn);
    });

    if (global.Sonidos) global.Sonidos.efecto(pregunta ? 'abrir' : gano ? 'ganar' : 'perder');
    const capa = $('#celebracion-confeti');
    capa.replaceChildren();
    capa.className = gano ? 'ganaste' : pregunta ? 'ganaste ganaste--pregunta' : 'celebracion__confeti';
    // En las preguntas va la misma escena del diseño, quieta y más baja, sin letras ni partículas
    if (pregunta) capa.append(el('div', { clase: 'ganaste__luz' }), el('div', { clase: 'ganaste__x1' }), el('div', { clase: 'ganaste__x2' }), el('div', { clase: 'ganaste__ilus' }));

    abrirDialogo(dlg);
    // La escena se arma con el diálogo ya abierto, así las animaciones arrancan de cero
    if (gano) crearGanaste(capa);
    const foco = cont.querySelector('.btn--primario') || cont.firstElementChild;
    if (foco) foco.focus();
  }

  /* ---------- Confirmación propia ----------
     Reemplaza al aviso del navegador (confirm). Usa la misma ventana que el final de partida,
     así toma el estilo de cada diseño. Devuelve una promesa: true si aceptó, false si no. */
  function confirmar(mensaje, opciones) {
    const op = Object.assign({ titulo: '¿Empezar otra partida?', si: 'Sí, empezar', no: 'Seguir jugando' }, opciones || {});
    const dlg = $('#dlg-celebracion');
    return new Promise((resolver) => {
      let listo = false;
      const fin = (v) => { if (listo) return; listo = true; resolver(v); };
      celebrar({
        titulo: op.titulo,
        mensaje,
        confeti: false,
        pregunta: true,
        botones: [
          { texto: op.no, alClick: () => fin(false) },
          { texto: op.si, primario: true, alClick: () => fin(true) }
        ]
      });
      // Escape o tocar afuera cuentan como "no"
      dlg.addEventListener('close', () => fin(false), { once: true });
    });
  }

  /* ---------- Registro de juegos ---------- */
  const registrados = new Map();
  let activo = null; // lo que está corriendo en la vista de juego (objeto con destruir opcional)

  function registrar(def) {
    if (!def || !JUEGOS.some((j) => j.id === def.id)) {
      console.warn('Pasatiempos.registrar: id de juego desconocido', def && def.id);
      return;
    }
    registrados.set(def.id, def);
  }

  function limpiarActivo() {
    if (observadorPanel) { observadorPanel.disconnect(); observadorPanel = null; }
    if (activo && typeof activo.destruir === 'function') {
      try { activo.destruir(); } catch (e) { console.error(e); }
    }
    activo = null;
  }

  // Borra los datos de prueba que dejó la pantalla provisoria de la etapa 1
  function limpiarPruebas() {
    registrados.forEach((def, id) => {
      Records.borrarVariante(id, 'prueba');
      Guardado.borrar('demo-' + id);
    });
  }

  /* ---------- Menú ---------- */
  function crearSelectorModo(juego, diario) {
    const libre = el('a', { clase: 'modos__op', texto: 'Partida libre', attrs: { href: '#/' + juego.id + '/libre' } });
    const dia = el('a', { clase: 'modos__op', texto: 'Desafío del día', attrs: { href: '#/' + juego.id + '/diario' } });
    (diario ? dia : libre).setAttribute('aria-current', 'page');
    (diario ? dia : libre).classList.add('activo');
    return el('nav', { clase: 'modos', attrs: { 'aria-label': 'Modo de juego' } }, libre, dia);
  }

  function textoResultadoDiario(juego, res) {
    return formatearValor(juego, res.valor);
  }

  /* Pantalla que aparece al entrar a un juego que tiene desafío del día:
     se elige entre la partida libre y el desafío de hoy. */
  function crearEleccion(juego) {
    const D = global.Diario;
    let estadoDia = 'Sin jugar';
    if (D) {
      const res = D.resultadoDeHoy(juego.id);
      if (res) estadoDia = 'Resuelto: ' + textoResultadoDiario(juego, res);
      else if (D.cerradoHoy(juego.id)) estadoDia = 'No salió hoy';
      else if (Guardado.existe(juego.id + '-diario')) estadoDia = 'En curso';
    }
    const estadoLibre = Guardado.existe(juego.id) ? 'En curso' : 'Tablero nuevo';

    const opcion = (href, nombre, estado) => el('a', { clase: 'eleccion__op', attrs: { href } },
      el('span', { clase: 'eleccion__nombre', texto: nombre }),
      el('span', { clase: 'eleccion__estado', texto: estado }));

    const caja = el('section', { clase: 'eleccion', attrs: { 'aria-labelledby': 'eleccion-titulo' } },
      el('h2', { clase: 'eleccion__titulo', texto: '¿Cómo querés jugar?', attrs: { id: 'eleccion-titulo' } }),
      el('div', { clase: 'eleccion__ops' },
        opcion('#/' + juego.id + '/libre', 'Partida libre', estadoLibre),
        opcion('#/' + juego.id + '/diario', 'Desafío del día', estadoDia)));
    if (D) caja.append(el('p', { clase: 'eleccion__fecha', texto: D.fechaLarga(D.hoy()) }));
    if (global.Nube && global.Nube.activa && global.NubeUI) {
      const rank = el('button', { clase: 'btn btn--chico', texto: 'Ranking de hoy', attrs: { type: 'button' } });
      rank.addEventListener('click', () => global.NubeUI.abrirRanking(juego.id));
      caja.append(el('div', { clase: 'eleccion__pie' }, rank));
    }
    return caja;
  }

  /* ---------- Filtros del menú ---------- */
  function infoJuego(id) {
    const j = JUEGOS.find((x) => x.id === id);
    if (!j) return null;
    const listo = registrados.has(j.id);
    return { id: j.id, nombre: j.nombre, icono: j.icono, listo, enCurso: listo && Guardado.existe(j.id) };
  }

  /* El menú es la aldea: una plataforma por juego (js/aldea.js).
     Con un diseño elegido, el menú lo arma js/menu-diseno.js con las piezas de ese diseño
     (mismo orden de popularidad). */
  let aldeaMontada = null;

  function disenoActivo() {
    return global.Diseno && global.Diseno.actual() !== 'clasico' ? global.Diseno.actual() : null;
  }

  function mostrarMenu() {
    if (global.Diseno) global.Diseno.alAbrir(null);
    $('#vista-juego').hidden = true;
    $('#vista-menu').hidden = false;
    document.body.dataset.vista = 'menu';
    const contenedor = $('#aldea');
    if (aldeaMontada) { aldeaMontada.destruir(); aldeaMontada = null; }
    contenedor.replaceChildren();
    const diseno = disenoActivo();
    const orden = global.Aldea ? global.Aldea.orden() : JUEGOS.map((j) => j.id);
    if (diseno && global.MenuDiseno) aldeaMontada = global.MenuDiseno.montar(contenedor, { el, infoJuego, orden, diseno });
    else if (global.Aldea) aldeaMontada = global.Aldea.montar(contenedor, { el, infoJuego });
    document.title = 'Pasatiempos: juegos de lógica infinitos';
  }

  // Si cambia el diseño con el menú abierto, se rearma el menú con las piezas nuevas
  document.addEventListener('diseno:cambio', () => {
    if (document.body.dataset.vista === 'menu') mostrarMenu();
  });

  /* ---------- Vista de juego ---------- */
  function mostrarJuego(juego, modo) {
    const diario = modo === 'libre' ? false : modo;
    if (aldeaMontada) { aldeaMontada.destruir(); aldeaMontada = null; }
    if (global.Diseno) global.Diseno.alAbrir(juego.id);
    document.body.dataset.vista = 'juego';
    $('#vista-menu').hidden = true;
    const vista = $('#vista-juego');
    vista.hidden = false;
    vista.replaceChildren();

    const volver = el('a', { clase: 'volver', attrs: { href: '#/' }, html: FLECHA_VOLVER + '<span>Menú</span>' });
    const titulo = el('h1', { clase: 'juego__titulo', texto: juego.nombre, attrs: { tabindex: '-1' } });
    const area = el('div', { clase: 'juego__area', attrs: { id: 'area-juego' } });
    const def = registrados.get(juego.id);
    const hayDiario = !!(def && typeof def.iniciarDiario === 'function');
    if (diario && !hayDiario) { global.location.replace('#/' + juego.id); return; }

    const cab = el('div', { clase: 'juego__cab' }, volver, titulo);
    if (global.Tutorial && global.Tutorial.hay(juego.id)) {
      const ayuda = el('button', { clase: 'btn btn--chico juego__tutorial', texto: 'Cómo se juega', attrs: { type: 'button' } });
      ayuda.addEventListener('click', () => global.Tutorial.abrir(juego.id, juego.nombre, ayuda));
      cab.append(ayuda);
    }
    vista.append(cab);
    if (global.Diseno && global.Diseno.enPausa()) {
      vista.append(el('p', { clase: 'aviso-diseno', texto: 'Este juego se ve con el estilo de la aldea: el diseño que elegiste no deja leer bien su tablero. Al volver al menú, tu diseño sigue puesto.' }));
    }
    if (hayDiario && !modo) {
      vista.append(crearEleccion(juego));
      document.title = juego.nombre + ' · Pasatiempos';
      activo = null;
      return;
    }
    if (hayDiario) vista.append(crearSelectorModo(juego, diario));
    vista.append(area);
    document.title = (diario ? 'Desafío del día · ' : '') + juego.nombre + ' · Pasatiempos';

    if (def) {
      activo = def;
      if (diario) def.iniciarDiario(area, diario === 'practica');
      else def.iniciar(area);
    } else {
      activo = montarPlaceholder(juego, area);
    }
    vigilarPanel(area, vista);
  }

  /* ---------- Panel de controles ----------
     Junta los controles de cada juego (partida libre o desafío, nivel, nuevo juego, tiempo, pausa)
     en un panel con el estilo del diseño. El tablero va en .jg__juego y los botones de acción quedan aparte.
     En el celular el panel va arriba del tablero y las acciones abajo, cerca del pulgar;
     en la compu el panel y las acciones van a la derecha del tablero (ver css/panel.css).
     Solo mueve nodos (no los vuelve a crear), así los juegos siguen usando sus mismas referencias.
     Si un juego agrega o rearma sus controles, el observador los vuelve a acomodar. */
  let observadorPanel = null;
  function organizarPanel(area, vista) {
    const jg = area.querySelector('.jg');
    if (!jg) return;
    let panel = jg.querySelector(':scope > .jg__panel');
    let cuerpo = jg.querySelector(':scope > .jg__juego');
    if (!panel) {
      panel = el('div', { clase: 'jg__panel panel', attrs: { role: 'group', 'aria-label': 'Controles' } });
      cuerpo = el('div', { clase: 'jg__juego' });
      jg.prepend(panel, cuerpo);
      jg.classList.add('jg--panel');
    }
    const modos = vista.querySelector(':scope > .modos');
    if (modos && modos.parentNode !== panel) panel.prepend(modos);
    Array.from(jg.children).forEach((hijo) => {
      if (hijo === panel || hijo === cuerpo) return;
      if (hijo.classList.contains('jg__fila')) panel.append(hijo);
      else if (hijo.classList.contains('jg__acciones')) jg.append(hijo); // queda al final, fuera del tablero
      else cuerpo.append(hijo);
    });
  }
  function vigilarPanel(area, vista) {
    if (observadorPanel) observadorPanel.disconnect();
    organizarPanel(area, vista);
    let pendiente = false;
    observadorPanel = new MutationObserver(() => {
      if (pendiente) return;
      pendiente = true;
      queueMicrotask(() => {
        pendiente = false;
        const jg = area.querySelector('.jg');
        if (!jg) return;
        const suelto = Array.from(jg.children).some((h) => !h.classList.contains('jg__panel') && !h.classList.contains('jg__juego') && !h.classList.contains('jg__acciones'));
        if (suelto || !jg.querySelector(':scope > .jg__panel')) organizarPanel(area, vista);
      });
    });
    observadorPanel.observe(area, { childList: true, subtree: true });
  }

  /* Pantalla provisoria de los juegos que todavía no existen.
     Sirve para probar cronómetro, guardado automático y marcas.
     Usa claves propias ("demo-…" y la variante "prueba") para no mezclarse con los juegos reales. */
  function montarPlaceholder(juego, area) {
    const modo = juego.metrica === 'puntaje' ? 'mayor' : 'menor';
    const claveDemo = 'demo-' + juego.id;
    const guardado = Guardado.cargar(claveDemo);
    const inicial = guardado && Number.isFinite(guardado.ms) ? guardado.ms : 0;

    const icono = el('div', { clase: 'proximamente__icono', html: juego.icono });
    icono.style.setProperty('--h', juego.hue);
    const aviso = el('div', { clase: 'panel proximamente' },
      icono,
      el('h2', { texto: 'Este juego llega en la etapa ' + juego.etapa }),
      el('p', { texto: 'Mientras tanto, podés probar acá abajo el cronómetro, el guardado automático y las mejores marcas.' })
    );

    const reloj = el('div', { clase: 'demo__reloj', texto: Cronometro.formatear(inicial) });
    const btnPlay = el('button', { clase: 'btn btn--primario', texto: 'Iniciar', attrs: { type: 'button' } });
    const btnReset = el('button', { clase: 'btn', texto: 'Reiniciar', attrs: { type: 'button' } });
    const btnMarca = el('button', { clase: 'btn', texto: 'Guardar marca de prueba', attrs: { type: 'button' } });
    const btnBorrar = el('button', { clase: 'btn btn--texto', texto: 'Borrar datos de prueba', attrs: { type: 'button' } });
    const top = el('ol', { clase: 'demo__top' });

    function etiquetarPlay(ms) {
      btnPlay.textContent = crono.corriendo ? 'Pausar' : (ms > 0 ? 'Seguir' : 'Iniciar');
    }
    const crono = new Cronometro({
      inicial,
      onTick: (ms) => { reloj.textContent = Cronometro.formatear(ms); etiquetarPlay(ms); }
    });
    etiquetarPlay(inicial);

    function pintarTop() {
      top.replaceChildren();
      const lista = Records.top(juego.id, 'prueba');
      if (!lista.length) {
        top.append(el('li', { texto: 'Todavía no hay marcas de prueba.' }));
        return;
      }
      lista.forEach((r) => top.append(el('li', { texto: formatearValor(juego, r.valor) + ' (' + fechaCorta(r.fecha) + ')' })));
    }
    pintarTop();

    btnPlay.addEventListener('click', () => crono.alternar());
    btnReset.addEventListener('click', () => {
      crono.reiniciar();
      Guardado.borrar(claveDemo);
    });
    btnMarca.addEventListener('click', () => {
      // En juegos de puntaje se usa 1 punto por segundo, solo para probar
      const valor = juego.metrica === 'tiempo' ? Math.round(crono.transcurrido) : Math.round(crono.transcurrido / 1000);
      if (valor <= 0) { notificar('Dejá correr el cronómetro un ratito antes de guardar.'); return; }
      const r = Records.agregar(juego.id, 'prueba', valor, { modo });
      notificar(r.esRecord ? 'Nueva mejor marca' : r.enTop ? 'Entraste al top en el puesto ' + r.posicion : 'No alcanzó para el top 5');
      pintarTop();
    });
    btnBorrar.addEventListener('click', () => {
      crono.reiniciar();
      Guardado.borrar(claveDemo);
      Records.borrarVariante(juego.id, 'prueba');
      pintarTop();
      notificar('Datos de prueba borrados.');
    });

    const demo = el('div', { clase: 'panel demo' },
      el('h3', { texto: 'Probá los módulos comunes' }),
      el('p', { clase: 'demo__ayuda', texto: 'El cronómetro se guarda solo. Dejalo correr, recargá la página y vas a verlo retomar donde quedó.' }),
      reloj,
      el('div', { clase: 'demo__botones' }, btnPlay, btnReset, btnMarca),
      top,
      el('div', { clase: 'demo__botones', attrs: { style: 'margin-top:14px' } }, btnBorrar)
    );

    area.append(aviso, demo);

    const auto = Guardado.autoguardar(
      claveDemo,
      () => (crono.transcurrido > 0 ? { ms: Math.round(crono.transcurrido) } : null),
      { cada: 2000 }
    );

    return {
      destruir() {
        auto.detener(true);
        crono.destruir();
      }
    };
  }

  /* ---------- Mejores marcas (diálogo) ---------- */
  function pintarRecords() {
    const cont = $('#records-lista');
    cont.replaceChildren();
    const todo = Records.todo();
    let hay = false;

    JUEGOS.forEach((juego) => {
      const porVariante = todo[juego.id];
      if (!porVariante) return;
      const claves = Object.keys(porVariante).filter((k) => Array.isArray(porVariante[k]) && porVariante[k].length);
      if (!claves.length) return;
      hay = true;

      const bloque = el('section', { clase: 'rec' }, el('h3', { clase: 'rec__juego', texto: juego.nombre }));
      claves.forEach((k) => {
        const lista = el('ol', { clase: 'rec__top' });
        porVariante[k].slice(0, 3).forEach((r) => {
          lista.append(el('li', { texto: formatearValor(juego, r.valor) + ' (' + fechaCorta(r.fecha) + ')' }));
        });
        bloque.append(el('div', { clase: 'rec__fila' },
          el('span', { clase: 'rec__variante', texto: etiquetaVariante(juego, k) }), lista));
      });
      cont.append(bloque);
    });

    // Desafío del día: mejor resultado y cantidad de días resueltos
    const bloqueDia = el('section', { clase: 'rec' }, el('h3', { clase: 'rec__juego', texto: 'Desafío del día' }));
    let hayDia = false;
    JUEGOS.forEach((juego) => {
      const hist = Almacen.leer('diario:hist:' + juego.id, null);
      const valores = hist ? Object.keys(hist).map((f) => hist[f]).filter(Number.isFinite) : [];
      if (!valores.length) return;
      hayDia = true;
      const mejor = juego.metrica === 'tiempo' ? Math.min(...valores) : Math.max(...valores);
      bloqueDia.append(el('div', { clase: 'rec__fila' },
        el('span', { clase: 'rec__variante', texto: juego.nombre }),
        el('ol', { clase: 'rec__top' }, el('li', { texto: 'Mejor: ' + formatearValor(juego, mejor) + ' · ' + valores.length + (valores.length === 1 ? ' día' : ' días') }))));
    });
    if (hayDia) { hay = true; cont.append(bloqueDia); }

    if (!hay) cont.append(el('p', { clase: 'vacio', texto: 'Todavía no hay marcas. Jugá una partida y va a aparecer acá.' }));
    $('#btn-borrar-records').hidden = !hay;
  }

  function abrirRecords() {
    pintarRecords();
    abrirDialogo($('#dlg-records'));
  }

  /* ---------- Navegación por hash (#/sudoku) ---------- */
  function enrutar(moverFoco) {
    limpiarActivo();
    const coincidencia = global.location.hash.match(/^#\/([a-z0-9-]+)(?:\/(diario|practica|libre))?/);
    const juego = coincidencia ? JUEGOS.find((j) => j.id === coincidencia[1]) : null;

    if (juego) mostrarJuego(juego, coincidencia[2] || false);
    else mostrarMenu();

    global.scrollTo(0, 0);
    if (moverFoco) {
      const objetivo = $(juego ? '#vista-juego h1' : '#titulo-menu');
      if (objetivo) objetivo.focus({ preventScroll: true });
    }
  }

  function iniciar() {
    Tema.vincular($('#btn-tema'));
    if (global.SelectorDiseno) global.SelectorDiseno.iniciar({ el, notificar, abrirDialogo, cerrarDialogo });
    if (global.Sonido) global.Sonido.iniciar({ abrirDialogo, cerrarDialogo });
    limpiarPruebas();

    // "Saltar al contenido" (sin código en línea, por la política de seguridad de la página)
    $('#saltar').addEventListener('click', (e) => {
      e.preventDefault();
      const principal = $('#contenido');
      principal.setAttribute('tabindex', '-1');
      principal.focus();
    });

    $('#btn-records').addEventListener('click', abrirRecords);
    $('#btn-cerrar-records').addEventListener('click', () => cerrarDialogo($('#dlg-records')));
    $('#btn-borrar-records').addEventListener('click', async () => {
      if (await global.Pasatiempos.confirmar('Se borran todas las marcas guardadas y no se puede deshacer.', { titulo: '¿Borrar las marcas?', si: 'Sí, borrar', no: 'Cancelar' })) {
        Records.borrarTodo();
        pintarRecords();
        notificar('Marcas borradas.');
      }
    });
    $('#dlg-records').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) cerrarDialogo(e.currentTarget); // clic en el fondo oscuro
    });

    global.addEventListener('hashchange', () => enrutar(true));
    enrutar(false);

    // Nube (cuenta y ranking): si no está configurada, no hace nada
    if (global.Nube && global.NubeUI) {
      global.NubeUI.iniciar();
    }
  }

  global.Pasatiempos = {
    registrar,
    notificar,
    celebrar,
    confirmar,
    el,
    abrirDialogo,
    cerrarDialogo,
    formatearValor,
    tieneDiario(id) { const r = registrados.get(id); return !!(r && typeof r.iniciarDiario === 'function'); },
    volverAlMenu() { global.location.hash = '#/'; },
    catalogo: JUEGOS
  };

  // Los scripts de cada juego (con defer) se ejecutan antes de este evento, así que ya están registrados
  document.addEventListener('DOMContentLoaded', iniciar);
})(window);

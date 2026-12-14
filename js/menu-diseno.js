/* menu-diseno.js · Menú principal cuando hay un diseño elegido
   Expone: MenuDiseno.montar(contenedor, { el, infoJuego, orden, diseno }) → { destruir() }

   - Una pieza por juego, en el mismo orden de popularidad que la aldea.
   - El HTML es igual para todos los diseños; cada diseño lo viste con su CSS
     (tablillas de madera, fichas de fieltro, etiquetas de cuero, gabinetes arcade, carteles de neón...).
   - Los nombres van con textContent. El ícono sale del catálogo fijo de app.js (no tiene datos de la persona).
   - .md__escena tiene capas vacías que cada diseño usa para su paisaje (palmeras, sol, carteles, lluvia). */
(function (global) {
  'use strict';


  function montar(contenedor, op) {
    const el = op.el;
    const familia = String(op.diseno || '').split('-')[0];

    const escena = el('div', { clase: 'md__escena', attrs: { 'aria-hidden': 'true' } });
    for (let k = 1; k <= 6; k++) escena.append(el('span', { clase: 'md__e md__e' + k }));
    // Dado 3D: solo lo muestran los diseños que lo usan (Bloques de madera)
    const dado = el('span', { clase: 'md__dado' });
    for (let k = 1; k <= 6; k++) dado.append(el('span', { clase: 'md__cara md__cara' + k }));
    escena.append(dado);

    // Sin títulos a la vista: el encabezado queda solo para lectores de pantalla
    const cab = el('h2', { clase: 'solo-lectores', texto: 'Juegos' });

    const lista = el('ol', { clase: 'md__lista' });
    op.orden.forEach((id, i) => {
      const j = op.infoJuego(id);
      if (!j) return;
      const estado = !j.listo ? 'Muy pronto' : (j.enCurso ? 'Partida en curso' : '');
      const pieza = el('a', {
        clase: 'md-pieza' + (j.enCurso ? ' md-pieza--curso' : '') + (!j.listo ? ' md-pieza--pronto' : ''),
        attrs: { href: '#/' + j.id, 'aria-label': j.nombre + (estado ? ', ' + estado.toLowerCase() : '') }
      },
        el('span', { clase: 'md-pieza__tapa', attrs: { 'aria-hidden': 'true' } }),
        el('span', { clase: 'md-pieza__pantalla', attrs: { 'aria-hidden': 'true' } },
          el('span', { clase: 'md-pieza__icono', html: j.icono })),
        el('span', { clase: 'md-pieza__nombre', texto: j.nombre }),
        // El cartel de abajo solo aparece si hay algo que avisar (partida en curso)
        el('span', { clase: 'md-pieza__base' + (estado ? '' : ' md-pieza__base--vacia'), attrs: { 'aria-hidden': 'true' } },
          estado ? el('span', { clase: 'md-pieza__estado', texto: estado }) : null)
      );
      pieza.style.setProperty('--i', i);
      lista.append(el('li', { clase: 'md__item' }, pieza));
    });

    const raiz = el('div', { clase: 'md md--' + familia }, escena, cab, lista);
    contenedor.append(raiz);

    return {
      destruir() { raiz.remove(); }
    };
  }

  global.MenuDiseno = { montar };
})(window);

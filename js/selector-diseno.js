/* selector-diseno.js · Ventana para elegir el diseño de la página y las animaciones
   Expone: SelectorDiseno.iniciar({ el, notificar, abrirDialogo, cerrarDialogo })

   - Muestra la aldea y los diseños listos (Diseno.lista() con listo: true), solo con su nombre y vista previa.
     Van en el orden de las familias, pero sin encabezados.
   - Cada opción es un radio de verdad (se maneja con teclado y lector de pantalla).
   - Al elegir, Diseno.establecer() carga el CSS del diseño; mientras carga, la opción dice "Cargando".
     Cuando carga, la ventana se cierra sola. Si falla, se muestra el error dentro de la ventana y queda el diseño anterior.
   - Las vistas previas son imágenes de img/disenos/<id>.webp. Los textos van con textContent. */
(function (global) {
  'use strict';

  // "Automático" se aliviana solo en equipos lentos o si el sistema pide menos movimiento
  const EFECTOS = [['auto', 'Automático'], ['completos', 'Completos'], ['bajos', 'Livianos']];

  let ui = null;

  function iniciar(herramientas) {
    const dlg = document.getElementById('dlg-diseno');
    const boton = document.getElementById('btn-diseno');
    if (!dlg || !boton || !global.Diseno) return;
    ui = Object.assign({ dlg, boton }, herramientas);
    boton.hidden = false;
    boton.addEventListener('click', abrir);
    document.getElementById('btn-cerrar-diseno').addEventListener('click', () => ui.cerrarDialogo(dlg));
    dlg.addEventListener('click', (e) => { if (e.target === e.currentTarget) ui.cerrarDialogo(dlg); });
    document.addEventListener('diseno:cambio', marcarActual);
    document.addEventListener('diseno:error', (e) => mostrarError(e.detail && e.detail.mensaje));
  }

  function abrir() {
    pintar();
    ui.abrirDialogo(ui.dlg);
    const marcado = ui.dlg.querySelector('input[name="sd-diseno"]:checked');
    if (marcado) marcado.focus();
  }

  /* ---------- Contenido de la ventana ---------- */
  function opcion(id, nombre) {
    const el = ui.el;
    const input = el('input', { clase: 'sd-op__radio', attrs: { type: 'radio', name: 'sd-diseno', value: id } });
    const img = el('img', { clase: 'sd-op__img', attrs: { src: 'img/disenos/' + id + '.webp', alt: '', width: '320', height: '200', loading: 'lazy', decoding: 'async' } });
    img.addEventListener('error', () => img.classList.add('sd-op__img--falta'), { once: true });
    const etiqueta = el('label', { clase: 'sd-op' },
      input,
      el('span', { clase: 'sd-op__vista' }, img),
      el('span', { clase: 'sd-op__texto' },
        el('span', { clase: 'sd-op__nombre', texto: nombre }),
        el('span', { clase: 'sd-op__estado', attrs: { 'aria-live': 'polite' } }))
    );
    input.addEventListener('change', () => { if (input.checked) elegir(id, etiqueta); });
    return etiqueta;
  }

  function pintar() {
    const el = ui.el;
    const cuerpo = document.getElementById('diseno-cuerpo');
    cuerpo.replaceChildren();

    const error = el('p', { clase: 'sd__error', attrs: { id: 'sd-error', role: 'alert' } });
    error.hidden = true;
    cuerpo.append(error);

    const listos = global.Diseno.lista().filter((d) => d.listo);
    const ops = el('div', { clase: 'sd__ops' }, opcion('clasico', 'Aldea'));
    global.Diseno.familias().forEach((f) => {
      listos.filter((d) => d.familia === f.id).forEach((d) => ops.append(opcion(d.id, d.nombre)));
    });
    cuerpo.append(el('fieldset', { clase: 'sd__grupo' },
      el('legend', { clase: 'solo-lectores', texto: 'Diseño' }), ops));

    // Animaciones
    const efectos = el('div', { clase: 'sd__efectos' });
    const modo = global.Diseno.efectos.modo();
    EFECTOS.forEach(([valor, nombre]) => {
      const input = el('input', { attrs: { type: 'radio', name: 'sd-efectos', value: valor } });
      input.checked = valor === modo;
      input.addEventListener('change', () => { if (input.checked) global.Diseno.efectos.establecer(valor); });
      efectos.append(el('label', { clase: 'sd-chip' }, input,
        el('span', { clase: 'sd-chip__texto' }, el('strong', { texto: nombre }))));
    });
    cuerpo.append(el('fieldset', { clase: 'sd__grupo' },
      el('legend', { clase: 'sd__leyenda', texto: 'Animaciones' }), efectos));

    marcarActual();
  }

  function marcarActual() {
    if (!ui) return;
    const actual = global.Diseno.actual();
    ui.dlg.querySelectorAll('input[name="sd-diseno"]').forEach((input) => {
      input.checked = input.value === actual;
      const est = input.closest('.sd-op').querySelector('.sd-op__estado');
      est.textContent = '';
    });
  }

  function mostrarError(mensaje) {
    const p = document.getElementById('sd-error');
    if (!p) { if (ui && mensaje) ui.notificar(mensaje); return; }
    p.textContent = mensaje || 'No se pudo cambiar el diseño.';
    p.hidden = false;
  }

  function elegir(id, etiqueta) {
    const error = document.getElementById('sd-error');
    if (error) error.hidden = true;
    const est = etiqueta.querySelector('.sd-op__estado');
    est.textContent = 'Cargando…';
    etiqueta.classList.add('sd-op--cargando');
    global.Diseno.establecer(id).then((ok) => {
      etiqueta.classList.remove('sd-op--cargando');
      marcarActual();
      if (ok) ui.cerrarDialogo(ui.dlg); // al elegir, la ventana se cierra sola; si falla, queda abierta con el error
    });
  }

  global.SelectorDiseno = { iniciar };
})(window);

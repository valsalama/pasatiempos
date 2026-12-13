/* sonido.js · Volumen de la música y de los efectos (clics, pitidos)
   Expone: Sonido.volumen(tipo) → 0 a 1 · Sonido.establecer(tipo, 0..100) · Sonido.iniciar({ abrirDialogo, cerrarDialogo })
   tipo: 'musica' o 'efectos'.

   - Se guarda en este equipo (Almacen 'vol-musica' y 'vol-efectos', de 0 a 100).
   - Cada vez que cambia avisa con el evento 'sonido:volumen' ({ tipo, valor }), así cualquier sonido
     que se sume después (de un diseño o de un juego) puede leer el volumen y respetarlo.
   - Lo abre el botón del parlante de la barra (#btn-sonido) en la ventana #dlg-sonido. */
(function (global) {
  'use strict';

  const TIPOS = { musica: 'vol-musica', efectos: 'vol-efectos' };
  const PREDETERMINADO = { musica: 60, efectos: 70 };

  function leer(tipo) {
    const clave = TIPOS[tipo];
    if (!clave) return 0;
    const guardado = Number(Almacen.leer(clave, ''));
    if (Number.isFinite(guardado) && guardado >= 0 && guardado <= 100 && Almacen.leer(clave, '') !== '') return Math.round(guardado);
    // Si antes se habían apagado los sonidos de los diseños, arranca en silencio
    if (Almacen.leer('sonido', 'si') === 'no') return 0;
    return PREDETERMINADO[tipo];
  }

  function volumen(tipo) { return leer(tipo) / 100; }

  function establecer(tipo, valor) {
    const clave = TIPOS[tipo];
    if (!clave) return;
    const v = Math.max(0, Math.min(100, Math.round(Number(valor) || 0)));
    Almacen.escribir(clave, String(v));
    pintarBoton();
    document.dispatchEvent(new CustomEvent('sonido:volumen', { detail: { tipo, valor: v } }));
  }

  function pintarBoton() {
    const boton = document.getElementById('btn-sonido');
    if (boton) boton.classList.toggle('btn-sonido--mudo', leer('musica') === 0 && leer('efectos') === 0);
  }

  function iniciar(herramientas) {
    const boton = document.getElementById('btn-sonido');
    const dlg = document.getElementById('dlg-sonido');
    if (!boton || !dlg) return;
    pintarBoton();
    boton.addEventListener('click', () => {
      Object.keys(TIPOS).forEach((tipo) => {
        const input = document.getElementById('vol-' + tipo);
        input.value = String(leer(tipo));
        mostrarValor(tipo, input.value);
      });
      herramientas.abrirDialogo(dlg);
    });
    document.getElementById('btn-cerrar-sonido').addEventListener('click', () => herramientas.cerrarDialogo(dlg));
    dlg.addEventListener('click', (e) => { if (e.target === e.currentTarget) herramientas.cerrarDialogo(dlg); });
    Object.keys(TIPOS).forEach((tipo) => {
      const input = document.getElementById('vol-' + tipo);
      input.addEventListener('input', () => { mostrarValor(tipo, input.value); establecer(tipo, input.value); });
    });
  }

  function mostrarValor(tipo, valor) {
    const salida = document.getElementById('vol-' + tipo + '-valor');
    if (salida) salida.textContent = Number(valor) === 0 ? 'Apagado' : valor + '%';
  }

  global.Sonido = { volumen, establecer, iniciar };
})(window);

/* temas/pixel.js · Sonidos retro de los diseños Pixel arcade (2.01, 2.03 y 2.10)
   Se registra en window.TemasJS.pixel = { activar(id, op), desactivar() } (lo usa disenos.js).

   - Todo se sintetiza en el momento con Web Audio (onda cuadrada y triangular): no hay archivos de sonido.
   - Pitido corto al tocar botones, celdas y teclas; arpegio al ganar (cuando se abre la celebración).
   - El navegador solo deja sonar después de un toque o una tecla, así que el audio se crea en el primer toque.
   - El volumen sale del botón Sonido de la barra (Sonido.volumen): los pitidos usan "efectos" y el arpegio al ganar, "música".
   - Mientras un juego se ve con la aldea (diseño en pausa) no suena nada. */
(function (global) {
  'use strict';

  const VOLUMEN = 0.05;
  const SELECTOR = 'button, a[href], .md-pieza, [role="button"], [role="gridcell"], [class*="__celda"], [class*="__tecla"], [class*="__ficha"], [class*="__carta"]';
  // Un tono distinto por diseño para que cada máquina suene un poco diferente
  const TONOS = { 'pixel-01': 660, 'pixel-03': 740, 'pixel-10': 520 };

  let ctx = null;
  let activo = false;
  let base = 660;
  let observador = null;
  let ultimo = 0;

  function permitido() {
    const html = document.documentElement;
    return activo && !!html.dataset.diseno;
  }

  function audio() {
    if (ctx) return ctx;
    const Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return null;
    try { ctx = new Ctx(); } catch (e) { ctx = null; }
    return ctx;
  }

  /* Una nota: frecuencia, cuándo empieza (segundos desde ahora), duración y forma de onda */
  function nivel(tipo) {
    return global.Sonido ? global.Sonido.volumen(tipo) : 1;
  }

  function nota(frec, desde, dur, onda, tipo) {
    const pico = VOLUMEN * nivel(tipo || 'efectos');
    if (pico <= 0.0002) return;
    const c = audio();
    if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    const t = c.currentTime + desde;
    const osc = c.createOscillator();
    const vol = c.createGain();
    osc.type = onda || 'square';
    osc.frequency.setValueAtTime(frec, t);
    vol.gain.setValueAtTime(0.0001, t);
    vol.gain.exponentialRampToValueAtTime(pico, t + 0.008);
    vol.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(vol).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
    osc.addEventListener('ended', () => { osc.disconnect(); vol.disconnect(); }, { once: true });
  }

  function alTocar(e) {
    if (!permitido()) return;
    const objetivo = e.target instanceof Element ? e.target.closest(SELECTOR) : null;
    if (!objetivo || objetivo.disabled) return;
    const ahora = Date.now();
    if (ahora - ultimo < 40) return; // evita ráfagas al arrastrar
    ultimo = ahora;
    const primario = objetivo.classList.contains('btn--primario') || objetivo.classList.contains('md-pieza');
    nota(primario ? base * 1.5 : base, 0, 0.06);
    if (primario) nota(base * 2, 0.05, 0.07);
  }

  function alTecla(e) {
    if (!permitido() || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.length === 1 || e.key === 'Enter' || e.key === 'Backspace' || e.key.indexOf('Arrow') === 0) nota(base * 0.75, 0, 0.04, 'triangle');
  }

  function fanfarria() {
    if (!permitido()) return;
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => nota(f, i * 0.09, i === 5 ? 0.32 : 0.1, 'square', 'musica'));
  }

  function vigilarCelebracion() {
    const dlg = document.getElementById('dlg-celebracion');
    if (!dlg || !global.MutationObserver) return;
    observador = new MutationObserver(() => { if (dlg.open) fanfarria(); });
    observador.observe(dlg, { attributes: true, attributeFilter: ['open'] });
  }

  const Pixel = {
    activar(id) {
      base = TONOS[id] || 660;
      if (activo) return;
      activo = true;
      document.addEventListener('pointerdown', alTocar, true);
      document.addEventListener('keydown', alTecla, true);
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vigilarCelebracion, { once: true });
      else vigilarCelebracion();
    },
    desactivar() {
      activo = false;
      document.removeEventListener('pointerdown', alTocar, true);
      document.removeEventListener('keydown', alTecla, true);
      if (observador) { observador.disconnect(); observador = null; }
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
    }
  };

  global.TemasJS = global.TemasJS || {};
  global.TemasJS.pixel = Pixel;

  // Si el diseño ya estaba puesto cuando terminó de cargar este archivo, se activa solo
  const actual = global.Diseno && global.Diseno.actual();
  if (actual && TONOS[actual]) Pixel.activar(actual);
})(window);

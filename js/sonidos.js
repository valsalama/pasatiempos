/* sonidos.js · Música de fondo y efectos de cada diseño, sintetizados en el navegador (Web Audio).
   No descarga archivos: todo se genera en el momento, así que es liviano y libre de derechos.
   Respeta los volúmenes del botón del parlante (Sonido.volumen('musica' | 'efectos')).

   Expone: Sonidos.efecto(nombre)  nombre: 'tocar' | 'acierto' | 'error' | 'ganar' | 'perder' | 'abrir'
   La música arranca con el primer toque (los navegadores no dejan sonar antes) y se pausa
   cuando la pestaña queda oculta. Cada diseño tiene su instrumento, tonalidad, escala, ritmo y fanfarria. */
(function (global) {
  'use strict';

  // Notas en semitonos desde La 220 Hz
  const hz = (s) => 220 * Math.pow(2, s / 12);

  /* Cada estilo: onda de la melodía, del bajo, tempo (negras por minuto), acordes (raíz en semitonos),
     escala para la melodía, cuánto se apaga cada nota y un filtro para darle color. */
  const ESTILOS = {
    aldea: { mel: 'triangle', bajo: 'sine', bpm: 92, acordes: [3, -2, 0, -4], escala: [0, 2, 4, 7, 9, 12], caida: 0.5, filtro: 2600, eco: 0.25 },
    rustico: { mel: 'triangle', bajo: 'triangle', bpm: 84, acordes: [0, 5, 7, 0], escala: [0, 2, 4, 7, 9, 12], caida: 0.35, filtro: 1800, eco: 0.2, punteo: true },
    pixel: { mel: 'square', bajo: 'square', bpm: 132, acordes: [0, -4, -7, -2], escala: [0, 3, 5, 7, 10, 12], caida: 0.18, filtro: 3800, eco: 0.1 },
    cozy: { mel: 'sine', bajo: 'triangle', bpm: 72, acordes: [0, -3, 5, 7], escala: [0, 4, 7, 11, 14], caida: 0.9, filtro: 1400, eco: 0.35 },
    clay: { mel: 'sine', bajo: 'sine', bpm: 104, acordes: [0, 5, -3, 7], escala: [0, 2, 4, 7, 9, 12], caida: 0.22, filtro: 2400, eco: 0.2 },
    zen: { mel: 'triangle', bajo: 'sine', bpm: 54, acordes: [0, -2, 0, 3], escala: [0, 2, 5, 7, 9, 12], caida: 1.6, filtro: 1500, eco: 0.5, punteo: true, ralo: true },
    neon: { mel: 'sawtooth', bajo: 'sawtooth', bpm: 108, acordes: [0, -4, -7, -5], escala: [0, 3, 7, 10, 12, 15], caida: 0.3, filtro: 1700, eco: 0.35 },
    galaxia: { mel: 'sine', bajo: 'triangle', bpm: 60, acordes: [0, 4, -3, 2], escala: [0, 2, 7, 9, 14, 19], caida: 2.2, filtro: 1200, eco: 0.55, ralo: true },
    comic: { mel: 'square', bajo: 'triangle', bpm: 126, acordes: [0, 5, 7, 5], escala: [0, 4, 7, 9, 12, 16], caida: 0.16, filtro: 2800, eco: 0.12 }
  };


  /* Cada diseño ajusta el estilo de su familia: tonalidad, tempo, progresión, timbre del toque y fanfarria.
     Así cada uno de los 19 diseños tiene su propio set de música y sonidos. */
  const DISENOS = {
    clasico: { tr: 0, toque: ['triangle', 21, 0.08, 3200], fanfarria: [0, 4, 7, 12, 16] },
    'rustico-01': { tr: -2, bpm: 80, toque: ['triangle', 12, 0.06, 1400], fanfarria: [0, 7, 12, 16, 19] },
    'rustico-02': { tr: 3, bpm: 112, acordes: [0, 7, 5, 7], escala: [0, 2, 4, 5, 7, 9, 12], toque: ['square', 16, 0.05, 1800], fanfarria: [0, 4, 7, 4, 12] },
    'rustico-03': { tr: -5, bpm: 70, acordes: [0, -2, -4, -5], escala: [0, 2, 3, 7, 8, 12], toque: ['triangle', 10, 0.09, 1200], fanfarria: [0, 3, 7, 12, 15] },
    'rustico-06': { tr: 1, bpm: 66, mel: 'sine', acordes: [0, 5, 3, 7], escala: [0, 3, 7, 10, 12, 15], eco: 0.4, toque: ['sine', 24, 0.12, 2600], fanfarria: [0, 7, 12, 15, 19, 24] },
    'pixel-01': { tr: 0, bpm: 140, toque: ['square', 24, 0.04, 5000], fanfarria: [0, 4, 7, 12, 7, 12, 16] },
    'pixel-10': { tr: -3, bpm: 118, mel: 'sawtooth', acordes: [0, -5, -2, -7], escala: [0, 3, 5, 7, 10, 12, 15], filtro: 2200, eco: 0.3, toque: ['square', 19, 0.05, 2400], fanfarria: [0, 3, 7, 10, 15] },
    'cozy-01-06': { tr: 2, bpm: 76, toque: ['sine', 26, 0.1, 2800], fanfarria: [0, 4, 7, 11, 14] },
    'cozy-02-09': { tr: 5, bpm: 68, mel: 'triangle', escala: [0, 2, 4, 7, 9, 12, 14], eco: 0.4, toque: ['sine', 28, 0.14, 3000], fanfarria: [0, 2, 4, 7, 9, 12] },
    'cozy-04-10': { tr: -1, bpm: 80, acordes: [0, 5, -3, -5], toque: ['triangle', 17, 0.07, 2000], fanfarria: [0, 5, 9, 12, 17] },
    'clay-05': { tr: 4, bpm: 110, toque: ['sine', 14, 0.09, 1600], fanfarria: [0, 4, 7, 12, 16, 19] },
    'zen-03': { tr: -4, bpm: 50, toque: ['sine', 22, 0.4, 2000], fanfarria: [0, 5, 7, 12, 17] },
    'neon-03': { tr: -2, bpm: 96, mel: 'triangle', acordes: [0, -3, -7, -5], escala: [0, 4, 7, 11, 14], filtro: 2200, eco: 0.45, toque: ['triangle', 23, 0.1, 3000], fanfarria: [0, 4, 7, 11, 14, 19] },
    'neon-02-10': { tr: 1, bpm: 100, acordes: [0, -2, -5, -7], escala: [0, 2, 3, 7, 8, 12], filtro: 1500, eco: 0.4, toque: ['sawtooth', 18, 0.06, 1500], fanfarria: [0, 3, 7, 8, 12] },
    'galaxia-02': { tr: -3, bpm: 56, toque: ['sine', 31, 0.3, 2400], fanfarria: [0, 7, 14, 19, 24] },
    'galaxia-03': { tr: 2, bpm: 104, mel: 'square', acordes: [0, 4, 7, 5], escala: [0, 4, 7, 9, 12], caida: 0.3, filtro: 2600, eco: 0.3, ralo: false, toque: ['square', 26, 0.06, 4000], fanfarria: [0, 4, 7, 12, 16, 19, 24] },
    'galaxia-04': { tr: 0, bpm: 62, mel: 'triangle', toque: ['triangle', 27, 0.2, 2600], fanfarria: [0, 7, 12, 19] },
    'comic-04': { tr: 3, bpm: 138, mel: 'triangle', acordes: [0, 5, 0, 7], toque: ['triangle', 20, 0.06, 3500], fanfarria: [0, 4, 7, 9, 12, 16] },
    'comic-05': { tr: -6, bpm: 84, mel: 'triangle', acordes: [0, -1, -5, -6], escala: [0, 3, 6, 10, 12], caida: 0.5, filtro: 1400, eco: 0.4, toque: ['triangle', 9, 0.08, 1200], fanfarria: [0, 3, 6, 10, 12] },
    'comic-09': { tr: 0, bpm: 126, toque: ['square', 22, 0.05, 3600], fanfarria: [0, 4, 7, 12, 16, 12, 16] }
  };
  function estiloActual() {
    const id = document.documentElement.getAttribute('data-diseno') || 'clasico';
    return Object.assign({}, ESTILOS[familia()], DISENOS[id] || {});
  }

  let ctx = null, salida = null, busMusica = null, busEfectos = null, eco = null, ecoVuelta = null;
  let estilo = ESTILOS.aldea;
  let sonando = false, proximo = 0, paso = 0, reloj = null;

  function familia() {
    const id = document.documentElement.getAttribute('data-diseno') || 'clasico';
    const f = id.split('-')[0];
    return ESTILOS[f] ? f : 'aldea';
  }
  const vol = (tipo) => (global.Sonido ? global.Sonido.volumen(tipo) : 0);

  function preparar() {
    if (ctx) return true;
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    salida = ctx.createDynamicsCompressor();
    salida.connect(ctx.destination);
    busMusica = ctx.createGain(); busEfectos = ctx.createGain();
    busMusica.connect(salida); busEfectos.connect(salida);
    // eco simple para dar ambiente
    eco = ctx.createDelay(1); eco.delayTime.value = 0.32;
    ecoVuelta = ctx.createGain(); ecoVuelta.gain.value = 0.25;
    eco.connect(ecoVuelta); ecoVuelta.connect(eco); ecoVuelta.connect(busMusica);
    aplicarVolumen();
    return true;
  }

  function aplicarVolumen() {
    if (!ctx) return;
    busMusica.gain.setTargetAtTime(vol('musica') * 0.16, ctx.currentTime, 0.05);
    busEfectos.gain.setTargetAtTime(vol('efectos') * 0.5, ctx.currentTime, 0.02);
  }

  // Una nota con envolvente: ataque corto y caída
  function nota(destino, frec, t, dur, onda, nivel, filtro, conEco) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    o.type = onda; o.frequency.value = frec;
    f.type = 'lowpass'; f.frequency.value = filtro;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(nivel, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(destino);
    if (conEco && eco) g.connect(eco);
    o.start(t); o.stop(t + dur + 0.05);
  }

  /* ---------- Música ---------- */
  function programar() {
    if (!sonando) return;
    const negra = 60 / estilo.bpm;
    const corchea = negra / 2;
    while (proximo < ctx.currentTime + 0.25) {
      const compas = Math.floor(paso / 8) % estilo.acordes.length;
      const raiz = estilo.acordes[compas];
      const t = proximo;
      // bajo en el primer y quinto tiempo
      if (paso % 4 === 0) nota(busMusica, hz(raiz - 12 + (estilo.tr || 0)), t, negra * 1.8, estilo.bajo, 0.35, 900, false);
      // melodía: arpegio que pasea por la escala, con silencios en los estilos más tranquilos
      const toca = estilo.ralo ? (paso % 4 === 0 || (paso % 8 === 6 && Math.random() < 0.5)) : (paso % 2 === 0 || Math.random() < 0.35);
      if (toca) {
        const grado = estilo.escala[(paso * 3 + compas * 2 + (Math.random() < 0.3 ? 1 : 0)) % estilo.escala.length];
        nota(busMusica, hz(raiz + grado + 12 + (estilo.tr || 0)), t, estilo.caida, estilo.mel, estilo.punteo ? 0.28 : 0.2, estilo.filtro, true);
      }
      proximo += corchea;
      paso++;
    }
  }

  function arrancarMusica() {
    if (sonando || vol('musica') === 0 || document.hidden) return;
    if (!preparar()) return;
    if (ctx.state === 'suspended') ctx.resume();
    estilo = estiloActual();
    ecoVuelta.gain.value = estilo.eco;
    sonando = true;
    proximo = ctx.currentTime + 0.1;
    paso = 0;
    reloj = setInterval(programar, 100);
  }
  function pararMusica() {
    sonando = false;
    if (reloj) { clearInterval(reloj); reloj = null; }
  }

  /* ---------- Efectos ---------- */
  const EFECTOS = {
    tocar: (t, e) => { const q = e.toque || ['triangle', 19, 0.07, 4000]; nota(busEfectos, hz(q[1] + (e.tr || 0)), t, q[2], q[0], 0.18, q[3], false); },
    acierto: (t, e) => { const r = 16 + (e.tr || 0); nota(busEfectos, hz(r), t, 0.18, e.mel, 0.3, 5000, false); nota(busEfectos, hz(r + 7), t + 0.08, 0.25, e.mel, 0.3, 5000, false); },
    error: (t, e) => { nota(busEfectos, hz(2), t, 0.16, 'square', 0.18, 900, false); nota(busEfectos, hz(1), t + 0.1, 0.2, 'square', 0.16, 800, false); },
    ganar: (t, e) => { const paso = 60 / (e.bpm || 100) / 2; (e.fanfarria || [0, 4, 7, 12, 16]).forEach((s, i) => nota(busEfectos, hz(12 + s + (e.tr || 0)), t + i * paso, 0.5, e.mel, 0.28, 5000, false)); },
    perder: (t, e) => { [7, 3, 0, -5].forEach((s, i) => nota(busEfectos, hz(12 + s + (e.tr || 0)), t + i * 0.14, 0.35, e.mel, 0.22, 1800, false)); },
    abrir: (t, e) => { nota(busEfectos, hz(14), t, 0.12, 'sine', 0.16, 3000, false); nota(busEfectos, hz(21), t + 0.05, 0.16, 'sine', 0.12, 3000, false); }
  };
  let ultimoEfecto = 0;
  function efecto(nombre) {
    if (!EFECTOS[nombre] || vol('efectos') === 0) return;
    if (!preparar()) return;
    if (ctx.state === 'suspended') ctx.resume();
    // los toques muy seguidos no se amontonan
    if (nombre === 'tocar' && ctx.currentTime - ultimoEfecto < 0.04) return;
    ultimoEfecto = ctx.currentTime;
    EFECTOS[nombre](ctx.currentTime + 0.005, estiloActual());
  }

  /* ---------- Enganches ---------- */
  function iniciar() {
    // el primer toque habilita el audio y arranca la música
    const primero = () => { arrancarMusica(); };
    document.addEventListener('pointerdown', primero, { once: true, capture: true });
    document.addEventListener('keydown', primero, { once: true, capture: true });

    // tocar cualquier botón o casilla
    document.addEventListener('pointerdown', (ev) => {
      const b = ev.target.closest && ev.target.closest('button, a, [role="button"], input[type="range"]');
      if (b && !b.disabled) efecto('tocar');
    }, true);

    // al abrir una ventana
    const obs = new MutationObserver((lista) => {
      lista.forEach((m) => {
        const d = m.target;
        if (d.tagName === 'DIALOG' && d.open && d.id !== 'dlg-celebracion') efecto('abrir');
      });
    });
    document.querySelectorAll('dialog').forEach((d) => obs.observe(d, { attributes: true, attributeFilter: ['open'] }));

    document.addEventListener('sonido:volumen', (ev) => {
      aplicarVolumen();
      if (ev.detail.tipo === 'musica') { if (ev.detail.valor === 0) pararMusica(); else if (ctx) arrancarMusica(); }
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pararMusica(); else if (ctx) arrancarMusica(); });
    // al cambiar de diseño cambia la música
    new MutationObserver(() => { if (sonando) { pararMusica(); arrancarMusica(); } })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-diseno'] });
  }

  global.Sonidos = { efecto, ESTILOS };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})(window);

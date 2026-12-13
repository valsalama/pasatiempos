/* theme.js · Día y noche (modo claro / oscuro)
   Expone: Tema

   - Al entrar usa la elección guardada; si no hay, sigue el tema del sistema.
   - Si la persona elige un tema con el botón, queda guardado y deja de seguir al sistema.
   - Pone data-tema="claro|oscuro" en <html>; todos los colores salen de las variables del CSS.
   - Dispara el evento "tema:cambio" en document (detail.tema) por si un juego dibuja en canvas.
   - En la aldea, claro es de día y oscuro es de noche (con las ventanas encendidas).
   - Los diseños (disenos.js) traen su propio tono: mientras hay uno puesto, este archivo no lo pisa.

   Este archivo se carga sin defer para evitar el destello de tema equivocado. */
(function (global) {
  'use strict';

  const CLAVE = 'tema';
  const COLOR_BARRA = { claro: '#b9c98f', oscuro: '#1d2a2a' };
  const consulta = global.matchMedia ? global.matchMedia('(prefers-color-scheme: dark)') : null;

  function guardado() {
    const valor = Almacen.leer(CLAVE, null);
    return valor === 'claro' || valor === 'oscuro' ? valor : null;
  }

  function delSistema() {
    return consulta && consulta.matches ? 'oscuro' : 'claro';
  }

  function aplicar(tema) {
    document.documentElement.dataset.tema = tema;
    colorBarra(tema);
    document.dispatchEvent(new CustomEvent('tema:cambio', { detail: { tema } }));
  }

  /* El color de la barra del navegador sale del fondo del estilo elegido */
  function colorBarra(tema) {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    let color = '';
    try { color = global.getComputedStyle(document.documentElement).getPropertyValue('--hoja').trim(); } catch (e) { /* sin estilos todavía */ }
    meta.setAttribute('content', color || COLOR_BARRA[tema]);
  }

  const Tema = {
    actual() {
      return document.documentElement.dataset.tema === 'oscuro' ? 'oscuro' : 'claro';
    },

    establecer(tema) {
      if (tema !== 'claro' && tema !== 'oscuro') return;
      Almacen.escribir(CLAVE, tema);
      aplicar(tema);
    },

    /* Vuelve al día o la noche elegidos (lo usa disenos.js al volver a la aldea) */
    restaurar() {
      aplicar(guardado() || delSistema());
    },

    alternar() {
      Tema.establecer(Tema.actual() === 'oscuro' ? 'claro' : 'oscuro');
    },

    /* Conecta el botón: click para alternar y etiqueta accesible según el modo */
    vincular(boton) {
      function etiquetar() {
        const texto = Tema.actual() === 'oscuro' ? 'Pasar al día' : 'Pasar a la noche';
        boton.setAttribute('aria-label', texto);
        boton.title = texto;
      }
      boton.addEventListener('click', Tema.alternar);
      document.addEventListener('tema:cambio', etiquetar);
      etiquetar();
    }
  };

  // Si no hay elección guardada, acompañar los cambios del sistema
  function alCambiarSistema() {
    if (!guardado() && !document.documentElement.dataset.diseno) aplicar(delSistema());
  }
  if (consulta) {
    if (consulta.addEventListener) consulta.addEventListener('change', alCambiarSistema);
    else if (consulta.addListener) consulta.addListener(alCambiarSistema);
  }

  aplicar(guardado() || delSistema());

  global.Tema = Tema;
})(window);

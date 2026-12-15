/* js/componentes/chip-veredicto.js
   Chip de color con la etiqueta del veredicto de un insumo (el color sale de la clase chip-<veredicto>). */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;

  // La etiqueta llega del módulo (VEREDICTOS), que se carga después de los componentes
  function chipVeredicto(veredicto, etiqueta) {
    const texto = etiqueta || veredicto || "—";
    return `<span class="chip chip-${escaparHtml(veredicto)}">${escaparHtml(texto)}</span>`;
  }

  Raiz.componentes = Raiz.componentes || {};
  Raiz.componentes.chipVeredicto = chipVeredicto;
})(window.Raiz = window.Raiz || {});

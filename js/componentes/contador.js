/* js/componentes/contador.js
   Contador del encabezado de cada módulo: "23 insumos", o "4 de 23 insumos" si hay filtros, con el número destacado. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;

  // nombres: [singular, plural]. Sin filtros (visibles === total) solo dice el total
  function htmlContador(visibles, total, [singular, plural]) {
    const nombre = escaparHtml(total === 1 ? singular : plural);
    return visibles === total
      ? `<strong>${total}</strong> ${nombre}`
      : `<strong>${visibles}</strong> de ${total} ${nombre}`;
  }

  Raiz.componentes = Raiz.componentes || {};
  Raiz.componentes.htmlContador = htmlContador;
})(window.Raiz = window.Raiz || {});

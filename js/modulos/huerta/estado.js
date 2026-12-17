/* js/modulos/huerta/estado.js
   Estado de la pantalla de Huerta que sobrevive entre rutas: filtros activos y foco pendiente del buscador. */
(function (Raiz) {
  "use strict";

  const SIN_FILTROS = { texto: "", estado: "todos", especie: "todas", soloAlerta: false };

  Raiz.huerta.estado = {
    SIN_FILTROS,
    // Se mantienen al abrir una ficha y volver a la pantalla principal
    filtros: { ...SIN_FILTROS },
    // El atajo "/" con el panel abierto vuelve a la pantalla principal y pide enfocar el buscador al pintar
    enfocarBusqueda: false
  };
})(window.Raiz = window.Raiz || {});

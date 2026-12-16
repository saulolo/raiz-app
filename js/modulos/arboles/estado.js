/* js/modulos/arboles/estado.js
   Estado de la pantalla de Árboles que sobrevive entre rutas: filtros activos y foco pendiente del buscador. */
(function (Raiz) {
  "use strict";

  Raiz.arboles.estado = {
    // Se mantienen al abrir la ficha y volver a la lista
    filtros: { texto: "", estado: "todos", especie: "todas", soloAlerta: false },
    // El atajo "/" con el panel abierto vuelve a la lista y pide enfocar el buscador al pintar
    enfocarBusqueda: false
  };
})(window.Raiz = window.Raiz || {});

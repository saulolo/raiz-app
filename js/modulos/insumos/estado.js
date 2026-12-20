/* js/modulos/insumos/estado.js
   Estado de la pantalla de Insumos que sobrevive entre rutas: filtros activos y foco pendiente del buscador. */
(function (Raiz) {
  "use strict";

  Raiz.insumos.estado = {
    // Se mantienen al abrir la ficha y volver a la lista
    filtros: { texto: "", categoria: "todas", subtipo: "todos", veredicto: "todos", soloAlerta: false,
      vencimiento: "todos", soloReponer: false },
    // El atajo "/" desde otra pantalla navega a Insumos y pide enfocar el buscador al pintar
    enfocarBusqueda: false
  };
})(window.Raiz = window.Raiz || {});

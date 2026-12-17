/* js/modulos/arboles/campos.js
   Controles de los formularios de Árboles con sus propias listas: estado, prioridad y plagas. */
(function (Raiz) {
  "use strict";
  const { grupoOpciones, campoPlagas: campoPlagasDe } = Raiz.componentes;
  const { ESTADOS, PRIORIDADES, PLAGAS } = Raiz.arboles.modelo;

  const campoEstado = (elegido) => grupoOpciones("estado", "Estado", ESTADOS, [elegido]);
  const campoPrioridad = (elegida) => grupoOpciones("prioridad", "Prioridad", PRIORIDADES, [elegida]);
  // actual: { plagas, otraPlaga }
  const campoPlagas = (etiqueta, actual) => campoPlagasDe(etiqueta, PLAGAS, actual);

  Raiz.arboles.campos = { campoEstado, campoPrioridad, campoPlagas };
})(window.Raiz = window.Raiz || {});

/* js/modulos/dosificacion/estado.js
   Lo que se va llenando en la calculadora y los filtros del historial. Vive en memoria: se mantiene al ir a otra pantalla
   y volver, no al recargar. */
(function (Raiz) {
  "use strict";

  // Los números son null si están vacíos y NaN si no se entienden.
  // uso: el elegido de dosisEtiqueta, o null. otro: la dosis se escribe a mano, en aMano.
  // preparar: litros o m² (cuánto producto necesito). tengo: producto que hay (para cuánto me alcanza).
  // eleccion, en un rango: "minimo" | "maximo" | "otra" (la cantidad de otra) | null (sin elegir).
  // avisoFavorita: qué cambió en la etiqueta desde que se guardó la favorita abierta, o null
  const calculadoraVacia = () => ({
    codigoInsumo: null, uso: null, otro: false,
    aMano: { minimo: null, unidad: "ml", por: null, medida: "L" },
    alReves: false, preparar: null, tengo: null, eleccion: null, otra: null, avisoFavorita: null
  });

  Raiz.dosificacion.estado = {
    calculadoraVacia,
    calculadora: calculadoraVacia(),
    // Del historial. desde y hasta solo cuentan con fecha: "rango"
    filtros: { texto: "", fecha: "todo", desde: "", hasta: "", insumo: "todos", modulo: "todos", lugar: "todos", actividad: "todos" },
    totalesAbiertos: true,
    enfocarBusqueda: false // el atajo "/" fuera del historial lo abre y pide enfocar el buscador al pintar
  };
})(window.Raiz = window.Raiz || {});

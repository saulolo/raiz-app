/* js/datos/mezcla-en-curso.js
   La mezcla que se está repartiendo entre varios lugares. Vive en memoria: Dosificación la pone, y el formulario de cada
   lugar toma su parte de aquí, sin que los módulos se llamen entre sí. Al recargar se pierde; lo ya registrado, no. */
(function (Raiz) {
  "use strict";
  const { alReemplazarTodo } = Raiz.datos;

  // { mezcla: { …, preparar }, queda, parte: { codigo, gastado, valores, volver } | null, ultimo: código del último lugar registrado | null }
  let enCurso = null;

  const leer = () => enCurso;
  const poner = (mezcla) => { enCurso = { mezcla, queda: mezcla.preparar, parte: null, ultimo: null }; };
  const borrar = () => { enCurso = null; };

  // parte: { codigo (el lugar), gastado (litros o m²), valores (los campos de la aplicación), volver (a dónde va al guardar o cancelar) }
  const elegirParte = (parte) => { enCurso.parte = parte; };

  // La parte elegida para ese lugar, o null: sin ella sale el formulario normal
  const parteDe = (codigo) => (enCurso && enCurso.parte && enCurso.parte.codigo === codigo ? enCurso.parte : null);

  // Después de guardar. codigo: donde quedó (en un cultivo se puede escoger toda la cama)
  function registrada(codigo) {
    if (!enCurso || !enCurso.parte) return;
    enCurso.queda = Math.round((enCurso.queda - enCurso.parte.gastado) * 1000) / 1000;
    Object.assign(enCurso, { parte: null, ultimo: codigo });
  }

  // ¿Ya se usó algo y todavía queda?
  const aMedias = () => Boolean(enCurso) && enCurso.queda > 0 && enCurso.queda < enCurso.mezcla.preparar;

  alReemplazarTodo(borrar); // los lugares y los insumos importados pueden ser otros

  Raiz.datos.mezclaEnCurso = { leer, poner, borrar, elegirParte, parteDe, registrada, aMedias };
})(window.Raiz = window.Raiz || {});

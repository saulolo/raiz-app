/* js/modulos/huerta/tareas.js
   Tareas de Huerta con el componente compartido: todas en el panel, las de una ficha, y los botones "Hecha" y "Eliminar". */
(function (Raiz) {
  "use strict";
  const { $ } = Raiz.utilidades;
  const { ahoraIso, hoyIso } = Raiz.fechas;
  const { seccionTareas, abrirPanelTareas, montarHechas: montarHechasCon, montarEliminarTareas } = Raiz.componentes;
  const { ordenarTareas, agruparTareas } = Raiz.huerta.modelo;
  const { hacerTarea, eliminarTarea } = Raiz.huerta.repositorio;
  const { hrefHuerta } = Raiz.huerta.lista;
  const { aQueCorresponde } = Raiz.huerta.pendientes;
  const { confirmarEliminar } = Raiz.huerta.historial;

  // Última lista de tareas que se abrió: la de una ficha ("CUL-01") o la de todas. Allí vuelve el formulario al editar
  let ultimaLista = "tareas";
  const hrefVolver = () => hrefHuerta(ultimaLista);

  const hrefEditar = (codigo) => `${hrefHuerta(codigo)}/editar`;

  // Contenido de la sección "Tareas" en la ficha de un cultivo o de una cama
  const tareasDeFicha = (codigo, tareas, { soloLectura = false } = {}) => seccionTareas(ordenarTareas(tareas, hoyIso()), {
    hrefEditar, hrefNueva: `#/huerta/tarea-nueva/${encodeURIComponent(codigo)}`, soloLectura
  });

  const montarHechas = (contenedor) => montarHechasCon(contenedor, (codigo) => hacerTarea(codigo, hoyIso(), ahoraIso()));

  // Conecta las tareas del panel abierto. lista: "tareas", o el código de la ficha
  function montarTareas(contenedor, tareas, lista) {
    ultimaLista = lista;
    montarHechas(contenedor);
    montarEliminarTareas(contenedor, tareas, (tarea, { titulo, mensaje }) =>
      confirmarEliminar(lista, titulo, mensaje, () => eliminarTarea(tarea)));
  }

  // #/huerta/tareas. huerta: lo que devuelve leerHuerta
  function abrirTareas(huerta) {
    const grupos = agruparTareas(huerta, hoyIso());
    abrirPanelTareas(grupos, {
      titulo: "Tareas de la huerta",
      tituloPestana: "Tareas · Huerta · Raíz",
      textoEnPausa: "Su cultivo terminó o su cama está dada de baja. Vuelven si lo reabres o la reactivas.",
      hrefCerrar: "#/huerta",
      hrefNueva: "#/huerta/tarea-nueva",
      hrefEditar,
      lugar: aQueCorresponde
    });
    const { pendientes, enPausa, terminadas } = grupos;
    montarTareas($("#panel"), [...pendientes, ...enPausa, ...terminadas].map((r) => r.tarea), "tareas");
  }

  Raiz.huerta.tareas = { tareasDeFicha, montarHechas, montarTareas, abrirTareas, hrefVolver };
})(window.Raiz = window.Raiz || {});

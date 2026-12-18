/* js/modulos/animales/tareas.js
   Tareas de Animales con el componente compartido: todas en el panel, las de una ficha, los botones "Hecha" y "Eliminar",
   y el formulario. Una tarea es de un lote (LOT-NN) o de todos los animales, nunca de nadie. */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso } = Raiz.fechas;
  const { seccionTareas, abrirPanelTareas, montarHechas: montarHechasCon, montarEliminarTareas, abrirPanelFormularioTarea } = Raiz.componentes;
  const { ordenarTareas } = Raiz.huerta.modelo;
  const { TODOS_LOS_ANIMALES, agruparTareas } = Raiz.animales.modelo;
  const { validarTarea } = Raiz.animales.validaciones;
  const { proponerCodigoTarea, guardarTarea, eliminarTarea, hacerTarea } = Raiz.animales.repositorio;
  const { hrefLote } = Raiz.animales.lista;
  const { confirmarEliminar } = Raiz.animales.historial;

  // Última lista de tareas que se abrió: la de una ficha ("LOT-01") o la de todas. Allí vuelve el formulario al editar
  let ultimaLista = "tareas";

  const hrefEditar = (codigo) => `${hrefLote(codigo)}/editar`;

  // Enlace al lote, o todos los animales. renglon: de agruparTareas
  const aQueCorresponde = ({ fila }) => (fila ? `<a href="${hrefLote(fila.lote.codigo)}">${escaparHtml(fila.lote.nombre)}</a>` : "Todos los animales");

  // Contenido de la sección "Tareas" en la ficha de un lote. Terminado: en pausa y sin botones
  const tareasDeFicha = (codigo, tareas, { soloLectura = false } = {}) => seccionTareas(ordenarTareas(tareas, hoyIso()), {
    hrefEditar, hrefNueva: `#/animales/tarea-nueva/${encodeURIComponent(codigo)}`, soloLectura
  });

  const montarHechas = (contenedor) => montarHechasCon(contenedor, (codigo) => hacerTarea(codigo, hoyIso(), ahoraIso()));

  // Conecta las tareas del panel abierto. lista: "tareas", o el código del lote
  function montarTareas(contenedor, tareas, lista) {
    ultimaLista = lista;
    montarHechas(contenedor);
    montarEliminarTareas(contenedor, tareas, (tarea, { titulo, mensaje }) =>
      confirmarEliminar(lista, titulo, mensaje, () => eliminarTarea(tarea)));
  }

  // #/animales/tareas. animales: lo que devuelve leerAnimales
  function abrirTareas(animales) {
    const grupos = agruparTareas(animales, hoyIso());
    abrirPanelTareas(grupos, {
      titulo: "Tareas de los animales",
      tituloPestana: "Tareas · Animales · Raíz",
      textoEnPausa: "Su lote está terminado. Vuelven si lo reabres.",
      hrefCerrar: "#/animales",
      hrefNueva: "#/animales/tarea-nueva",
      hrefEditar,
      lugar: aQueCorresponde
    });
    const { pendientes, enPausa, terminadas } = grupos;
    montarTareas($("#panel"), [...pendientes, ...enPausa, ...terminadas].map((r) => r.tarea), "tareas");
  }

  /* ---------- Formulario ---------- */

  // Todos los animales y los lotes activos. El lote actual sale siempre, aunque esté terminado
  function opcionesReferencia({ filas }, elegida) {
    const opcion = (codigo, texto) =>
      `<option value="${escaparHtml(codigo)}" ${codigo === elegida ? "selected" : ""}>${escaparHtml(texto)}</option>`;
    const lotes = filas.filter(({ lote }) => !lote.cierre || lote.codigo === elegida)
      .map(({ lote }) => opcion(lote.codigo, `${lote.nombre} · ${lote.codigo}${lote.cierre ? " (terminado)" : ""}`));
    return `${opcion(TODOS_LOS_ANIMALES, "Todos los animales")}${lotes.length ? `<optgroup label="Lotes">${lotes.join("")}</optgroup>` : ""}`;
  }

  // tarea: null para crear. referencia: el lote ya elegido, o null
  function abrirFormularioTarea(tarea, animales, referencia = null) {
    const deDonde = tarea ? hrefLote(ultimaLista) : referencia && hrefLote(referencia);
    abrirPanelFormularioTarea(tarea, {
      opcionesReferencia: opcionesReferencia(animales, tarea ? tarea.referencia : referencia || TODOS_LOS_ANIMALES),
      ejemplo: "Limpiar el galpón",
      hrefCerrar: deDonde || "#/animales",
      // Una tarea nueva de todos los animales se ve en la lista de todas, aunque falte mucho para su fecha
      hrefAlGuardar: deDonde || "#/animales/tareas",
      validar: validarTarea,
      proponerCodigo: proponerCodigoTarea,
      guardarTarea
    });
  }

  Raiz.animales.tareas = { tareasDeFicha, montarHechas, montarTareas, abrirTareas, abrirFormularioTarea };
})(window.Raiz = window.Raiz || {});

/* js/modulos/huerta/formulario-tarea.js
   Formulario de tarea de Huerta, con el componente compartido. Sirve para toda la huerta, una cama o un cultivo. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;
  const { abrirPanelFormularioTarea } = Raiz.componentes;
  const { validarTarea } = Raiz.huerta.validaciones;
  const { proponerCodigoTarea, guardarTarea } = Raiz.huerta.repositorio;
  const { hrefHuerta, tituloCultivo } = Raiz.huerta.lista;
  const { hrefVolver } = Raiz.huerta.tareas;

  // Camas en uso y cultivos activos. La referencia actual sale siempre, aunque su cultivo haya terminado
  function opcionesReferencia({ camas, filas }, elegida) {
    const opcion = (codigo, texto) =>
      `<option value="${escaparHtml(codigo)}" ${codigo === elegida ? "selected" : ""}>${escaparHtml(texto)}</option>`;
    const grupo = (titulo, opciones) => (opciones.length ? `<optgroup label="${titulo}">${opciones.join("")}</optgroup>` : "");
    return `
      <option value="">Toda la huerta</option>
      ${grupo("Camas", camas.filter(({ cama }) => !cama.baja || cama.codigo === elegida)
        .map(({ cama }) => opcion(cama.codigo, `${cama.nombre} · ${cama.codigo}${cama.baja ? " (dada de baja)" : ""}`)))}
      ${grupo("Cultivos", filas.filter(({ cultivo }) => !cultivo.cierre || cultivo.codigo === elegida)
        .map(({ cultivo, cama }) => opcion(cultivo.codigo,
          `${tituloCultivo(cultivo)} · ${cultivo.cierre ? "Terminado" : cama ? cama.nombre : "Semillero"} · ${cultivo.codigo}`)))}`;
  }

  // tarea: null para crear. referencia: el cultivo o la cama ya elegidos, o null
  function abrirFormularioTarea(tarea, huerta, referencia = null) {
    const deDonde = tarea ? hrefVolver() : referencia && hrefHuerta(referencia);
    abrirPanelFormularioTarea(tarea, {
      opcionesReferencia: opcionesReferencia(huerta, tarea ? tarea.referencia : referencia),
      ejemplo: "Cambiar trampas de babosas",
      hrefCerrar: deDonde || "#/huerta",
      // Una tarea nueva sin cultivo ni cama se ve en la lista de todas, aunque falte mucho para su fecha
      hrefAlGuardar: deDonde || "#/huerta/tareas",
      validar: validarTarea,
      proponerCodigo: proponerCodigoTarea,
      guardarTarea
    });
  }

  Raiz.huerta.formularioTarea = { abrirFormularioTarea };
})(window.Raiz = window.Raiz || {});

/* js/modulos/huerta/formulario-tarea.js
   Formulario de tarea en el panel: crear y editar. Sirve para toda la huerta, una cama o un cultivo. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { campoTexto, campoEnvoltura, leerFormulario, mostrarErrores } = Raiz.componentes;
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

  // Ya se hizo y no se repite: puede seguir sin fecha
  const estaTerminada = (tarea) => Boolean(tarea) && !tarea.fecha;

  function formularioTarea(tarea, huerta, referencia, hrefCerrar) {
    const v = tarea || { referencia, fecha: hoyIso() };
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">${tarea ? "Editar tarea" : "Nueva tarea"}</h2>
      </header>
      <form id="formulario-tarea" class="formulario" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        <fieldset>
          ${campoTexto("texto", "¿Qué hay que hacer? *", v.texto, { ancho: true, atributos: `autocomplete="off" placeholder="Por ejemplo: Cambiar trampas de babosas"` })}
          ${campoEnvoltura("referencia", "¿Para qué es?",
            `<select id="campo-referencia" name="referencia">${opcionesReferencia(huerta, v.referencia)}</select>`, { ancho: true })}
          ${campoEnvoltura("fecha", estaTerminada(tarea) ? "Fecha" : "Fecha *",
            `<input id="campo-fecha" name="fecha" type="date" value="${v.fecha ?? ""}">`,
            { ayuda: estaTerminada(tarea) ? "Ponle una fecha si hay que volver a hacerla." : "" })}
          ${campoEnvoltura("repetirCadaDias", "Repetir cada cuántos días",
            `<input id="campo-repetirCadaDias" name="repetirCadaDias" type="number" min="1" step="1" inputmode="numeric" value="${v.repetirCadaDias ?? ""}">`,
            { ayuda: "Vacío si es una sola vez. Se cuenta desde el día en que la haces." })}
        </fieldset>
        <div class="formulario-acciones">
          <a class="boton" href="${hrefCerrar}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Guardar</button>
        </div>
      </form>`;
  }

  async function guardarFormulario(formulario, original, hrefAlGuardar) {
    const { texto, referencia, fecha, repetirCadaDias } = leerFormulario(formulario);
    // Si ahora se repite, necesita una fecha desde la cual empezar
    const errores = validarTarea({ texto, fecha, repetirCadaDias }, { terminada: estaTerminada(original) && repetirCadaDias === null });
    $$('input[type="number"], input[type="date"]', formulario).forEach((control) => {
      if (control.validity.badInput) errores[control.name] = control.type === "date" ? "Fecha no válida." : "Escribe solo números.";
    });
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return;

    const ahora = ahoraIso();
    // El código se calcula al guardar: otra pestaña pudo crear una tarea mientras tanto
    const base = original || { codigo: await proponerCodigoTarea(), hechas: [], creado: ahora };
    await guardarTarea({
      ...base, texto, referencia, fecha,
      repetirCadaDias: repetirCadaDias === null ? null : Number(repetirCadaDias),
      actualizado: ahora
    });
    navegar(hrefAlGuardar);
  }

  // tarea: null para crear. referencia: el cultivo o la cama ya elegidos, o null
  function abrirFormularioTarea(tarea, huerta, referencia = null) {
    const deDonde = tarea ? hrefVolver() : referencia && hrefHuerta(referencia);
    const hrefCerrar = deDonde || "#/huerta";
    abrirPanel(formularioTarea(tarea, huerta, referencia, hrefCerrar), `${tarea ? "Editar tarea" : "Nueva tarea"} · Raíz`, hrefCerrar);
    const formulario = $("#formulario-tarea");
    $("#campo-texto", formulario).focus();

    const guardar = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (guardar.disabled) return; // un doble toque no guarda dos veces
      guardar.disabled = true;
      try {
        // Una tarea nueva sin cultivo ni cama se ve en la lista de todas, aunque falte mucho para su fecha
        await guardarFormulario(formulario, tarea, deDonde || "#/huerta/tareas");
      } catch (error) {
        console.error("Raíz: no se pudo guardar la tarea.", error);
        const general = $("#error-general", formulario);
        general.textContent = "No se pudo guardar. Intenta de nuevo.";
        general.hidden = false;
      } finally {
        guardar.disabled = false;
      }
    });
  }

  Raiz.huerta.formularioTarea = { abrirFormularioTarea };
})(window.Raiz = window.Raiz || {});

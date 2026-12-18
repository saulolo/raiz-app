/* js/componentes/tareas.js
   Tareas escritas por el usuario: lista, panel con todas, botones "Hecha" y "Eliminar", y formulario.
   Las rutas, los textos del lugar y lo que guarda en la base llegan del módulo. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso, formatearFecha } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel, confirmar } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { campoTexto, campoEnvoltura, leerFormulario, mostrarErrores, seccionFicha, lineaHistorial, botonEliminar, textoVacio } = Raiz.componentes;

  /* ---------- Piezas, también para "Lo que toca hacer" ---------- */

  function insigniaFecha({ tipo, fecha, cuando }) {
    if (tipo === "urgente") return `<span class="insignia insignia-urgente">Urgente</span>`;
    const texto = { atrasada: `Atrasado · ${formatearFecha(fecha)}`, hoy: "Hoy", futura: formatearFecha(fecha) }[cuando];
    return `<span class="insignia insignia-tarea-${cuando}">${texto}</span>`;
  }

  const botonHecha = ({ codigo, texto }) =>
    `<button type="button" class="boton" data-hecha="${escaparHtml(codigo)}" aria-label="Hecha: ${escaparHtml(texto)}">Hecha</button>`;

  /* ---------- Listas ---------- */

  const textoRepeticion = (dias) => (dias === 1 ? "Se repite cada día" : `Se repite cada ${dias} días`);

  // renglones: [{ tarea, texto, fecha, cuando, … }]. hrefEditar(codigo) → ruta. lugar(renglon) → HTML de a qué corresponde, o null.
  // enPausa: no toca hacerla, así que va sin "Hecha" y con la fecha sin color. soloLectura: en pausa y sin botones
  const listaTareas = (renglones, { hrefEditar, lugar = null, soloLectura = false, enPausa = soloLectura }) => `
    <ol class="historial tareas">
      ${renglones.map((r) => {
        const { codigo, hechas, repetirCadaDias } = r.tarea;
        return `
        <li data-tarea="${escaparHtml(codigo)}">
          <div class="historial-encabezado">
            <strong>${escaparHtml(r.texto)}</strong>
            ${r.fecha ? insigniaFecha(enPausa ? { ...r, cuando: "futura" } : r) : `<span class="insignia">Terminada</span>`}
          </div>
          ${lugar ? `<p class="pendiente-donde">${lugar(r)}</p>` : ""}
          ${r.fecha && repetirCadaDias ? `<p>${textoRepeticion(repetirCadaDias)}</p>` : ""}
          ${lineaHistorial("Hecha por última vez", hechas.length ? formatearFecha(hechas[hechas.length - 1]) : null)}
          ${soloLectura ? "" : `
          <div class="tarea-acciones">
            ${!enPausa && r.fecha ? botonHecha(r.tarea) : ""}
            <a href="${hrefEditar(codigo)}" aria-label="Editar ${escaparHtml(r.texto)}">Editar</a>
            ${botonEliminar("data-eliminar-tarea", codigo, `la tarea ${r.texto}`)}
          </div>`}
        </li>`;
      }).join("")}
    </ol>`;

  // Contenido de la sección "Tareas" de una ficha
  function seccionTareas(renglones, { hrefEditar, hrefNueva, soloLectura = false }) {
    return `
      ${renglones.length ? listaTareas(renglones, { hrefEditar, soloLectura }) : textoVacio("Todavía no hay tareas.")}
      ${soloLectura ? "" : `<p class="enlace-tarea"><a href="${hrefNueva}">+ Tarea</a></p>`}`;
  }

  // Panel con todas las tareas de un módulo. grupos: { pendientes, enPausa, terminadas }, cada uno con sus renglones
  function abrirPanelTareas({ pendientes, enPausa, terminadas }, { titulo, tituloPestana, textoEnPausa, hrefCerrar, hrefNueva, hrefEditar, lugar }) {
    const lista = (renglones, opciones = {}) => listaTareas(renglones, { hrefEditar, lugar, ...opciones });
    abrirPanel(`
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar tareas">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">${titulo}</h2>
        <span class="panel-acciones"><a class="boton boton-primario" href="${hrefNueva}">+ Tarea</a></span>
      </header>
      <div class="ficha">
        ${seccionFicha("Pendientes", pendientes.length ? lista(pendientes) : textoVacio("No hay tareas pendientes."))}
        ${enPausa.length ? seccionFicha("En pausa", `
          <p class="ayuda">${textoEnPausa}</p>
          ${lista(enPausa, { enPausa: true })}`) : ""}
        ${terminadas.length ? seccionFicha("Hechas", lista(terminadas)) : ""}
      </div>`, tituloPestana, hrefCerrar);
  }

  /* ---------- Botones ---------- */

  async function marcarComoHecha(boton, hacer) {
    boton.disabled = true; // un doble toque no la marca dos veces
    try {
      await hacer(boton.dataset.hecha);
    } catch (error) {
      console.error("Raíz: no se pudo marcar la tarea.", error);
      boton.disabled = false;
      await confirmar({ titulo: "No se pudo marcar la tarea", mensaje: "Intenta de nuevo.", textoAceptar: "Entendido", soloAceptar: true });
      return;
    }
    navegar(location.hash);
  }

  // hacer(codigo): marca la tarea en la base
  const montarHechas = (contenedor, hacer) => $$("[data-hecha]", contenedor)
    .forEach((boton) => boton.addEventListener("click", () => marcarComoHecha(boton, hacer)));

  // confirmarYEliminar(tarea, { titulo, mensaje }): pide la confirmación, borra y vuelve a pintar
  function montarEliminarTareas(contenedor, tareas, confirmarYEliminar) {
    $$("[data-eliminar-tarea]", contenedor).forEach((boton) => boton.addEventListener("click", () => {
      const tarea = tareas.find((t) => t.codigo === boton.dataset.eliminarTarea);
      confirmarYEliminar(tarea, {
        titulo: "¿Eliminar esta tarea?",
        mensaje: `Se borrará «${tarea.texto}», con las fechas en que se hizo. No se puede deshacer.`
      });
    }));
  }

  /* ---------- Formulario ---------- */

  // Ya se hizo y no se repite: puede seguir sin fecha
  const estaTerminada = (tarea) => Boolean(tarea) && !tarea.fecha;

  function htmlFormularioTarea(tarea, { opcionesReferencia, ejemplo, hrefCerrar }) {
    const v = tarea || { fecha: hoyIso() };
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">${tarea ? "Editar tarea" : "Nueva tarea"}</h2>
      </header>
      <form id="formulario-tarea" class="formulario" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        <fieldset>
          ${campoTexto("texto", "¿Qué hay que hacer? *", v.texto, { ancho: true, atributos: `autocomplete="off" placeholder="Por ejemplo: ${escaparHtml(ejemplo)}"` })}
          ${campoEnvoltura("referencia", "¿Para qué es?",
            `<select id="campo-referencia" name="referencia">${opcionesReferencia}</select>`, { ancho: true })}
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

  async function guardarFormulario(formulario, original, { validar, proponerCodigo, guardarTarea, hrefAlGuardar }) {
    const { texto, referencia, fecha, repetirCadaDias } = leerFormulario(formulario);
    // Si ahora se repite, necesita una fecha desde la cual empezar
    const errores = validar({ texto, fecha, repetirCadaDias }, { terminada: estaTerminada(original) && repetirCadaDias === null });
    $$('input[type="number"], input[type="date"]', formulario).forEach((control) => {
      if (control.validity.badInput) errores[control.name] = control.type === "date" ? "Fecha no válida." : "Escribe solo números.";
    });
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return;

    const ahora = ahoraIso();
    // El código se calcula al guardar: otra pestaña pudo crear una tarea mientras tanto
    const base = original || { codigo: await proponerCodigo(), hechas: [], creado: ahora };
    await guardarTarea({
      ...base, texto, referencia, fecha,
      repetirCadaDias: repetirCadaDias === null ? null : Number(repetirCadaDias),
      actualizado: ahora
    });
    navegar(hrefAlGuardar);
  }

  // tarea: null para crear. opcionesReferencia: los <option> de a qué corresponde, con la actual elegida; la vacía se guarda como null.
  // validar(datos, { terminada }) → errores
  function abrirPanelFormularioTarea(tarea, { opcionesReferencia, ejemplo, hrefCerrar, hrefAlGuardar, validar, proponerCodigo, guardarTarea }) {
    abrirPanel(htmlFormularioTarea(tarea, { opcionesReferencia, ejemplo, hrefCerrar }), `${tarea ? "Editar tarea" : "Nueva tarea"} · Raíz`, hrefCerrar);
    const formulario = $("#formulario-tarea");
    $("#campo-texto", formulario).focus();

    const guardar = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (guardar.disabled) return; // un doble toque no guarda dos veces
      guardar.disabled = true;
      try {
        await guardarFormulario(formulario, tarea, { validar, proponerCodigo, guardarTarea, hrefAlGuardar });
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

  Object.assign(Raiz.componentes, {
    insigniaFecha, botonHecha, seccionTareas, abrirPanelTareas, montarHechas, montarEliminarTareas, abrirPanelFormularioTarea
  });
})(window.Raiz = window.Raiz || {});

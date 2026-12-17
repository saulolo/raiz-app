/* js/modulos/huerta/tareas.js
   Tareas escritas por el usuario: todas en el panel, las de una ficha, y los botones "Hecha" y "Eliminar". */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso, formatearFecha } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel, confirmar } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { seccionFicha, lineaHistorial, botonEliminar, textoVacio } = Raiz.componentes;
  const { ordenarTareas, agruparTareas } = Raiz.huerta.modelo;
  const { hacerTarea, eliminarTarea } = Raiz.huerta.repositorio;
  const { hrefHuerta } = Raiz.huerta.lista;
  const { aQueCorresponde, insigniaFecha, botonHecha } = Raiz.huerta.pendientes;
  const { confirmarEliminar } = Raiz.huerta.historial;

  // Última lista de tareas que se abrió: la de una ficha ("CUL-01") o la de todas. Allí vuelve el formulario al editar
  let ultimaLista = "tareas";
  const hrefVolver = () => hrefHuerta(ultimaLista);

  const textoRepeticion = (dias) => (dias === 1 ? "Se repite cada día" : `Se repite cada ${dias} días`);

  // renglones: [{ tarea, texto, fecha, cuando, fila, cama }]. conLugar: dice a qué corresponde. enPausa: no toca hacerla, así que
  // va sin "Hecha" y con la fecha sin color. soloLectura: en pausa y sin botones
  const listaTareas = (renglones, { conLugar = false, soloLectura = false, enPausa = soloLectura } = {}) => `
    <ol class="historial tareas">
      ${renglones.map((r) => {
        const { codigo, hechas, repetirCadaDias } = r.tarea;
        return `
        <li data-tarea="${escaparHtml(codigo)}">
          <div class="historial-encabezado">
            <strong>${escaparHtml(r.texto)}</strong>
            ${r.fecha ? insigniaFecha(enPausa ? { ...r, cuando: "futura" } : r) : `<span class="insignia">Terminada</span>`}
          </div>
          ${conLugar ? `<p class="pendiente-donde">${aQueCorresponde(r)}</p>` : ""}
          ${r.fecha && repetirCadaDias ? `<p>${textoRepeticion(repetirCadaDias)}</p>` : ""}
          ${lineaHistorial("Hecha por última vez", hechas.length ? formatearFecha(hechas[hechas.length - 1]) : null)}
          ${soloLectura ? "" : `
          <div class="tarea-acciones">
            ${!enPausa && r.fecha ? botonHecha(r.tarea) : ""}
            <a href="${hrefHuerta(codigo)}/editar" aria-label="Editar ${escaparHtml(r.texto)}">Editar</a>
            ${botonEliminar("data-eliminar-tarea", codigo, `la tarea ${r.texto}`)}
          </div>`}
        </li>`;
      }).join("")}
    </ol>`;

  // Contenido de la sección "Tareas" en la ficha de un cultivo o de una cama
  function tareasDeFicha(codigo, tareas, { soloLectura = false } = {}) {
    return `
      ${tareas.length ? listaTareas(ordenarTareas(tareas, hoyIso()), { soloLectura }) : textoVacio("Todavía no hay tareas.")}
      ${soloLectura ? "" : `<p class="enlace-tarea"><a href="#/huerta/tarea-nueva/${encodeURIComponent(codigo)}">+ Tarea</a></p>`}`;
  }

  async function marcarComoHecha(boton) {
    boton.disabled = true; // un doble toque no la marca dos veces
    try {
      await hacerTarea(boton.dataset.hecha, hoyIso(), ahoraIso());
    } catch (error) {
      console.error("Raíz: no se pudo marcar la tarea.", error);
      boton.disabled = false;
      await confirmar({ titulo: "No se pudo marcar la tarea", mensaje: "Intenta de nuevo.", textoAceptar: "Entendido", soloAceptar: true });
      return;
    }
    navegar(location.hash);
  }

  const montarHechas = (contenedor) => $$("[data-hecha]", contenedor)
    .forEach((boton) => boton.addEventListener("click", () => marcarComoHecha(boton)));

  // Conecta las tareas del panel abierto. lista: "tareas", o el código de la ficha
  function montarTareas(contenedor, tareas, lista) {
    ultimaLista = lista;
    montarHechas(contenedor);
    $$("[data-eliminar-tarea]", contenedor).forEach((boton) => boton.addEventListener("click", () => {
      const tarea = tareas.find((t) => t.codigo === boton.dataset.eliminarTarea);
      confirmarEliminar(lista, "¿Eliminar esta tarea?",
        `Se borrará «${tarea.texto}», con las fechas en que se hizo. No se puede deshacer.`, () => eliminarTarea(tarea));
    }));
  }

  // #/huerta/tareas. huerta: lo que devuelve leerHuerta
  function abrirTareas(huerta) {
    const { pendientes, enPausa, terminadas } = agruparTareas(huerta, hoyIso());
    abrirPanel(`
      <header class="panel-encabezado">
        <a class="boton-icono" href="#/huerta" aria-label="Cerrar tareas">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">Tareas de la huerta</h2>
        <span class="panel-acciones"><a class="boton boton-primario" href="#/huerta/tarea-nueva">+ Tarea</a></span>
      </header>
      <div class="ficha">
        ${seccionFicha("Pendientes", pendientes.length ? listaTareas(pendientes, { conLugar: true }) : textoVacio("No hay tareas pendientes."))}
        ${enPausa.length ? seccionFicha("En pausa", `
          <p class="ayuda">Su cultivo terminó o su cama está dada de baja. Vuelven si lo reabres o la reactivas.</p>
          ${listaTareas(enPausa, { conLugar: true, enPausa: true })}`) : ""}
        ${terminadas.length ? seccionFicha("Hechas", listaTareas(terminadas, { conLugar: true })) : ""}
      </div>`, "Tareas · Huerta · Raíz", "#/huerta");
    montarTareas($("#panel"), [...pendientes, ...enPausa, ...terminadas].map((r) => r.tarea), "tareas");
  }

  Raiz.huerta.tareas = { tareasDeFicha, montarHechas, montarTareas, abrirTareas, hrefVolver };
})(window.Raiz = window.Raiz || {});

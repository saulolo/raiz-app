/* js/modulos/dosificacion/filtros.js
   Filtros del historial: buscador, chips por módulo, y listas de fecha, insumo, lugar y actividad. Guardan en el estado. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { hoyIso } = Raiz.fechas;
  const { opcionesLista } = Raiz.componentes;
  const { MODULOS_LUGAR, ACTIVIDADES_HISTORIAL, FECHAS_HISTORIAL } = Raiz.dosificacion.modelo;
  const estado = Raiz.dosificacion.estado;

  // [[código, "Nombre · código"]] sin repetir, por nombre
  function paresDe(filas, par) {
    const pares = new Map(filas.map(par).filter(([codigo]) => codigo));
    return [...pares].sort(([, a], [, b]) => a.localeCompare(b, "es", { numeric: true }));
  }
  const insumosDe = (filas) => paresDe(filas, ({ aplicacion, nombre, borrado }) =>
    [aplicacion.codigoInsumo, borrado ? `${nombre} (ya no está en Insumos)` : `${nombre} · ${aplicacion.codigoInsumo}`]);
  const lugaresDe = (filas, modulo) => paresDe(filas.filter((f) => modulo === "todos" || f.modulo === modulo), ({ lugar }) => [lugar.codigo, `${lugar.nombre} · ${lugar.codigo}`]);

  const selector = (clave, etiqueta, vacia, pares) => `
    <label class="filtro-select">
      <span>${etiqueta}</span>
      <select data-filtro="${clave}">${opcionesLista(null, [["todos", vacia], ...pares], estado.filtros[clave])}</select>
    </label>`;

  function barraFiltros(filas) {
    const { filtros } = estado;
    const insumos = insumosDe(filas);
    const lugares = lugaresDe(filas, filtros.modulo);
    // Lo elegido pudo desaparecer del historial: no se deja un filtro que no se ve
    if (!insumos.some(([codigo]) => codigo === filtros.insumo)) filtros.insumo = "todos";
    if (!lugares.some(([codigo]) => codigo === filtros.lugar)) filtros.lugar = "todos";
    const fecha = (clave, etiqueta) => `
      <label class="filtro-select" data-zona-rango ${filtros.fecha === "rango" ? "" : "hidden"}>
        <span>${etiqueta}</span><input type="date" data-filtro="${clave}" max="${hoyIso()}" value="${filtros[clave]}">
      </label>`;
    return `
      <div class="filtros filtros-historial">
        <label class="buscador">
          <span class="solo-lectores">Buscar en el historial</span>
          <input id="buscar-historial" type="search" placeholder="Buscar por producto, lugar o motivo…  ( / )" value="${escaparHtml(filtros.texto)}" autocomplete="off">
        </label>
        <div class="chips-filtro" role="group" aria-label="Filtrar por módulo">
          ${Object.entries({ todos: "Todos", ...MODULOS_LUGAR }).map(([clave, etiqueta]) =>
            `<button type="button" class="chip-filtro" data-modulo="${clave}" aria-pressed="${clave === filtros.modulo}">${etiqueta}</button>`).join("")}
        </div>
        <div class="filtros-selectores">
          <label class="filtro-select"><span>Fecha</span>
            <select data-filtro="fecha">${opcionesLista(null, Object.entries(FECHAS_HISTORIAL), filtros.fecha)}</select>
          </label>
          ${fecha("desde", "Desde")}
          ${fecha("hasta", "Hasta")}
          ${selector("insumo", "Insumo", "Todos", insumos)}
          ${selector("lugar", "Lugar", "Todos", lugares)}
          ${selector("actividad", "Actividad", "Todas", Object.entries(ACTIVIDADES_HISTORIAL))}
        </div>
      </div>`;
  }

  // Cada cambio actualiza estado.filtros y llama a alCambiar()
  function montarFiltros(contenedor, filas, alCambiar) {
    const { filtros } = estado;
    const buscador = $("#buscar-historial", contenedor);
    buscador.addEventListener("input", () => { filtros.texto = buscador.value; alCambiar(); });
    $$("[data-filtro]", contenedor).forEach((control) => control.addEventListener("change", () => {
      filtros[control.dataset.filtro] = control.value;
      if (control.dataset.filtro === "fecha") $$("[data-zona-rango]", contenedor).forEach((z) => { z.hidden = control.value !== "rango"; });
      alCambiar();
    }));
    // La lista de lugares sigue al módulo
    $$("[data-modulo]", contenedor).forEach((boton) => boton.addEventListener("click", () => {
      filtros.modulo = boton.dataset.modulo;
      $$("[data-modulo]", contenedor).forEach((b) => b.setAttribute("aria-pressed", String(b === boton)));
      const lugares = lugaresDe(filas, filtros.modulo);
      if (!lugares.some(([codigo]) => codigo === filtros.lugar)) filtros.lugar = "todos";
      $('[data-filtro="lugar"]', contenedor).innerHTML = opcionesLista(null, [["todos", "Todos"], ...lugares], filtros.lugar);
      alCambiar();
    }));
  }

  Raiz.dosificacion.filtros = { barraFiltros, montarFiltros };
})(window.Raiz = window.Raiz || {});

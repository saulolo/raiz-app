/* js/modulos/insumos/filtros.js
   Buscador, chips de categoría, selectores de subtipo (con una categoría elegida) y veredicto, e interruptor
   "Solo con alerta". Guardan los valores en el estado de Insumos. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { icono } = Raiz.iconos;
  const { CATEGORIAS, SUBTIPOS, VEREDICTOS } = Raiz.insumos.modelo;
  const { estado } = Raiz.insumos;

  // [clave, etiqueta] → <option>…, empezando por la opción de "todos"
  const opciones = (todos, pares, elegido) => [todos, ...pares].map(([clave, etiqueta]) =>
    `<option value="${clave}" ${clave === elegido ? "selected" : ""}>${escaparHtml(etiqueta)}</option>`).join("");

  const opcionesSubtipo = (categoria, elegido) => opciones(["todos", "Todos"], Object.entries(SUBTIPOS[categoria] || {}), elegido);

  const selector = (id, etiqueta, contenido, oculto = false) => `
    <label class="filtro-select" ${oculto ? "hidden" : ""}>
      <span>${etiqueta}</span>
      <select id="${id}">${contenido}</select>
    </label>`;

  function barraFiltros() {
    const { texto, categoria, subtipo, veredicto, soloAlerta } = estado.filtros;
    const chips = [["todas", "Todas", null], ...Object.entries(CATEGORIAS).map(([clave, c]) => [clave, c.nombre, c.icono])];
    return `
      <div class="filtros">
        <label class="buscador">
          <span class="solo-lectores">Buscar por plaga o cultivo</span>
          <input id="buscar-insumos" type="search" placeholder="Buscar por plaga o cultivo…  ( / )"
                 value="${escaparHtml(texto)}" autocomplete="off">
        </label>
        <div class="chips-filtro chips-categoria" role="group" aria-label="Filtrar por categoría">
          ${chips.map(([clave, etiqueta, nombreIcono]) => `
            <button type="button" class="chip-filtro chip-filtro-categoria cat-${clave}" data-categoria="${clave}"
                    aria-pressed="${clave === categoria}">${nombreIcono ? icono(nombreIcono) : ""}${escaparHtml(etiqueta)}</button>`).join("")}
        </div>
        <div class="filtros-selectores">
          ${selector("filtro-subtipo", "Subtipo", opcionesSubtipo(categoria, subtipo), categoria === "todas")}
          ${selector("filtro-veredicto", "Veredicto", opciones(["todos", "Todos"], Object.entries(VEREDICTOS), veredicto))}
          <label class="interruptor">
            <input id="solo-alerta" type="checkbox" ${soloAlerta ? "checked" : ""}>
            <span class="interruptor-pista" aria-hidden="true"></span>
            <span>Solo con alerta</span>
          </label>
        </div>
      </div>`;
  }

  // Conecta los controles: cada cambio actualiza estado.filtros y llama a alCambiar()
  function montarFiltros(contenedor, alCambiar) {
    const buscador = $("#buscar-insumos", contenedor);
    buscador.addEventListener("input", () => {
      estado.filtros.texto = buscador.value;
      alCambiar();
    });
    const subtipo = $("#filtro-subtipo", contenedor);
    $$("[data-categoria]", contenedor).forEach((boton) => boton.addEventListener("click", () => {
      const categoria = boton.dataset.categoria;
      // Al cambiar de categoría, el subtipo vuelve a "Todos"
      Object.assign(estado.filtros, { categoria, subtipo: "todos" });
      $$("[data-categoria]", contenedor).forEach((b) => b.setAttribute("aria-pressed", String(b === boton)));
      subtipo.innerHTML = opcionesSubtipo(categoria, "todos");
      subtipo.closest(".filtro-select").hidden = categoria === "todas";
      alCambiar();
    }));
    const alElegir = (id, clave) => {
      const control = $(`#${id}`, contenedor);
      control.addEventListener("change", () => {
        estado.filtros[clave] = control.value;
        alCambiar();
      });
    };
    alElegir("filtro-subtipo", "subtipo");
    alElegir("filtro-veredicto", "veredicto");
    const alerta = $("#solo-alerta", contenedor);
    alerta.addEventListener("change", () => {
      estado.filtros.soloAlerta = alerta.checked;
      alCambiar();
    });
  }

  Raiz.insumos.filtros = { barraFiltros, montarFiltros };
})(window.Raiz = window.Raiz || {});

/* js/modulos/arboles/filtros.js
   Buscador, chips de especie, lista de estados e interruptor "Solo con alerta", con el mismo estilo que Insumos. Guardan los valores en el estado de Árboles. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { icono } = Raiz.iconos;
  const { ESTADOS, ESPECIES } = Raiz.arboles.modelo;
  const { estado } = Raiz.arboles;

  // Solo las especies que hay en la finca, en el orden de ESPECIES
  function especiesPresentes(filas) {
    const presentes = new Set(filas.map((f) => f.arbol.especie));
    return Object.entries(ESPECIES).filter(([clave]) => presentes.has(clave));
  }

  function barraFiltros(filas) {
    const especies = especiesPresentes(filas);
    // Si ya no queda ningún árbol de la especie elegida, no se deja un filtro que no se ve en la lista
    if (!especies.some(([clave]) => clave === estado.filtros.especie)) estado.filtros.especie = "todas";
    const { texto, estado: estadoElegido, especie, soloAlerta } = estado.filtros;
    const estados = [["todos", "Todos"], ...Object.entries(ESTADOS), ["baja", "Dados de baja"]];
    return `
      <div class="filtros">
        <label class="buscador">
          <span class="solo-lectores">Buscar por nombre, lugar o plaga</span>
          <input id="buscar-arboles" type="search" placeholder="Buscar por nombre, lugar o plaga…  ( / )"
                 value="${escaparHtml(texto)}" autocomplete="off">
        </label>
        <div class="chips-filtro chips-categoria chips-especie" role="group" aria-label="Filtrar por especie">
          ${[["todas", "Todas"], ...especies].map(([clave, etiqueta]) => `
            <button type="button" class="chip-filtro chip-filtro-categoria esp-${clave}" data-especie="${clave}"
                    aria-pressed="${clave === especie}">${clave === "todas" ? "" : icono("arbol")}${etiqueta}</button>`).join("")}
        </div>
        <div class="filtros-selectores">
          <label class="filtro-select">
            <span>Estado</span>
            <select id="filtro-estado">
              ${estados.map(([clave, etiqueta]) =>
                `<option value="${clave}" ${clave === estadoElegido ? "selected" : ""}>${etiqueta}</option>`).join("")}
            </select>
          </label>
          <label class="interruptor">
            <input id="solo-alerta-arboles" type="checkbox" ${soloAlerta ? "checked" : ""}>
            <span class="interruptor-pista" aria-hidden="true"></span>
            <span>Solo con alerta</span>
          </label>
        </div>
      </div>`;
  }

  // Conecta los controles: cada cambio actualiza estado.filtros y llama a alCambiar()
  function montarFiltros(contenedor, alCambiar) {
    const buscador = $("#buscar-arboles", contenedor);
    buscador.addEventListener("input", () => {
      estado.filtros.texto = buscador.value;
      alCambiar();
    });
    $$("[data-especie]", contenedor).forEach((boton) => boton.addEventListener("click", () => {
      estado.filtros.especie = boton.dataset.especie;
      $$("[data-especie]", contenedor).forEach((b) => b.setAttribute("aria-pressed", String(b === boton)));
      alCambiar();
    }));
    const selector = $("#filtro-estado", contenedor);
    selector.addEventListener("change", () => {
      estado.filtros.estado = selector.value;
      alCambiar();
    });
    const alerta = $("#solo-alerta-arboles", contenedor);
    alerta.addEventListener("change", () => {
      estado.filtros.soloAlerta = alerta.checked;
      alCambiar();
    });
  }

  Raiz.arboles.filtros = { barraFiltros, montarFiltros };
})(window.Raiz = window.Raiz || {});

/* js/modulos/arboles/filtros.js
   Buscador, chips de estado, lista de especies e interruptor "Solo con alerta". Guardan los valores en el estado de Árboles. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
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
    const opciones = [["todos", "Todos"], ...Object.entries(ESTADOS), ["baja", "Dados de baja"]];
    return `
      <div class="filtros">
        <label class="buscador">
          <span class="solo-lectores">Buscar por nombre, lugar o plaga</span>
          <input id="buscar-arboles" type="search" placeholder="Buscar por nombre, lugar o plaga…  ( / )"
                 value="${escaparHtml(texto)}" autocomplete="off">
        </label>
        <div class="chips-filtro" role="group" aria-label="Filtrar por estado">
          ${opciones.map(([clave, etiqueta]) => `
            <button type="button" class="chip-filtro chip-filtro-${clave}" data-estado="${clave}"
                    aria-pressed="${clave === estadoElegido}">${etiqueta}</button>`).join("")}
        </div>
        <label class="filtro-especie">
          <span>Especie</span>
          <select id="filtro-especie">
            <option value="todas">Todas</option>
            ${especies.map(([clave, etiqueta]) =>
              `<option value="${clave}" ${clave === especie ? "selected" : ""}>${etiqueta}</option>`).join("")}
          </select>
        </label>
        <label class="interruptor">
          <input id="solo-alerta-arboles" type="checkbox" ${soloAlerta ? "checked" : ""}>
          <span class="interruptor-pista" aria-hidden="true"></span>
          <span>Solo con alerta</span>
        </label>
      </div>`;
  }

  // Conecta los controles: cada cambio actualiza estado.filtros y llama a alCambiar()
  function montarFiltros(contenedor, alCambiar) {
    const buscador = $("#buscar-arboles", contenedor);
    buscador.addEventListener("input", () => {
      estado.filtros.texto = buscador.value;
      alCambiar();
    });
    $$("[data-estado]", contenedor).forEach((boton) => boton.addEventListener("click", () => {
      estado.filtros.estado = boton.dataset.estado;
      $$("[data-estado]", contenedor).forEach((b) => b.setAttribute("aria-pressed", String(b === boton)));
      alCambiar();
    }));
    const especie = $("#filtro-especie", contenedor);
    especie.addEventListener("change", () => {
      estado.filtros.especie = especie.value;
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

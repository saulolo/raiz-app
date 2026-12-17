/* js/modulos/huerta/filtros.js
   Buscador, chips de estado, lista de especies e interruptor "Solo con alerta". Guardan los valores en el estado de Huerta. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { ESTADOS } = Raiz.arboles.modelo;
  const { ESPECIES_HUERTA } = Raiz.huerta.modelo;
  const { estado } = Raiz.huerta;

  // Solo las especies que se han sembrado, en el orden de ESPECIES_HUERTA
  function especiesPresentes(filas) {
    const presentes = new Set(filas.map((f) => f.cultivo.especie));
    return Object.entries(ESPECIES_HUERTA).filter(([clave]) => presentes.has(clave));
  }

  // Sin cultivos no hay nada que filtrar: no sale la barra ni queda un filtro puesto que no se ve
  function barraFiltros(filas) {
    if (!filas.length) {
      estado.filtros = { ...estado.SIN_FILTROS };
      return "";
    }
    const especies = especiesPresentes(filas);
    // Si ya no queda ningún cultivo de la especie elegida, no se deja un filtro que no se ve en la lista
    if (!especies.some(([clave]) => clave === estado.filtros.especie)) estado.filtros.especie = "todas";
    const { texto, estado: estadoElegido, especie, soloAlerta } = estado.filtros;
    const opciones = [["todos", "Todos"], ...Object.entries(ESTADOS), ["terminados", "Terminados"]];
    return `
      <div class="filtros">
        <label class="buscador">
          <span class="solo-lectores">Buscar por cultivo, cama o plaga</span>
          <input id="buscar-huerta" type="search" placeholder="Buscar por cultivo, cama o plaga…  ( / )"
                 value="${escaparHtml(texto)}" autocomplete="off">
        </label>
        <div class="chips-filtro" role="group" aria-label="Filtrar por estado">
          ${opciones.map(([clave, etiqueta]) => `
            <button type="button" class="chip-filtro chip-filtro-${clave}" data-estado="${clave}" aria-pressed="${estadoElegido === clave}">${etiqueta}</button>`).join("")}
        </div>
        <label class="filtro-especie">
          <span>Especie</span>
          <select id="filtro-especie-huerta">
            <option value="todas">Todas</option>
            ${especies.map(([clave, etiqueta]) =>
              `<option value="${clave}" ${clave === especie ? "selected" : ""}>${etiqueta}</option>`).join("")}
          </select>
        </label>
        <label class="interruptor">
          <input id="solo-alerta-huerta" type="checkbox" ${soloAlerta ? "checked" : ""}>
          <span class="interruptor-pista" aria-hidden="true"></span>
          <span>Solo con alerta</span>
        </label>
      </div>`;
  }

  // Conecta los controles, si los hay: cada cambio actualiza estado.filtros y llama a alCambiar()
  function montarFiltros(contenedor, alCambiar) {
    const buscador = $("#buscar-huerta", contenedor);
    if (!buscador) return;
    buscador.addEventListener("input", () => {
      estado.filtros.texto = buscador.value;
      alCambiar();
    });
    $$("[data-estado]", contenedor).forEach((boton) => boton.addEventListener("click", () => {
      estado.filtros.estado = boton.dataset.estado;
      $$("[data-estado]", contenedor).forEach((b) => b.setAttribute("aria-pressed", String(b === boton)));
      alCambiar();
    }));
    const especie = $("#filtro-especie-huerta", contenedor);
    especie.addEventListener("change", () => {
      estado.filtros.especie = especie.value;
      alCambiar();
    });
    const alerta = $("#solo-alerta-huerta", contenedor);
    alerta.addEventListener("change", () => {
      estado.filtros.soloAlerta = alerta.checked;
      alCambiar();
    });
  }

  Raiz.huerta.filtros = { barraFiltros, montarFiltros };
})(window.Raiz = window.Raiz || {});

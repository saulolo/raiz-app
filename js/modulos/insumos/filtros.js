/* js/modulos/insumos/filtros.js
   Buscador, chips de veredicto e interruptor "Solo con alerta". Guardan los valores en el estado de Insumos. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { VEREDICTOS } = Raiz.insumos.modelo;
  const { estado } = Raiz.insumos;

  function barraFiltros() {
    const { texto, veredicto, soloAlerta } = estado.filtros;
    const opciones = [["todos", "Todos"], ...Object.entries(VEREDICTOS)];
    return `
      <div class="filtros">
        <label class="buscador">
          <span class="solo-lectores">Buscar por plaga o cultivo</span>
          <input id="buscar-insumos" type="search" placeholder="Buscar por plaga o cultivo…  ( / )"
                 value="${escaparHtml(texto)}" autocomplete="off">
        </label>
        <div class="chips-filtro" role="group" aria-label="Filtrar por veredicto">
          ${opciones.map(([clave, etiqueta]) => `
            <button type="button" class="chip-filtro chip-filtro-${clave}" data-veredicto="${clave}"
                    aria-pressed="${clave === veredicto}">${etiqueta}</button>`).join("")}
        </div>
        <label class="interruptor">
          <input id="solo-alerta" type="checkbox" ${soloAlerta ? "checked" : ""}>
          <span class="interruptor-pista" aria-hidden="true"></span>
          <span>Solo con alerta</span>
        </label>
      </div>`;
  }

  // Conecta los controles: cada cambio actualiza estado.filtros y llama a alCambiar()
  function montarFiltros(contenedor, alCambiar) {
    const buscador = $("#buscar-insumos", contenedor);
    buscador.addEventListener("input", () => {
      estado.filtros.texto = buscador.value;
      alCambiar();
    });
    $$("[data-veredicto]", contenedor).forEach((boton) => boton.addEventListener("click", () => {
      estado.filtros.veredicto = boton.dataset.veredicto;
      $$("[data-veredicto]", contenedor).forEach((b) => b.setAttribute("aria-pressed", String(b === boton)));
      alCambiar();
    }));
    const alerta = $("#solo-alerta", contenedor);
    alerta.addEventListener("change", () => {
      estado.filtros.soloAlerta = alerta.checked;
      alCambiar();
    });
  }

  Raiz.insumos.filtros = { barraFiltros, montarFiltros };
})(window.Raiz = window.Raiz || {});

/* js/modulos/arboles/campos.js
   Controles de botones grandes para los formularios de Árboles: elegir una o varias opciones, estado, prioridad y plagas. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { campoTexto } = Raiz.componentes;
  const { ESTADOS, PRIORIDADES, PLAGAS } = Raiz.arboles.modelo;

  // Opciones como botones. opciones: { clave: "Etiqueta" }. elegidas: claves marcadas. varias: casillas en vez de una sola
  function grupoOpciones(nombre, etiqueta, opciones, elegidas = [], { varias = false, ayuda = "" } = {}) {
    return `
      <div class="campo campo-ancho" data-campo="${nombre}" role="group" aria-labelledby="etiqueta-${nombre}">
        <span class="etiqueta-grupo" id="etiqueta-${nombre}">${etiqueta}</span>
        <div class="opciones">
          ${Object.entries(opciones).map(([clave, texto]) => `
            <label class="opcion opcion-${clave}">
              <input type="${varias ? "checkbox" : "radio"}" name="${nombre}" value="${clave}" ${elegidas.includes(clave) ? "checked" : ""}>
              <span>${escaparHtml(texto)}</span>
            </label>`).join("")}
        </div>
        ${ayuda ? `<small class="ayuda">${ayuda}</small>` : ""}
        <small class="error-campo" id="error-${nombre}" aria-live="polite"></small>
      </div>`;
  }

  const campoEstado = (elegido) => grupoOpciones("estado", "Estado", ESTADOS, [elegido]);
  const campoPrioridad = (elegida) => grupoOpciones("prioridad", "Prioridad", PRIORIDADES, [elegida]);

  // "Sin plaga" + una casilla por plaga + el texto de "Otra"
  function campoPlagas(etiqueta, { plagas, otraPlaga }) {
    return `
      ${grupoOpciones("plagas", etiqueta, { ninguna: "Sin plaga", ...PLAGAS }, plagas.length ? plagas : ["ninguna"], { varias: true })}
      <div id="zona-otra-plaga" class="campo-ancho" ${plagas.includes("otra") ? "" : "hidden"}>
        ${campoTexto("otraPlaga", "¿Cuál otra?", otraPlaga, { atributos: `autocomplete="off"` })}
      </div>`;
  }

  // "Sin plaga" y las demás se excluyen; "Otra" muestra su campo de texto
  function montarPlagas(formulario) {
    const casillas = $$('input[name="plagas"]', formulario);
    const ninguna = casillas.find((c) => c.value === "ninguna");
    const otra = casillas.find((c) => c.value === "otra");
    casillas.forEach((casilla) => casilla.addEventListener("change", () => {
      if (casilla === ninguna) casillas.forEach((c) => { c.checked = c === ninguna; });
      else ninguna.checked = !casillas.some((c) => c !== ninguna && c.checked);
      $("#zona-otra-plaga", formulario).hidden = !otra.checked;
    }));
  }

  // → { plagas: ["arriera"], otraPlaga } ([] = sin plaga). datos: lo que devolvió leerFormulario
  function leerPlagas(formulario, datos) {
    const plagas = $$('input[name="plagas"]:checked', formulario).map((c) => c.value).filter((clave) => clave !== "ninguna");
    return { plagas, otraPlaga: plagas.includes("otra") ? datos.otraPlaga : null };
  }

  Raiz.arboles.campos = { grupoOpciones, campoEstado, campoPrioridad, campoPlagas, montarPlagas, leerPlagas };
})(window.Raiz = window.Raiz || {});

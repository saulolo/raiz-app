/* js/componentes/opciones.js
   Opciones como botones grandes para los formularios: elegir una o varias, y las plagas vistas. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { campoTexto } = Raiz.componentes;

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

  // "Sin plaga" + una casilla por plaga + el texto de "Otra". catalogo: { clave: "Etiqueta" } del módulo, con "otra"
  function campoPlagas(etiqueta, catalogo, { plagas, otraPlaga }) {
    return `
      ${grupoOpciones("plagas", etiqueta, { ninguna: "Sin plaga", ...catalogo }, plagas.length ? plagas : ["ninguna"], { varias: true })}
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

  Object.assign(Raiz.componentes, { grupoOpciones, campoPlagas, montarPlagas, leerPlagas });
})(window.Raiz = window.Raiz || {});

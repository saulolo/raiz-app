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

  // Nombres y textos del campo de plagas. Un módulo puede pasar otros a las tres funciones (Animales: problemas).
  // campo y campoOtra: claves de los datos. claveOtra: la opción del catálogo que pide escribir cuál
  const CAMPO_PLAGAS = { campo: "plagas", campoOtra: "otraPlaga", claveOtra: "otra", textoNinguna: "Sin plaga", textoOtra: "¿Cuál otra?" };

  // "Sin plaga" + una casilla por plaga + el texto de "Otra". catalogo: { clave: "Etiqueta" } del módulo, con la clave de "Otra".
  // actual: { plagas, otraPlaga }, con los nombres de la configuración
  function campoPlagas(etiqueta, catalogo, actual, { campo, campoOtra, claveOtra, textoNinguna, textoOtra } = CAMPO_PLAGAS) {
    const elegidas = actual[campo];
    return `
      ${grupoOpciones(campo, etiqueta, { ninguna: textoNinguna, ...catalogo }, elegidas.length ? elegidas : ["ninguna"], { varias: true })}
      <div id="zona-otra-plaga" class="campo-ancho" ${elegidas.includes(claveOtra) ? "" : "hidden"}>
        ${campoTexto(campoOtra, textoOtra, actual[campoOtra], { atributos: `autocomplete="off"` })}
      </div>`;
  }

  // "Sin plaga" y las demás se excluyen; "Otra" muestra su campo de texto
  function montarPlagas(formulario, { campo, claveOtra } = CAMPO_PLAGAS) {
    const casillas = $$(`input[name="${campo}"]`, formulario);
    const ninguna = casillas.find((c) => c.value === "ninguna");
    const otra = casillas.find((c) => c.value === claveOtra);
    casillas.forEach((casilla) => casilla.addEventListener("change", () => {
      if (casilla === ninguna) casillas.forEach((c) => { c.checked = c === ninguna; });
      else ninguna.checked = !casillas.some((c) => c !== ninguna && c.checked);
      $("#zona-otra-plaga", formulario).hidden = !otra.checked;
    }));
  }

  // → { plagas: ["arriera"], otraPlaga } ([] = sin plaga). datos: lo que devolvió leerFormulario
  function leerPlagas(formulario, datos, { campo, campoOtra, claveOtra } = CAMPO_PLAGAS) {
    const elegidas = $$(`input[name="${campo}"]:checked`, formulario).map((c) => c.value).filter((clave) => clave !== "ninguna");
    return { [campo]: elegidas, [campoOtra]: elegidas.includes(claveOtra) ? datos[campoOtra] : null };
  }

  Object.assign(Raiz.componentes, { grupoOpciones, campoPlagas, montarPlagas, leerPlagas });
})(window.Raiz = window.Raiz || {});

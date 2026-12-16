/* js/componentes/campo.js
   Campos de formulario (etiqueta, control, ayuda y error), lectura de valores y errores por campo con resumen arriba. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;

  function campoTexto(nombre, etiqueta, valor, { largo = false, ayuda = "", atributos = "", ancho = false } = {}) {
    const control = largo
      ? `<textarea id="campo-${nombre}" name="${nombre}" rows="3" ${atributos}>${escaparHtml(valor ?? "")}</textarea>`
      : `<input id="campo-${nombre}" name="${nombre}" type="text" value="${escaparHtml(valor ?? "")}" ${atributos}>`;
    return campoEnvoltura(nombre, etiqueta, control, { ayuda, ancho: ancho || largo });
  }

  function campoEnvoltura(nombre, etiqueta, control, { ayuda = "", ancho = false } = {}) {
    return `
      <div class="campo${ancho ? " campo-ancho" : ""}" data-campo="${nombre}">
        <label for="campo-${nombre}">${etiqueta}</label>
        ${control}
        ${ayuda ? `<small class="ayuda">${ayuda}</small>` : ""}
        <small class="error-campo" id="error-${nombre}" aria-live="polite"></small>
      </div>`;
  }

  // Valores del formulario con los vacíos convertidos en null
  function leerFormulario(formulario) {
    const datos = {};
    for (const [clave, valor] of new FormData(formulario).entries()) {
      const limpio = String(valor).trim();
      datos[clave] = limpio === "" ? null : limpio;
    }
    return datos;
  }

  // errores: { nombreCampo: "mensaje" }. Marca cada campo, llena #error-general y enfoca el primero
  function mostrarErrores(formulario, errores) {
    $$(".campo", formulario).forEach((campo) => {
      const nombre = campo.dataset.campo;
      const mensaje = errores[nombre] || "";
      campo.classList.toggle("con-error", Boolean(mensaje));
      $(`#error-${nombre}`, campo).textContent = mensaje;
      const control = $("input, select, textarea", campo);
      if (mensaje) control.setAttribute("aria-invalid", "true");
      else control.removeAttribute("aria-invalid");
    });
    const general = $("#error-general", formulario);
    const cantidad = Object.keys(errores).length;
    general.hidden = cantidad === 0;
    general.textContent = cantidad ? `Revisa ${cantidad === 1 ? "el campo marcado" : `los ${cantidad} campos marcados`}. No se guardó nada.` : "";
    if (cantidad) {
      const primero = $(`.campo.con-error input, .campo.con-error select, .campo.con-error textarea`, formulario);
      if (primero) primero.focus();
    }
  }

  Raiz.componentes = Raiz.componentes || {};
  Object.assign(Raiz.componentes, { campoTexto, campoEnvoltura, leerFormulario, mostrarErrores });
})(window.Raiz = window.Raiz || {});

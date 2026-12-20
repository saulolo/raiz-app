/* js/modulos/insumos/campos-dosis.js
   Renglones de la dosis por uso en el formulario de insumo: agregar, quitar y leer. Cada renglón lleva su número n.
   Sus controles no tienen name, para que leerFormulario no los guarde sueltos en el insumo. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { campoEnvoltura } = Raiz.componentes;
  const { UNIDADES_DOSIS, MEDIDAS_DOSIS, validarDosis } = Raiz.insumos.modelo;

  const VACIA = { uso: null, minimo: null, maximo: null, unidad: "ml", por: 1, medida: "L", nota: null };

  function htmlRenglon(n, dosis) {
    const id = (campo) => `dosis-${campo}-${n}`;
    const texto = (campo, etiqueta, ejemplo = "") => campoEnvoltura(id(campo), etiqueta,
      `<input id="campo-${id(campo)}" data-dosis="${campo}" type="text" autocomplete="off" placeholder="${ejemplo}" value="${escaparHtml(dosis[campo] ?? "")}">`, { ancho: true });
    const numero = (campo, etiqueta) => campoEnvoltura(id(campo), etiqueta,
      `<input id="campo-${id(campo)}" data-dosis="${campo}" type="number" min="0" step="any" inputmode="decimal" value="${dosis[campo] ?? ""}">`);
    const lista = (campo, etiqueta, pares) => campoEnvoltura(id(campo), etiqueta,
      `<select id="campo-${id(campo)}" data-dosis="${campo}">${pares.map(([valor, t]) => `<option value="${valor}" ${valor === dosis[campo] ? "selected" : ""}>${t}</option>`).join("")}</select>`);
    return `
      <div class="renglon-dosis" data-renglon="${n}" role="group" aria-label="Dosis para un uso">
        ${texto("uso", "Uso *", "Por ejemplo: Cítricos")}
        ${numero("minimo", "Cantidad *")}
        ${numero("maximo", "Hasta (si es un rango)")}
        ${lista("unidad", "Unidad *", UNIDADES_DOSIS.map((u) => [u, u === "ml" ? "ml (cc)" : u]))}
        ${numero("por", "Por cada *")}
        ${lista("medida", "De qué *", Object.entries(MEDIDAS_DOSIS))}
        ${texto("nota", "Nota (opcional)")}
        <button type="button" class="boton boton-peligro-suave quitar-dosis">Quitar esta dosis</button>
      </div>`;
  }

  // dosis: insumo.dosisEtiqueta
  const htmlCamposDosis = (dosis) => `
    <div class="campo-ancho">
      <span class="etiqueta-grupo">Dosis por uso</span>
      <small class="ayuda">Las que la calculadora puede usar: en agua o por m², copiadas de la etiqueta.</small>
      <div class="renglones-dosis" id="renglones-dosis">${dosis.map((d, i) => htmlRenglon(i + 1, d)).join("")}</div>
      <button type="button" class="boton" id="agregar-dosis">+ Agregar dosis</button>
    </div>`;

  function montarCamposDosis(formulario) {
    const zona = $("#renglones-dosis", formulario);
    const agregar = $("#agregar-dosis", formulario);
    let ultimo = $$(".renglon-dosis", zona).length; // los números no se repiten aunque se quite un renglón
    agregar.addEventListener("click", () => {
      ultimo += 1;
      zona.insertAdjacentHTML("beforeend", htmlRenglon(ultimo, VACIA));
      $(`#campo-dosis-uso-${ultimo}`, zona).focus();
    });
    zona.addEventListener("click", (e) => {
      const quitar = e.target.closest(".quitar-dosis");
      if (!quitar) return;
      quitar.closest(".renglon-dosis").remove();
      agregar.focus();
    });
  }

  // → { dosis: lista para guardar, errores: { "dosis-uso-1": "mensaje" } }
  function leerCamposDosis(formulario) {
    const renglones = $$(".renglon-dosis", formulario);
    const control = (renglon, campo) => $(`[data-dosis="${campo}"]`, renglon);
    const dosis = renglones.map((renglon) => Object.fromEntries(Object.keys(VACIA).map((campo) => {
      const { type, value } = control(renglon, campo);
      const valor = value.trim();
      return [campo, valor === "" ? null : type === "number" ? Number(valor) : valor];
    })));
    const errores = {};
    validarDosis(dosis).forEach((suyos, i) => {
      const { renglon: n } = renglones[i].dataset;
      Object.entries(suyos).forEach(([campo, mensaje]) => { errores[`dosis-${campo}-${n}`] = mensaje; });
      // Un número ilegible llega vacío: en un máximo pasaría por "sin rango"
      $$('input[type="number"]', renglones[i]).forEach((c) => {
        if (c.validity.badInput) errores[`dosis-${c.dataset.dosis}-${n}`] = "Escribe solo números.";
      });
    });
    return { dosis, errores };
  }

  Raiz.insumos.camposDosis = { htmlCamposDosis, montarCamposDosis, leerCamposDosis };
})(window.Raiz = window.Raiz || {});

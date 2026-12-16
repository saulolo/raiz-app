/* js/componentes/ficha.js
   Piezas de una ficha de detalle: un dato (etiqueta y valor, o "Sin dato") y un grupo de datos con título. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;

  function dato(etiqueta, valor, { html = false, ancho = false } = {}) {
    const vacio = valor === null || valor === undefined || valor === "";
    const contenido = vacio ? `<span class="sin-dato">Sin dato</span>` : (html ? valor : escaparHtml(valor));
    return `<div class="dato${ancho ? " dato-ancho" : ""}"><dt>${etiqueta}</dt><dd>${contenido}</dd></div>`;
  }

  function grupoFicha(titulo, datos) {
    return `
      <section class="grupo-ficha">
        <h3>${titulo}</h3>
        <dl>${datos.join("")}</dl>
      </section>`;
  }

  Raiz.componentes = Raiz.componentes || {};
  Object.assign(Raiz.componentes, { dato, grupoFicha });
})(window.Raiz = window.Raiz || {});

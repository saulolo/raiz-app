/* js/componentes/ficha.js
   Piezas de una ficha de detalle: un dato (etiqueta y valor, o "Sin dato"), un grupo de datos con título,
   una sección de contenido libre, las alertas, las plagas activas y las piezas de los historiales. */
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

  // Sección con título y contenido libre (grupoFicha es solo para listas de datos)
  const seccionFicha = (titulo, contenido) => `
    <section class="grupo-ficha">
      <h3>${titulo}</h3>
      ${contenido}
    </section>`;

  // alertas: [{ texto, grave }]
  function listaAlertas(alertas) {
    if (!alertas.length) return "";
    return `
      <ul class="alertas-ficha" aria-label="Alertas">
        ${alertas.map((a) => `<li class="${a.grave ? "alerta-grave" : ""}">${escaparHtml(a.texto)}</li>`).join("")}
      </ul>`;
  }

  // nombres: los de las plagas (o los problemas) de la última revisión
  function plagasActivas(nombres, etiqueta = "Plagas activas") {
    if (!nombres.length) return "";
    return `<p class="plagas-activas">${etiqueta}: ${nombres.map((p) => `<span class="plaga">${escaparHtml(p)}</span>`).join("")}</p>`;
  }

  /* ---------- Historiales ---------- */

  // Línea "Etiqueta: valor", o nada si no hay valor
  function lineaHistorial(etiqueta, valor) {
    if (valor === null || valor === undefined || valor === "") return "";
    return `<p><span class="historial-etiqueta">${etiqueta}:</span> ${escaparHtml(valor)}</p>`;
  }

  // queEs: "la revisión del 15/12/2026", para los lectores de pantalla
  const botonEliminar = (atributo, id, queEs) =>
    `<button type="button" class="historial-eliminar" ${atributo}="${escaparHtml(id)}" aria-label="Eliminar ${escaparHtml(queEs)}">Eliminar</button>`;

  const textoVacio = (texto) => `<p class="sin-dato">${texto}</p>`;

  Raiz.componentes = Raiz.componentes || {};
  Object.assign(Raiz.componentes, { dato, grupoFicha, seccionFicha, listaAlertas, plagasActivas, lineaHistorial, botonEliminar, textoVacio });
})(window.Raiz = window.Raiz || {});

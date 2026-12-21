/* js/modulos/huerta/guia-bloques.js
   HTML de cada tipo de bloque de una guía de huerto (datos/guias/*.js). Todo texto pasa por escaparHtml. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;
  const { icono } = Raiz.iconos;
  const { partirTexto, textoPlano } = Raiz.huerta.guiaModelo;
  const { htmlImagen, htmlFigura } = Raiz.huerta.guiaFigura;

  // Texto con marcas → HTML: el texto se escapa y después se pintan la negrilla y la cursiva
  function htmlTexto(texto) {
    return partirTexto(texto).map(({ tipo, texto: parte }) => {
      const seguro = escaparHtml(parte);
      if (tipo === "negrilla") return `<strong>${seguro}</strong>`;
      if (tipo === "cursiva") return `<em>${seguro}</em>`;
      return seguro;
    }).join("");
  }

  const figura = (b, guia) => htmlFigura(b, { carpeta: guia.carpetaImagenes, htmlTexto });

  const tabla = ({ columnas, filas }) => `
    <div class="guia-tabla" role="region" tabindex="0" aria-label="${escaparHtml(`Tabla: ${columnas.map(textoPlano).join(", ")}`)}">
      <table>
        <thead><tr>${columnas.map((c) => `<th scope="col">${htmlTexto(c)}</th>`).join("")}</tr></thead>
        <tbody>${filas.map((fila) => `<tr>${fila.map((celda) => `<td>${htmlTexto(celda)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table>
    </div>`;

  // Título opcional de una lista o unos pasos, debajo del subtítulo
  const tituloBloque = (titulo) => (titulo ? `<h4 class="guia-bloque-titulo">${htmlTexto(titulo)}</h4>` : "");

  function lista({ titulo, estilo, items }) {
    const etiqueta = estilo === "numerada" ? "ol" : "ul";
    return `${tituloBloque(titulo)}<${etiqueta} class="guia-lista guia-lista-${escaparHtml(estilo)}">${items.map((i) => `<li>${htmlTexto(i)}</li>`).join("")}</${etiqueta}>`;
  }

  const pasos = ({ titulo, items }) => `
    ${tituloBloque(titulo)}
    <ol class="guia-pasos">
      ${items.map(({ numero, titulo, parrafos }) => `
        <li class="guia-paso">
          <span class="guia-paso-numero">${escaparHtml(numero)}</span>
          <div>
            <h4>${htmlTexto(titulo)}</h4>
            ${parrafos.map((p) => `<p>${htmlTexto(p)}</p>`).join("")}
          </div>
        </li>`).join("")}
    </ol>`;

  // Recomendación (verde, con la casa), advertencia (ámbar, con "!") y nota (neutra)
  const MARCA_RECUADRO = {
    recomendacion: () => icono("casa"),
    advertencia: () => `<span class="guia-signo" aria-hidden="true">!</span>`,
    nota: () => ""
  };
  const recuadro = ({ tipo, titulo, texto }) => `
    <aside class="guia-recuadro guia-${tipo}">
      <p class="guia-recuadro-titulo">${MARCA_RECUADRO[tipo]()}${htmlTexto(titulo)}</p>
      <p>${htmlTexto(texto)}</p>
    </aside>`;

  const fichas = ({ estilo, items }) =>
    `<ul class="guia-fichas guia-fichas-${escaparHtml(estilo)}">${items.map((i) => `<li>${htmlTexto(i)}</li>`).join("")}</ul>`;

  const rotacion = ({ grupos }) => `
    <ol class="guia-rotacion">
      ${grupos.map(({ titulo, texto }) => `<li><strong>${htmlTexto(titulo)}</strong><span>${htmlTexto(texto)}</span></li>`).join("")}
    </ol>`;

  // Lista de chequeo con viñetas: no son casillas, no reciben el foco
  const chequeo = ({ titulo, encabezado, items }) => `
    <div class="guia-chequeo">
      <h3>${htmlTexto(titulo)}</h3>
      <p class="guia-parrafo-pequeno">${htmlTexto(encabezado)}</p>
      <ul class="guia-lista guia-lista-chequeo">${items.map((i) => `<li>${htmlTexto(i)}</li>`).join("")}</ul>
    </div>`;

  const referencia = ({ titulo, datos, texto }) => `
    <div class="guia-referencia">
      <h3>${htmlTexto(titulo)}</h3>
      <ul>${datos.map(({ valor, nombre }) => `<li><strong>${htmlTexto(valor)}</strong><span>${htmlTexto(nombre)}</span></li>`).join("")}</ul>
      <p>${htmlTexto(texto)}</p>
    </div>`;

  // Cada muestra es un rótulo con el color de su recuadro
  const leyenda = ({ items }) => `
    <ul class="guia-leyenda">
      ${items.map(({ estilo, muestra, texto }) => `
        <li>
          <span class="guia-muestra guia-muestra-${escaparHtml(estilo)}">${htmlTexto(muestra)}</span>
          <span>${htmlTexto(texto)}</span>
        </li>`).join("")}
    </ul>`;

  const fuentes = (b, guia) => `
    <dl class="guia-fuentes">
      ${guia.fuentes.map(({ codigo, texto }) => `<div><dt>${escaparHtml(codigo)}</dt><dd>${htmlTexto(texto)}</dd></div>`).join("")}
    </dl>`;

  const PINTORES = {
    parrafo: ({ texto, estilo }) => `<p class="guia-parrafo guia-parrafo-${escaparHtml(estilo)}">${htmlTexto(texto)}</p>`,
    subtitulo: ({ texto }) => `<h3>${htmlTexto(texto)}</h3>`,
    tabla, lista, pasos, fichas, rotacion, chequeo, referencia, leyenda, fuentes, figura,
    recomendacion: recuadro, advertencia: recuadro, nota: recuadro,
    // Los enlaces que guarda el usuario: el contenedor sale vacío y guia-enlaces.js lo llena desde la base
    enlaces: () => `<div class="guia-enlaces" aria-live="polite"></div>`,
    // Con plegable: true sale cerrado, y su título abre y cierra el contenido
    grupo: (b, guia) => b.plegable
      ? `<details class="guia-grupo guia-plegable">
          <summary class="guia-plegable-titulo">${htmlTexto(b.titulo)}</summary>
          <div class="guia-plegable-contenido">${htmlBloques(b.bloques, guia)}</div>
        </details>`
      : `<div class="guia-grupo">${htmlBloques(b.bloques, guia)}</div>`,
    columnas: (b, guia) => `<div class="guia-columnas">${b.columnas.map((c) => `<div>${htmlBloques(c, guia)}</div>`).join("")}</div>`
  };

  // Un tipo de bloque desconocido no se pinta: la guía sigue legible
  function htmlBloques(bloques, guia) {
    return bloques.map((b) => (PINTORES[b.tipo] ? PINTORES[b.tipo](b, guia) : "")).join("");
  }

  Raiz.huerta = Raiz.huerta || {};
  Raiz.huerta.guiaBloques = { htmlTexto, htmlImagen, htmlBloques };
})(window.Raiz = window.Raiz || {});

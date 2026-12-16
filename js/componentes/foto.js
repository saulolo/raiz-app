/* js/componentes/foto.js
   Foto de un registro o un ícono si no hay (frasco por defecto; cada módulo puede pasar el suyo).
   Una imagen rota se reemplaza por ese mismo ícono. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;
  const { icono } = Raiz.iconos;

  function htmlFoto(url, clase, alt, iconoVacia = "frasco") {
    const vacia = `<span class="${clase} foto-vacia" role="img" aria-label="Sin foto">${icono(iconoVacia)}</span>`;
    if (!url) return vacia;
    return `<img class="${clase} foto-insumo" src="${escaparHtml(url)}" alt="${escaparHtml(alt)}" data-icono="${escaparHtml(iconoVacia)}" loading="lazy">`;
  }

  // Si la imagen no existe o falla, se reemplaza por su ícono (sin imagen rota).
  // Listener global en fase de captura: los eventos "error" de <img> no burbujean
  document.addEventListener("error", (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.classList.contains("foto-insumo")) return;
    const vacia = document.createElement("span");
    vacia.className = img.className.replace("foto-insumo", "foto-vacia");
    vacia.setAttribute("role", "img");
    vacia.setAttribute("aria-label", "Sin foto");
    vacia.innerHTML = icono(img.dataset.icono || "frasco");
    img.replaceWith(vacia);
  }, true);

  Raiz.componentes = Raiz.componentes || {};
  Raiz.componentes.htmlFoto = htmlFoto;
})(window.Raiz = window.Raiz || {});

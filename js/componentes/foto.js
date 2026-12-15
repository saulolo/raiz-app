/* js/componentes/foto.js
   Foto de un insumo o ícono de frasco si no hay. Una imagen rota se reemplaza por el ícono. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;
  const { icono } = Raiz.iconos;

  function htmlFoto(url, clase, alt) {
    const vacia = `<span class="${clase} foto-vacia" role="img" aria-label="Sin foto">${icono("frasco")}</span>`;
    if (!url) return vacia;
    return `<img class="${clase} foto-insumo" src="${escaparHtml(url)}" alt="${escaparHtml(alt)}" loading="lazy">`;
  }

  // Si la imagen no existe o falla, se reemplaza por el ícono de frasco (sin imagen rota).
  // Listener global en fase de captura: los eventos "error" de <img> no burbujean
  document.addEventListener("error", (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.classList.contains("foto-insumo")) return;
    const vacia = document.createElement("span");
    vacia.className = img.className.replace("foto-insumo", "foto-vacia");
    vacia.setAttribute("role", "img");
    vacia.setAttribute("aria-label", "Sin foto");
    vacia.innerHTML = icono("frasco");
    img.replaceWith(vacia);
  }, true);

  Raiz.componentes = Raiz.componentes || {};
  Raiz.componentes.htmlFoto = htmlFoto;
})(window.Raiz = window.Raiz || {});

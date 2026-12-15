/* js/nucleo/iconos.js
   icono(nombre): referencia a un <symbol id="i-nombre"> del sprite de index.html. */
(function (Raiz) {
  "use strict";

  function icono(nombre, clase = "icono") {
    return `<svg class="${clase}" aria-hidden="true"><use href="#i-${nombre}"/></svg>`;
  }

  Raiz.iconos = { icono };
})(window.Raiz = window.Raiz || {});

/* js/ui/aviso.js
   Aviso fijo en la parte de arriba (por ejemplo, cuando los datos solo viven en memoria). */
(function (Raiz) {
  "use strict";
  const { $ } = Raiz.utilidades;

  function mostrarAviso(texto) {
    const aviso = $("#aviso");
    aviso.textContent = texto;
    aviso.hidden = false;
    document.body.classList.add("con-aviso");
    const ajustarAlto = () => document.body.style.setProperty("--alto-aviso", `${aviso.offsetHeight}px`);
    ajustarAlto();
    window.addEventListener("resize", ajustarAlto);
  }

  Raiz.ui = Raiz.ui || {};
  Raiz.ui.mostrarAviso = mostrarAviso;
})(window.Raiz = window.Raiz || {});

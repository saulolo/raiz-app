/* js/ui/panel.js
   Panel lateral (escritorio) o pantalla completa (celular). Se cierra navegando a hrefCerrar. */
(function (Raiz) {
  "use strict";
  const { $ } = Raiz.utilidades;

  function abrirPanel(html, titulo, hrefCerrar) {
    const panel = document.createElement("div");
    panel.className = "panel";
    panel.id = "panel";
    panel.innerHTML = `
      <a class="panel-fondo" href="${hrefCerrar}" tabindex="-1" aria-hidden="true"></a>
      <aside class="panel-cuerpo" role="dialog" aria-modal="true" aria-labelledby="panel-titulo" tabindex="-1">
        ${html}
      </aside>`;
    document.body.appendChild(panel);
    document.body.classList.add("con-panel");
    if (titulo) document.title = titulo;
    $(".panel-cuerpo", panel).focus();
  }

  function cerrarPanel() {
    const panel = $("#panel");
    if (panel) panel.remove();
    document.body.classList.remove("con-panel");
  }

  // href al que navega Esc o un clic en el fondo; null si no hay panel abierto
  function hrefCerrarPanel() {
    const fondo = $("#panel .panel-fondo");
    return fondo ? fondo.getAttribute("href") : null;
  }

  Raiz.ui = Raiz.ui || {};
  Object.assign(Raiz.ui, { abrirPanel, cerrarPanel, hrefCerrarPanel });
})(window.Raiz = window.Raiz || {});

/* js/ui/modal.js
   Modal de confirmación propio (nunca confirm()): confirmar({ titulo, mensaje, … }) → Promise<boolean>. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;

  let modalAbierto = null; // función que cierra el modal actual

  function confirmar({ titulo, mensaje, textoAceptar = "Aceptar", textoCancelar = "Cancelar", peligro = false, soloAceptar = false, html = false }) {
    if (modalAbierto) modalAbierto(false);
    const anterior = document.activeElement;
    const modal = document.createElement("div");
    modal.className = "modal";
    modal.innerHTML = `
      <div class="modal-fondo" data-cancelar></div>
      <div class="modal-caja tarjeta" role="alertdialog" aria-modal="true" aria-labelledby="modal-titulo" aria-describedby="modal-mensaje">
        <h2 id="modal-titulo">${escaparHtml(titulo)}</h2>
        <div id="modal-mensaje" class="modal-mensaje">${html ? mensaje : `<p>${escaparHtml(mensaje)}</p>`}</div>
        <div class="modal-acciones">
          ${soloAceptar ? "" : `<button type="button" class="boton" data-cancelar>${escaparHtml(textoCancelar)}</button>`}
          <button type="button" class="boton ${peligro ? "boton-peligro" : "boton-primario"}" data-aceptar>${escaparHtml(textoAceptar)}</button>
        </div>
      </div>`;
    document.body.appendChild(modal);

    return new Promise((resolver) => {
      const cerrar = (resultado) => {
        modal.remove();
        modalAbierto = null;
        document.removeEventListener("keydown", alTeclear, true);
        if (anterior && anterior.isConnected) anterior.focus();
        resolver(resultado);
      };
      // Tab queda dentro del modal; Esc cancela
      const alTeclear = (e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          cerrar(false);
        } else if (e.key === "Tab") {
          const botones = $$("button", modal);
          const i = botones.indexOf(document.activeElement);
          e.preventDefault();
          botones[(i + (e.shiftKey ? -1 : 1) + botones.length) % botones.length].focus();
        }
      };
      modalAbierto = cerrar;
      document.addEventListener("keydown", alTeclear, true);
      $$("[data-cancelar]", modal).forEach((el) => el.addEventListener("click", () => cerrar(false)));
      $("[data-aceptar]", modal).addEventListener("click", () => cerrar(true));
      // Foco en la opción segura
      $(soloAceptar ? "[data-aceptar]" : "button[data-cancelar]", modal).focus();
    });
  }

  // Los atajos de teclado se ignoran mientras hay un modal abierto
  const hayModalAbierto = () => Boolean(modalAbierto);

  Raiz.ui = Raiz.ui || {};
  Object.assign(Raiz.ui, { confirmar, hayModalAbierto });
})(window.Raiz = window.Raiz || {});

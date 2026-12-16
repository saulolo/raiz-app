/* js/ui/modal.js
   Modal de confirmación propio (nunca confirm()): confirmar({ titulo, mensaje, … }) → Promise<boolean>. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;

  let modalAbierto = null; // función que cierra el modal actual

  // alAceptar(modal), opcional, para modales con campos: corre antes de cerrar, y si devuelve false el modal sigue abierto.
  // El foco empieza en [data-foco] si existe; si no, en la opción segura
  function confirmar({ titulo, mensaje, textoAceptar = "Aceptar", textoCancelar = "Cancelar", peligro = false, soloAceptar = false, html = false, alAceptar = null }) {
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
      const aceptar = $("[data-aceptar]", modal);
      // Tab queda dentro del modal; Esc cancela; Enter en un campo equivale a aceptar
      const alTeclear = (e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          cerrar(false);
        } else if (e.key === "Tab") {
          const controles = $$("button:not(:disabled), input, select, textarea", modal);
          const i = controles.indexOf(document.activeElement);
          e.preventDefault();
          controles[(i + (e.shiftKey ? -1 : 1) + controles.length) % controles.length].focus();
        } else if (e.key === "Enter" && e.target.tagName === "INPUT") {
          e.preventDefault();
          aceptar.click();
        }
      };
      modalAbierto = cerrar;
      document.addEventListener("keydown", alTeclear, true);
      $$("[data-cancelar]", modal).forEach((el) => el.addEventListener("click", () => cerrar(false)));
      aceptar.addEventListener("click", async () => {
        if (!alAceptar) return cerrar(true);
        aceptar.disabled = true; // un doble toque no guarda dos veces
        const listo = await alAceptar(modal);
        aceptar.disabled = false;
        if (listo !== false && modal.isConnected) cerrar(true);
      });
      ($("[data-foco]", modal) || $(soloAceptar ? "[data-aceptar]" : "button[data-cancelar]", modal)).focus();
    });
  }

  // Los atajos de teclado se ignoran mientras hay un modal abierto
  const hayModalAbierto = () => Boolean(modalAbierto);

  Raiz.ui = Raiz.ui || {};
  Object.assign(Raiz.ui, { confirmar, hayModalAbierto });
})(window.Raiz = window.Raiz || {});

/* js/ui/atajos.js
   Atajos de teclado: 1–8 (módulos) y Esc son fijos; los módulos registran los suyos (por ejemplo / y N),
   para toda la app o solo para cuando su pantalla está abierta. */
(function (Raiz) {
  "use strict";
  const { hayModalAbierto, MODULOS, alternarPanelMas, panelMasAbierto, hrefCerrarPanel } = Raiz.ui;
  const { navegar, leerRuta } = Raiz.router;

  const atajos = new Map(); // "tecla" (toda la app) o "modulo:tecla" → fn(evento)

  // registrarAtajo(["n", "N"], fn): fn corre fuera de campos de texto y sin modal abierto.
  // Con modulo ("arboles"), solo vale en esa pantalla y allí le gana al atajo general de la misma tecla
  function registrarAtajo(teclas, fn, modulo = null) {
    [].concat(teclas).forEach((tecla) => atajos.set(modulo ? `${modulo}:${tecla}` : tecla, fn));
  }

  function esCampoDeTexto(el) {
    if (!el) return false;
    if (el.isContentEditable) return true;
    if (el.tagName === "TEXTAREA" || el.tagName === "SELECT") return true;
    if (el.tagName !== "INPUT") return false;
    return !["checkbox", "radio", "button", "submit", "reset", "file", "range", "color"].includes(el.type);
  }

  function alPresionarTecla(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if (hayModalAbierto()) return; // el modal maneja sus propias teclas

    if (e.key === "Escape") {
      const hrefCerrar = hrefCerrarPanel();
      if (panelMasAbierto()) {
        alternarPanelMas(false);
      } else if (hrefCerrar) {
        e.preventDefault();
        navegar(hrefCerrar);
      } else if (esCampoDeTexto(document.activeElement)) {
        document.activeElement.blur();
      }
      return;
    }
    if (esCampoDeTexto(document.activeElement)) return;

    const modulo = MODULOS.find((m) => m.tecla === e.key);
    if (modulo) {
      e.preventDefault();
      navegar(`#/${modulo.ruta}`);
      return;
    }
    const atajo = atajos.get(`${leerRuta().modulo}:${e.key}`) || atajos.get(e.key);
    if (atajo) {
      e.preventDefault();
      atajo(e);
    }
  }

  function iniciarAtajos() {
    document.addEventListener("keydown", alPresionarTecla);
  }

  Raiz.ui = Raiz.ui || {};
  Object.assign(Raiz.ui, { registrarAtajo, iniciarAtajos });
})(window.Raiz = window.Raiz || {});

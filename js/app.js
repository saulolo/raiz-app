/* js/app.js
   Raíz · app de la finca. Solo el arranque: abrir base → sembrar → navegación → atajos → enrutar.
   El código de cada parte vive en js/ (ver el orden de carga en index.html). */
(function (Raiz) {
  "use strict";

  // En cada cambio de ruta: menú activo, "Más" cerrado y panel cerrado
  Raiz.router.alEnrutar((modulo) => {
    Raiz.ui.marcarActivo(modulo);
    Raiz.ui.alternarPanelMas(false);
    Raiz.ui.cerrarPanel();
  });

  async function iniciar() {
    Raiz.ui.construirNavegacion();
    const { enMemoria } = await Raiz.datos.abrir();
    if (enMemoria) {
      Raiz.ui.mostrarAviso("No se pudo abrir el almacenamiento del navegador. Los cambios no se guardarán al cerrar. Usa Chrome o Edge, fuera del modo privado.");
    }
    await Raiz.datos.sembrarSiHaceFalta();
    Raiz.ui.iniciarAtajos();
    Raiz.router.iniciar();
  }

  iniciar();
})(window.Raiz);

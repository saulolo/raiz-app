/* js/app.js
   Raíz · app de la finca. Solo el arranque: abrir base → sembrar → migrar insumos → completar campos → navegación → atajos → enrutar.
   El código de cada parte vive en js/ (ver el orden de carga en index.html). */
(function (Raiz) {
  "use strict";

  // En cada cambio de ruta: menú activo, "Más" cerrado, panel cerrado y foto ampliada cerrada
  Raiz.router.alEnrutar((modulo) => {
    Raiz.ui.marcarActivo(modulo);
    Raiz.ui.alternarPanelMas(false);
    Raiz.ui.cerrarPanel();
    Raiz.componentes.cerrarFotoAmpliada();
  });

  async function iniciar() {
    Raiz.ui.construirNavegacion();
    const { enMemoria, bloqueada } = await Raiz.datos.abrir();
    if (bloqueada) {
      Raiz.ui.mostrarAviso("Raíz se actualizó y hay otra pestaña con la versión anterior. Cierra las otras pestañas de Raíz y recarga. Mientras tanto, los cambios no se guardarán.");
    } else if (enMemoria) {
      Raiz.ui.mostrarAviso("No se pudo abrir el almacenamiento del navegador. Los cambios no se guardarán al cerrar. Usa Chrome o Edge, fuera del modo privado.");
    }
    await Raiz.datos.sembrarSiHaceFalta();
    await Raiz.respaldo.migrarInsumosSiHaceFalta();
    await Raiz.datos.completarSemilla();
    Raiz.ui.iniciarAtajos();
    Raiz.componentes.montarFotoAmpliada();
    Raiz.router.iniciar();
  }

  iniciar();
})(window.Raiz);

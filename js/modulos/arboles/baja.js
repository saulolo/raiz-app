/* js/modulos/arboles/baja.js
   Dar de baja un árbol (modal con motivo y fecha) y reactivarlo. No se borra: conserva su historial y su código. */
(function (Raiz) {
  "use strict";
  const { $ } = Raiz.utilidades;
  const { ahoraIso, hoyIso } = Raiz.fechas;
  const { confirmar } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { campoTexto, campoEnvoltura, leerFormulario, mostrarErrores } = Raiz.componentes;
  const { validarBaja } = Raiz.arboles.modelo;
  const { guardarBaja } = Raiz.arboles.repositorio;
  const { hrefArbol } = Raiz.arboles.lista;

  function contenidoModal(hoy) {
    return `
      <p>Sale de la lista y de las alertas, pero conserva su historial. Lo encuentras en el filtro «Dados de baja» y lo puedes reactivar.</p>
      <form id="formulario-baja" class="formulario-baja" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        ${campoTexto("motivo", "Motivo *", null, { atributos: `data-foco autocomplete="off" placeholder="Por ejemplo: se secó"` })}
        ${campoEnvoltura("fecha", "Fecha", `<input id="campo-fecha" name="fecha" type="date" max="${hoy}" value="${hoy}">`)}
      </form>`;
  }

  // → true si se guardó; false deja el modal abierto con los errores a la vista
  async function guardarDesdeModal(modal, arbol) {
    const formulario = $("#formulario-baja", modal);
    const { motivo, fecha } = leerFormulario(formulario);
    const errores = validarBaja({ motivo, fecha }, { hoy: hoyIso() });
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return false;
    try {
      await guardarBaja(arbol, { fecha, motivo }, ahoraIso());
      return true;
    } catch (error) {
      console.error("Raíz: no se pudo dar de baja el árbol.", error);
      const general = $("#error-general", formulario);
      general.textContent = "No se pudo guardar. Intenta de nuevo.";
      general.hidden = false;
      return false;
    }
  }

  async function darDeBaja(arbol) {
    const aceptado = await confirmar({
      titulo: `¿Dar de baja ${arbol.codigo} · ${arbol.nombre}?`,
      mensaje: contenidoModal(hoyIso()),
      html: true,
      textoAceptar: "Dar de baja",
      peligro: true,
      alAceptar: (modal) => guardarDesdeModal(modal, arbol)
    });
    if (aceptado) navegar(hrefArbol(arbol.codigo));
  }

  async function reactivar(arbol) {
    try {
      await guardarBaja(arbol, null, ahoraIso());
    } catch (error) {
      console.error("Raíz: no se pudo reactivar el árbol.", error);
      await confirmar({ titulo: "No se pudo reactivar", mensaje: "Intenta de nuevo.", textoAceptar: "Entendido", soloAceptar: true });
      return;
    }
    navegar(hrefArbol(arbol.codigo));
  }

  Raiz.arboles.baja = { darDeBaja, reactivar };
})(window.Raiz = window.Raiz || {});

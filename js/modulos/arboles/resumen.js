/* js/modulos/arboles/resumen.js
   Franja de resumen de Árboles: cuántos árboles activos están bueno, regular o malo (según su última revisión) y cuántos tienen
   alerta. Cada tarjeta filtra la lista al tocarla, con los mismos controles de la barra de filtros. */
(function (Raiz) {
  "use strict";
  const { $ } = Raiz.utilidades;
  const { htmlTarjetasResumen, montarResumen, marcarResumen, vieneDelModulo } = Raiz.componentes;
  const { ESTADOS } = Raiz.arboles.modelo;
  const { estado } = Raiz.arboles;

  const TONOS = { bueno: "bien", regular: "aviso", malo: "alerta" };

  // filas: las del módulo; solo cuentan los árboles activos
  function htmlResumen(filas) {
    const activos = filas.filter((f) => !f.arbol.baja);
    if (!activos.length) return "";
    const conAlerta = activos.filter((f) => f.alertas.length).length;
    return `
      <section class="resumen" aria-label="Resumen de Árboles">
        ${htmlTarjetasResumen([
          ...Object.entries(ESTADOS).map(([clave, etiqueta]) => ({
            clave, etiqueta, valor: activos.filter((f) => f.actual && f.actual.estado === clave).length, tono: TONOS[clave],
            ayuda: `Ver solo los árboles en estado ${etiqueta.toLowerCase()}`
          })),
          { clave: "alerta", etiqueta: "Con alerta", valor: conAlerta, tono: conAlerta ? "alerta" : "bien",
            ayuda: "Urgentes, o con una tarea atrasada o para hoy" }
        ])}
      </section>`;
  }

  // Toca el mismo control de la barra de filtros, para que filtros y tarjetas queden de acuerdo
  function montar(contenedor) {
    montarResumen(contenedor, {
      animar: !vieneDelModulo("arboles"),
      alTarjeta(clave) {
        if (clave === "alerta") return $("#solo-alerta-arboles", contenedor).click();
        $(`[data-estado="${estado.filtros.estado === clave ? "todos" : clave}"]`, contenedor).click();
      }
    });
  }

  const marcar = (contenedor) => marcarResumen(contenedor,
    (clave) => (clave === "alerta" ? estado.filtros.soloAlerta : estado.filtros.estado === clave));

  Raiz.arboles.resumen = { htmlResumen, montar, marcar };
})(window.Raiz = window.Raiz || {});

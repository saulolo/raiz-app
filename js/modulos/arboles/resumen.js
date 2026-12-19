/* js/modulos/arboles/resumen.js
   Franja de resumen de Árboles: cuántos árboles activos están bueno, regular o malo (según su última revisión) y cuántos tienen
   alerta, y una barra con los árboles de cada especie. Cada tarjeta y cada especie filtra la lista, con los mismos controles de los filtros. */
(function (Raiz) {
  "use strict";
  const { $ } = Raiz.utilidades;
  const { htmlTarjetasResumen, htmlBarraResumen, montarResumen, marcarResumen, vieneDelModulo } = Raiz.componentes;
  const { ESTADOS, contarPorEspecie } = Raiz.arboles.modelo;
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
        ${htmlBarraResumen(contarPorEspecie(filas).map(({ especie, etiqueta, total }) =>
          ({ clave: especie, etiqueta, valor: total, clase: `esp-${especie}` })), "Árboles por especie")}
      </section>`;
  }

  // Toca el mismo control de la barra de filtros, para que filtros y tarjetas queden de acuerdo
  function montar(contenedor) {
    montarResumen(contenedor, {
      animar: !vieneDelModulo("arboles"),
      alTarjeta(clave) {
        if (clave === "alerta") return $("#solo-alerta-arboles", contenedor).click();
        const selector = $("#filtro-estado", contenedor);
        selector.value = estado.filtros.estado === clave ? "todos" : clave;
        selector.dispatchEvent(new Event("change"));
      },
      alTramo: (especie) => $(`[data-especie="${estado.filtros.especie === especie ? "todas" : especie}"]`, contenedor).click()
    });
  }

  function marcar(contenedor) {
    const { estado: elegido, especie, soloAlerta } = estado.filtros;
    // Una especie que solo tiene árboles dados de baja no está en la barra
    const enBarra = $(`[data-tramo="${especie}"]`, contenedor) ? especie : null;
    marcarResumen(contenedor, (clave) => (clave === "alerta" ? soloAlerta : elegido === clave), enBarra);
  }

  Raiz.arboles.resumen = { htmlResumen, montar, marcar };
})(window.Raiz = window.Raiz || {});

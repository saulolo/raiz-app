/* js/modulos/insumos/resumen.js
   Franja de resumen de Insumos: tarjetas (vencidos, por vencer, por reponer y último recurso filtran la lista; lo invertido, no) y
   barra de categorías que filtra por categoría. Los números cuentan todos los insumos, no solo los filtrados. */
(function (Raiz) {
  "use strict";
  const { $ } = Raiz.utilidades;
  const { htmlTarjetasResumen, htmlBarraResumen, montarResumen, marcarResumen, vieneDelModulo } = Raiz.componentes;
  const { CATEGORIAS, resumirInsumos } = Raiz.insumos.modelo;
  const { estado } = Raiz.insumos;

  // Si cada tarjeta está activa según los filtros
  const ACTIVA = {
    vencido: (f) => f.vencimiento === "vencido",
    porVencer: (f) => f.vencimiento === "porVencer",
    porReponer: (f) => f.soloReponer,
    ultimoRecurso: (f) => f.veredicto === "ultimoRecurso"
  };

  function htmlResumen(filas) {
    if (!filas.length) return "";
    const r = resumirInsumos(filas);
    return `
      <section class="resumen" aria-label="Resumen de insumos">
        ${htmlTarjetasResumen([
          { clave: "vencido", etiqueta: r.vencidos === 1 ? "Vencido" : "Vencidos", valor: r.vencidos, tono: r.vencidos ? "alerta" : "bien" },
          { clave: "porVencer", etiqueta: "Por vencer", valor: r.porVencer, tono: r.porVencer ? "aviso" : "bien" },
          { clave: "porReponer", etiqueta: "Por reponer", valor: r.porReponer, tono: r.porReponer ? "aviso" : "bien", ayuda: "Agotados, o con el mínimo que elegiste" },
          { clave: "ultimoRecurso", etiqueta: "Último recurso", valor: r.ultimoRecurso, ayuda: "Químicos: solo si lo orgánico no alcanza" },
          { clave: "valorCompra", etiqueta: "Invertido en insumos", valor: r.valorCompra, formato: "dinero", filtra: false, tono: "bien",
            ayuda: `Suma del precio de compra: ${r.conPrecio} de ${r.total} insumos tienen precio` }
        ])}
        ${htmlBarraResumen(r.porCategoria.map(({ categoria, total }) =>
          ({ clave: categoria, etiqueta: CATEGORIAS[categoria].nombre, valor: total, clase: `cat-${categoria}` })), "Insumos por categoría")}
      </section>`;
  }

  // Cambia un control de los filtros como si lo tocara el usuario, para que la barra de filtros quede igual
  function elegirVeredicto(contenedor, valor) {
    const selector = $("#filtro-veredicto", contenedor);
    selector.value = valor;
    selector.dispatchEvent(new Event("change"));
  }

  // pintar(): vuelve a pintar la lista (y con ella, las marcas del resumen)
  function montar(contenedor, pintar) {
    montarResumen(contenedor, {
      animar: !vieneDelModulo("insumos"),
      alTarjeta(clave) {
        const filtros = estado.filtros;
        const activa = ACTIVA[clave](filtros);
        if (clave === "ultimoRecurso") return elegirVeredicto(contenedor, activa ? "todos" : "ultimoRecurso");
        if (clave === "porReponer") filtros.soloReponer = !activa;
        else filtros.vencimiento = activa ? "todos" : clave;
        pintar();
      },
      alTramo(categoria) {
        const destino = estado.filtros.categoria === categoria ? "todas" : categoria;
        $(`[data-categoria="${destino}"]`, contenedor).click();
      }
    });
  }

  function marcar(contenedor) {
    const filtros = estado.filtros;
    marcarResumen(contenedor, (clave) => ACTIVA[clave](filtros), filtros.categoria === "todas" ? null : filtros.categoria);
  }

  Raiz.insumos.resumen = { htmlResumen, montar, marcar };
})(window.Raiz = window.Raiz || {});

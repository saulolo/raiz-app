/* js/modulos/dosificacion/historial.js
   Historial de aplicaciones de los tres módulos, solo para leer: totales por insumo y una lista por mes
   (tabla en escritorio, tarjetas en celular). */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { hoyIso, formatearFecha } = Raiz.fechas;
  const { htmlContador } = Raiz.componentes;
  const { navegar } = Raiz.router;
  const { textoCantidad } = Raiz.insumos.bodega;
  const { ACTIVIDADES_HISTORIAL, filtrarHistorial, errorDeRango, agruparPorMes, totalesPorInsumo } = Raiz.dosificacion.modelo;
  const { barraFiltros, montarFiltros } = Raiz.dosificacion.filtros;
  const estado = Raiz.dosificacion.estado;

  const hrefAplicacion = (id) => `#/dosificacion/historial/${encodeURIComponent(id)}`;
  const veces = (n) => (n === 1 ? "1 vez" : `${n} veces`);
  const cantidadDe = ({ cantidadGastada, unidad }) => (cantidadGastada === null || cantidadGastada === undefined ? null : textoCantidad(cantidadGastada, unidad));

  const htmlNombre = ({ aplicacion, nombre, borrado }) =>
    `${escaparHtml(nombre)}${borrado ? ` <span class="sin-dato">(ya no está en Insumos)</span>` : aplicacion.codigoInsumo ? ` <small class="codigo">${escaparHtml(aplicacion.codigoInsumo)}</small>` : ""}`;

  const htmlTabla = (filas) => `
    <div class="tabla-lista tabla-historial tarjeta">
      <table>
        <thead><tr><th>Fecha</th><th>Producto o labor</th><th>Lugar</th><th>Actividad</th><th>Motivo</th><th>Dosis y cantidad</th></tr></thead>
        <tbody>
          ${filas.map((fila) => {
            const { aplicacion: a, lugar, actividad } = fila;
            const cantidad = cantidadDe(a);
            return `
            <tr data-id="${escaparHtml(a.id)}" tabindex="0">
              <td class="col-fecha">${formatearFecha(a.fecha)}</td>
              <td class="col-nombre">${htmlNombre(fila)}</td>
              <td>${escaparHtml(lugar.nombre)} <small class="codigo">${escaparHtml(lugar.codigo)}</small></td>
              <td>${ACTIVIDADES_HISTORIAL[actividad]}</td>
              <td>${escaparHtml(a.plagaOMotivo || "—")}</td>
              <td>${escaparHtml(a.dosisUsada || (cantidad ? "" : "—"))}${cantidad ? `<strong class="cantidad">${escaparHtml(cantidad)}</strong>` : ""}</td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>
    </div>`;

  const htmlTarjetas = (filas) => `
    <ul class="tarjetas-lista">
      ${filas.map((fila) => {
        const { aplicacion: a, lugar, actividad } = fila;
        const gasto = [a.dosisUsada, cantidadDe(a)].filter(Boolean).join(" · ");
        return `
        <li class="tarjeta">
          <a class="tarjeta-lista" href="${hrefAplicacion(a.id)}">
            <div class="tarjeta-lista-cuerpo">
              <div class="tarjeta-lista-titulo"><strong>${htmlNombre(fila)}</strong><span class="codigo">${formatearFecha(a.fecha)}</span></div>
              <p class="tarjeta-lista-detalle">${escaparHtml(lugar.nombre)} · ${escaparHtml(lugar.codigo)} · ${ACTIVIDADES_HISTORIAL[actividad]}</p>
              ${a.plagaOMotivo ? `<p class="tarjeta-lista-detalle">Motivo: ${escaparHtml(a.plagaOMotivo)}</p>` : ""}
              ${gasto ? `<p class="tarjeta-lista-gasto">${escaparHtml(gasto)}</p>` : ""}
            </div>
          </a>
        </li>`;
      }).join("")}
    </ul>`;

  function htmlTotales(filas) {
    const totales = totalesPorInsumo(filas);
    if (!totales.length) return "";
    return `
      <details class="tarjeta totales-insumo" ${estado.totalesAbiertos ? "open" : ""}>
        <summary>Totales por insumo</summary>
        <ul>
          ${totales.map((t) => `
            <li>
              <span><strong>${escaparHtml(t.nombre)}</strong>${t.borrado ? ` <span class="sin-dato">(ya no está en Insumos)</span>` : ""}<small>${veces(t.veces)}</small></span>
              <span class="totales-cantidad"><strong>${t.cantidades.length ? escaparHtml(t.cantidades.map((c) => (c.unidad ? textoCantidad(c.cantidad, c.unidad) : `${textoCantidad(c.cantidad, null)} (sin unidad)`)).join(" + ")) : "—"}</strong>
              ${t.sinCantidad ? `<small>${t.sinCantidad} sin cantidad</small>` : ""}</span>
            </li>`).join("")}
        </ul>
      </details>`;
  }

  const HTML_VACIO = `
    <section class="tarjeta modulo-vacio">
      <h2>Todavía no hay aplicaciones</h2>
      <p>Las aplicaciones se registran en cada árbol, cultivo o lote, o desde la calculadora con «Usar en registro». Aquí se ven todas juntas.</p>
      <a class="boton boton-primario" href="#/dosificacion">Ir a la calculadora</a>
    </section>`;

  // filas: las de filasHistorial. contador: el elemento del encabezado
  function pintarHistorial(zona, filas, contador) {
    if (!filas.length) {
      zona.innerHTML = HTML_VACIO;
      return;
    }
    zona.innerHTML = `${barraFiltros(filas)}<div id="resultados-historial"></div>`;
    const resultados = $("#resultados-historial", zona);
    const pintar = () => {
      const error = errorDeRango(estado.filtros);
      const visibles = error ? [] : filtrarHistorial(filas, estado.filtros, hoyIso());
      contador.innerHTML = htmlContador(visibles.length, filas.length, ["aplicación", "aplicaciones"]);
      if (!visibles.length) {
        resultados.innerHTML = error ? `<p class="error-general" role="alert">${error}</p>` : `<p class="vacio tarjeta">Ninguna aplicación coincide con la búsqueda o los filtros.</p>`;
        return;
      }
      resultados.innerHTML = htmlTotales(visibles) + agruparPorMes(visibles).map(({ titulo, filas: suyas }) => `
        <section class="mes-historial">
          <h2>${titulo} <span>${suyas.length}</span></h2>
          ${htmlTabla(suyas)}${htmlTarjetas(suyas)}
        </section>`).join("");
      const totales = $(".totales-insumo", resultados);
      if (totales) totales.addEventListener("toggle", () => { estado.totalesAbiertos = totales.open; });
      $$("tr[data-id]", resultados).forEach((tr) => {
        const abrir = () => navegar(hrefAplicacion(tr.dataset.id));
        tr.addEventListener("click", abrir);
        tr.addEventListener("keydown", (e) => { if (e.key === "Enter") abrir(); });
      });
    };
    montarFiltros(zona, filas, pintar);
    pintar();
    if (estado.enfocarBusqueda) $("#buscar-historial", zona).focus();
    estado.enfocarBusqueda = false;
  }

  Raiz.dosificacion.historial = { pintarHistorial, cantidadDe };
})(window.Raiz = window.Raiz || {});

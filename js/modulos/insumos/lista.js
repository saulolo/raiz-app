/* js/modulos/insumos/lista.js
   Lista de insumos: tabla (escritorio) y tarjetas (celular), con contador y filtros aplicados. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { htmlFoto, insigniaVencimiento } = Raiz.componentes;
  const { navegar } = Raiz.router;
  const { VEREDICTOS, pasaFiltros } = Raiz.insumos.modelo;
  const { estado } = Raiz.insumos;

  const chipVeredicto = (veredicto) => Raiz.componentes.chipVeredicto(veredicto, VEREDICTOS[veredicto]);

  function textoBodega(insumo) {
    if (insumo.cantidadEnBodega === null || insumo.cantidadEnBodega === undefined) return "—";
    const cantidad = Number(insumo.cantidadEnBodega).toLocaleString("es-CO");
    return insumo.unidad ? `${cantidad} ${escaparHtml(insumo.unidad)}` : cantidad;
  }

  function tablaInsumos(filas) {
    return `
      <div class="tabla-insumos tarjeta">
        <table>
          <thead>
            <tr>
              <th class="col-foto"><span class="solo-lectores">Foto</span></th>
              <th>Código</th>
              <th>Nombre</th>
              <th>Tipo</th>
              <th>Veredicto</th>
              <th>Vencimiento</th>
              <th class="col-bodega">Bodega</th>
            </tr>
          </thead>
          <tbody>
            ${filas.map(({ insumo, estado: vencimiento, urlFoto }) => `
              <tr data-codigo="${escaparHtml(insumo.codigo)}" tabindex="0" class="fila-${vencimiento}">
                <td class="col-foto">${htmlFoto(urlFoto, "miniatura", insumo.nombre)}</td>
                <td class="col-codigo">${escaparHtml(insumo.codigo)}</td>
                <td class="col-nombre">${escaparHtml(insumo.nombre)}</td>
                <td class="col-tipo">${escaparHtml(insumo.tipo)}</td>
                <td>${chipVeredicto(insumo.veredicto)}</td>
                <td>${insigniaVencimiento(insumo, vencimiento)}</td>
                <td class="col-bodega">${textoBodega(insumo)}</td>
              </tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  }

  function tarjetasInsumos(filas) {
    return `
      <ul class="tarjetas-insumos">
        ${filas.map(({ insumo, estado: vencimiento, urlFoto }) => `
          <li>
            <a class="tarjeta tarjeta-insumo" href="#/insumos/${encodeURIComponent(insumo.codigo)}">
              ${htmlFoto(urlFoto, "miniatura", insumo.nombre)}
              <div class="tarjeta-insumo-cuerpo">
                <div class="tarjeta-insumo-titulo">
                  <strong>${escaparHtml(insumo.nombre)}</strong>
                  <span class="codigo">${escaparHtml(insumo.codigo)}</span>
                </div>
                <p class="tarjeta-insumo-tipo">${escaparHtml(insumo.tipo)}</p>
                <div class="tarjeta-insumo-etiquetas">
                  ${chipVeredicto(insumo.veredicto)}
                  ${insigniaVencimiento(insumo, vencimiento)}
                  <span class="bodega">Bodega: ${textoBodega(insumo)}</span>
                </div>
              </div>
            </a>
          </li>`).join("")}
      </ul>`;
  }

  // Pinta en #resultados-insumos las filas que pasan los filtros activos y actualiza el contador
  function pintarResultados(filas) {
    const visibles = filas.filter((fila) => pasaFiltros(fila, estado.filtros));
    $("#contador-insumos").textContent = `${visibles.length} de ${filas.length}`;
    const resultados = $("#resultados-insumos");
    if (!visibles.length) {
      resultados.innerHTML = `<p class="vacio tarjeta">${filas.length ? "Ningún insumo coincide con la búsqueda o los filtros." : "No hay insumos."}</p>`;
      return;
    }
    resultados.innerHTML = tablaInsumos(visibles) + tarjetasInsumos(visibles);
    $$("tr[data-codigo]", resultados).forEach((tr) => {
      const abrir = () => navegar(`#/insumos/${encodeURIComponent(tr.dataset.codigo)}`);
      tr.addEventListener("click", abrir);
      tr.addEventListener("keydown", (e) => { if (e.key === "Enter") abrir(); });
    });
  }

  Raiz.insumos.lista = { chipVeredicto, textoBodega, pintarResultados };
})(window.Raiz = window.Raiz || {});

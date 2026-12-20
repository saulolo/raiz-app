/* js/modulos/insumos/lista.js
   Lista de insumos agrupada por categoría (color e ícono de cada una): tabla (escritorio) y tarjetas (celular),
   con contador y filtros aplicados. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { icono } = Raiz.iconos;
  const { htmlFoto, insigniaVencimiento, htmlContador } = Raiz.componentes;
  const { navegar } = Raiz.router;
  const { CATEGORIAS, VEREDICTOS, nombreSubtipo, nombreTipo, pasaFiltros } = Raiz.insumos.modelo;
  const { textoCantidad } = Raiz.insumos.bodega;
  const { estado } = Raiz.insumos;

  const chipVeredicto = (veredicto) => Raiz.componentes.chipVeredicto(veredicto, VEREDICTOS[veredicto]);

  // Chip con el ícono, el nombre y el color de la categoría
  function chipCategoria(categoria) {
    const datos = CATEGORIAS[categoria];
    if (!datos) return "";
    return `<span class="chip-categoria cat-${categoria}">${icono(datos.icono)}${escaparHtml(datos.nombre)}</span>`;
  }

  // Lo que queda: "1,7 kg", o "—" si no se lleva la cuenta
  const textoBodega = ({ queda, unidad }) => (queda === null ? "—" : escaparHtml(textoCantidad(queda, unidad)));

  const AVISOS_BODEGA = { agotado: "Agotado", quedaPoco: "Queda poco" };
  const insigniaBodega = ({ aviso }) => (aviso ? `<span class="insignia insignia-${aviso}">${AVISOS_BODEGA[aviso]}</span>` : "");

  const subtipoDe = (insumo) => nombreSubtipo(insumo.categoria, insumo.subtipo) || "";

  function tablaInsumos(filas) {
    return `
      <div class="tabla-lista tarjeta">
        <table>
          <thead>
            <tr>
              <th class="col-foto"><span class="solo-lectores">Foto</span></th>
              <th>Código</th>
              <th>Nombre</th>
              <th>Subtipo</th>
              <th>Tipo</th>
              <th>Veredicto</th>
              <th>Vencimiento</th>
              <th class="col-bodega">Bodega</th>
            </tr>
          </thead>
          <tbody>
            ${filas.map(({ insumo, estado: vencimiento, bodega, urlFoto }) => `
              <tr data-codigo="${escaparHtml(insumo.codigo)}" tabindex="0" class="fila-${vencimiento}">
                <td class="col-foto">${htmlFoto(urlFoto, "miniatura", insumo.nombre)}</td>
                <td class="col-codigo">${escaparHtml(insumo.codigo)}</td>
                <td class="col-nombre">${escaparHtml(insumo.nombre)}</td>
                <td class="col-tipo">${escaparHtml(subtipoDe(insumo))}</td>
                <td class="col-tipo">${escaparHtml(nombreTipo(insumo.tipo) || "")}</td>
                <td>${chipVeredicto(insumo.veredicto)}</td>
                <td>${insigniaVencimiento(insumo, vencimiento)}</td>
                <td class="col-bodega">${textoBodega(bodega)}${insigniaBodega(bodega)}</td>
              </tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  }

  function tarjetasInsumos(filas) {
    return `
      <ul class="tarjetas-lista">
        ${filas.map(({ insumo, estado: vencimiento, bodega, urlFoto }) => `
          <li>
            <a class="tarjeta tarjeta-lista" href="#/insumos/${encodeURIComponent(insumo.codigo)}">
              ${htmlFoto(urlFoto, "miniatura", insumo.nombre)}
              <div class="tarjeta-lista-cuerpo">
                <div class="tarjeta-lista-titulo">
                  <strong>${escaparHtml(insumo.nombre)}</strong>
                  <span class="codigo">${escaparHtml(insumo.codigo)}</span>
                </div>
                <p class="tarjeta-lista-detalle">${escaparHtml([subtipoDe(insumo), nombreTipo(insumo.tipo)].filter(Boolean).join(" · "))}</p>
                <div class="tarjeta-lista-etiquetas">
                  ${chipVeredicto(insumo.veredicto)}
                  ${insigniaVencimiento(insumo, vencimiento)}
                  <span class="bodega">Bodega: ${textoBodega(bodega)}</span>
                  ${insigniaBodega(bodega)}
                </div>
              </div>
            </a>
          </li>`).join("")}
      </ul>`;
  }

  // Un grupo por categoría, en el orden de CATEGORIAS; sin insumos visibles no aparece.
  // Un insumo sin categoría conocida (no debería haber) va al final, en "Sin categoría"
  function gruposPorCategoria(filas) {
    const grupos = Object.keys(CATEGORIAS).map((categoria) => ({
      categoria, nombre: CATEGORIAS[categoria].nombre, icono: CATEGORIAS[categoria].icono,
      filas: filas.filter((f) => f.insumo.categoria === categoria)
    }));
    grupos.push({ categoria: "otra", nombre: "Sin categoría", icono: "frasco", filas: filas.filter((f) => !CATEGORIAS[f.insumo.categoria]) });
    return grupos.filter((g) => g.filas.length);
  }

  const htmlGrupo = (grupo) => `
    <section class="grupo-categoria cat-${grupo.categoria}" aria-labelledby="grupo-${grupo.categoria}">
      <h2 class="grupo-categoria-titulo" id="grupo-${grupo.categoria}">
        ${icono(grupo.icono)}<span>${escaparHtml(grupo.nombre)}</span>
        <span class="grupo-categoria-cuenta">${grupo.filas.length}</span>
      </h2>
      ${tablaInsumos(grupo.filas)}
      ${tarjetasInsumos(grupo.filas)}
    </section>`;

  // Pinta en #resultados-insumos las filas que pasan los filtros activos y actualiza el contador
  function pintarResultados(filas) {
    const visibles = filas.filter((fila) => pasaFiltros(fila, estado.filtros));
    $("#contador-insumos").innerHTML = htmlContador(visibles.length, filas.length, ["producto", "productos"]);
    const resultados = $("#resultados-insumos");
    if (!visibles.length) {
      resultados.innerHTML = `<p class="vacio tarjeta">${filas.length ? "Ningún insumo coincide con la búsqueda o los filtros." : "No hay insumos."}</p>`;
      return;
    }
    resultados.innerHTML = gruposPorCategoria(visibles).map(htmlGrupo).join("");
    $$("tr[data-codigo]", resultados).forEach((tr) => {
      const abrir = () => navegar(`#/insumos/${encodeURIComponent(tr.dataset.codigo)}`);
      tr.addEventListener("click", abrir);
      tr.addEventListener("keydown", (e) => { if (e.key === "Enter") abrir(); });
    });
  }

  Raiz.insumos.lista = { chipVeredicto, chipCategoria, insigniaBodega, pintarResultados };
})(window.Raiz = window.Raiz || {});

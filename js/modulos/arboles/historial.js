/* js/modulos/arboles/historial.js
   Historiales de la ficha de un árbol: revisiones, tratamientos e insumos aplicados. Solo devuelven HTML. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;
  const { formatearFecha } = Raiz.fechas;
  const {
    htmlFoto, chipVeredicto, lineaHistorial, botonEliminar, textoVacio,
    historialAplicaciones, listaInsumosAplicados: listaDeInsumos
  } = Raiz.componentes;
  const { ESTADOS, BANDA, nombresPlagas, ordenarRecientes, insumosAplicados } = Raiz.arboles.modelo;

  const ORIGENES = { inventario: "Inventario", alta: "Alta del árbol" };

  // La revisión del inventario o de alta no se elimina: el árbol quedaría sin estado
  // revisiones: de la más reciente a la más antigua. urlsFotos: Map fotoId → URL
  function historialRevisiones(revisiones, urlsFotos) {
    if (!revisiones.length) return textoVacio("Todavía no hay revisiones.");
    return `
      <ol class="historial">
        ${revisiones.map((r) => `
          <li data-revision="${escaparHtml(r.id)}">
            <div class="historial-encabezado">
              <strong>${formatearFecha(r.fecha)}</strong>
              ${chipVeredicto(r.estado, ESTADOS[r.estado])}
              ${r.prioridad === "urgente" ? `<span class="insignia insignia-urgente">Urgente</span>` : ""}
              ${ORIGENES[r.origen] ? `<span class="historial-origen">${ORIGENES[r.origen]}</span>` : ""}
              ${r.origen === "app" ? botonEliminar("data-eliminar-revision", r.id, `la revisión del ${formatearFecha(r.fecha)}`) : ""}
            </div>
            ${lineaHistorial("Plagas", nombresPlagas(r).join(", ") || "Sin plaga")}
            ${r.banda ? `<p>${BANDA[r.banda]}</p>` : ""}
            ${r.nota ? `<p class="historial-nota">${escaparHtml(r.nota)}</p>` : ""}
            ${r.fotoId ? htmlFoto(urlsFotos.get(r.fotoId), "foto-historial", `Foto de la revisión del ${formatearFecha(r.fecha)}`, "arbol") : ""}
          </li>`).join("")}
      </ol>`;
  }

  // insumos: Map código → insumo
  const historialTratamientos = (aplicaciones, insumos) => historialAplicaciones(ordenarRecientes(aplicaciones), insumos,
    { vacio: "Todavía no hay tratamientos registrados.", queEs: "el tratamiento" });

  const listaInsumosAplicados = (aplicaciones, insumos) => listaDeInsumos(insumosAplicados(aplicaciones), insumos);

  Raiz.arboles.historial = { historialRevisiones, historialTratamientos, listaInsumosAplicados };
})(window.Raiz = window.Raiz || {});

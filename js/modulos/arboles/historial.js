/* js/modulos/arboles/historial.js
   Historiales de la ficha de un árbol: revisiones, tratamientos e insumos aplicados. Solo devuelven HTML. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;
  const { formatearFecha } = Raiz.fechas;
  const { htmlFoto, chipVeredicto } = Raiz.componentes;
  const { ESTADOS, BANDA, nombresPlagas, ordenarRecientes, insumosAplicados } = Raiz.arboles.modelo;

  const ORIGENES = { inventario: "Inventario", alta: "Alta del árbol" };

  // Línea "Etiqueta: valor", o nada si no hay valor
  function linea(etiqueta, valor) {
    if (valor === null || valor === undefined || valor === "") return "";
    return `<p><span class="historial-etiqueta">${etiqueta}:</span> ${escaparHtml(valor)}</p>`;
  }

  const botonEliminar = (atributo, id, queEs) =>
    `<button type="button" class="historial-eliminar" ${atributo}="${escaparHtml(id)}" aria-label="Eliminar ${escaparHtml(queEs)}">Eliminar</button>`;

  const vacio = (texto) => `<p class="sin-dato">${texto}</p>`;

  // Enlace a la ficha del insumo. Si ya lo borraron, queda el código sin enlace
  function enlaceInsumo(codigo, insumos) {
    const insumo = insumos.get(codigo);
    if (!insumo) return `<span>${escaparHtml(codigo)} <span class="sin-dato">(ya no está en Insumos)</span></span>`;
    return `<a href="#/insumos/${encodeURIComponent(codigo)}">${escaparHtml(insumo.nombre)} <span class="historial-codigo">${escaparHtml(codigo)}</span></a>`;
  }

  // La revisión del inventario o de alta no se elimina: el árbol quedaría sin estado
  // revisiones: de la más reciente a la más antigua. urlsFotos: Map fotoId → URL
  function historialRevisiones(revisiones, urlsFotos) {
    if (!revisiones.length) return vacio("Todavía no hay revisiones.");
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
            ${linea("Plagas", nombresPlagas(r).join(", ") || "Sin plaga")}
            ${r.banda ? `<p>${BANDA[r.banda]}</p>` : ""}
            ${r.nota ? `<p class="historial-nota">${escaparHtml(r.nota)}</p>` : ""}
            ${r.fotoId ? htmlFoto(urlsFotos.get(r.fotoId), "foto-historial", `Foto de la revisión del ${formatearFecha(r.fecha)}`, "arbol") : ""}
          </li>`).join("")}
      </ol>`;
  }

  // insumos: Map código → insumo
  function historialTratamientos(aplicaciones, insumos) {
    if (!aplicaciones.length) return vacio("Todavía no hay tratamientos registrados.");
    const conUnidad = (a) => (a.cantidadGastada === null ? null : `${a.cantidadGastada.toLocaleString("es-CO")} ${a.unidad || ""}`.trim());
    return `
      <ol class="historial">
        ${ordenarRecientes(aplicaciones).map((a) => `
          <li data-aplicacion="${escaparHtml(a.id)}">
            <div class="historial-encabezado">
              <strong>${formatearFecha(a.fecha)}</strong>
              ${a.codigoInsumo ? enlaceInsumo(a.codigoInsumo, insumos) : `<span>${escaparHtml(a.labor)}</span>`}
              ${botonEliminar("data-eliminar-aplicacion", a.id, `el tratamiento del ${formatearFecha(a.fecha)}`)}
            </div>
            ${linea("Motivo", a.plagaOMotivo)}
            ${linea("Dosis usada", a.dosisUsada)}
            ${linea("Cantidad gastada", conUnidad(a))}
            ${linea("Agua", a.aguaLitros === null ? null : `${a.aguaLitros.toLocaleString("es-CO")} L`)}
            ${linea("Aplicó", a.quienAplico)}
            ${a.observaciones ? `<p class="historial-nota">${escaparHtml(a.observaciones)}</p>` : ""}
          </li>`).join("")}
      </ol>`;
  }

  // Un renglón por insumo: enlace, número de veces y última fecha
  function listaInsumosAplicados(aplicaciones, insumos) {
    const usados = insumosAplicados(aplicaciones);
    if (!usados.length) return vacio("Todavía no se le ha aplicado ningún insumo.");
    return `
      <ul class="insumos-aplicados">
        ${usados.map(({ codigoInsumo, veces, ultima }) => `
          <li>
            ${enlaceInsumo(codigoInsumo, insumos)}
            <span class="historial-etiqueta">${veces} ${veces === 1 ? "vez" : "veces"} · última ${formatearFecha(ultima)}</span>
          </li>`).join("")}
      </ul>`;
  }

  Raiz.arboles.historial = { historialRevisiones, historialTratamientos, listaInsumosAplicados };
})(window.Raiz = window.Raiz || {});

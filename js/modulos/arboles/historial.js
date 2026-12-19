/* js/modulos/arboles/historial.js
   Historial de la ficha de un árbol: una tarjeta por día, con su revisión y todo lo que se hizo, e insumos aplicados. Solo devuelven HTML. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;
  const { formatearFecha } = Raiz.fechas;
  const {
    htmlFoto, chipVeredicto, lineaHistorial, botonEliminar, enlaceEditar, botonesHistorial, textoVacio,
    enlaceInsumo, listaInsumosAplicados: listaDeInsumos
  } = Raiz.componentes;
  const { ESTADOS, BANDA, nombresPlagas, insumosAplicados } = Raiz.arboles.modelo;
  const { agruparPorDia, actividadDe, borrablesDeDia } = Raiz.arboles.dia;
  const { hrefArbol } = Raiz.arboles.lista;

  const ORIGENES = { inventario: "Inventario", alta: "Alta del árbol" };
  const NOMBRES = { plagas: "Manejo de plagas", fertilizar: "Fertilización", labor: "" };

  // Un renglón con lo hecho y, debajo, solo los datos que se escribieron
  function renglonHecho(titulo, detalles, nota) {
    const textos = detalles.filter(([, valor]) => valor !== null && valor !== undefined && valor !== "")
      .map(([etiqueta, valor]) => `${etiqueta}: ${escaparHtml(valor)}`);
    return `
      <li>
        <span>${titulo}</span>
        ${textos.length ? `<small>${textos.join(" · ")}</small>` : ""}
        ${nota ? `<small>${escaparHtml(nota)}</small>` : ""}
      </li>`;
  }

  // plagas: las de la revisión de ese día. Un motivo igual no se repite
  const detallesDe = (a, plagas) => [
    ["Motivo", a.plagaOMotivo === plagas ? null : a.plagaOMotivo],
    ["Dosis", a.dosisUsada],
    ["Cantidad", a.cantidadGastada === null ? null : `${a.cantidadGastada.toLocaleString("es-CO")} ${a.unidad || ""}`.trim()],
    ["Agua", a.aguaLitros === null ? null : `${a.aguaLitros.toLocaleString("es-CO")} L`],
    ["Lo hizo", a.quienAplico]
  ];

  // La banda y el Sáfertac que gastó son un solo trabajo: un solo renglón
  function renglonBanda(banda, deBanda, insumos) {
    const [a] = deBanda;
    if (!a) return renglonHecho(BANDA[banda], []);
    return renglonHecho(`${BANDA[banda]} · ${enlaceInsumo(a.codigoInsumo, insumos)}`, detallesDe({ ...a, plagaOMotivo: null }, null),
      a.observaciones === BANDA[banda] ? null : a.observaciones);
  }

  function renglonTratamiento(a, plagas, insumos) {
    const nombre = NOMBRES[actividadDe(a)];
    const que = a.codigoInsumo ? enlaceInsumo(a.codigoInsumo, insumos) : escaparHtml(a.labor);
    return renglonHecho(nombre ? `${nombre}: ${a.codigoInsumo ? que : que.toLowerCase()}` : que, detallesDe(a, plagas), a.observaciones);
  }

  function tarjetaDia(codigo, dia, insumos, urlsFotos) {
    const { fecha, revision: r, otras, deBanda, tratamientos } = dia;
    const plagas = r ? nombresPlagas(r).join(", ") : "";
    const { revisiones, aplicaciones } = borrablesDeDia(dia);
    const queEs = `lo del ${formatearFecha(fecha)}`;
    const hecho = [
      r && r.banda ? renglonBanda(r.banda, deBanda.filter((a) => a.revisionId === r.id), insumos) : "",
      ...tratamientos.map((a) => renglonTratamiento(a, plagas, insumos))
    ].join("");
    return `
      <li data-dia="${fecha}">
        <div class="historial-encabezado">
          <strong>${formatearFecha(fecha)}</strong>
          ${r ? chipVeredicto(r.estado, ESTADOS[r.estado]) : ""}
          ${r && r.prioridad === "urgente" ? `<span class="insignia insignia-urgente">Urgente</span>` : ""}
          ${r && ORIGENES[r.origen] ? `<span class="historial-origen">${ORIGENES[r.origen]}</span>` : ""}
          ${botonesHistorial(
            enlaceEditar(`${hrefArbol(codigo)}/dia/${fecha}`, queEs),
            revisiones.length || aplicaciones.length ? botonEliminar("data-eliminar-dia", fecha, queEs) : "")}
        </div>
        ${r ? lineaHistorial("Plagas", plagas || "Sin plaga") : ""}
        ${hecho ? `<ul class="historial-hecho">${hecho}</ul>` : ""}
        ${r && r.nota ? `<p class="historial-nota">${escaparHtml(r.nota)}</p>` : ""}
        ${r && r.fotoId ? htmlFoto(urlsFotos.get(r.fotoId), "foto-historial", `Foto del ${formatearFecha(fecha)}`, "arbol") : ""}
        ${otras.map((o) => `<p class="historial-etiqueta">Otra revisión ese día: ${ESTADOS[o.estado]}${o.banda ? ` · ${BANDA[o.banda]}` : ""}${o.nota ? ` · ${escaparHtml(o.nota)}` : ""}</p>`).join("")}
      </li>`;
  }

  // insumos: Map código → insumo. urlsFotos: Map fotoId → URL
  function historialPorDia(codigo, revisiones, aplicaciones, insumos, urlsFotos) {
    const dias = agruparPorDia(revisiones, aplicaciones);
    if (!dias.length) return textoVacio("Todavía no hay registros.");
    return `<ol class="historial">${dias.map((dia) => tarjetaDia(codigo, dia, insumos, urlsFotos)).join("")}</ol>`;
  }

  const listaInsumosAplicados = (aplicaciones, insumos) => listaDeInsumos(insumosAplicados(aplicaciones), insumos);

  Raiz.arboles.historial = { historialPorDia, listaInsumosAplicados };
})(window.Raiz = window.Raiz || {});

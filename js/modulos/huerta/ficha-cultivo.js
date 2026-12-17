/* js/modulos/huerta/ficha-cultivo.js
   Ficha de un cultivo en el panel: foto, estado, etapa, alertas, datos, cosechas, tareas, aplicaciones y revisiones,
   con sus botones de acciones y eliminar del historial. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { formatearFecha, formatearFechaHora } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { htmlFoto, dato, grupoFicha, seccionFicha, listaAlertas, plagasActivas, listaInsumosAplicados } = Raiz.componentes;
  const { insumosAplicados } = Raiz.arboles.modelo;
  const { ETAPAS, MOTIVOS_CIERRE, nombreCultivo, nombresPlagas, textoCantidad } = Raiz.huerta.modelo;
  const { hrefHuerta, textoDias, etiquetasEstado, insigniaProximo } = Raiz.huerta.lista;
  const { eliminarRevision, eliminarCosecha } = Raiz.huerta.repositorio;
  const { historialRevisiones, historialCosechas, historialDeAplicaciones, montarEliminarAplicaciones, confirmarEliminar } = Raiz.huerta.historial;
  const { tareasDeFicha, montarTareas } = Raiz.huerta.tareas;
  const { terminarCultivo, reabrirCultivo } = Raiz.huerta.cierre;

  const fechaODato = (fecha) => (fecha ? formatearFecha(fecha) : null);

  function avisoCierre({ fecha, motivo, nota }) {
    return `<p class="aviso-baja">Terminado el ${formatearFecha(fecha)}: ${escaparHtml(MOTIVOS_CIERRE[motivo] || motivo)}${nota ? `. ${escaparHtml(nota)}` : ""}</p>`;
  }

  // La carencia va de primera: es lo que protege a quien se come la cosecha
  const conEspera = ({ espera, alertas }) =>
    (espera ? [{ texto: `No cosechar antes del ${formatearFecha(espera.fecha)}`, grave: true }, ...alertas] : alertas);

  // El trasplante esperado solo interesa en semillero, y el hecho, si pasó por él
  function grupoDatos({ cultivo, cama, etapa, dias }) {
    const enlaceCama = cama && `<a href="${hrefHuerta(cama.codigo)}">${escaparHtml(cama.nombre)}</a> · ${escaparHtml(cama.codigo)}`;
    return grupoFicha("Datos", [
      cultivo.codigoCama === null
        ? dato("Lugar", "En semillero")
        : dato("Cama", enlaceCama || escaparHtml(cultivo.codigoCama), { html: true }),
      dato("Plantas", cultivo.plantas),
      dato("Siembra", `${formatearFecha(cultivo.fechaSiembra)}${etapa === "terminado" ? "" : ` (${textoDias(dias).toLowerCase()})`}`, { ancho: true }),
      ...(etapa === "semillero" ? [dato("Trasplante esperado", fechaODato(cultivo.trasplanteEsperado))] : []),
      ...(cultivo.fechaTrasplante ? [dato("Trasplante", formatearFecha(cultivo.fechaTrasplante))] : []),
      dato("Próxima cosecha", fechaODato(cultivo.proximaCosecha)),
      dato("Notas", cultivo.notas, { ancho: true })
    ]);
  }

  function fichaCultivo(fila, { insumos, urlsFotos }) {
    const { cultivo, etapa, actual, revisiones, aplicaciones, cosechas, tareas, urlFoto } = fila;
    const href = hrefHuerta(cultivo.codigo);
    const terminado = etapa === "terminado";
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="#/huerta" aria-label="Cerrar ficha">${icono("cerrar")}</a>
        <span class="panel-codigo">${escaparHtml(cultivo.codigo)}</span>
        <span class="panel-acciones">
          ${terminado ? `<button type="button" class="boton boton-primario" id="reabrir-cultivo">Reabrir</button>` : `
          <a class="boton" href="${href}/editar">Editar</a>
          <button type="button" class="boton boton-peligro-suave" id="terminar-cultivo">Terminar cultivo</button>`}
        </span>
      </header>
      <div class="ficha">
        ${htmlFoto(urlFoto, "foto-grande", nombreCultivo(cultivo), "brote")}
        <div class="ficha-titulo">
          <h2 id="panel-titulo">${escaparHtml(nombreCultivo(cultivo))}</h2>
          ${cultivo.variedad ? `<p class="ficha-variedad">${escaparHtml(cultivo.variedad)}</p>` : ""}
          <div class="ficha-etiquetas">
            ${etiquetasEstado(fila)}
            <span class="insignia insignia-etapa">${ETAPAS[etapa]}</span>
            ${insigniaProximo(fila)}
          </div>
          ${actual && !terminado ? plagasActivas(nombresPlagas(actual)) : ""}
          ${listaAlertas(conEspera(fila))}
          ${terminado ? avisoCierre(cultivo.cierre) : ""}
          ${terminado ? "" : `
          <div class="ficha-botones">
            <a class="boton boton-primario" href="${href}/revisar">Revisar</a>
            <a class="boton" href="${href}/aplicar">Aplicar</a>
            ${etapa === "semillero"
              ? `<a class="boton" href="${href}/trasplantar">Trasplantar</a>`
              : `<a class="boton" href="${href}/cosechar">Cosechar</a>`}
          </div>`}
        </div>

        ${grupoDatos(fila)}
        ${seccionFicha("Cosechas", historialCosechas(cosechas, { soloLectura: terminado }))}
        ${seccionFicha("Tareas", tareasDeFicha(cultivo.codigo, tareas, { soloLectura: terminado }))}
        ${seccionFicha("Insumos aplicados", listaInsumosAplicados(insumosAplicados(aplicaciones), insumos))}
        ${seccionFicha("Aplicaciones", historialDeAplicaciones(cultivo.codigo, aplicaciones, insumos, { soloLectura: terminado }))}
        ${seccionFicha("Revisiones", historialRevisiones(revisiones, urlsFotos, { soloLectura: terminado }))}

        <p class="ficha-pie">
          Creado ${escaparHtml(formatearFechaHora(cultivo.creado))} · Actualizado ${escaparHtml(formatearFechaHora(cultivo.actualizado))}
        </p>
      </div>`;
  }

  function montarEliminar({ cultivo, revisiones, cosechas }) {
    $$("[data-eliminar-cosecha]").forEach((boton) => boton.addEventListener("click", () => {
      const cosecha = cosechas.find((c) => c.id === boton.dataset.eliminarCosecha);
      confirmarEliminar(cultivo.codigo, "¿Eliminar esta cosecha?",
        `Se borrará la cosecha del ${formatearFecha(cosecha.fecha)} (${textoCantidad(cosecha.cantidad, cosecha.unidad)}). La fecha de la próxima cosecha no cambia. No se puede deshacer.`,
        () => eliminarCosecha(cosecha));
    }));
    $$("[data-eliminar-revision]").forEach((boton) => boton.addEventListener("click", () => {
      const revision = revisiones.find((r) => r.id === boton.dataset.eliminarRevision);
      confirmarEliminar(cultivo.codigo, "¿Eliminar esta revisión?",
        `Se borrará la revisión del ${formatearFecha(revision.fecha)}${revision.fotoId ? ", con su foto" : ""}. El cultivo vuelve al estado de la revisión más reciente que quede. No se puede deshacer.`,
        () => eliminarRevision(revision));
    }));
  }

  // fila: un cultivo de leerHuerta. detalle: lo que devuelve leerDetalle
  function abrirFichaCultivo(fila, detalle) {
    abrirPanel(fichaCultivo(fila, detalle), `${nombreCultivo(fila.cultivo)} · Huerta · Raíz`, "#/huerta");
    montarEliminar(fila);
    montarTareas($("#panel"), fila.tareas, fila.cultivo.codigo);
    montarEliminarAplicaciones(fila.cultivo.codigo, fila.aplicaciones);
    if (fila.cultivo.cierre) $("#reabrir-cultivo").addEventListener("click", () => reabrirCultivo(fila.cultivo));
    else $("#terminar-cultivo").addEventListener("click", () => terminarCultivo(fila.cultivo));
  }

  Raiz.huerta.fichaCultivo = { abrirFichaCultivo };
})(window.Raiz = window.Raiz || {});

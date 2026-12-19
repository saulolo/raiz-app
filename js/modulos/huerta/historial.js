/* js/modulos/huerta/historial.js
   Historiales de las fichas de Huerta: revisiones y cosechas de un cultivo, aplicaciones de un cultivo o una cama
   y lo que hubo antes en una cama (devuelven HTML),
   y la confirmación para eliminar un registro. */
(function (Raiz) {
  "use strict";
  const { $$, escaparHtml } = Raiz.utilidades;
  const { formatearFecha } = Raiz.fechas;
  const { confirmar } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { htmlFoto, lineaHistorial, botonEliminar, enlaceEditar, botonesHistorial, textoVacio, historialAplicaciones } = Raiz.componentes;
  const { MOTIVOS_CIERRE, nombresPlagas, textoCantidad, totalCosechado, resumenCosechas } = Raiz.huerta.modelo;
  const { eliminarAplicacion } = Raiz.huerta.repositorio;
  const { hrefHuerta, tituloCultivo, etiquetasEstado } = Raiz.huerta.lista;

  // La revisión de alta no se elimina: el cultivo quedaría sin estado. revisiones: de la más reciente a la más antigua.
  // urlsFotos: Map fotoId → URL. soloLectura: sin botones, para un cultivo terminado
  function historialRevisiones(revisiones, urlsFotos, { soloLectura = false } = {}) {
    if (!revisiones.length) return textoVacio("Todavía no hay revisiones.");
    return `
      <ol class="historial">
        ${revisiones.map((r) => `
          <li data-revision="${escaparHtml(r.id)}">
            <div class="historial-encabezado">
              <strong>${formatearFecha(r.fecha)}</strong>
              ${etiquetasEstado({ actual: r })}
              ${r.origen === "alta" ? `<span class="historial-origen">Alta del cultivo</span>` : ""}
              ${soloLectura ? "" : botonesHistorial(
                enlaceEditar(`${hrefHuerta(r.codigoCultivo)}/revisar/${encodeURIComponent(r.id)}`, `la revisión del ${formatearFecha(r.fecha)}`),
                r.origen === "app" ? botonEliminar("data-eliminar-revision", r.id, `la revisión del ${formatearFecha(r.fecha)}`) : "")}
            </div>
            ${lineaHistorial("Plagas", nombresPlagas(r).join(", ") || "Sin plaga")}
            ${r.nota ? `<p class="historial-nota">${escaparHtml(r.nota)}</p>` : ""}
            ${r.fotoId ? htmlFoto(urlsFotos.get(r.fotoId), "foto-historial", `Foto de la revisión del ${formatearFecha(r.fecha)}`, "brote") : ""}
          </li>`).join("")}
      </ol>`;
  }

  // Total y lista. cosechas: de la más reciente a la más antigua
  function historialCosechas(cosechas, { soloLectura = false } = {}) {
    if (!cosechas.length) return textoVacio("Todavía no hay cosechas.");
    return `
      <p class="total-cosechado">${resumenCosechas(cosechas)}</p>
      <ol class="historial">
        ${cosechas.map((c) => `
          <li data-cosecha="${escaparHtml(c.id)}">
            <div class="historial-encabezado">
              <strong>${formatearFecha(c.fecha)}</strong>
              <span>${escaparHtml(textoCantidad(c.cantidad, c.unidad))}</span>
              ${soloLectura ? "" : botonesHistorial(
                enlaceEditar(`${hrefHuerta(c.codigoCultivo)}/cosechar/${encodeURIComponent(c.id)}`, `la cosecha del ${formatearFecha(c.fecha)}`),
                botonEliminar("data-eliminar-cosecha", c.id, `la cosecha del ${formatearFecha(c.fecha)}`))}
            </div>
            ${c.nota ? `<p class="historial-nota">${escaparHtml(c.nota)}</p>` : ""}
          </li>`).join("")}
      </ol>`;
  }

  // "Antes hubo": los cultivos terminados de una cama, del más reciente al más antiguo. Sirve para decidir la rotación
  function historialCama(terminados) {
    if (!terminados.length) return textoVacio("Todavía no ha terminado ningún cultivo en esta cama.");
    return `
      <ol class="historial">
        ${terminados.map(({ cultivo, cosechas }) => `
          <li data-cultivo="${escaparHtml(cultivo.codigo)}">
            <div class="historial-encabezado">
              <a href="${hrefHuerta(cultivo.codigo)}">${escaparHtml(tituloCultivo(cultivo))}</a>
              <span class="historial-codigo">${escaparHtml(cultivo.codigo)}</span>
            </div>
            <p>Del ${formatearFecha(cultivo.fechaTrasplante || cultivo.fechaSiembra)} al ${formatearFecha(cultivo.cierre.fecha)} · ${escaparHtml(MOTIVOS_CIERRE[cultivo.cierre.motivo] || cultivo.cierre.motivo)}</p>
            ${lineaHistorial("Cosechado", totalCosechado(cosechas))}
          </li>`).join("")}
      </ol>`;
  }

  // Aplicaciones en la ficha de un cultivo o de una cama (codigo). En la de un cultivo salen también las de toda su cama,
  // que se eliminan desde la ficha de la cama. insumos: Map código → insumo
  const historialDeAplicaciones = (codigo, aplicaciones, insumos, { soloLectura = false } = {}) => historialAplicaciones(aplicaciones, insumos, {
    vacio: "Todavía no hay aplicaciones registradas.",
    queEs: "la aplicación",
    hrefEditar: (a) => `${hrefHuerta(a.arbolOCultivo)}/aplicacion/${encodeURIComponent(a.id)}`,
    etiqueta: (a) => (a.arbolOCultivo === codigo ? "" : "En toda la cama"),
    eliminable: (a) => !soloLectura && a.arbolOCultivo === codigo
  });

  // Conecta los botones "Eliminar" de las aplicaciones de la ficha abierta
  function montarEliminarAplicaciones(codigo, aplicaciones, { deCama = false } = {}) {
    $$("[data-eliminar-aplicacion]").forEach((boton) => boton.addEventListener("click", () => {
      const aplicacion = aplicaciones.find((a) => a.id === boton.dataset.eliminarAplicacion);
      confirmarEliminar(codigo, "¿Eliminar esta aplicación?",
        `Se borrará la aplicación del ${formatearFecha(aplicacion.fecha)}${deCama ? ", también de los cultivos que estaban en la cama" : ""}.${aplicacion.diasCarencia ? " Sus días de espera dejan de contar." : ""} No se puede deshacer.`,
        () => eliminarAplicacion(aplicacion));
    }));
  }

  // Pide confirmación, borra y vuelve a pintar la ficha de ese cultivo o cama
  async function confirmarEliminar(codigo, titulo, mensaje, eliminar) {
    const aceptado = await confirmar({ titulo, mensaje, textoAceptar: "Eliminar", peligro: true });
    if (!aceptado) return;
    try {
      await eliminar();
    } catch (error) {
      console.error("Raíz: no se pudo eliminar del historial.", error);
      await confirmar({ titulo: "No se pudo eliminar", mensaje: "Intenta de nuevo.", textoAceptar: "Entendido", soloAceptar: true });
      return;
    }
    navegar(hrefHuerta(codigo));
  }

  Raiz.huerta.historial = {
    historialRevisiones, historialCosechas, historialCama, historialDeAplicaciones, montarEliminarAplicaciones, confirmarEliminar
  };
})(window.Raiz = window.Raiz || {});

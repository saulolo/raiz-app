/* js/modulos/arboles/ficha.js
   Ficha de detalle de un árbol en el panel: foto, rutina, datos, diagnóstico, banda, insumos aplicados e historial por día,
   con sus alertas, los botones de acciones (editar, dar de baja, registrar) y eliminar del historial. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { formatearFecha, formatearFechaHora } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel, confirmar } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { htmlFoto, dato, grupoFicha, seccionFicha: seccion, listaAlertas, plagasActivas } = Raiz.componentes;
  const { ESPECIES, nombresPlagas } = Raiz.arboles.modelo;
  const { cambioDeBanda } = Raiz.arboles.rutina;
  const { eliminarDia } = Raiz.arboles.repositorio;
  const { agruparPorDia, borrablesDeDia } = Raiz.arboles.dia;
  const { hrefArbol, etiquetasEstado, insigniaTarea } = Raiz.arboles.lista;
  const { htmlRutina } = Raiz.arboles.vistaRutina;
  const { darDeBaja, reactivar } = Raiz.arboles.baja;
  const { historialPorDia, listaInsumosAplicados } = Raiz.arboles.historial;

  function grupoBanda(banda) {
    if (!banda) return seccion("Banda de Sáfertac", `<p class="sin-dato">Sin banda</p>`);
    return grupoFicha("Banda de Sáfertac", [
      dato("Puesta", formatearFecha(banda.puesta)),
      dato("Última revisión", formatearFecha(banda.revisada)),
      dato("Próximo cambio", formatearFecha(cambioDeBanda(banda)))
    ], { destacados: true });
  }

  function fichaArbol(fila, { aplicaciones, insumos, urlsFotos }) {
    const { arbol, revisiones, actual, banda, alertas, urlFoto } = fila;
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="#/arboles" aria-label="Cerrar ficha">${icono("cerrar")}</a>
        <span class="panel-codigo">${escaparHtml(arbol.codigo)}</span>
        <span class="panel-acciones">
          <a class="boton" href="${hrefArbol(arbol.codigo)}/editar">Editar</a>
          ${arbol.baja
            ? `<button type="button" class="boton boton-primario" id="reactivar-arbol">Reactivar</button>`
            : `<button type="button" class="boton boton-peligro-suave" id="baja-arbol">Dar de baja</button>`}
        </span>
      </header>
      <div class="ficha">
        ${htmlFoto(urlFoto, "foto-grande", arbol.nombre, "arbol")}
        <div class="ficha-titulo">
          <h2 id="panel-titulo">${escaparHtml(arbol.nombre)}</h2>
          <div class="ficha-etiquetas">
            ${etiquetasEstado(fila)}
            ${arbol.baja ? `<span class="insignia">Dado de baja</span>` : insigniaTarea(fila)}
          </div>
          ${actual ? plagasActivas(nombresPlagas(actual)) : ""}
          ${listaAlertas(alertas.filter((a) => a.tipo === "urgente"))}
          ${arbol.baja ? `<p class="aviso-baja">Dado de baja el ${formatearFecha(arbol.baja.fecha)}: ${escaparHtml(arbol.baja.motivo)}</p>` : `
          <div class="ficha-botones">
            <a class="boton boton-primario" href="${hrefArbol(arbol.codigo)}/registrar">Registrar</a>
          </div>`}
        </div>

        ${arbol.baja ? "" : seccion("Rutina", htmlRutina(fila))}

        ${grupoFicha("Datos", [
          dato("Especie", ESPECIES[arbol.especie] || arbol.especie),
          dato("Nombre científico", arbol.nombreCientifico && `<em>${escaparHtml(arbol.nombreCientifico)}</em>`, { html: true }),
          dato("Variedad", arbol.variedad),
          dato("Ubicación", arbol.ubicacion),
          dato("Altura", arbol.alturaCm === null ? null : `${arbol.alturaCm} cm`),
          dato("Fecha de siembra", arbol.fechaSiembra ? formatearFecha(arbol.fechaSiembra) : null),
          dato("Notas", arbol.notas, { texto: true })
        ])}

        ${grupoFicha("Diagnóstico y manejo", [
          dato("Diagnóstico", arbol.diagnostico, { texto: true }),
          dato("Manejo recomendado", arbol.tratamiento, { texto: true })
        ])}

        ${arbol.baja ? grupoBanda(banda) : "" /* la de un árbol activo está en la rutina */}
        ${seccion("Insumos aplicados", listaInsumosAplicados(aplicaciones, insumos))}
        ${seccion("Historial", historialPorDia(arbol.codigo, revisiones, aplicaciones, insumos, urlsFotos))}

        <p class="ficha-pie">
          Creado ${escaparHtml(formatearFechaHora(arbol.creado))} · Actualizado ${escaparHtml(formatearFechaHora(arbol.actualizado))}
        </p>
      </div>`;
  }

  // Pide confirmación, borra y vuelve a pintar la ficha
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
    navegar(hrefArbol(codigo));
  }

  function montarEliminar({ arbol, revisiones }, { aplicaciones }) {
    const dias = agruparPorDia(revisiones, aplicaciones);
    $$("[data-eliminar-dia]").forEach((boton) => boton.addEventListener("click", () => {
      const dia = dias.find((d) => d.fecha === boton.dataset.eliminarDia);
      const borra = borrablesDeDia(dia);
      const partes = [];
      if (borra.revisiones.length) partes.push(borra.revisiones.some((r) => r.fotoId) ? "la revisión, con su foto" : "la revisión");
      if (dia.revision && dia.revision.banda && borra.revisiones.includes(dia.revision)) partes.push("lo de la banda");
      const tratamientos = dia.tratamientos.length;
      if (tratamientos) partes.push(tratamientos === 1 ? "el tratamiento" : `los ${tratamientos} tratamientos`);
      const lista = partes.length > 1 ? `${partes.slice(0, -1).join(", ")} y ${partes[partes.length - 1]}` : partes[0];
      confirmarEliminar(arbol.codigo, `¿Eliminar lo del ${formatearFecha(dia.fecha)}?`,
        `Se borrará ${lista}. Para quitar solo una parte, usa «Editar». No se puede deshacer.`, () => eliminarDia(dia));
    }));
  }

  // fila: un árbol de listarFilas. detalle: lo que devuelve leerDetalle
  function abrirFicha(fila, detalle) {
    abrirPanel(fichaArbol(fila, detalle), `${fila.arbol.nombre} · Árboles · Raíz`, "#/arboles");
    montarEliminar(fila, detalle);
    const { arbol } = fila;
    if (arbol.baja) $("#reactivar-arbol").addEventListener("click", () => reactivar(arbol));
    else {
      $("#baja-arbol").addEventListener("click", () => darDeBaja(arbol));
    }
  }

  Raiz.arboles.ficha = { abrirFicha };
})(window.Raiz = window.Raiz || {});

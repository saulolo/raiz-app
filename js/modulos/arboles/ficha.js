/* js/modulos/arboles/ficha.js
   Ficha de detalle de un árbol en el panel: foto, datos, diagnóstico, banda, insumos aplicados e historiales,
   con sus alertas, los botones de acciones (editar, dar de baja, revisar, tratar) y eliminar del historial. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { formatearFecha, formatearFechaHora, sumarDias } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel, confirmar } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { htmlFoto, dato, grupoFicha } = Raiz.componentes;
  const { ESPECIES, DIAS_CAMBIAR_BANDA, nombresPlagas } = Raiz.arboles.modelo;
  const { eliminarRevision, eliminarAplicacion } = Raiz.arboles.repositorio;
  const { hrefArbol, etiquetasEstado, insigniaTarea } = Raiz.arboles.lista;
  const { darDeBaja, reactivar } = Raiz.arboles.baja;
  const { historialRevisiones, historialTratamientos, listaInsumosAplicados } = Raiz.arboles.historial;

  // Sección con título y contenido libre (grupoFicha es solo para listas de datos)
  const seccion = (titulo, contenido) => `
    <section class="grupo-ficha">
      <h3>${titulo}</h3>
      ${contenido}
    </section>`;

  function plagasActivas(actual) {
    if (!actual || !actual.plagas.length) return "";
    return `<p class="plagas-activas">Plagas activas: ${nombresPlagas(actual).map((p) => `<span class="plaga">${escaparHtml(p)}</span>`).join("")}</p>`;
  }

  function listaAlertas(alertas) {
    if (!alertas.length) return "";
    return `
      <ul class="alertas-arbol" aria-label="Alertas">
        ${alertas.map((a) => `<li class="${a.grave ? "alerta-grave" : ""}">${escaparHtml(a.texto)}</li>`).join("")}
      </ul>`;
  }

  function grupoBanda(banda) {
    if (!banda) return seccion("Banda de Sáfertac", `<p class="sin-dato">Sin banda</p>`);
    return grupoFicha("Banda de Sáfertac", [
      dato("Puesta", formatearFecha(banda.puesta)),
      dato("Última revisión", formatearFecha(banda.revisada)),
      dato("Próximo cambio", formatearFecha(sumarDias(banda.puesta, DIAS_CAMBIAR_BANDA)))
    ]);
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
          ${plagasActivas(actual)}
          ${listaAlertas(alertas)}
          ${arbol.baja ? `<p class="aviso-baja">Dado de baja el ${formatearFecha(arbol.baja.fecha)}: ${escaparHtml(arbol.baja.motivo)}</p>` : `
          <div class="ficha-botones">
            <a class="boton boton-primario" href="${hrefArbol(arbol.codigo)}/revisar">Revisar</a>
            <a class="boton" href="${hrefArbol(arbol.codigo)}/tratar">Registrar tratamiento</a>
          </div>`}
        </div>

        ${grupoFicha("Datos", [
          dato("Especie", ESPECIES[arbol.especie] || arbol.especie),
          dato("Altura", arbol.alturaCm === null ? null : `${arbol.alturaCm} cm`),
          dato("Variedad", arbol.variedad, { ancho: true }),
          dato("Ubicación", arbol.ubicacion, { ancho: true }),
          dato("Fecha de siembra", arbol.fechaSiembra ? formatearFecha(arbol.fechaSiembra) : null),
          dato("Notas", arbol.notas, { ancho: true })
        ])}

        ${grupoFicha("Diagnóstico y manejo", [
          dato("Diagnóstico", arbol.diagnostico, { ancho: true }),
          dato("Manejo recomendado", arbol.tratamiento, { ancho: true })
        ])}

        ${grupoBanda(banda)}
        ${seccion("Insumos aplicados", listaInsumosAplicados(aplicaciones, insumos))}
        ${seccion("Revisiones", historialRevisiones(revisiones, urlsFotos))}
        ${seccion("Tratamientos", historialTratamientos(aplicaciones, insumos))}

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
    $$("[data-eliminar-revision]").forEach((boton) => boton.addEventListener("click", () => {
      const revision = revisiones.find((r) => r.id === boton.dataset.eliminarRevision);
      const conTratamiento = aplicaciones.some((a) => a.revisionId === revision.id);
      confirmarEliminar(arbol.codigo, "¿Eliminar esta revisión?",
        `Se borrará la revisión del ${formatearFecha(revision.fecha)}${revision.fotoId ? ", con su foto" : ""}${conTratamiento ? " y el tratamiento de la banda" : ""}. El árbol vuelve al estado de la revisión más reciente que quede. No se puede deshacer.`,
        () => eliminarRevision(revision));
    }));
    $$("[data-eliminar-aplicacion]").forEach((boton) => boton.addEventListener("click", () => {
      const aplicacion = aplicaciones.find((a) => a.id === boton.dataset.eliminarAplicacion);
      confirmarEliminar(arbol.codigo, "¿Eliminar este tratamiento?",
        `Se borrará el tratamiento del ${formatearFecha(aplicacion.fecha)}.${aplicacion.revisionId ? " La revisión y la banda no cambian." : ""} No se puede deshacer.`,
        () => eliminarAplicacion(aplicacion));
    }));
  }

  // fila: un árbol de listarFilas. detalle: lo que devuelve leerDetalle
  function abrirFicha(fila, detalle) {
    abrirPanel(fichaArbol(fila, detalle), `${fila.arbol.nombre} · Árboles · Raíz`, "#/arboles");
    montarEliminar(fila, detalle);
    const { arbol } = fila;
    if (arbol.baja) $("#reactivar-arbol").addEventListener("click", () => reactivar(arbol));
    else $("#baja-arbol").addEventListener("click", () => darDeBaja(arbol));
  }

  Raiz.arboles.ficha = { abrirFicha };
})(window.Raiz = window.Raiz || {});

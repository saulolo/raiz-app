/* js/modulos/huerta/ficha-cama.js
   Ficha de una cama en el panel: medidas, notas, lo que tiene ahora, lo que hubo antes, sus tareas y lo aplicado a toda la cama,
   con editar, dar de baja y reactivar. */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { formatearFecha, formatearFechaHora } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { dato, grupoFicha, seccionFicha } = Raiz.componentes;
  const { textoMedidas } = Raiz.huerta.modelo;
  const { hrefHuerta, hrefSembrar, listaCultivos, camaLibre } = Raiz.huerta.lista;
  const { historialCama, historialDeAplicaciones, montarEliminarAplicaciones } = Raiz.huerta.historial;
  const { tareasDeFicha, montarTareas } = Raiz.huerta.tareas;
  const { darDeBajaCama, reactivarCama } = Raiz.huerta.cierre;

  function fichaCama({ cama, activos, terminados, aplicaciones, tareas }, { insumos }) {
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="#/huerta" aria-label="Cerrar ficha">${icono("cerrar")}</a>
        <span class="panel-codigo">${escaparHtml(cama.codigo)}</span>
        <span class="panel-acciones">
          ${cama.baja ? `<button type="button" class="boton boton-primario" id="reactivar-cama">Reactivar</button>` : `
          <a class="boton" href="${hrefHuerta(cama.codigo)}/editar">Editar</a>
          <button type="button" class="boton boton-peligro-suave" id="baja-cama">Dar de baja</button>`}
        </span>
      </header>
      <div class="ficha">
        <div class="ficha-titulo">
          <h2 id="panel-titulo">${escaparHtml(cama.nombre)}</h2>
          ${cama.baja ? `
          <div class="ficha-etiquetas"><span class="insignia">Dada de baja</span></div>
          <p class="aviso-baja">Dada de baja el ${formatearFecha(cama.baja.fecha)}: ${escaparHtml(cama.baja.motivo)}</p>` : `
          <div class="ficha-botones">
            <a class="boton boton-primario" href="${hrefSembrar(cama)}">Sembrar aquí</a>
            <a class="boton" href="${hrefHuerta(cama.codigo)}/aplicar">Aplicar a toda la cama</a>
          </div>`}
        </div>

        ${grupoFicha("Datos", [
          dato("Medidas", textoMedidas(cama), { ancho: true }),
          dato("Notas", cama.notas, { ancho: true })
        ])}
        ${cama.baja ? "" : seccionFicha("Ahora", activos.length ? listaCultivos(activos) : camaLibre)}
        ${seccionFicha("Antes hubo", historialCama(terminados))}
        ${seccionFicha("Tareas", tareasDeFicha(cama.codigo, tareas, { soloLectura: Boolean(cama.baja) }))}
        ${seccionFicha("Aplicaciones a toda la cama", historialDeAplicaciones(cama.codigo, aplicaciones, insumos, { soloLectura: Boolean(cama.baja) }))}

        <p class="ficha-pie">
          Creada ${escaparHtml(formatearFechaHora(cama.creado))} · Actualizada ${escaparHtml(formatearFechaHora(cama.actualizado))}
        </p>
      </div>`;
  }

  // resumen: una cama de leerHuerta. detalle: lo que devuelve leerDetalle
  function abrirFichaCama(resumen, detalle) {
    const { cama } = resumen;
    abrirPanel(fichaCama(resumen, detalle), `${cama.nombre} · Huerta · Raíz`, "#/huerta");
    montarTareas($("#panel"), resumen.tareas, cama.codigo);
    montarEliminarAplicaciones(cama.codigo, resumen.aplicaciones, { deCama: true });
    if (cama.baja) $("#reactivar-cama").addEventListener("click", () => reactivarCama(cama));
    else $("#baja-cama").addEventListener("click", () => darDeBajaCama(cama));
  }

  Raiz.huerta.fichaCama = { abrirFichaCama };
})(window.Raiz = window.Raiz || {});

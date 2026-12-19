/* js/modulos/animales/ficha.js
   Ficha de un lote en el panel: foto, cantidad, estado, alertas y retiros, datos, huevos, alimento, entradas y salidas,
   tareas, aplicaciones y revisiones. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { hoyIso, formatearFecha, formatearFechaHora } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { htmlFoto, dato, grupoFicha, seccionFicha, listaAlertas, plagasActivas } = Raiz.componentes;
  const { MOTIVOS_CIERRE_LOTE, nombreEspecie, nombresProblemas, textoAnimales } = Raiz.animales.modelo;
  const { resumirHuevos, resumirAlimento } = Raiz.animales.produccion;
  const { hrefLote, iconoLote, textoPromedio, etiquetasEstado, insigniaProximo, textosRetiro } = Raiz.animales.lista;
  const {
    textoNumero, historialMovimientos, historialPosturas, historialAlimentos, historialSalud, historialRevisiones, montarEliminar
  } = Raiz.animales.historial;
  const { montarEliminarMovimientos } = Raiz.animales.movimiento;
  const { terminarLote, reabrirLote } = Raiz.animales.cierre;
  const { quitarProximaDosis } = Raiz.animales.aplicacion;
  const { tareasDeFicha, montarTareas } = Raiz.animales.tareas;

  // Ids de las aplicaciones con una próxima dosis que todavía se recuerda
  const dosisPendientes = ({ recordatorios }) => new Set(recordatorios.filter((r) => r.tipo === "dosis").map((r) => r.aplicacion.id));

  function avisoCierre({ fecha, motivo, nota }) {
    return `<p class="aviso-baja">Terminado el ${formatearFecha(fecha)}: ${escaparHtml(MOTIVOS_CIERRE_LOTE[motivo] || motivo)}${nota ? `. ${escaparHtml(nota)}` : ""}</p>`;
  }

  // Los retiros van de primeros: protegen a quien se come los huevos o la carne
  const conRetiros = (fila) => [...textosRetiro(fila).map((texto) => ({ texto, grave: true })), ...fila.alertas];

  const grupoDatos = ({ lote, edad }) => grupoFicha("Datos", [
    dato("Especie", nombreEspecie(lote)),
    dato("Raza", lote.raza),
    dato("Lugar", lote.lugar),
    dato(lote.cierre ? "Edad al terminar" : "Edad", edad),
    dato("Notas", lote.notas, { texto: true })
  ]);

  // Sale si el lote anota huevos o ya tiene registros. El resumen es de hoy: en un lote terminado no dice nada
  function grupoHuevos(fila, hoy) {
    const { lote, posturas, movimientos } = fila;
    if (!lote.anotarHuevos && !posturas.length) return "";
    const { deHoy, porcentaje, promedio, totalMes } = resumirHuevos(fila, hoy);
    const resumen = lote.cierre || !lote.anotarHuevos ? "" : `
      <dl class="resumen-historial datos-destacados">
        ${dato("Hoy", deHoy ? textoNumero(deHoy.cantidad) : "Sin anotar")}
        ${dato("Postura de hoy", porcentaje === null ? null : `${porcentaje} %`)}
        ${dato("Promedio de 7 días", promedio === null ? null : textoPromedio(promedio))}
        ${dato("Total del mes", textoNumero(totalMes))}
      </dl>`;
    return seccionFicha("Huevos", `${resumen}${historialPosturas(posturas, movimientos, { soloLectura: Boolean(lote.cierre) })}`);
  }

  function resumenAlimento(fila, hoy) {
    const { racion, gramosPorAnimal, gasto30Dias, quedan, alcanzaHasta } = resumirAlimento(fila, hoy);
    if (fila.lote.cierre || (!racion && quedan === null)) return "";
    const enKilos = (kg) => (kg === null ? null : `${textoNumero(kg)} kg`);
    return `
      <dl class="resumen-historial datos-destacados">
        ${dato("Ración", racion && `${enKilos(racion.kgDia)} al día, desde el ${formatearFecha(racion.desde)}`)}
        ${dato("Por animal", gramosPorAnimal === null ? null : `${textoNumero(gramosPorAnimal)} g al día`)}
        ${dato("Gasto en 30 días", enKilos(gasto30Dias))}
        ${dato("Queda", enKilos(quedan))}
        ${alcanzaHasta ? dato(alcanzaHasta < hoy ? "Alcanzó hasta el" : "Alcanza hasta el", formatearFecha(alcanzaHasta)) : ""}
      </dl>
      <p class="ayuda">Es un estimado: descuenta la ración de cada día, no lo que se comen de verdad.</p>`;
  }

  // lotes: Map código → lote, con todos
  function fichaLote(fila, { insumos, urlsFotos }, lotes, hoy) {
    const { lote, cantidad, actual, movimientos, alimentos, aplicaciones, revisiones, tareas, urlFoto } = fila;
    const { codigo, cierre } = lote;
    const href = hrefLote(codigo);
    const soloLectura = Boolean(cierre);
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="#/animales" aria-label="Cerrar ficha">${icono("cerrar")}</a>
        <span class="panel-codigo">${escaparHtml(codigo)}</span>
        <span class="panel-acciones">
          ${cierre ? `<button type="button" class="boton boton-primario" id="reabrir-lote">Reabrir</button>` : `
          <a class="boton" href="${href}/editar">Editar</a>
          <button type="button" class="boton boton-peligro-suave" id="terminar-lote">Terminar lote</button>`}
        </span>
      </header>
      <div class="ficha">
        ${htmlFoto(urlFoto, "foto-grande", `Foto de ${lote.nombre}`, iconoLote(lote))}
        <div class="ficha-titulo">
          <h2 id="panel-titulo">${escaparHtml(lote.nombre)}</h2>
          <p class="ficha-cantidad">${escaparHtml(textoAnimales(cantidad, lote))}</p>
          <div class="ficha-etiquetas">${etiquetasEstado(fila)}${insigniaProximo(fila)}</div>
          ${actual && !cierre ? plagasActivas(nombresProblemas(actual), "Problemas activos") : ""}
          ${listaAlertas(conRetiros(fila))}
          ${cierre ? avisoCierre(cierre) : `
          <div class="ficha-botones">
            ${lote.anotarHuevos ? `<a class="boton boton-primario" href="${href}/huevos">Anotar huevos</a>` : ""}
            <a class="boton" href="${href}/mover">Entrada o salida</a>
            <a class="boton" href="${href}/revisar">Revisar</a>
            <a class="boton" href="${href}/aplicar">Aplicar</a>
            <a class="boton" href="${href}/alimento">Alimento</a>
          </div>`}
        </div>

        ${grupoDatos(fila)}
        ${grupoHuevos(fila, hoy)}
        ${seccionFicha("Alimento", `${resumenAlimento(fila, hoy)}${historialAlimentos(alimentos, insumos, { soloLectura })}`)}
        ${seccionFicha("Entradas y salidas", historialMovimientos(codigo, movimientos, lotes, { soloLectura }))}
        ${seccionFicha("Tareas", tareasDeFicha(codigo, tareas, { soloLectura }))}
        ${seccionFicha("Vacunas y tratamientos", historialSalud(aplicaciones, insumos, { soloLectura, pendientes: dosisPendientes(fila) }))}
        ${seccionFicha("Revisiones", historialRevisiones(lote, revisiones, urlsFotos, { soloLectura }))}

        <p class="ficha-pie">
          Creado ${escaparHtml(formatearFechaHora(lote.creado))} · Actualizado ${escaparHtml(formatearFechaHora(lote.actualizado))}
        </p>
      </div>`;
  }

  // fila: un lote de leerAnimales. detalle: lo que devuelve leerDetalle. filas: todos los lotes
  function abrirFicha(fila, detalle, filas) {
    const lotes = new Map(filas.map((f) => [f.lote.codigo, f.lote]));
    abrirPanel(fichaLote(fila, detalle, lotes, hoyIso()), `${fila.lote.nombre} · Animales · Raíz`, "#/animales");
    montarEliminar(fila, detalle.insumos);
    montarEliminarMovimientos(fila.lote.codigo, fila.movimientos, lotes);
    montarTareas($("#panel"), fila.tareas, fila.lote.codigo);
    $$("[data-ya-no-toca]").forEach((boton) => boton.addEventListener("click", () => quitarProximaDosis(
      fila.lote.codigo, fila.aplicaciones.find((a) => a.id === boton.dataset.yaNoToca), detalle.insumos)));
    if (fila.lote.cierre) $("#reabrir-lote").addEventListener("click", () => reabrirLote(fila.lote));
    else $("#terminar-lote").addEventListener("click", () => terminarLote(fila.lote));
  }

  Raiz.animales.ficha = { abrirFicha };
})(window.Raiz = window.Raiz || {});

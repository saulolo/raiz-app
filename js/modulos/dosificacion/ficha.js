/* js/modulos/dosificacion/ficha.js
   Ficha de una aplicación del historial, solo para leer: enlaza al lugar donde se corrige, y "Repetir" la lleva a la calculadora. */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { formatearFecha } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { dato, grupoFicha, enlaceInsumo } = Raiz.componentes;
  const { CLASES_APLICACION } = Raiz.animales.modelo;
  const { ACTIVIDADES_HISTORIAL, textoDescuento, rutaLugar } = Raiz.dosificacion.modelo;
  const { cantidadDe } = Raiz.dosificacion.historial;

  const VOLVER = "#/dosificacion/historial";

  function htmlFicha(fila) {
    const { aplicacion: a, insumo, nombre, lugar, actividad } = fila;
    // Los datos que ese módulo no lleva, o que quedaron vacíos, no se muestran
    const conValor = (etiqueta, valor, opciones) => (valor === null || valor === undefined || valor === "" ? "" : dato(etiqueta, valor, opciones));
    const producto = a.codigoInsumo
      ? dato("Insumo", enlaceInsumo(a.codigoInsumo, new Map(insumo ? [[insumo.codigo, insumo]] : [])), { html: true })
      : dato(a.producto ? "Producto" : "Labor", nombre);
    const agua = a.aguaLitros === null || a.aguaLitros === undefined ? null : `${a.aguaLitros.toLocaleString("es-CO")} L`;
    const descuento = textoDescuento(fila);
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${VOLVER}" aria-label="Cerrar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">${escaparHtml(nombre)} · ${formatearFecha(a.fecha)}</h2>
      </header>
      <div class="ficha">
        ${grupoFicha("Qué se hizo", [
          dato("Fecha", formatearFecha(a.fecha)),
          producto,
          dato("Lugar", `<a href="${rutaLugar(lugar.codigo)}">${escaparHtml(lugar.nombre)} <span class="historial-codigo">${escaparHtml(lugar.codigo)}</span></a>`, { html: true }),
          dato("Actividad", ACTIVIDADES_HISTORIAL[actividad]),
          conValor("Clase", CLASES_APLICACION[a.clase]),
          conValor("Motivo", a.plagaOMotivo)
        ])}
        ${grupoFicha("Dosis y cantidad", [
          dato("Dosis usada", a.dosisUsada),
          dato("Cantidad gastada", cantidadDe(a)),
          conValor("Agua", agua),
          conValor("Bodega", descuento)
        ])}
        ${grupoFicha("Más datos", [
          conValor("Días de espera para cosechar", a.diasCarencia),
          conValor("Días sin consumir huevos", a.diasRetiroHuevos),
          conValor("Días sin consumir carne", a.diasRetiroCarne),
          conValor("Próxima dosis", a.proximaDosis && formatearFecha(a.proximaDosis)),
          dato("Aplicó", a.quienAplico),
          dato("Observaciones", a.observaciones, { texto: true })
        ])}
        <div class="ficha-botones">
          <a class="boton" href="${rutaLugar(lugar.codigo)}">Ver en ${escaparHtml(lugar.codigo)}</a>
          ${insumo ? `<button type="button" class="boton boton-primario" id="repetir-aplicacion">Repetir</button>` : ""}
        </div>
        <p class="ayuda">Para corregirla o eliminarla, ábrela en su lugar.${insumo ? " «Repetir» abre la calculadora con este producto: el uso y la cantidad se eligen de nuevo." : ""}</p>
      </div>`;
  }

  // alRepetir(codigoInsumo)
  function abrirFicha(fila, alRepetir) {
    abrirPanel(htmlFicha(fila), `${fila.nombre} · Historial · Raíz`, VOLVER);
    const repetir = $("#repetir-aplicacion");
    if (repetir) repetir.addEventListener("click", () => alRepetir(fila.insumo.codigo));
  }

  Raiz.dosificacion.ficha = { abrirFicha };
})(window.Raiz = window.Raiz || {});

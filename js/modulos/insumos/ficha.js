/* js/modulos/insumos/ficha.js
   Ficha de detalle de un insumo en el panel, con Editar y Eliminar (con su foto). */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { formatearFecha, formatearFechaHora } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel, confirmar } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { htmlFoto, insigniaVencimiento } = Raiz.componentes;
  const { VEREDICTOS } = Raiz.insumos.modelo;
  const { eliminarConFoto } = Raiz.insumos.repositorio;
  const { chipVeredicto, textoBodega } = Raiz.insumos.lista;

  const formatoCop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

  function dato(etiqueta, valor, { html = false, ancho = false } = {}) {
    const vacio = valor === null || valor === undefined || valor === "";
    const contenido = vacio ? `<span class="sin-dato">Sin dato</span>` : (html ? valor : escaparHtml(valor));
    return `<div class="dato${ancho ? " dato-ancho" : ""}"><dt>${etiqueta}</dt><dd>${contenido}</dd></div>`;
  }

  function grupoFicha(titulo, datos) {
    return `
      <section class="grupo-ficha">
        <h3>${titulo}</h3>
        <dl>${datos.join("")}</dl>
      </section>`;
  }

  function fichaInsumo({ insumo, estado, urlFoto }) {
    const textoVencimiento = insumo.vencimientoTexto || formatearFecha(insumo.vencimiento);
    const cantidad = insumo.cantidadEnBodega === null || insumo.cantidadEnBodega === undefined ? null : textoBodega(insumo);
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="#/insumos" aria-label="Cerrar ficha">${icono("cerrar")}</a>
        <span class="panel-codigo">${escaparHtml(insumo.codigo)}</span>
        <span class="panel-acciones">
          <a class="boton" href="#/insumos/${encodeURIComponent(insumo.codigo)}/editar">Editar</a>
          <button type="button" class="boton boton-peligro-suave" id="eliminar-insumo">Eliminar</button>
        </span>
      </header>
      <div class="ficha">
        ${htmlFoto(urlFoto, "foto-grande", insumo.nombre)}
        <div class="ficha-titulo">
          <h2 id="panel-titulo">${escaparHtml(insumo.nombre)}</h2>
          <div class="ficha-etiquetas">
            ${chipVeredicto(insumo.veredicto)}
            ${estado === "sinFecha" && !textoVencimiento
              ? `<span class="insignia insignia-sinFecha">Sin fecha de vencimiento</span>`
              : insigniaVencimiento(insumo, estado, textoVencimiento)}
          </div>
        </div>

        ${grupoFicha("Identificación", [
          dato("Código", insumo.codigo),
          dato("Presentación", insumo.presentacion),
          dato("Tipo", insumo.tipo),
          dato("Veredicto", VEREDICTOS[insumo.veredicto] || insumo.veredicto),
          dato("Composición", insumo.composicion, { ancho: true }),
          dato("Registro", insumo.registro),
          dato("Registro ICA", insumo.registroIca),
          dato("Vencimiento", insumo.vencimiento ? formatearFecha(insumo.vencimiento) : null),
          dato("Texto de la etiqueta", insumo.vencimientoTexto)
        ])}

        ${grupoFicha("Uso", [
          dato("Para qué sirve", insumo.paraQueSirve, { ancho: true }),
          dato("Controla o previene", insumo.controlaPreviene, { ancho: true }),
          dato("Dónde se usa", insumo.dondeSeUsa, { ancho: true })
        ])}

        ${grupoFicha("Aplicación y seguridad", [
          dato("Dosis (la de la etiqueta)", insumo.dosis, { ancho: true }),
          dato("Cómo aplicar", insumo.comoAplicar, { ancho: true }),
          dato("Carencia y reentrada", insumo.carenciaReentrada, { ancho: true }),
          dato("Precauciones", insumo.precauciones, { ancho: true })
        ])}

        ${grupoFicha("Bodega y compra", [
          dato("Cantidad en bodega", cantidad, { html: true }),
          dato("Fecha de compra", insumo.fechaCompra ? formatearFecha(insumo.fechaCompra) : null),
          dato("Precio", insumo.precioCop === null || insumo.precioCop === undefined ? null : formatoCop.format(insumo.precioCop)),
          dato("Lugar de compra", insumo.lugarCompra),
          dato("Notas", insumo.notas, { ancho: true })
        ])}

        <p class="ficha-pie">
          Creado ${escaparHtml(formatearFechaHora(insumo.creado))} · Actualizado ${escaparHtml(formatearFechaHora(insumo.actualizado))}
        </p>
      </div>`;
  }

  async function confirmarEliminarInsumo(insumo) {
    const aceptado = await confirmar({
      titulo: `¿Eliminar ${insumo.codigo}?`,
      mensaje: `Se borrará «${insumo.nombre}» y su foto guardada en la app. Esta acción no se puede deshacer, salvo que importes un respaldo.`,
      textoAceptar: "Eliminar",
      peligro: true
    });
    if (!aceptado) return;
    try {
      await eliminarConFoto(insumo);
    } catch (error) {
      console.error("Raíz: no se pudo eliminar el insumo.", error);
      await confirmar({ titulo: "No se pudo eliminar", mensaje: "Intenta de nuevo.", textoAceptar: "Entendido", soloAceptar: true });
      return;
    }
    navegar("#/insumos");
  }

  // fila: { insumo, estado, urlFoto }
  function abrirFicha(fila) {
    abrirPanel(fichaInsumo(fila), `${fila.insumo.nombre} · Insumos · Raíz`, "#/insumos");
    $("#eliminar-insumo").addEventListener("click", () => confirmarEliminarInsumo(fila.insumo));
  }

  Raiz.insumos.ficha = { abrirFicha };
})(window.Raiz = window.Raiz || {});

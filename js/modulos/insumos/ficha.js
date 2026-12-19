/* js/modulos/insumos/ficha.js
   Ficha de detalle de un insumo en el panel: categoría y subtipo arriba, enlaces en "Dónde se usa",
   Editar y Eliminar (con su foto). */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { formatearFecha, formatearFechaHora } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel, confirmar } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { htmlFoto, insigniaVencimiento, dato, grupoFicha } = Raiz.componentes;
  const { VEREDICTOS, nombreCategoria, nombreSubtipo, nombreTipo } = Raiz.insumos.modelo;
  const { eliminarConFoto } = Raiz.insumos.repositorio;
  const { chipVeredicto, chipCategoria, textoBodega } = Raiz.insumos.lista;

  const formatoCop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

  // Códigos que se vuelven enlace y su ruta
  const PATRON_CODIGO = /\b(?:(?:ARB|CUL|CAM)-\d{2,}|(?:FER|FIT|ALI|VET|DES|SEM)-\d{3,})\b/g;
  function rutaDe(codigo) {
    if (codigo.startsWith("ARB-")) return `#/arboles/${codigo}`;
    if (codigo.startsWith("CUL-") || codigo.startsWith("CAM-")) return `#/huerta/${codigo}`;
    return `#/insumos/${codigo}`;
  }

  // Texto escapado con cada código que existe convertido en enlace; un código que no existe queda como texto
  function textoConEnlaces(texto, existentes) {
    return escaparHtml(texto).replace(PATRON_CODIGO, (codigo) =>
      (existentes.has(codigo) ? `<a href="${rutaDe(codigo)}">${codigo}</a>` : codigo));
  }

  function fichaInsumo({ insumo, estado, urlFoto }, existentes) {
    const textoVencimiento = formatearFecha(insumo.vencimiento);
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
            ${chipCategoria(insumo.categoria)}
            ${nombreSubtipo(insumo.categoria, insumo.subtipo) ? `<span class="ficha-subtipo">${escaparHtml(nombreSubtipo(insumo.categoria, insumo.subtipo))}</span>` : ""}
          </div>
          <div class="ficha-etiquetas">
            ${chipVeredicto(insumo.veredicto)}
            ${estado === "sinFecha" && !textoVencimiento
              ? `<span class="insignia insignia-sinFecha">Sin fecha de vencimiento</span>`
              : insigniaVencimiento(insumo, estado, textoVencimiento)}
          </div>
        </div>

        ${grupoFicha("Identificación", [
          dato("Código", insumo.codigo),
          dato("Categoría", nombreCategoria(insumo.categoria)),
          dato("Subtipo", nombreSubtipo(insumo.categoria, insumo.subtipo)),
          dato("Tipo", nombreTipo(insumo.tipo)),
          dato("Veredicto", VEREDICTOS[insumo.veredicto] || insumo.veredicto),
          dato("Registro", insumo.registro),
          dato("Presentación", insumo.presentacion),
          dato("Composición", insumo.composicion),
          dato("Fecha de elaboración / lote", insumo.elaboracionLote),
          dato("Vencimiento", insumo.vencimiento ? formatearFecha(insumo.vencimiento) : null)
        ])}

        ${grupoFicha("Uso", [
          dato("Para qué sirve", insumo.paraQueSirve, { texto: true }),
          dato("Controla o previene", insumo.controlaPreviene, { texto: true }),
          dato("Dónde se usa", insumo.dondeSeUsa ? textoConEnlaces(insumo.dondeSeUsa, existentes) : null, { texto: true, html: true })
        ])}

        ${grupoFicha("Aplicación y seguridad", [
          dato("Dosis (la de la etiqueta)", insumo.dosis, { texto: true }),
          dato("Cómo aplicar", insumo.comoAplicar, { texto: true }),
          dato("Carencia y reentrada", insumo.carenciaReentrada, { texto: true }),
          dato("Precauciones", insumo.precauciones, { texto: true })
        ])}

        ${grupoFicha("Bodega y compra", [
          dato("Cantidad en bodega", cantidad, { html: true }),
          dato("Fecha de compra", insumo.fechaCompra ? formatearFecha(insumo.fechaCompra) : null),
          dato("Precio", insumo.precioCop === null || insumo.precioCop === undefined ? null : formatoCop.format(insumo.precioCop)),
          dato("Lugar de compra", insumo.lugarCompra),
          dato("Notas", insumo.notas, { texto: true })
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

  // fila: { insumo, estado, urlFoto }. existentes: Set de los códigos que pueden ser enlace
  function abrirFicha(fila, existentes = new Set()) {
    abrirPanel(fichaInsumo(fila, existentes), `${fila.insumo.nombre} · Insumos · Raíz`, "#/insumos");
    $("#eliminar-insumo").addEventListener("click", () => confirmarEliminarInsumo(fila.insumo));
  }

  Raiz.insumos.ficha = { abrirFicha, textoConEnlaces };
})(window.Raiz = window.Raiz || {});

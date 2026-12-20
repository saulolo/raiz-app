/* js/modulos/insumos/ficha.js
   Ficha de detalle de un insumo en el panel: categoría y subtipo arriba, enlaces en "Dónde se usa",
   lo que queda en bodega con sus salidas, Editar y Eliminar (con su foto). */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { formatearFecha, formatearFechaHora } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel, confirmar } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { htmlFoto, insigniaVencimiento, dato, grupoFicha, seccionFicha } = Raiz.componentes;
  const { VEREDICTOS, nombreCategoria, nombreSubtipo, nombreTipo, textoDosis } = Raiz.insumos.modelo;
  const { textoCantidad } = Raiz.insumos.bodega;
  const { eliminarConFoto } = Raiz.insumos.repositorio;
  const { chipVeredicto, chipCategoria, insigniaBodega } = Raiz.insumos.lista;

  const formatoCop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

  // Códigos que se vuelven enlace y su ruta
  const PATRON_CODIGO = /\b(?:(?:ARB|CUL|CAM)-\d{2,}|(?:FER|FIT|ALI|VET|DES|SEM)-\d{3,})\b/g;
  function rutaDe(codigo) {
    if (codigo.startsWith("ARB-")) return `#/arboles/${codigo}`;
    if (codigo.startsWith("LOT-")) return `#/animales/${codigo}`;
    if (codigo.startsWith("CUL-") || codigo.startsWith("CAM-")) return `#/huerta/${codigo}`;
    return `#/insumos/${codigo}`;
  }

  // Texto escapado con cada código que existe convertido en enlace; un código que no existe queda como texto
  function textoConEnlaces(texto, existentes) {
    return escaparHtml(texto).replace(PATRON_CODIGO, (codigo) =>
      (existentes.has(codigo) ? `<a href="${rutaDe(codigo)}">${codigo}</a>` : codigo));
  }

  /* ---------- Bodega ---------- */

  const MOTIVOS = { sinCantidad: "sin cantidad", sinUnidad: "sin unidad", otraUnidad: "en una unidad que no se puede convertir" };
  const SALIDAS_A_LA_VISTA = 5; // con más, la lista empieza cerrada

  // Una salida: fecha, lugar (enlace), cantidad y, si no descuenta, por qué
  const htmlSalida = (s) => `
    <li>
      <span>${formatearFecha(s.fecha)}</span>
      <a href="${rutaDe(encodeURIComponent(s.lugar))}">${escaparHtml(s.lugar)}</a>
      <span>${s.tipo === "alimento" ? "Alimento" : "Aplicación"}</span>
      <span class="salida-cantidad">${s.cantidad === null ? "—" : escaparHtml(textoCantidad(s.cantidad, s.unidad))}</span>
      ${s.motivo ? `<small class="salida-motivo">No descuenta: ${MOTIVOS[s.motivo]}</small>` : ""}
    </li>`;

  function htmlSalidas({ conteo, salidas, sinDescontar }) {
    if (!conteo) return "";
    if (!salidas.length) return `<p class="salidas-vacio">No ha salido nada desde el conteo.</p>`;
    const total = `${salidas.length} ${salidas.length === 1 ? "salida" : "salidas"} desde el conteo`;
    const aparte = sinDescontar ? ` · ${sinDescontar} no ${sinDescontar === 1 ? "descuenta" : "descuentan"}` : "";
    return `
      <details class="salidas-bodega" ${salidas.length <= SALIDAS_A_LA_VISTA ? "open" : ""}>
        <summary>${total}${aparte}</summary>
        <ul>${salidas.map(htmlSalida).join("")}</ul>
      </details>`;
  }

  function htmlBodega(insumo, bodega) {
    const { conteo, queda, gastoDeMas, unidad, minimo } = bodega;
    const contado = conteo && `${textoCantidad(insumo.cantidadEnBodega, unidad)} · conteo del ${formatearFechaHora(conteo)}`;
    return seccionFicha("Bodega y compra", `
      ${gastoDeMas ? `<p class="aviso-bodega">Se gastó más de lo contado: cuenta de nuevo.</p>` : ""}
      <dl class="datos-ficha">
        ${dato("Queda en bodega", queda === null ? null : textoCantidad(queda, unidad))}
        ${dato("Contado, más lo que llegó", contado)}
        ${dato("Avisar cuando queden", minimo === null ? null : textoCantidad(minimo, unidad))}
        ${dato("Fecha de compra", insumo.fechaCompra ? formatearFecha(insumo.fechaCompra) : null)}
        ${dato("Precio", insumo.precioCop === null || insumo.precioCop === undefined ? null : formatoCop.format(insumo.precioCop))}
        ${dato("Lugar de compra", insumo.lugarCompra)}
        ${dato("Notas", insumo.notas, { texto: true })}
      </dl>
      ${htmlSalidas(bodega)}
      <a class="boton boton-bodega" href="#/insumos/${encodeURIComponent(insumo.codigo)}/bodega">Actualizar bodega</a>`);
  }

  // Las dosis que se pueden calcular, una por uso; nada si la etiqueta no trae
  const datoDosisPorUso = (dosis) => (dosis && dosis.length ? dato("Dosis por uso", `<table class="tabla-dosis"><tbody>${dosis.map((d) =>
    `<tr><th scope="row">${escaparHtml(d.uso)}</th><td>${escaparHtml(textoDosis(d))}${d.nota ? `<small>${escaparHtml(d.nota)}</small>` : ""}</td></tr>`).join("")}</tbody></table>`,
    { texto: true, html: true }) : "");

  function fichaInsumo({ insumo, estado, bodega, urlFoto }, existentes) {
    const textoVencimiento = formatearFecha(insumo.vencimiento);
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
            ${insigniaBodega(bodega)}
          </div>
        </div>

        ${grupoFicha("Identificación", [
          dato("Código", insumo.codigo),
          dato("Categoría", nombreCategoria(insumo.categoria)),
          dato("Subtipo", nombreSubtipo(insumo.categoria, insumo.subtipo)),
          dato("Tipo", nombreTipo(insumo.tipo)),
          dato("Veredicto", VEREDICTOS[insumo.veredicto] || insumo.veredicto),
          dato("Registro", insumo.registro),
          dato("Categoría toxicológica", insumo.categoriaToxicologica),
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
          datoDosisPorUso(insumo.dosisEtiqueta),
          dato("Cómo aplicar", insumo.comoAplicar, { texto: true }),
          dato("Carencia y reentrada", insumo.carenciaReentrada, { texto: true }),
          dato("Precauciones", insumo.precauciones, { texto: true })
        ])}

        ${htmlBodega(insumo, bodega)}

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

  // fila: { insumo, estado, bodega, urlFoto }. existentes: Set de los códigos que pueden ser enlace
  function abrirFicha(fila, existentes = new Set()) {
    abrirPanel(fichaInsumo(fila, existentes), `${fila.insumo.nombre} · Insumos · Raíz`, "#/insumos");
    $("#eliminar-insumo").addEventListener("click", () => confirmarEliminarInsumo(fila.insumo));
  }

  Raiz.insumos.ficha = { abrirFicha, textoConEnlaces };
})(window.Raiz = window.Raiz || {});

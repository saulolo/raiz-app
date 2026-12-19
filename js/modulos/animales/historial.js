/* js/modulos/animales/historial.js
   Listas de la ficha de un lote: entradas y salidas, huevos, alimento, aplicaciones y revisiones (devuelven HTML),
   y la confirmación para eliminar un registro. En todas, del más reciente al más antiguo; soloLectura: sin botones. */
(function (Raiz) {
  "use strict";
  const { $$, escaparHtml } = Raiz.utilidades;
  const { formatearFecha } = Raiz.fechas;
  const { confirmar } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { htmlFoto, lineaHistorial, botonEliminar, enlaceEditar, botonesHistorial, textoVacio, historialAplicaciones, enlaceInsumo } = Raiz.componentes;
  const { TIPOS_MOVIMIENTO, CLASES_APLICACION, nombresProblemas, totalesPorTipo, nombreProducto } = Raiz.animales.modelo;
  const { porcentajePostura } = Raiz.animales.produccion;
  const { eliminarRevision, eliminarAplicacion, eliminarPostura, eliminarAlimento } = Raiz.animales.repositorio;
  const { hrefLote, iconoLote, etiquetasEstado } = Raiz.animales.lista;

  // Días de huevos que se ven sin abrir "Ver todos"
  const DIAS_VISIBLES = 30;

  const formatoCop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
  const enPesos = (valor) => (valor === null || valor === undefined ? null : formatoCop.format(valor));
  const textoNumero = (n) => n.toLocaleString("es-CO", { maximumFractionDigits: 3 });
  const contar = (n, singular, plural) => `${textoNumero(n)} ${n === 1 ? singular : plural}`;
  const nota = (texto) => (texto ? `<p class="historial-nota">${escaparHtml(texto)}</p>` : "");

  /* ---------- Entradas y salidas ---------- */

  // "Compra: 60 · Muerte: 2 · Traslado a otro lote: 5"
  function textoTotalesMovimientos(codigo, movimientos) {
    const totales = totalesPorTipo(codigo, movimientos);
    const nombres = {
      ...Object.fromEntries(Object.entries(TIPOS_MOVIMIENTO).map(([clave, { nombre }]) => [clave, nombre])),
      trasladoEntra: "Traslado desde otro lote", trasladoSale: "Traslado a otro lote"
    };
    return Object.keys(nombres).filter((clave) => totales[clave]).map((clave) => `${nombres[clave]}: ${textoNumero(totales[clave])}`).join(" · ");
  }

  // lotes: Map código → lote, para el enlace al otro lote de un traslado
  function queMovimiento(m, codigo, lotes) {
    if (m.tipo !== "traslado") return { texto: escaparHtml(TIPOS_MOVIMIENTO[m.tipo].nombre), entra: TIPOS_MOVIMIENTO[m.tipo].sentido === "entrada" };
    const entra = m.loteDestino === codigo;
    const otro = entra ? m.codigoLote : m.loteDestino;
    return { texto: `Traslado ${entra ? "desde" : "a"} <a href="${hrefLote(otro)}">${escaparHtml(lotes.has(otro) ? lotes.get(otro).nombre : otro)}</a>`, entra };
  }

  // El inicial no se elimina (el lote quedaría sin origen), ni un traslado con el otro lote terminado. Editar sigue la misma regla
  const movimientoEliminable = (m, lotes) => !m.inicial
    && (m.tipo !== "traslado" || [m.codigoLote, m.loteDestino].every((c) => lotes.has(c) && !lotes.get(c).cierre));

  // El inicial se corrige en el formulario del lote, que es donde se escribió
  const hrefEditarMovimiento = (m, codigo) => (m.inicial ? `${hrefLote(codigo)}/editar` : `${hrefLote(codigo)}/mover/${encodeURIComponent(m.id)}`);

  function historialMovimientos(codigo, movimientos, lotes, { soloLectura = false } = {}) {
    if (!movimientos.length) return textoVacio("Todavía no hay entradas ni salidas.");
    return `
      <p class="total-historial">${textoTotalesMovimientos(codigo, movimientos)}</p>
      <ol class="historial">
        ${movimientos.map((m) => {
          const { texto, entra } = queMovimiento(m, codigo, lotes);
          return `
          <li data-movimiento="${escaparHtml(m.id)}">
            <div class="historial-encabezado">
              <strong>${formatearFecha(m.fecha)}</strong>
              <span>${texto}</span>
              <strong>${entra ? "+" : "−"}${textoNumero(m.cantidad)}</strong>
              ${m.inicial ? `<span class="historial-origen">Inicio del lote</span>` : ""}
              ${soloLectura ? "" : botonesHistorial(
                m.inicial || movimientoEliminable(m, lotes) ? enlaceEditar(hrefEditarMovimiento(m, codigo), `el registro del ${formatearFecha(m.fecha)}`) : "",
                movimientoEliminable(m, lotes) ? botonEliminar("data-eliminar-movimiento", m.id, `el registro del ${formatearFecha(m.fecha)}`) : "")}
            </div>
            ${lineaHistorial("Causa", m.causa)}
            ${lineaHistorial("Valor", enPesos(m.valorCop))}
            ${nota(m.nota)}
          </li>`;
        }).join("")}
      </ol>`;
  }

  /* ---------- Huevos ---------- */

  function renglonPostura(p, movimientos, soloLectura) {
    const porcentaje = porcentajePostura(p, movimientos);
    return `
      <li data-postura="${escaparHtml(p.id)}">
        <div class="historial-encabezado">
          <strong>${formatearFecha(p.fecha)}</strong>
          <span>${contar(p.cantidad, "huevo", "huevos")}${p.rotos ? ` (${contar(p.rotos, "roto", "rotos")})` : ""}${porcentaje === null ? "" : ` · ${porcentaje} %`}</span>
          ${soloLectura ? "" : botonesHistorial(
            enlaceEditar(`${hrefLote(p.codigoLote)}/huevos/${encodeURIComponent(p.id)}`, `los huevos del ${formatearFecha(p.fecha)}`),
            botonEliminar("data-eliminar-postura", p.id, `los huevos del ${formatearFecha(p.fecha)}`))}
        </div>
        ${nota(p.nota)}
      </li>`;
  }

  // Los últimos 30 días anotados, y los demás en "Ver todos"
  function historialPosturas(posturas, movimientos, { soloLectura = false } = {}) {
    if (!posturas.length) return textoVacio("Todavía no hay huevos anotados.");
    const lista = (grupo) => `<ol class="historial historial-corto">${grupo.map((p) => renglonPostura(p, movimientos, soloLectura)).join("")}</ol>`;
    const anteriores = posturas.slice(DIAS_VISIBLES);
    return `
      ${lista(posturas.slice(0, DIAS_VISIBLES))}
      ${anteriores.length ? `
      <details class="mas-opciones">
        <summary>Ver todos (${contar(anteriores.length, "día más", "días más")})</summary>
        ${lista(anteriores)}
      </details>` : ""}`;
  }

  /* ---------- Alimento ---------- */

  // insumos: Map código → insumo
  function historialAlimentos(alimentos, insumos, { soloLectura = false } = {}) {
    if (!alimentos.length) return textoVacio("Todavía no hay entradas de alimento ni conteos.");
    return `
      <ol class="historial">
        ${alimentos.map((a) => `
          <li data-alimento="${escaparHtml(a.id)}">
            <div class="historial-encabezado">
              <strong>${formatearFecha(a.fecha)}</strong>
              <span>${a.tipo === "conteo" ? "Quedaban" : "Entraron"} ${textoNumero(a.kg)} kg</span>
              ${a.tipo === "conteo" ? "" : a.codigoInsumo ? enlaceInsumo(a.codigoInsumo, insumos) : `<span>${escaparHtml(a.producto)}</span>`}
              ${soloLectura ? "" : botonesHistorial(
                enlaceEditar(`${hrefLote(a.codigoLote)}/alimento/${encodeURIComponent(a.id)}`, `el registro de alimento del ${formatearFecha(a.fecha)}`),
                botonEliminar("data-eliminar-alimento", a.id, `el registro de alimento del ${formatearFecha(a.fecha)}`))}
            </div>
            ${lineaHistorial("Valor", enPesos(a.valorCop))}
            ${nota(a.nota)}
          </li>`).join("")}
      </ol>`;
  }

  /* ---------- Salud ---------- */

  // pendientes: ids de las aplicaciones cuya próxima dosis se recuerda; esas llevan "Ya no toca"
  const historialSalud = (aplicaciones, insumos, { soloLectura = false, pendientes = new Set() } = {}) => historialAplicaciones(aplicaciones, insumos, {
    vacio: "Todavía no hay vacunas ni tratamientos.",
    queEs: "la aplicación",
    hrefEditar: (a) => `${hrefLote(a.arbolOCultivo)}/aplicacion/${encodeURIComponent(a.id)}`,
    etiqueta: (a) => CLASES_APLICACION[a.clase] || "",
    eliminable: () => !soloLectura,
    acciones: (a) => (!soloLectura && pendientes.has(a.id)
      ? `<div class="historial-acciones"><button type="button" class="enlace-boton" data-ya-no-toca="${escaparHtml(a.id)}">Ya no toca</button></div>` : "")
  });

  // La revisión de alta no se elimina: el lote quedaría sin estado. urlsFotos: Map fotoId → URL
  function historialRevisiones(lote, revisiones, urlsFotos, { soloLectura = false } = {}) {
    if (!revisiones.length) return textoVacio("Todavía no hay revisiones.");
    return `
      <ol class="historial">
        ${revisiones.map((r) => `
          <li data-revision="${escaparHtml(r.id)}">
            <div class="historial-encabezado">
              <strong>${formatearFecha(r.fecha)}</strong>
              ${etiquetasEstado({ actual: r })}
              ${r.origen === "alta" ? `<span class="historial-origen">Inicio del lote</span>` : ""}
              ${soloLectura ? "" : botonesHistorial(
                enlaceEditar(`${hrefLote(lote.codigo)}/revisar/${encodeURIComponent(r.id)}`, `la revisión del ${formatearFecha(r.fecha)}`),
                r.origen === "app" ? botonEliminar("data-eliminar-revision", r.id, `la revisión del ${formatearFecha(r.fecha)}`) : "")}
            </div>
            ${lineaHistorial("Problemas", nombresProblemas(r).join(", ") || "Sin problemas")}
            ${lineaHistorial("Animales afectados", r.afectados)}
            ${nota(r.nota)}
            ${r.fotoId ? htmlFoto(urlsFotos.get(r.fotoId), "foto-historial", `Foto de la revisión del ${formatearFecha(r.fecha)}`, iconoLote(lote)) : ""}
          </li>`).join("")}
      </ol>`;
  }

  /* ---------- Eliminar ---------- */

  // Pide confirmación, borra y vuelve a pintar la ficha de ese lote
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
    navegar(hrefLote(codigo));
  }

  // Conecta los botones "Eliminar" de la ficha abierta. fila: un lote de leerAnimales. insumos: Map código → insumo
  function montarEliminar({ lote, posturas, alimentos, aplicaciones, revisiones }, insumos) {
    // dato: el atributo data-eliminar-<dato> del botón. textos(registro) → [título, mensaje]
    const conectar = (dato, registros, textos, eliminar) => $$(`[data-eliminar-${dato}]`).forEach((boton) => boton.addEventListener("click", () => {
      const registro = registros.find((r) => r.id === boton.getAttribute(`data-eliminar-${dato}`));
      const [titulo, mensaje] = textos(registro);
      confirmarEliminar(lote.codigo, titulo, `${mensaje} No se puede deshacer.`, () => eliminar(registro));
    }));
    conectar("postura", posturas, (p) => ["¿Eliminar estos huevos?",
      `Se borrará lo anotado el ${formatearFecha(p.fecha)} (${contar(p.cantidad, "huevo", "huevos")}).`], eliminarPostura);
    conectar("alimento", alimentos, (a) => ["¿Eliminar este registro de alimento?",
      `Se borrará ${a.tipo === "conteo" ? "el conteo" : "la entrada"} del ${formatearFecha(a.fecha)} (${textoNumero(a.kg)} kg). La cuenta del alimento se vuelve a hacer sin él.`], eliminarAlimento);
    conectar("aplicacion", aplicaciones, (a) => ["¿Eliminar esta aplicación?",
      `Se borrará la aplicación de ${nombreProducto(a, insumos)} del ${formatearFecha(a.fecha)}.${a.diasRetiroHuevos || a.diasRetiroCarne ? " Sus días sin consumir huevos o carne dejan de contar." : ""}${a.proximaDosis ? " También su próxima dosis." : ""}`], eliminarAplicacion);
    conectar("revision", revisiones, (r) => ["¿Eliminar esta revisión?",
      `Se borrará la revisión del ${formatearFecha(r.fecha)}${r.fotoId ? ", con su foto" : ""}. El lote vuelve al estado de la revisión más reciente que quede.`], eliminarRevision);
  }

  Raiz.animales.historial = {
    textoNumero, movimientoEliminable, historialMovimientos, historialPosturas, historialAlimentos, historialSalud, historialRevisiones, confirmarEliminar, montarEliminar
  };
})(window.Raiz = window.Raiz || {});

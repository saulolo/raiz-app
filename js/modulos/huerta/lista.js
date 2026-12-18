/* js/modulos/huerta/lista.js
   Pantalla principal de Huerta: bloques del semillero y de cada cama con sus cultivos, las camas dadas de baja al final y la huerta vacía.
   pintarResultados aplica los filtros activos. */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { formatearFecha } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { htmlFoto, chipVeredicto, htmlContador } = Raiz.componentes;
  const { ESTADOS } = Raiz.arboles.modelo;
  const { MOTIVOS_CIERRE, nombreCultivo, textoMedidas, pasaFiltros } = Raiz.huerta.modelo;
  const { estado } = Raiz.huerta;

  // Ficha de una cama o de un cultivo, por su código
  const hrefHuerta = (codigo) => `#/huerta/${encodeURIComponent(codigo)}`;

  const CULTIVOS = ["cultivo", "cultivos"];
  const textoCultivos = (total) => `${total} ${total === 1 ? "cultivo" : "cultivos"}`;

  // "Lechuga · Crespa"
  const tituloCultivo = (cultivo) => [nombreCultivo(cultivo), cultivo.variedad].filter(Boolean).join(" · ");

  function textoDias(dias) {
    if (dias === 0) return "Sembrado hoy";
    return `${dias} ${dias === 1 ? "día" : "días"} desde la siembra`;
  }

  // Chip de color del estado y, si es urgente, su insignia
  function etiquetasEstado({ actual }) {
    if (!actual) return "";
    const urgente = actual.prioridad === "urgente" ? `<span class="insignia insignia-urgente">Urgente</span>` : "";
    return `${chipVeredicto(actual.estado, ESTADOS[actual.estado])}${urgente}`;
  }

  // "Revisar · 22/12/2026": atrasada en terracota, para hoy en ámbar, futura sin color
  const insigniaProximo = ({ proximo }) => (proximo
    ? `<span class="insignia insignia-recordatorio insignia-tarea-${proximo.cuando}">${escaparHtml(proximo.texto)} · ${formatearFecha(proximo.fecha)}</span>` : "");

  // Un cultivo activo muestra sus días, su estado y lo próximo; uno terminado, cómo y cuándo terminó
  function detalleCultivo(fila) {
    const { cierre, fechaSiembra } = fila.cultivo;
    if (!cierre) {
      return `<span class="cultivo-dias">${textoDias(fila.dias)}</span>
              <span class="etiquetas-estado">${etiquetasEstado(fila)}${insigniaProximo(fila)}</span>`;
    }
    return `<span class="cultivo-dias">Sembrado el ${formatearFecha(fechaSiembra)}</span>
              <span class="etiquetas-estado"><span class="insignia insignia-etapa">${escaparHtml(MOTIVOS_CIERRE[cierre.motivo] || cierre.motivo)} · ${formatearFecha(cierre.fecha)}</span></span>`;
  }

  // filas: cultivos de leerHuerta
  const listaCultivos = (filas) => `
    <ul class="cultivos">
      ${filas.map((fila) => `
        <li>
          <a class="cultivo" href="${hrefHuerta(fila.cultivo.codigo)}" data-cultivo="${escaparHtml(fila.cultivo.codigo)}">
            ${htmlFoto(fila.urlFoto, "miniatura", nombreCultivo(fila.cultivo), "brote")}
            <span class="cultivo-cuerpo">
              <strong>${escaparHtml(tituloCultivo(fila.cultivo))}</strong>
              ${detalleCultivo(fila)}
            </span>
          </a>
        </li>`).join("")}
    </ul>`;

  const hrefSembrar = (cama) => `#/huerta/nuevo/${encodeURIComponent(cama.codigo)}`;

  const camaLibre = `<p class="cama-libre">Libre</p>`;

  const bloqueSemillero = (filas) => (filas.length ? `
    <section class="bloque-cama bloque-semillero tarjeta">
      <header class="bloque-cama-encabezado"><h2>Semillero</h2><span class="codigo">${textoCultivos(filas.length)}</span></header>
      ${listaCultivos(filas)}
    </section>` : "");

  // cultivos: los que se muestran; con un filtro puesto, solo los que coinciden
  function bloqueCama({ cama, cultivos }) {
    const medidas = textoMedidas(cama);
    return `
      <li class="bloque-cama tarjeta" data-cama="${escaparHtml(cama.codigo)}">
        <header class="bloque-cama-encabezado">
          <h2><a href="${hrefHuerta(cama.codigo)}">${escaparHtml(cama.nombre)}</a></h2>
          <span class="codigo">${escaparHtml(cama.codigo)}</span>
        </header>
        ${cama.baja ? `<p class="cama-medidas">Dada de baja</p>` : medidas ? `<p class="cama-medidas">${medidas}</p>` : ""}
        ${cultivos.length ? listaCultivos(cultivos) : `
        <div class="bloque-cama-libre">${camaLibre}<a class="boton" href="${hrefSembrar(cama)}">Sembrar aquí</a></div>`}
      </li>`;
  }

  function camasDeBaja(resumenes) {
    if (!resumenes.length) return "";
    return `
      <details class="bloque-cerrado">
        <summary>Camas dadas de baja (${resumenes.length})</summary>
        <ul>
          ${resumenes.map(({ cama }) => `
            <li>
              <a href="${hrefHuerta(cama.codigo)}">${escaparHtml(cama.nombre)}</a>
              <span class="codigo">${escaparHtml(cama.codigo)}</span>
              <span class="ayuda">${formatearFecha(cama.baja.fecha)}: ${escaparHtml(cama.baja.motivo)}</span>
            </li>`).join("")}
        </ul>
      </details>`;
  }

  const huertaVacia = () => `
    <section class="tarjeta modulo-vacio">
      ${icono("brote")}
      <h2>Empieza por una cama</h2>
      <p>Una cama o era es cada espacio donde siembras. Primero la creas y después anotas allí lo que vas sembrando.</p>
      <a class="boton boton-primario" href="#/huerta/cama-nueva">Crear la primera cama</a>
      <p class="modulo-vacio-otra">¿Tienes plántulas en semillero? <a href="#/huerta/nuevo">Empieza con un cultivo</a>.</p>
    </section>`;

  // huerta: lo que devuelve leerHuerta
  function htmlHuerta({ camas, filas, semillero }) {
    if (!camas.length && !filas.length) return huertaVacia();
    const enUso = camas.filter(({ cama }) => !cama.baja);
    return `
      ${bloqueSemillero(semillero)}
      ${enUso.length
        ? `<ul class="bloques-camas">${enUso.map((c) => bloqueCama({ cama: c.cama, cultivos: c.activos })).join("")}</ul>`
        : `<p class="vacio tarjeta">No hay camas en uso.</p>`}
      ${camasDeBaja(camas.filter(({ cama }) => cama.baja))}`;
  }

  const hayFiltros = () => Object.entries(estado.SIN_FILTROS).some(([clave, valor]) =>
    (clave === "texto" ? estado.filtros.texto.trim() : estado.filtros[clave]) !== valor);

  // Solo los bloques con resultados, también los de camas dadas de baja (sus cultivos terminados)
  function htmlFiltrada({ camas }, visibles) {
    const bloques = camas
      .map(({ cama }) => ({ cama, cultivos: visibles.filter((f) => f.cultivo.codigoCama === cama.codigo) }))
      .filter(({ cultivos }) => cultivos.length);
    return `
      ${bloqueSemillero(visibles.filter((f) => f.cultivo.codigoCama === null))}
      ${bloques.length ? `<ul class="bloques-camas">${bloques.map(bloqueCama).join("")}</ul>` : ""}`;
  }

  // Pinta los bloques y el contador según los filtros activos. huerta: lo que devuelve leerHuerta
  function pintarResultados(huerta) {
    const { camas, filas } = huerta;
    const resultados = $("#resultados-huerta");
    const contador = $("#contador-huerta");
    const enTerminados = estado.filtros.estado === "terminados";
    const total = filas.filter((f) => Boolean(f.cultivo.cierre) === enTerminados).length;
    if (!hayFiltros()) {
      contador.innerHTML = camas.length || total ? htmlContador(total, total, CULTIVOS) : "";
      resultados.innerHTML = htmlHuerta(huerta);
      return;
    }
    const visibles = filas.filter((fila) => pasaFiltros(fila, estado.filtros));
    contador.innerHTML = htmlContador(visibles.length, total, CULTIVOS);
    const vacio = total ? "Ningún cultivo coincide con la búsqueda o los filtros."
      : enTerminados ? "Todavía no ha terminado ningún cultivo." : "No hay cultivos activos.";
    resultados.innerHTML = visibles.length ? htmlFiltrada(huerta, visibles) : `<p class="vacio tarjeta">${vacio}</p>`;
  }

  Raiz.huerta.lista = {
    hrefHuerta, hrefSembrar, tituloCultivo, textoCultivos, textoDias, etiquetasEstado, insigniaProximo, listaCultivos, camaLibre, pintarResultados
  };
})(window.Raiz = window.Raiz || {});

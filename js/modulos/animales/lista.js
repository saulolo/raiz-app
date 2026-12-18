/* js/modulos/animales/lista.js
   Pantalla principal de Animales: una tarjeta por lote activo, los lotes terminados al final y la pantalla sin lotes. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;
  const { formatearFecha } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { htmlFoto, chipVeredicto } = Raiz.componentes;
  const { ESTADOS } = Raiz.arboles.modelo;
  const { ESPECIES_ANIMALES, MOTIVOS_CIERRE_LOTE, nombreEspecie, textoAnimales } = Raiz.animales.modelo;
  const { resumirHuevos, resumirAlimento } = Raiz.animales.produccion;

  const hrefLote = (codigo) => `#/animales/${encodeURIComponent(codigo)}`;

  // Ícono de un lote sin foto
  const iconoLote = ({ especie }) => ((ESPECIES_ANIMALES[especie] || {}).ave ? "gallina" : "huella");

  // Con un decimal como máximo: 45 → "45"; 44,666 → "44,7"
  const textoPromedio = (promedio) => promedio.toLocaleString("es-CO", { maximumFractionDigits: 1 });

  // Chip de color del estado y, si es urgente, su insignia
  function etiquetasEstado({ actual }) {
    if (!actual) return "";
    const urgente = actual.prioridad === "urgente" ? `<span class="insignia insignia-urgente">Urgente</span>` : "";
    return `${chipVeredicto(actual.estado, ESTADOS[actual.estado])}${urgente}`;
  }

  // "Revisar · 22/12/2026": atrasada en terracota, para hoy en ámbar, futura sin color
  const insigniaProximo = ({ proximo }) => (proximo
    ? `<span class="insignia insignia-recordatorio insignia-tarea-${proximo.cuando}">${escaparHtml(proximo.texto)} · ${formatearFecha(proximo.fecha)}</span>` : "");

  // ["No consumir huevos hasta el 26/12/2026"]: uno por cada retiro vigente
  const textosRetiro = ({ retiros }) => [["huevos", retiros.huevos], ["carne", retiros.carne]]
    .filter(([, retiro]) => retiro)
    .map(([que, retiro]) => `No consumir ${que} hasta el ${formatearFecha(retiro.hasta)}`);

  function lineaHuevos(fila, hoy) {
    if (!fila.lote.anotarHuevos) return "";
    const { deHoy, promedio } = resumirHuevos(fila, hoy);
    const textoHoy = deHoy ? `${deHoy.cantidad.toLocaleString("es-CO")} hoy` : "Sin anotar hoy";
    return `<p><span class="historial-etiqueta">Huevos:</span> ${textoHoy}${promedio === null ? "" : ` · Promedio de 7 días: ${textoPromedio(promedio)}`}</p>`;
  }

  function lineaAlimento(fila, hoy) {
    const { alcanzaHasta } = resumirAlimento(fila, hoy);
    if (!alcanzaHasta) return "";
    return `<p>${alcanzaHasta < hoy ? "El alimento alcanzó" : "Alimento"} hasta el ${formatearFecha(alcanzaHasta)}</p>`;
  }

  function tarjetaLote(fila, hoy) {
    const { lote, cantidad } = fila;
    const detalles = `${lineaHuevos(fila, hoy)}${lineaAlimento(fila, hoy)}${textosRetiro(fila).map((t) => `<p class="lote-retiro">${t}</p>`).join("")}`;
    return `
      <li class="lote tarjeta" data-lote="${escaparHtml(lote.codigo)}">
        <div class="lote-encabezado">
          ${htmlFoto(fila.urlFoto, "miniatura", `Foto de ${lote.nombre}`, iconoLote(lote))}
          <div class="lote-cuerpo">
            <h2><a href="${hrefLote(lote.codigo)}">${escaparHtml(lote.nombre)}</a></h2>
            <p class="lote-cantidad">${escaparHtml(textoAnimales(cantidad, lote))}</p>
          </div>
          <span class="codigo">${escaparHtml(lote.codigo)}</span>
        </div>
        <div class="etiquetas-estado">${etiquetasEstado(fila)}${insigniaProximo(fila)}</div>
        ${detalles ? `<div class="lote-detalles">${detalles}</div>` : ""}
        <div class="lote-botones">
          ${lote.anotarHuevos ? `<a class="boton" href="${hrefLote(lote.codigo)}/huevos">Anotar huevos</a>` : ""}
          <a class="boton" href="${hrefLote(lote.codigo)}/revisar">Revisar</a>
        </div>
      </li>`;
  }

  function lotesTerminados(terminados) {
    if (!terminados.length) return "";
    return `
      <details class="bloque-cerrado">
        <summary>Lotes terminados (${terminados.length})</summary>
        <ul>
          ${terminados.map(({ lote }) => `
            <li>
              <a href="${hrefLote(lote.codigo)}">${escaparHtml(lote.nombre)}</a>
              <span class="codigo">${escaparHtml(lote.codigo)} · ${escaparHtml(nombreEspecie(lote))}</span>
              <span class="ayuda">${formatearFecha(lote.cierre.fecha)}: ${escaparHtml(MOTIVOS_CIERRE_LOTE[lote.cierre.motivo] || lote.cierre.motivo)}</span>
            </li>`).join("")}
        </ul>
      </details>`;
  }

  const sinLotes = () => `
    <section class="tarjeta modulo-vacio">
      ${icono("gallina")}
      <h2>Empieza por un lote</h2>
      <p>Un lote es un grupo de animales de la misma especie que manejas juntos, como las gallinas del galpón. Un animal solo también es un lote.</p>
      <a class="boton boton-primario" href="#/animales/nuevo">Crear el primer lote</a>
    </section>`;

  // animales: lo que devuelve leerAnimales
  function htmlLotes({ filas, activos, terminados }, hoy) {
    if (!filas.length) return sinLotes();
    return `
      ${activos.length
        ? `<ul class="lotes">${activos.map((fila) => tarjetaLote(fila, hoy)).join("")}</ul>`
        : `<p class="vacio tarjeta">No hay lotes activos.</p>`}
      ${lotesTerminados(terminados)}`;
  }

  Raiz.animales.lista = { hrefLote, iconoLote, textoPromedio, etiquetasEstado, insigniaProximo, textosRetiro, htmlLotes };
})(window.Raiz = window.Raiz || {});

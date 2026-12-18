/* js/componentes/resumen.js
   Franja de resumen del encabezado de un módulo: tarjetas con un número (que pueden filtrar al tocarlas), barra de
   tramos proporcionales con su leyenda, y los números que suben de 0 a su valor al pintarse. */
(function (Raiz) {
  "use strict";
  const { $$, escaparHtml } = Raiz.utilidades;

  const PESOS = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
  // Texto del número según su formato ("dinero" o entero)
  const textoNumero = (valor, formato) => (formato === "dinero" ? PESOS.format(valor) : String(valor));

  // tarjetas: [{ clave, etiqueta, valor, tono ("alerta" | "aviso" | "neutro" | "bien"), ayuda?, filtra?, formato? }].
  // Con filtra (por defecto) es un botón que se marca con aria-pressed; sin él, solo muestra el número
  function htmlTarjetasResumen(tarjetas) {
    return `
      <div class="resumen-tarjetas">
        ${tarjetas.map(({ clave, etiqueta, valor, tono = "neutro", ayuda = "", filtra = true, formato = "" }) => {
          const numero = Number(valor) || 0;
          const contenido = `
            <span class="tarjeta-resumen-numero" data-numero="${numero}" data-formato="${formato}">${textoNumero(numero, formato)}</span>
            <span class="tarjeta-resumen-etiqueta">${escaparHtml(etiqueta)}</span>`;
          return filtra
            ? `<button type="button" class="tarjeta-resumen tono-${tono}" data-resumen="${escaparHtml(clave)}" aria-pressed="false"
                 ${valor ? "" : "disabled"} title="${escaparHtml(ayuda || `Ver solo: ${etiqueta}`)}">${contenido}</button>`
            : `<div class="tarjeta-resumen tono-${tono}" ${ayuda ? `title="${escaparHtml(ayuda)}"` : ""}>${contenido}</div>`;
        }).join("")}
      </div>`;
  }

  // tramos: [{ clave, etiqueta, valor, clase }]; los que valen 0 no salen. La clase pone el color (p. ej. cat-FIT).
  // La barra es solo visual; la leyenda lleva los botones, para no repetirlos al lector de pantalla
  function htmlBarraResumen(tramos, etiqueta) {
    const visibles = tramos.filter((t) => t.valor > 0);
    if (!visibles.length) return "";
    return `
      <div class="barra-resumen-bloque" role="group" aria-label="${escaparHtml(etiqueta)}">
        <div class="barra-resumen" aria-hidden="true">
          ${visibles.map((t) => `<span class="tramo-resumen ${t.clase}" data-tramo="${escaparHtml(t.clave)}"
            style="flex-grow: ${t.valor}" title="${escaparHtml(`${t.etiqueta}: ${t.valor}`)}"></span>`).join("")}
        </div>
        <ul class="leyenda-resumen">
          ${visibles.map((t) => `
            <li><button type="button" class="leyenda-resumen-item ${t.clase}" data-tramo="${escaparHtml(t.clave)}" aria-pressed="false">
              <span class="leyenda-resumen-punto" aria-hidden="true"></span>${escaparHtml(t.etiqueta)}
              <strong>${t.valor}</strong>
            </button></li>`).join("")}
        </ul>
      </div>`;
  }

  // De qué ruta venimos. Este listener se registra antes que el del router, así que ya se sabe al pintar.
  // Sirve para animar los números solo al llegar desde otro módulo, no al abrir una ficha o volver a la lista
  let rutaAnterior = "";
  window.addEventListener("hashchange", (e) => { rutaAnterior = new URL(e.oldURL).hash; });
  const vieneDelModulo = (ruta) => rutaAnterior === `#/${ruta}` || rutaAnterior.startsWith(`#/${ruta}/`);

  // Los números suben de 0 a su valor en ~0,6 s, salvo que el sistema pida reducir el movimiento
  function animarNumeros(contenedor) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const numeros = $$("[data-numero]", contenedor);
    const inicio = performance.now();
    const DURACION = 600;
    function paso(ahora) {
      const avance = Math.min(1, (ahora - inicio) / DURACION);
      const suave = 1 - Math.pow(1 - avance, 3);
      numeros.forEach((n) => { n.textContent = textoNumero(Math.round(Number(n.dataset.numero) * suave), n.dataset.formato); });
      if (avance < 1) requestAnimationFrame(paso);
    }
    requestAnimationFrame(paso);
  }

  // alTarjeta(clave) y alTramo(clave): qué hacer al tocar una tarjeta o un tramo (en la barra o en la leyenda).
  // animar: false cuando la pantalla se vuelve a pintar sin salir del módulo (abrir una ficha, volver a la lista)
  function montarResumen(contenedor, { alTarjeta = () => {}, alTramo = () => {}, animar = true } = {}) {
    $$("button[data-resumen]", contenedor).forEach((b) => b.addEventListener("click", () => alTarjeta(b.dataset.resumen)));
    $$("[data-tramo]", contenedor).forEach((b) => b.addEventListener("click", () => alTramo(b.dataset.tramo)));
    if (animar) animarNumeros(contenedor);
  }

  // activas(clave) → boolean, para tarjetas; tramoActivo: la clave del tramo elegido o null
  function marcarResumen(contenedor, activas, tramoActivo = null) {
    $$("button[data-resumen]", contenedor).forEach((b) => {
      const activa = activas(b.dataset.resumen);
      b.setAttribute("aria-pressed", String(activa));
      if (activa) b.disabled = false;
    });
    $$("[data-tramo]", contenedor).forEach((b) => {
      b.classList.toggle("activo", b.dataset.tramo === tramoActivo);
      b.classList.toggle("apagado", tramoActivo !== null && b.dataset.tramo !== tramoActivo);
      if (b.tagName === "BUTTON") b.setAttribute("aria-pressed", String(b.dataset.tramo === tramoActivo));
    });
  }

  Raiz.componentes = Raiz.componentes || {};
  Object.assign(Raiz.componentes, { htmlTarjetasResumen, htmlBarraResumen, animarNumeros, montarResumen, marcarResumen, vieneDelModulo });
})(window.Raiz = window.Raiz || {});

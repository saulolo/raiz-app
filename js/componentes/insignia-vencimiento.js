/* js/componentes/insignia-vencimiento.js
   Insignia de vencimiento: "Vencido · 04/2026", "Por vencer · 01/2027", la fecha sola o "Sin fecha". */
(function (Raiz) {
  "use strict";
  const { escaparHtml, normalizar } = Raiz.utilidades;
  const { formatearFecha } = Raiz.fechas;

  // estado: "vencido" | "porVencer" | "vigente" | "sinFecha" (calculado por el módulo)
  function insigniaVencimiento(insumo, estado, texto = formatearFecha(insumo.vencimiento)) {
    let prefijo = { vencido: "Vencido", porVencer: "Por vencer" }[estado];
    if (estado === "sinFecha") return `<span class="insignia insignia-sinFecha">Sin fecha</span>`;
    // Si el texto de la etiqueta ya dice el estado ("Abril 2026 · VENCIDO"), no se repite
    if (prefijo && normalizar(texto).includes(normalizar(prefijo))) prefijo = null;
    const contenido = prefijo ? `${prefijo} · ${escaparHtml(texto)}` : escaparHtml(texto);
    return `<span class="insignia insignia-${estado}">${contenido}</span>`;
  }

  Raiz.componentes = Raiz.componentes || {};
  Raiz.componentes.insigniaVencimiento = insigniaVencimiento;
})(window.Raiz = window.Raiz || {});

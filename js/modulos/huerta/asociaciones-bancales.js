/* js/modulos/huerta/asociaciones-bancales.js
   Pestaña Bancales de Asociaciones: tarjetas de los bancales de ejemplo y un bancal dibujado cuadro por cuadro, con el norte arriba. */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const M = Raiz.huerta.asociacionesModelo;
  const { RUTA_ASOCIACIONES, registrarPestana } = Raiz.huerta.asociacionesVista;
  const { hrefPlanta } = Raiz.huerta.asociacionesCultivos;

  const RUTA = `${RUTA_ASOCIACIONES}/bancales`;
  const hrefBancal = (clave) => `${RUTA}/${encodeURIComponent(clave)}`;
  const numero = (n) => String(n).replace(".", ",");
  const textoPlantas = (n) => `${n} ${n === 1 ? "planta" : "plantas"}`;

  function insignias(bancal, datos) {
    const grupo = datos.gruposRotacion.find((g) => g.clave === bancal.grupoRotacion);
    return `
      <span class="insignia insignia-plastico-${escaparHtml(bancal.plastico)}">${escaparHtml(datos.valoresPlastico[bancal.plastico] || bancal.plastico)}</span>
      ${grupo ? `<span class="insignia insignia-vigente">Rotación: ${escaparHtml(grupo.nombre)}</span>` : ""}`;
  }

  // ---------- Lista ----------

  function htmlLista(datos) {
    return `
      <ul class="tarjetas-bancales">
        ${datos.bancalesEjemplo.map((b) => `
          <li>
            <a class="tarjeta tarjeta-bancal" href="${hrefBancal(b.clave)}">
              <span class="tarjeta-bancal-numero" aria-hidden="true">${escaparHtml(b.numero)}</span>
              <span class="tarjeta-bancal-cuerpo">
                <span class="tarjeta-planta-nombre"><span class="solo-lectores">Bancal ${escaparHtml(b.numero)}: </span>${escaparHtml(b.nombre)}</span>
                <span class="tarjeta-planta-familia">${textoPlantas(M.totalesBancal(b).total)}</span>
                <span class="tarjeta-planta-insignias">${insignias(b, datos)}</span>
              </span>
            </a>
          </li>`).join("")}
      </ul>`;
  }

  // ---------- Un bancal ----------

  function htmlCuadricula(bancal, datos) {
    const { columnas, filas } = datos.cuadricula;
    const plantaDe = (clave) => M.plantaDe(datos, clave);
    const celdas = M.celdasBancal(bancal, datos.plantas).map((c) => {
      const planta = plantaDe(c.planta);
      const nombre = planta ? planta.nombre : c.planta;
      const lugar = `${c.fila}${columnas[c.columna - 1]}`;
      const etiqueta = `${lugar}: ${nombre}${c.variedad ? ` ${c.variedad}` : ""}, ${textoPlantas(c.plantas)}${c.alto * c.ancho > 1 ? `, ocupa ${c.alto * c.ancho} cuadros` : ""}`;
      return `
        <a class="cuadro${planta && planta.rol.includes("protectora") ? " cuadro-protectora" : ""}" href="${hrefPlanta(c.planta)}"
           style="grid-row: ${c.fila + 1} / span ${c.alto}; grid-column: ${c.columna + 1} / span ${c.ancho}"
           aria-label="${escaparHtml(etiqueta)}">
          <span class="cuadro-nombre">${escaparHtml(nombre)}</span>
          ${c.variedad ? `<span class="cuadro-variedad">${escaparHtml(c.variedad)}</span>` : ""}
          <span class="cuadro-cantidad" aria-hidden="true">${escaparHtml(c.plantas)}</span>
        </a>`;
    }).join("");
    const encabezados = columnas.map((col, i) => `<span class="cuadricula-columna" style="grid-row: 1; grid-column: ${i + 2}" aria-hidden="true">${escaparHtml(col)}</span>`).join("");
    const numeros = Array.from({ length: filas }, (_, i) => `<span class="cuadricula-fila" style="grid-row: ${i + 2}; grid-column: 1" aria-hidden="true">${i + 1}</span>`).join("");
    return `
      <figure class="bancal-dibujo">
        <p class="bancal-norte" aria-hidden="true">↑ Norte</p>
        <div class="cuadricula-bancal" style="grid-template-columns: 24px repeat(${columnas.length}, minmax(0, 1fr)); grid-template-rows: auto repeat(${filas}, minmax(64px, auto))">
          ${encabezados}${numeros}${celdas}
        </div>
        <figcaption>${escaparHtml(datos.cuadricula.nota)} Vista desde arriba: ${numero(datos.cuadricula.anchoM)} × ${numero(datos.cuadricula.largoM)} m, en cuadros de ${datos.cuadricula.ladoCm} × ${datos.cuadricula.ladoCm} cm. El número de cada cuadro es cuántas plantas lleva.</figcaption>
      </figure>`;
  }

  function htmlTotales(bancal, datos) {
    const { lista, total } = M.totalesBancal(bancal);
    return `
      <section class="grupo-ficha">
        <h3>Lo que lleva</h3>
        <ul class="totales-bancal">
          ${lista.map((x) => {
            const planta = M.plantaDe(datos, x.planta);
            return `
              <li>
                <a href="${hrefPlanta(x.planta)}">${escaparHtml(planta ? planta.nombre : x.planta)}</a>${x.variedad ? ` <span class="totales-variedad">${escaparHtml(x.variedad)}</span>` : ""}
                <span class="totales-cantidad">${x.plantas}</span>
              </li>`;
          }).join("")}
        </ul>
        <p class="totales-bancal-total"><span>Total</span><strong>${textoPlantas(total)}</strong></p>
      </section>`;
  }

  function htmlBancal(bancal, datos) {
    const indice = datos.bancalesEjemplo.indexOf(bancal);
    const anterior = datos.bancalesEjemplo[indice - 1];
    const siguiente = datos.bancalesEjemplo[indice + 1];
    return `
      <p class="bancal-volver"><a href="${RUTA}">← Todos los bancales</a></p>
      <header class="bancal-encabezado">
        <h2 id="titulo-bancal" tabindex="-1">${escaparHtml(bancal.numero)}. ${escaparHtml(bancal.nombre)}</h2>
        <div class="ficha-etiquetas">${insignias(bancal, datos)}</div>
        ${bancal.nota ? `<p class="bancal-nota">${escaparHtml(bancal.nota)}</p>` : ""}
      </header>
      <div class="bancal-detalle">
        ${htmlCuadricula(bancal, datos)}
        <div class="bancal-lateral">${htmlTotales(bancal, datos)}</div>
      </div>
      <nav class="bancal-paginas" aria-label="Otros bancales">
        ${anterior ? `<a class="boton" href="${hrefBancal(anterior.clave)}">← ${escaparHtml(anterior.nombre)}</a>` : "<span></span>"}
        ${siguiente ? `<a class="boton" href="${hrefBancal(siguiente.clave)}">${escaparHtml(siguiente.nombre)} →</a>` : ""}
      </nav>`;
  }

  // ---------- Pestaña ----------

  const html = (ruta, datos) => (ruta.bancal ? htmlBancal(ruta.bancal, datos) : htmlLista(datos));

  // Al abrir un bancal, el título queda a la vista y con el foco (sin cambiar el foco si venía de una pestaña)
  function montar(contenedor, ruta) {
    if (!ruta.bancal) return;
    document.title = `${ruta.bancal.nombre} · Raíz`;
    if (document.activeElement && document.activeElement.closest(".pestanas-asociaciones")) return;
    $("#titulo-bancal", contenedor).focus();
  }

  registrarPestana("bancales", { html, montar });
})(window.Raiz = window.Raiz || {});

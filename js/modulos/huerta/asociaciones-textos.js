/* js/modulos/huerta/asociaciones-textos.js
   Pestañas Protectoras, Sucesiones, Manejo y Qué está probado de Asociaciones. Los textos salen tal cual de ASOCIACIONES_CULTIVOS;
   los códigos de fuente solo se muestran en Qué está probado. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;
  const M = Raiz.huerta.asociacionesModelo;
  const { registrarPestana } = Raiz.huerta.asociacionesVista;
  const { hrefPlanta } = Raiz.huerta.asociacionesCultivos;

  const enlacePlanta = (p) => `<a href="${hrefPlanta(p.clave)}">${escaparHtml(p.nombre)}</a>`;
  const seccion = (titulo, contenido, clase = "") => `
    <section class="tarjeta seccion-asociaciones ${clase}">
      <h2>${titulo}</h2>
      ${contenido}
    </section>`;

  // ---------- Protectoras ----------

  function tarjetasProtectoras(plantas) {
    return `
      <ul class="lista-protectoras">
        ${plantas.map((p) => `
          <li>
            <p class="protectora-nombre">${enlacePlanta(p)}</p>
            ${p.funcionProtectora ? `<p>${escaparHtml(p.funcionProtectora)}</p>` : ""}
            ${p.donde ? `<p class="protectora-donde"><span>Dónde va:</span> ${escaparHtml(p.donde)}</p>` : ""}
          </li>`).join("")}
      </ul>`;
  }

  function htmlProtectoras(ruta, datos) {
    const { dentro, fuera } = M.protectoras(datos.plantas);
    return `
      ${seccion(`Dentro del bancal <span class="seccion-cuenta">${dentro.length}</span>`, tarjetasProtectoras(dentro))}
      ${seccion(`Fuera del bancal <span class="seccion-cuenta">${fuera.length}</span>`, tarjetasProtectoras(fuera))}`;
  }

  // ---------- Sucesiones ----------

  function htmlSucesiones(ruta, datos) {
    const efectos = `
      <dl class="lista-efectos">
        ${datos.efectosAsociacion.map((e) => `<div><dt>${escaparHtml(e.nombre)}</dt><dd>${escaparHtml(e.texto)}</dd></div>`).join("")}
      </dl>`;
    const sucesiones = datos.sucesiones.map((s) => `
      <article class="sucesion">
        <h3>${escaparHtml(s.nombre)}</h3>
        <ol class="pasos-sucesion">
          ${M.ordenSucesion(datos, s).map((p) => `
            <li>${enlacePlanta(p)}${p.diasCosechaAprox === null ? "" : `<span>unos ${p.diasCosechaAprox} días</span>`}</li>`).join("")}
        </ol>
        <p>${escaparHtml(s.texto)}</p>
      </article>`).join("");
    return `
      ${seccion("Cómo se ayudan las plantas", efectos)}
      ${seccion("Sucesiones", `<p class="seccion-ayuda">${escaparHtml(datos.notaCiclos)}</p>${sucesiones}`)}`;
  }

  // ---------- Manejo ----------

  function htmlManejo(ruta, datos) {
    const plantasDe = (grupo) => datos.plantas.filter((p) => p.grupoRotacion === grupo.clave);
    const grupos = `
      <dl class="grupos-rotacion">
        ${datos.gruposRotacion.map((g) => `
          <div>
            <dt>${escaparHtml(g.nombre)}</dt>
            <dd>${plantasDe(g).map(enlacePlanta).join(", ") || `<span class="sin-dato">Ninguna</span>`}</dd>
          </div>`).join("")}
      </dl>`;
    const rotacion = `
      <ol class="pasos-rotacion">${datos.rotacion.map((paso) => `<li>${escaparHtml(paso)}</li>`).join("")}</ol>
      <p>${escaparHtml(datos.notaRotacion)}</p>
      <h3>Qué planta va en cada grupo</h3>
      ${grupos}`;
    const babosas = `<ul class="lista-manejo">${datos.babosas.map((t) => `<li>${escaparHtml(t)}</li>`).join("")}</ul>`;
    const plastico = `
      <dl class="lista-efectos">
        ${datos.manejoPlastico.map((m) => `<div><dt>${escaparHtml(m.tema)}</dt><dd>${escaparHtml(m.texto)}</dd></div>`).join("")}
      </dl>`;
    return `
      ${seccion("Rotación", rotacion)}
      ${seccion("Babosas", babosas)}
      ${seccion("Manejo bajo plástico", plastico)}`;
  }

  // ---------- Qué está probado ----------

  function htmlEvidencia(ruta, datos) {
    const nivel = (clave) => `<span class="insignia insignia-nivel insignia-nivel-${escaparHtml(clave)}">${escaparHtml(datos.nivelesEvidencia[clave] || clave)}</span>`;
    const tabla = `
      <table class="tabla-evidencia">
        <thead><tr><th scope="col">Efecto</th><th scope="col">Qué se sabe</th><th scope="col">Nivel</th><th scope="col">Fuente</th></tr></thead>
        <tbody>
          ${datos.evidencia.map((e) => `
            <tr>
              <th scope="row">${escaparHtml(e.efecto)}</th>
              <td>${escaparHtml(e.texto)}</td>
              <td data-etiqueta="Nivel">${nivel(e.nivel)}</td>
              <td data-etiqueta="Fuente">${e.fuente ? `<a href="#fuente-${escaparHtml(e.fuente)}">${escaparHtml(e.fuente)}</a>` : `<span class="sin-dato">Sin dato</span>`}</td>
            </tr>`).join("")}
        </tbody>
      </table>`;
    const fuentes = `
      <ol class="lista-fuentes">
        ${datos.fuentes.map((f) => `
          <li id="fuente-${escaparHtml(f.codigo)}" tabindex="-1">
            <span class="fuente-codigo">${escaparHtml(f.codigo)}</span>
            ${f.url && /^https?:\/\//.test(f.url)
              ? `<a href="${escaparHtml(f.url)}" target="_blank" rel="noopener">${escaparHtml(f.titulo)}</a>`
              : `<span>${escaparHtml(f.titulo)}</span>`}
          </li>`).join("")}
      </ol>`;
    return `
      ${seccion("Qué está probado", `<p class="seccion-ayuda">${Object.entries(datos.nivelesEvidencia).map(([clave]) => nivel(clave)).join(" ")}</p>${tabla}`)}
      ${seccion("Fuentes", fuentes)}`;
  }

  // Los enlaces a una fuente bajan a ella sin cambiar la ruta (el hash es la ruta de la app)
  function montarEvidencia(contenedor) {
    contenedor.addEventListener("click", (evento) => {
      const enlace = evento.target.closest('a[href^="#fuente-"]');
      if (!enlace) return;
      evento.preventDefault();
      const destino = document.getElementById(enlace.getAttribute("href").slice(1));
      if (!destino) return;
      destino.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      destino.focus({ preventScroll: true });
    });
  }

  registrarPestana("protectoras", { html: htmlProtectoras });
  registrarPestana("sucesiones", { html: htmlSucesiones });
  registrarPestana("manejo", { html: htmlManejo });
  registrarPestana("evidencia", { html: htmlEvidencia, montar: montarEvidencia });
})(window.Raiz = window.Raiz || {});

/* js/modulos/huerta/tipos-vistas.js
   Pantallas del catálogo de tipos de huerto (#/huerta/tipos…). Solo lectura: salen de TIPOS_HUERTO, sin tocar la base. */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { icono } = Raiz.iconos;
  const { PESTANAS_HUERTO, tipoDisponible, leerRutaTipos } = Raiz.huerta.tiposModelo;
  const { ilustracionHuerto } = Raiz.huerta.tiposIlustraciones;
  const { guiaDe, seccionesDeGuias, htmlGuia, montarGuia, guiaPintada, irASeccion } = Raiz.huerta.guiaVista;

  const RUTA_TIPOS = "#/huerta/tipos";

  // Tarjeta de un tipo o un subtipo. Con página es un enlace; sin página dice "Próximamente" y no hace nada
  function tarjeta({ clave, nombre, descripcion }, { href, disponible, detalle }) {
    const contenido = `
      ${ilustracionHuerto(clave)}
      <div class="tarjeta-huerto-cuerpo">
        <h2>${escaparHtml(nombre)}</h2>
        <p>${escaparHtml(descripcion)}</p>
        ${detalle || !disponible ? `
          <div class="tarjeta-huerto-pie">
            ${detalle ? `<span>${escaparHtml(detalle)}</span>` : ""}
            ${disponible ? "" : `<span class="insignia insignia-vigente">Próximamente</span>`}
          </div>` : ""}
      </div>`;
    return disponible
      ? `<li><a class="tarjeta tarjeta-huerto" href="${href}">${contenido}</a></li>`
      : `<li><div class="tarjeta tarjeta-huerto tarjeta-huerto-sin-pagina">${contenido}</div></li>`;
  }

  // Camino con enlaces, menos el último, que es la pantalla actual. pasos: [{ nombre, href? }]
  const camino = (pasos) => `
    <nav class="camino-huerto" aria-label="Camino">
      <ol>
        ${pasos.map(({ nombre, href }) => `
          <li>${href ? `<a href="${href}">${escaparHtml(nombre)}</a>` : `<span aria-current="page">${escaparHtml(nombre)}</span>`}</li>`).join("")}
      </ol>
    </nav>`;

  const CAMINO_TIPOS = [{ nombre: "Huerta", href: "#/huerta" }, { nombre: "Tipos de huerto", href: RUTA_TIPOS }];

  function pintarTipos(contenido) {
    contenido.innerHTML = `
      <nav class="camino-huerto" aria-label="Camino"><a href="#/huerta">← Huerta</a></nav>
      <header class="encabezado-tipos">
        <h1 class="titulo-pantalla">${icono("brote")}Tipos de huerto</h1>
        <p>Elige un tipo para ver cómo se hace</p>
      </header>
      <ul class="tarjetas-huerto">
        ${TIPOS_HUERTO.map((tipo) => tarjeta(tipo, {
          href: `${RUTA_TIPOS}/${tipo.clave}`,
          disponible: tipoDisponible(tipo),
          detalle: `${tipo.subtipos.length} ${tipo.subtipos.length === 1 ? "subtipo" : "subtipos"}`
        })).join("")}
      </ul>`;
    document.title = "Tipos de huerto · Raíz";
  }

  function pintarSubtipos(contenido, tipo) {
    contenido.innerHTML = `
      ${camino([...CAMINO_TIPOS, { nombre: tipo.nombre }])}
      <header class="encabezado-tipos">
        <h1 class="titulo-pantalla">${escaparHtml(tipo.nombre)}</h1>
        <p>${escaparHtml(tipo.descripcion)}</p>
      </header>
      <ul class="tarjetas-huerto">
        ${tipo.subtipos.map((subtipo) => tarjeta(subtipo, {
          href: `${RUTA_TIPOS}/${tipo.clave}/${subtipo.clave}`,
          disponible: subtipo.disponible
        })).join("")}
      </ul>`;
    document.title = `${tipo.nombre} · Raíz`;
  }

  const enConstruccion = (pestana) => `
    <section class="tarjeta en-construccion">
      ${icono(pestana.icono)}
      <h2>En construcción</h2>
      <p>${escaparHtml(pestana.frase)}</p>
    </section>`;

  // Página de un subtipo. Las pestañas son enlaces a su ruta: así funcionan Atrás, recargar y los enlaces directos.
  // La Guía de un subtipo con guía la pinta; las demás pestañas dicen "En construcción".
  // Si la guía ya está en pantalla, cambiar de sección solo baja a ella: no la vuelve a pintar
  function pintarSubtipo(contenido, { tipo, subtipo, pestana, seccion }) {
    const hrefTipo = `${RUTA_TIPOS}/${tipo.clave}`;
    const desdePestana = Boolean(document.activeElement.closest(".pestanas-huerto"));
    const guia = pestana.clave === "guia" ? guiaDe(subtipo.clave) : null;
    document.title = `${subtipo.nombre} · Raíz`;
    if (guia && guiaPintada(contenido, subtipo.clave)) {
      irASeccion(seccion);
      return;
    }
    contenido.innerHTML = `
      ${camino([...CAMINO_TIPOS, { nombre: tipo.nombre, href: hrefTipo }, { nombre: subtipo.nombre }])}
      <header class="tarjeta encabezado-subtipo">
        ${ilustracionHuerto(subtipo.clave)}
        <div>
          <h1>${escaparHtml(subtipo.nombre)}</h1>
          <p>${escaparHtml(subtipo.descripcion)}</p>
        </div>
      </header>
      <nav class="pestanas-huerto" aria-label="Secciones de ${escaparHtml(subtipo.nombre)}">
        ${PESTANAS_HUERTO.map(({ clave, nombre, icono: dibujo }) => `
          <a href="${hrefTipo}/${subtipo.clave}/${clave}"${clave === pestana.clave ? ` aria-current="page"` : ""}>${icono(dibujo)}${escaparHtml(nombre)}</a>`).join("")}
      </nav>
      ${guia ? htmlGuia(guia, tipo, `${hrefTipo}/${subtipo.clave}/guia`) : enConstruccion(pestana)}`;
    if (guia) montarGuia(contenido, guia, seccion);
    // Al cambiar de pestaña con el teclado, el foco sigue en la que se abrió
    if (desdePestana) $(".pestanas-huerto [aria-current]", contenido).focus();
  }

  // partes: lo que sigue a #/huerta/tipos. Lo que no existe o no tiene página vuelve a los tipos
  function renderizarTipos(contenido, partes) {
    const ruta = leerRutaTipos(TIPOS_HUERTO, partes, seccionesDeGuias());
    if (!ruta) location.replace(RUTA_TIPOS);
    else if (ruta.subtipo) pintarSubtipo(contenido, ruta);
    else if (ruta.tipo) pintarSubtipos(contenido, ruta.tipo);
    else pintarTipos(contenido);
  }

  Raiz.huerta = Raiz.huerta || {};
  Raiz.huerta.tiposVistas = { renderizarTipos };
})(window.Raiz = window.Raiz || {});

/* js/modulos/huerta/asociaciones-vista.js
   Página Asociaciones de cultivos (#/huerta/asociaciones…): camino, encabezado, pestañas y la pestaña abierta.
   Solo lectura: sale de ASOCIACIONES_CULTIVOS, sin tocar la base. */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { icono } = Raiz.iconos;
  const { PESTANAS_ASOCIACIONES, leerRutaAsociaciones } = Raiz.huerta.asociacionesModelo;

  const RUTA = "#/huerta/asociaciones";

  // Lo que pinta cada pestaña: { html(ruta, datos), montar?(contenedor, ruta, datos), actualizar?(ruta, datos) }.
  // Con actualizar, si la pestaña ya está en pantalla no se vuelve a pintar: solo se le pasa la ruta nueva
  const PINTORES = {};

  function pintar(contenido, ruta) {
    const datos = ASOCIACIONES_CULTIVOS;
    const pintor = PINTORES[ruta.pestana.clave];
    document.title = "Asociaciones de cultivos · Raíz";
    const pintada = $(`.asociaciones-pestana[data-pestana="${ruta.pestana.clave}"]`, contenido);
    if (pintada && pintor.actualizar) {
      pintor.actualizar(ruta, datos);
      return;
    }
    const desdePestana = Boolean(document.activeElement && document.activeElement.closest(".pestanas-asociaciones"));
    contenido.innerHTML = `
      <nav class="camino-huerto" aria-label="Camino">
        <ol>
          <li><a href="#/huerta">Huerta</a></li>
          <li><span aria-current="page">Asociaciones de cultivos</span></li>
        </ol>
      </nav>
      <header class="encabezado-tipos">
        <h1 class="titulo-pantalla">${icono("brote")}Asociaciones de cultivos</h1>
        <p>${escaparHtml(datos.descripcion)}</p>
      </header>
      <nav class="pestanas-huerto pestanas-asociaciones" aria-label="Secciones de Asociaciones de cultivos">
        ${PESTANAS_ASOCIACIONES.map(({ clave, nombre }) => `
          <a href="${RUTA}/${clave}"${clave === ruta.pestana.clave ? ` aria-current="page"` : ""}>${escaparHtml(nombre)}</a>`).join("")}
      </nav>
      <div class="asociaciones-pestana" data-pestana="${ruta.pestana.clave}">${pintor.html(ruta, datos)}</div>`;
    if (pintor.montar) pintor.montar($(".asociaciones-pestana", contenido), ruta, datos);
    // La pestaña abierta queda a la vista en la barra, y con el teclado el foco sigue en ella
    const actual = $(".pestanas-asociaciones [aria-current]", contenido);
    actual.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (desdePestana) actual.focus();
  }

  // partes: lo que sigue a #/huerta/asociaciones. Lo que no existe vuelve a la primera pestaña
  function renderizarAsociaciones(contenido, partes) {
    const ruta = leerRutaAsociaciones(ASOCIACIONES_CULTIVOS, partes);
    if (!ruta) location.replace(RUTA);
    else pintar(contenido, ruta);
  }

  // Los archivos de cada pestaña (cargados después) se registran aquí. Las 7 tienen el suyo
  function registrarPestana(clave, pintor) { PINTORES[clave] = pintor; }

  Raiz.huerta = Raiz.huerta || {};
  Raiz.huerta.asociacionesVista = { RUTA_ASOCIACIONES: RUTA, renderizarAsociaciones, registrarPestana };
})(window.Raiz = window.Raiz || {});

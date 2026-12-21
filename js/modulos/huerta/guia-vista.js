/* js/modulos/huerta/guia-vista.js
   Pestaña Guía de un subtipo de huerto que tiene guía: portada, índice, introducción, secciones y cierre.
   Ir a una sección no vuelve a pintar la guía: baja hasta ella y lleva el foco al título. Solo lee los datos; los enlaces
   de Referencias los maneja guia-enlaces.js. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;
  const { clavesSecciones, textoPlano } = Raiz.huerta.guiaModelo;
  const { htmlTexto, htmlImagen, htmlBloques } = Raiz.huerta.guiaBloques;
  const { montarFiguras } = Raiz.huerta.guiaFigura;
  const { montarEnlaces } = Raiz.huerta.guiaEnlaces;

  const MENOS_MOVIMIENTO = "(prefers-reduced-motion: reduce)";
  const ESPERA_FIN_SCROLL_MS = 2000; // por si el navegador no avisa "scrollend" (no hubo nada que bajar)

  // Las guías que existen, por clave de subtipo (datos/guias/*.js)
  const GUIAS = [GUIA_MESA_CULTIVO];
  const guiaDe = (claveSubtipo) => GUIAS.find((g) => g.subtipo === claveSubtipo) || null;

  // { claveSubtipo: [claves de sus secciones] }: las rutas …/guia/<sección> que existen (leerRutaTipos)
  const seccionesDeGuias = () => Object.fromEntries(GUIAS.map((g) => [g.subtipo, clavesSecciones(g)]));

  // Portada: banda verde con los textos del manual y la imagen debajo. El manual dice "Horizontales";
  // aquí va el nombre del tipo de huerto, que es el que existe en la app
  const portada = (guia, tipo) => `
    <header class="guia-portada">
      <div class="guia-portada-banda">
        <p class="guia-portada-arriba"><span class="guia-marca"><span class="guia-hoja" aria-hidden="true"></span>Raíz</span>
          <span>Módulo Huerta · ${escaparHtml(tipo.nombre)}</span></p>
        <h2>${htmlTexto(guia.portada.titulo)}</h2>
        <p class="guia-portada-subtitulo">${htmlTexto(guia.portada.subtitulo)}</p>
      </div>
      ${htmlImagen(guia.portada.imagen, guia.carpetaImagenes)}
    </header>`;

  const tituloIndice = (s) => s.tituloIndice || s.titulo;

  // Índice: columna fija con la ventana ancha; desplegable "Contenido" fijo arriba con la ventana angosta
  const indice = (guia, hrefGuia) => `
    <nav class="guia-indice" aria-label="Contenido de la guía">
      <button type="button" class="guia-indice-boton" aria-expanded="false" aria-controls="guia-indice-lista">
        <span class="guia-indice-rotulo">Contenido</span><span class="guia-indice-actual"></span>
      </button>
      <p class="guia-indice-titulo" aria-hidden="true">Contenido</p>
      <ol class="guia-indice-lista" id="guia-indice-lista">
        ${guia.secciones.map((s) => `
          <li><a href="${escaparHtml(`${hrefGuia}/${s.clave}`)}" data-seccion="${escaparHtml(s.clave)}">
            <span class="guia-indice-numero">${s.numero === null ? "" : escaparHtml(s.numero)}</span><span>${htmlTexto(tituloIndice(s))}</span>
          </a></li>`).join("")}
      </ol>
    </nav>`;

  // Con número en un círculo; Fuentes no tiene número y lleva un punto. El cierre va al final de la última (Fuentes)
  const seccion = (s, guia, ultima) => `
    <section class="guia-seccion" data-seccion="${escaparHtml(s.clave)}">
      <h2 class="guia-seccion-titulo" tabindex="-1">
        <span class="guia-seccion-numero"${s.numero === null ? ` aria-hidden="true">·` : `>${escaparHtml(s.numero)}`}</span>
        <span>${htmlTexto(s.titulo)}</span>
      </h2>
      ${htmlBloques(s.bloques, guia)}
      ${ultima && guia.cierre ? `<p class="guia-cierre"><span class="guia-hoja" aria-hidden="true"></span>${htmlTexto(guia.cierre)}</p>` : ""}
    </section>`;

  // hrefGuia: la ruta de la pestaña Guía; cada sección es hrefGuia/<clave>
  function htmlGuia(guia, tipo, hrefGuia) {
    return `
      <div class="guia" data-subtipo="${escaparHtml(guia.subtipo)}">
        ${indice(guia, hrefGuia)}
        <div class="guia-contenido">
          ${portada(guia, tipo)}
          <section class="guia-introduccion" aria-label="Introducción">${htmlBloques(guia.introduccion, guia)}</section>
          ${guia.secciones.map((s, i) => seccion(s, guia, i === guia.secciones.length - 1)).join("")}
        </div>
      </div>`;
  }

  /* ---------- Sección actual, desplegable y bajar a una sección ---------- */
  // La guía que está en pantalla: { elemento, guia, actual, navegando, espera, desmontar }. Solo hay una
  let estado = null;

  const seccionesEn = (elemento) => [...elemento.querySelectorAll(".guia-seccion")];

  function marcarActual(clave) {
    if (!estado || estado.actual === clave) return;
    estado.actual = clave;
    const { elemento, guia } = estado;
    elemento.querySelectorAll(".guia-indice-lista a").forEach((a) => {
      if (a.dataset.seccion === clave) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
    const s = guia.secciones.find((x) => x.clave === clave);
    elemento.querySelector(".guia-indice-actual").textContent = s ? textoPlano(tituloIndice(s)) : "";
    mostrarActualEnLista();
  }

  // En la columna y en el desplegable abierto, la sección actual siempre se ve, sin mover la página
  function mostrarActualEnLista() {
    const lista = estado.elemento.querySelector(".guia-indice-lista");
    const enlace = lista.querySelector("a[aria-current]");
    if (!enlace || lista.scrollHeight <= lista.clientHeight) return;
    const arriba = enlace.getBoundingClientRect().top - lista.getBoundingClientRect().top + lista.scrollTop;
    if (arriba < lista.scrollTop || arriba + enlace.offsetHeight > lista.scrollTop + lista.clientHeight) {
      lista.scrollTop = arriba - (lista.clientHeight - enlace.offsetHeight) / 2;
    }
  }

  // La actual es la última cuyo título ya pasó por debajo del índice y del aviso. Al final de la página, la última que se ve
  function calcularActual() {
    if (!estado || estado.navegando) return;
    const secciones = seccionesEn(estado.elemento);
    let actual = null;
    for (const s of secciones) {
      const margen = parseFloat(getComputedStyle(s).scrollMarginTop) || 0;
      if (s.getBoundingClientRect().top <= margen + 8) actual = s.dataset.seccion;
    }
    const alFinal = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if (alFinal) {
      const visibles = secciones.filter((s) => s.getBoundingClientRect().top < window.innerHeight);
      if (visibles.length) actual = visibles[visibles.length - 1].dataset.seccion;
    }
    marcarActual(actual);
  }

  function terminarNavegacion() {
    if (!estado) return;
    clearTimeout(estado.espera);
    estado.navegando = false;
  }

  function alternarDesplegable(abrir) {
    if (!estado) return;
    const indice = estado.elemento.querySelector(".guia-indice");
    indice.classList.toggle("abierta", abrir);
    indice.querySelector(".guia-indice-boton").setAttribute("aria-expanded", String(abrir));
    if (abrir) mostrarActualEnLista();
  }

  // clave null: el principio de la guía. Mientras baja, la sección marcada es la de destino
  function irASeccion(clave, { animar = true } = {}) {
    if (!estado) return;
    alternarDesplegable(false);
    const comportamiento = animar && !matchMedia(MENOS_MOVIMIENTO).matches ? "smooth" : "auto";
    const destino = clave && seccionesEn(estado.elemento).find((s) => s.dataset.seccion === clave);
    clearTimeout(estado.espera);
    estado.navegando = true;
    estado.espera = setTimeout(() => { terminarNavegacion(); calcularActual(); }, ESPERA_FIN_SCROLL_MS);
    if (destino) {
      marcarActual(clave);
      destino.scrollIntoView({ behavior: comportamiento, block: "start" });
      destino.querySelector(".guia-seccion-titulo").focus({ preventScroll: true });
    } else {
      marcarActual(null);
      window.scrollTo({ top: 0, behavior: comportamiento });
    }
  }

  // ¿Ya está pintada la guía de este subtipo? Entonces cambiar de sección no la vuelve a pintar
  const guiaPintada = (contenido, claveSubtipo) =>
    Boolean(estado && estado.elemento.isConnected && contenido.contains(estado.elemento) && estado.elemento.dataset.subtipo === claveSubtipo);

  function montarIndice(elemento) {
    const boton = elemento.querySelector(".guia-indice-boton");
    boton.addEventListener("click", () => alternarDesplegable(boton.getAttribute("aria-expanded") !== "true"));
    elemento.querySelector(".guia-indice").addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || boton.getAttribute("aria-expanded") !== "true") return;
      e.stopPropagation();
      alternarDesplegable(false);
      boton.focus();
    });
    elemento.querySelector(".guia-indice-lista").addEventListener("click", (e) => {
      const enlace = e.target.closest("a[data-seccion]");
      if (!enlace) return;
      alternarDesplegable(false);
      // La misma ruta no cambia el hash: se baja de nuevo a la sección sin pasar por el router
      if (enlace.getAttribute("href") === location.hash) {
        e.preventDefault();
        irASeccion(enlace.dataset.seccion);
      }
    });
  }

  // Después de pintar la guía: figuras, índice, sección actual y, si la ruta la trae, bajar a la sección
  function montarGuia(contenido, guia, claveSeccion) {
    const elemento = contenido.querySelector(".guia");
    if (!elemento) return;
    if (estado) estado.desmontar();
    let pendiente = false;
    const alBajar = () => {
      if (!elemento.isConnected) { desmontar(); return; }
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(() => { pendiente = false; calcularActual(); });
    };
    const alFinDelScroll = () => { if (estado && estado.navegando) { terminarNavegacion(); calcularActual(); } };
    const alTocarFuera = (e) => {
      if (!elemento.isConnected) { desmontar(); return; }
      if (!e.target.closest(".guia-indice")) alternarDesplegable(false);
    };
    function desmontar() {
      window.removeEventListener("scroll", alBajar);
      window.removeEventListener("scrollend", alFinDelScroll);
      document.removeEventListener("pointerdown", alTocarFuera);
      if (estado && estado.elemento === elemento) { clearTimeout(estado.espera); estado = null; }
    }
    estado = { elemento, guia, actual: undefined, navegando: false, espera: null, desmontar };
    window.addEventListener("scroll", alBajar, { passive: true });
    window.addEventListener("scrollend", alFinDelScroll);
    document.addEventListener("pointerdown", alTocarFuera);
    montarFiguras(elemento);
    montarEnlaces(elemento, guia.subtipo);
    montarIndice(elemento);
    marcarActual(null);
    if (claveSeccion) requestAnimationFrame(() => irASeccion(claveSeccion, { animar: false }));
  }

  Raiz.huerta = Raiz.huerta || {};
  Raiz.huerta.guiaVista = { guiaDe, seccionesDeGuias, htmlGuia, montarGuia, guiaPintada, irASeccion };
})(window.Raiz = window.Raiz || {});

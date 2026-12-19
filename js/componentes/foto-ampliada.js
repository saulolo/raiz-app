/* js/componentes/foto-ampliada.js
   Foto ampliada de las listas y de las fichas: flotante al pasar el mouse, y en pantalla completa al tocarla
   o al hacer clic, en ella o en la flotante. Las dos tienen zoom.
   Escucha en document, porque las listas se repintan con cada filtro. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;
  const { icono } = Raiz.iconos;
  const { ubicarFlotante, montarZoom } = Raiz.componentes;

  const ESPERA_MS = 150; // para que no parpadee al cruzar la lista con el mouse
  const GRACIA_MS = 250; // para pasar el mouse de la miniatura a la foto flotante sin que desaparezca
  const PAUSA_TOQUE_MS = 350; // después de cerrar la foto, para que un doble toque no active lo que queda debajo

  const MAXIMO_FICHA = { ancho: 960, alto: 960 }; // en la ficha la foto ya es grande: la flotante llega casi al alto de la ventana
  const ESPACIO_MINIMO = 480; // con menos espacio al lado, la flotante puede tapar la foto de la ficha
  const AUMENTO_MINIMO = 1.1; // si no se vería más grande que en la página, no se muestra

  // Miniatura de una lista o foto principal de una ficha. El ícono de reemplazo no lleva la clase foto-insumo
  const esMiniatura = (el) => el instanceof HTMLImageElement && el.matches(".miniatura.foto-insumo, .foto-grande.foto-insumo");

  /* ---------- Foto flotante (mouse) ---------- */
  let espera = null;   // temporizador antes de mostrar
  let despedida = null; // temporizador antes de ocultar
  let flotante = null; // { marco, miniatura, vigia, desmontar }; solo hay una a la vez

  function ocultarFlotante() {
    clearTimeout(espera);
    clearTimeout(despedida);
    if (!flotante) return;
    flotante.vigia.disconnect();
    flotante.desmontar();
    flotante.marco.remove();
    flotante = null;
  }

  function despedirFlotante() {
    clearTimeout(espera);
    clearTimeout(despedida);
    despedida = setTimeout(ocultarFlotante, GRACIA_MS);
  }

  // En la ficha, la flotante usa el espacio del lado para no tapar la foto
  function maximoDe(miniatura, caja, anchoVentana) {
    if (!miniatura.matches(".foto-grande")) return undefined;
    const espacio = Math.max(caja.left, anchoVentana - caja.right) - 24; // separación y margen
    return espacio < ESPACIO_MINIMO ? MAXIMO_FICHA : { ...MAXIMO_FICHA, ancho: Math.min(MAXIMO_FICHA.ancho, espacio) };
  }

  function mostrarFlotante(miniatura) {
    ocultarFlotante();
    if (!miniatura.isConnected || !miniatura.complete || !miniatura.naturalWidth) return;
    const caja = miniatura.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement; // sin la barra de scroll
    const lugar = ubicarFlotante(
      { izquierda: caja.left, arriba: caja.top, ancho: caja.width, alto: caja.height },
      { ancho: miniatura.naturalWidth, alto: miniatura.naturalHeight },
      { ancho: clientWidth, alto: clientHeight },
      maximoDe(miniatura, caja, clientWidth)
    );
    const escalaActual = Math.min(caja.width / miniatura.naturalWidth, caja.height / miniatura.naturalHeight);
    if (lugar.alto < miniatura.naturalHeight * escalaActual * AUMENTO_MINIMO) return;
    const marco = document.createElement("div");
    marco.className = "foto-flotante";
    marco.setAttribute("aria-hidden", "true"); // la miniatura ya tiene su texto
    marco.innerHTML = `<img src="${escaparHtml(miniatura.src)}" alt="">`;
    marco.style.left = `${lugar.izquierda}px`;
    marco.style.top = `${lugar.arriba}px`;
    marco.style.width = `${lugar.ancho}px`;
    marco.style.height = `${lugar.alto}px`;
    // Si no cupo al lado y tapa la miniatura, no recibe el mouse: el clic debe llegar a la miniatura
    marco.classList.toggle("solo-ver", lugar.izquierda < caja.right && lugar.izquierda + lugar.ancho > caja.left);
    marco.addEventListener("pointerenter", () => clearTimeout(despedida));
    marco.addEventListener("pointerleave", (e) => { if (!e.buttons) despedirFlotante(); }); // arrastrando puede salirse
    const desmontar = montarZoom(marco, marco.querySelector("img"), { alTocarFoto: () => abrirVisor(miniatura) });
    document.body.appendChild(marco);

    const vigia = new MutationObserver(() => { if (!miniatura.isConnected) ocultarFlotante(); });
    vigia.observe(document.body, { childList: true, subtree: true });
    flotante = { marco, miniatura, vigia, desmontar };
  }

  const enFlotante = (el) => Boolean(flotante) && flotante.marco.contains(el);

  function alEntrar(e) {
    if (e.pointerType !== "mouse" || !esMiniatura(e.target)) return;
    clearTimeout(espera);
    // Volvió a la misma miniatura: la foto sigue como estaba, con su zoom
    if (flotante && flotante.miniatura === e.target) clearTimeout(despedida);
    else espera = setTimeout(mostrarFlotante, ESPERA_MS, e.target);
  }

  function alSalir(e) {
    if (esMiniatura(e.target)) despedirFlotante();
  }

  function alPresionar(e) {
    if (!enFlotante(e.target)) ocultarFlotante();
  }

  // Al soltar un arrastre por fuera de la flotante
  function alSoltar(e) {
    if (flotante && !enFlotante(e.target) && e.target !== flotante.miniatura) despedirFlotante();
  }

  // Con el mouse en la flotante, Esc solo la quita a ella; no cierra la ficha
  function alPresionarTecla(e) {
    if (e.key === "Escape" && flotante && flotante.marco.matches(":hover")) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    ocultarFlotante();
  }

  /* ---------- Pantalla completa ---------- */
  let visor = null;       // { elemento, anterior, desmontar }: anterior es el elemento que tenía el foco
  let regresando = false; // ya se pidió history.back(): un segundo toque no puede salir de la lista
  let cerradoEn = -Infinity; // momento del último cierre

  function abrirVisor(miniatura) {
    ocultarFlotante();
    const elemento = document.createElement("div");
    elemento.className = "visor-foto";
    elemento.setAttribute("role", "dialog");
    elemento.setAttribute("aria-modal", "true");
    elemento.setAttribute("aria-label", miniatura.alt);
    elemento.innerHTML = `
      <img src="${escaparHtml(miniatura.src)}" alt="${escaparHtml(miniatura.alt)}">
      <button type="button" class="visor-foto-cerrar" aria-label="Cerrar foto">${icono("cerrar")}</button>`;
    const cerrar = elemento.querySelector("button");
    cerrar.addEventListener("click", pedirCierre);
    const desmontar = montarZoom(elemento, elemento.querySelector("img"), { alTocarFondo: pedirCierre });
    visor = { elemento, anterior: document.activeElement, desmontar };
    document.body.appendChild(elemento);
    document.body.classList.add("con-visor");
    cerrar.focus({ preventScroll: true });
    // Misma dirección: Atrás cierra la foto sin que el router vuelva a pintar
    history.pushState({ fotoAmpliada: true }, "");
  }

  // Consume la entrada del historial; el cierre lo hace "popstate", igual que con el botón Atrás
  function pedirCierre() {
    if (regresando) return;
    regresando = true;
    history.back();
  }

  function cerrarVisor() {
    regresando = false;
    if (!visor) return;
    const { elemento, anterior, desmontar } = visor;
    desmontar();
    visor = null;
    cerradoEn = performance.now();
    elemento.remove();
    document.body.classList.remove("con-visor");
    if (anterior && anterior.isConnected) anterior.focus({ preventScroll: true });
  }

  // En captura, antes que el enlace o la fila: el clic o el toque en la foto la amplía, y en el resto de la fila abre el registro
  function alTocar(e) {
    if (visor) return;
    const recienCerrado = e.detail > 0 && performance.now() - cerradoEn < PAUSA_TOQUE_MS; // detail 0: teclado
    if (!recienCerrado && !esMiniatura(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    if (!recienCerrado) abrirVisor(e.target);
  }

  // Con la foto abierta ninguna tecla llega a los atajos; Enter y espacio siguen sirviendo en la X
  function alTeclear(e) {
    if (!visor) return;
    e.stopPropagation();
    if (e.key === "Escape" || e.key === "Tab") e.preventDefault(); // Tab no sale de la X
    if (e.key === "Escape") pedirCierre();
  }

  /* ---------- Arranque ---------- */
  // Al cambiar de ruta se cierra sin history.back(), que desharía la navegación
  function cerrarFotoAmpliada() {
    ocultarFlotante();
    cerrarVisor();
  }

  function montarFotoAmpliada() {
    document.addEventListener("pointerover", alEntrar);
    document.addEventListener("pointerout", alSalir);
    // En captura: el scroll no burbujea y otros pueden detener el clic o la tecla
    document.addEventListener("scroll", ocultarFlotante, true);
    document.addEventListener("pointerdown", alPresionar, true);
    document.addEventListener("pointerup", alSoltar, true);
    document.addEventListener("keydown", alPresionarTecla, true);
    window.addEventListener("resize", ocultarFlotante);

    document.addEventListener("click", alTocar, true);
    document.addEventListener("keydown", alTeclear, true);
    window.addEventListener("popstate", cerrarVisor);
  }

  Object.assign(Raiz.componentes, { montarFotoAmpliada, cerrarFotoAmpliada });
})(window.Raiz = window.Raiz || {});

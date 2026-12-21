/* js/modulos/huerta/guia-enlaces.js
   Referencias de una guía: los videos y páginas que guarda el usuario (nombre y enlace). Agregar, corregir y quitar. */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { ahoraIso } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { confirmar } = Raiz.ui;
  const { campoTexto, leerFormulario, mostrarErrores } = Raiz.componentes;
  const { LARGO_NOMBRE_ENLACE, normalizarUrl, urlSegura, dominioDe, esVideo, enlacesDe, validarEnlace,
    agregarEnlace, cambiarEnlace, quitarEnlace } = Raiz.huerta.guiaModelo;
  const { leerEnlacesGuias, guardarEnlacesGuias } = Raiz.huerta.repositorio;

  // Un enlace que no es http(s) (llegado de un respaldo editado a mano) sale como texto, sin enlace
  function htmlEnlace(e) {
    const segura = urlSegura(e.url);
    const titulo = escaparHtml(e.titulo);
    return `
      <li class="guia-enlace">
        <span class="guia-enlace-icono" aria-hidden="true">${icono(esVideo(e.url) ? "video" : "enlace")}</span>
        <span class="guia-enlace-texto">
          ${segura
            ? `<a href="${escaparHtml(e.url)}" target="_blank" rel="noopener noreferrer">${titulo}</a>`
            : `<span>${titulo}</span>`}
          <small>${escaparHtml(segura ? dominioDe(e.url) : e.url)}${esVideo(e.url) ? " · video" : ""}</small>
        </span>
        <span class="historial-botones">
          <button type="button" class="historial-editar" data-editar-enlace="${escaparHtml(e.id)}" aria-label="Editar ${titulo}">${icono("lapiz")}<span>Editar</span></button>
          <button type="button" class="historial-eliminar" data-quitar-enlace="${escaparHtml(e.id)}" aria-label="Eliminar ${titulo}">${icono("papelera")}<span>Eliminar</span></button>
        </span>
      </li>`;
  }

  const htmlEnlaces = (lista) => `
    ${lista.length
      ? `<ul class="guia-enlaces-lista">${lista.map(htmlEnlace).join("")}</ul>`
      : `<p class="sin-dato">Todavía no hay enlaces. Agrega los videos o páginas que quieras tener a mano.</p>`}
    <button type="button" class="boton boton-primario" data-agregar-enlace>+ Agregar enlace</button>`;

  const formulario = (enlace) => `
    <form id="formulario-enlace" class="formulario-enlace" novalidate>
      <p class="error-general" id="error-general" role="alert" hidden></p>
      ${campoTexto("titulo", "Nombre *", enlace ? enlace.titulo : null,
        { atributos: `data-foco autocomplete="off" maxlength="${LARGO_NOMBRE_ENLACE}" placeholder="Por ejemplo: Cómo armar una mesa de cultivo"` })}
      ${campoTexto("url", "Enlace *", enlace ? enlace.url : null,
        { atributos: `inputmode="url" autocomplete="off" placeholder="https://www.youtube.com/watch?v=…"`, ayuda: "Cópialo de la barra de direcciones o del botón Compartir." })}
    </form>`;

  // Lee el ajuste de nuevo antes de guardar: otra pestaña pudo cambiarlo. → false deja el modal abierto
  async function guardarDesdeModal(modal, subtipo, id) {
    const form = $("#formulario-enlace", modal);
    const leido = leerFormulario(form);
    const datos = { titulo: leido.titulo, url: normalizarUrl(leido.url) };
    try {
      const valor = await leerEnlacesGuias();
      const errores = validarEnlace(datos, enlacesDe(valor, subtipo), id);
      mostrarErrores(form, errores);
      if (Object.keys(errores).length) return false;
      await guardarEnlacesGuias(id === null ? agregarEnlace(valor, subtipo, datos, ahoraIso()) : cambiarEnlace(valor, subtipo, id, datos));
      return true;
    } catch (error) {
      console.error("Raíz: no se pudo guardar el enlace.", error);
      const general = $("#error-general", form);
      general.textContent = "No se pudo guardar. Intenta de nuevo.";
      general.hidden = false;
      return false;
    }
  }

  async function pintar(contenedor, subtipo) {
    let lista = [];
    try {
      lista = enlacesDe(await leerEnlacesGuias(), subtipo);
    } catch (error) {
      console.error("Raíz: no se pudieron leer los enlaces.", error);
    }
    if (contenedor.isConnected) contenedor.innerHTML = htmlEnlaces(lista);
    return lista;
  }

  // Después de cada cambio se pinta de nuevo la lista (no la guía) y el foco vuelve al botón de agregar
  function montarContenedor(contenedor, subtipo) {
    let lista = [];
    const repintar = async () => {
      lista = await pintar(contenedor, subtipo);
      const agregar = $("[data-agregar-enlace]", contenedor);
      if (agregar) agregar.focus({ preventScroll: true });
    };
    pintar(contenedor, subtipo).then((l) => { lista = l; });

    contenedor.addEventListener("click", async (e) => {
      const agregar = e.target.closest("[data-agregar-enlace]");
      const editar = e.target.closest("[data-editar-enlace]");
      const quitar = e.target.closest("[data-quitar-enlace]");
      if (agregar) {
        const listo = await confirmar({ titulo: "Agregar enlace", mensaje: formulario(null), html: true, textoAceptar: "Guardar",
          alAceptar: (modal) => guardarDesdeModal(modal, subtipo, null) });
        if (listo) await repintar();
      } else if (editar) {
        const enlace = lista.find((x) => String(x.id) === editar.dataset.editarEnlace);
        if (!enlace) return;
        const listo = await confirmar({ titulo: "Editar enlace", mensaje: formulario(enlace), html: true, textoAceptar: "Guardar",
          alAceptar: (modal) => guardarDesdeModal(modal, subtipo, enlace.id) });
        if (listo) await repintar();
      } else if (quitar) {
        const enlace = lista.find((x) => String(x.id) === quitar.dataset.quitarEnlace);
        if (!enlace) return;
        const si = await confirmar({ titulo: "¿Eliminar este enlace?", mensaje: `«${enlace.titulo}» sale de Referencias. El video o la página no se tocan.`,
          textoAceptar: "Eliminar", peligro: true });
        if (!si) return;
        try {
          await guardarEnlacesGuias(quitarEnlace(await leerEnlacesGuias(), subtipo, enlace.id));
        } catch (error) {
          console.error("Raíz: no se pudo eliminar el enlace.", error);
          await confirmar({ titulo: "No se pudo eliminar", mensaje: "Intenta de nuevo.", textoAceptar: "Entendido", soloAceptar: true });
          return;
        }
        await repintar();
      }
    });
  }

  // Cada bloque "enlaces" de la guía pintada (guia-bloques.js deja el contenedor vacío)
  function montarEnlaces(elemento, subtipo) {
    elemento.querySelectorAll(".guia-enlaces").forEach((c) => montarContenedor(c, subtipo));
  }

  Raiz.huerta = Raiz.huerta || {};
  Raiz.huerta.guiaEnlaces = { montarEnlaces };
})(window.Raiz = window.Raiz || {});

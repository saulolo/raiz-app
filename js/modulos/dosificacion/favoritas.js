/* js/modulos/dosificacion/favoritas.js
   Mezclas favoritas sobre la calculadora: abrir una (llena todo), guardar la actual con un nombre y eliminarla. */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { ahoraIso } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { confirmar } = Raiz.ui;
  const { campoTexto, leerFormulario, mostrarErrores } = Raiz.componentes;
  const { nombreFavorita, errorDeFavorita, textoDosisUsada, textoPreparar } = Raiz.dosificacion.calculo;
  const { leerFavoritas, guardarFavorita, eliminarFavorita } = Raiz.dosificacion.repositorio;

  function htmlFavorita(favorita, insumos) {
    const insumo = insumos.find((i) => i.codigo === favorita.codigoInsumo);
    const detalle = insumo
      ? `${insumo.nombre} · ${textoDosisUsada(favorita)} · ${textoPreparar(favorita.preparar, favorita.medida)}`
      : `${favorita.codigoInsumo} ya no está en Insumos`;
    const contenido = `<strong>${escaparHtml(favorita.nombre)}</strong><small>${escaparHtml(detalle)}</small>`;
    return `
      <li class="favorita ${insumo ? "" : "favorita-sin-insumo"}">
        ${insumo ? `<button type="button" class="favorita-abrir" data-abrir="${escaparHtml(favorita.id)}">${contenido}</button>` : `<div class="favorita-abrir">${contenido}</div>`}
        <button type="button" class="boton-icono" data-eliminar="${escaparHtml(favorita.id)}" aria-label="Eliminar la favorita ${escaparHtml(favorita.nombre)}">${icono("papelera")}</button>
      </li>`;
  }

  const avisarError = () => confirmar({ titulo: "No se pudo guardar", mensaje: "Intenta de nuevo.", textoAceptar: "Entendido", soloAceptar: true });

  // alAbrir(favorita, insumo)
  async function pintarFavoritas(zona, insumos, alAbrir) {
    const favoritas = await leerFavoritas();
    zona.innerHTML = favoritas.length ? `
      <section class="favoritas" aria-labelledby="titulo-favoritas">
        <h2 id="titulo-favoritas">Favoritas</h2>
        <ul>${favoritas.map((f) => htmlFavorita(f, insumos)).join("")}</ul>
      </section>` : "";

    zona.onclick = async ({ target }) => {
      const abrir = target.closest("[data-abrir]");
      const eliminar = target.closest("[data-eliminar]");
      const favorita = favoritas.find((f) => f.id === (abrir ? abrir.dataset.abrir : eliminar && eliminar.dataset.eliminar));
      if (!favorita) return;
      if (abrir) {
        alAbrir(favorita, insumos.find((i) => i.codigo === favorita.codigoInsumo));
        return;
      }
      const aceptado = await confirmar({
        titulo: "¿Eliminar esta favorita?", mensaje: `Se elimina «${favorita.nombre}». Lo que registraste con ella no cambia.`, textoAceptar: "Eliminar", peligro: true
      });
      if (!aceptado) return;
      try {
        await eliminarFavorita(favorita.id);
      } catch (error) {
        console.error("Raíz: no se pudo eliminar la favorita.", error);
        await avisarError();
        return;
      }
      await pintarFavoritas(zona, insumos, alAbrir);
    };
  }

  // → true si se guardó; false deja el modal abierto con el error a la vista
  async function guardarDesdeModal(modal, mezcla) {
    const formulario = $("#formulario-favorita", modal);
    const { nombre } = leerFormulario(formulario);
    const error = errorDeFavorita(nombre, await leerFavoritas());
    mostrarErrores(formulario, error ? { nombre: error } : {});
    if (error) return false;
    const ahora = ahoraIso();
    try {
      await guardarFavorita({ id: `MEZ:${ahora}`, nombre, ...mezcla, creado: ahora });
      return true;
    } catch (fallo) {
      console.error("Raíz: no se pudo guardar la favorita.", fallo);
      const general = $("#error-general", formulario);
      general.textContent = "No se pudo guardar. Intenta de nuevo.";
      general.hidden = false;
      return false;
    }
  }

  // Pide el nombre y la guarda → true si quedó guardada
  const pedirFavorita = (mezcla, insumo) => confirmar({
    titulo: "Guardar como favorita",
    html: true,
    mensaje: `
      <form id="formulario-favorita" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        ${campoTexto("nombre", "Nombre", nombreFavorita(mezcla, insumo), { atributos: `data-foco autocomplete="off" maxlength="80"` })}
      </form>`,
    textoAceptar: "Guardar",
    alAceptar: (modal) => guardarDesdeModal(modal, mezcla)
  });

  Raiz.dosificacion.favoritas = { pintarFavoritas, pedirFavorita };
})(window.Raiz = window.Raiz || {});

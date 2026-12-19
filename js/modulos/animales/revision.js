/* js/modulos/animales/revision.js
   Revisión rápida de un lote en el panel, como en Árboles sin la banda: viene llena con lo de la última.
   Al marcar un problema aparece "¿Cuántos afectados?". La app no diagnostica.
   El mismo formulario corrige una revisión ya guardada. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso, fechaValida, formatearFecha } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { urlFotoGuardada } = Raiz.datos;
  const { navegar } = Raiz.router;
  const {
    campoTexto, campoEnvoltura, leerFormulario, mostrarErrores, htmlZonaFoto, montarZonaFoto,
    grupoOpciones, campoPlagas, montarPlagas, leerPlagas
  } = Raiz.componentes;
  const { ESTADOS, PRIORIDADES } = Raiz.arboles.modelo;
  const { PROBLEMAS_ANIMALES, proximaRevisionSugerida, textoAnimales } = Raiz.animales.modelo;
  const { validarRevision } = Raiz.animales.validaciones;
  const { leerMovimientos, guardarRevision, editarRevision } = Raiz.animales.repositorio;
  const { hrefLote, iconoLote } = Raiz.animales.lista;
  const { CAMPO_PROBLEMAS } = Raiz.animales.formulario;

  const SIN_REVISIONES = { estado: null, prioridad: "normal", problemas: [], otroProblema: null };

  // original: la revisión que se corrige, o null si es nueva
  function formularioRevision({ lote, cantidad, actual }, hoy, original, urlFoto) {
    const previa = original || actual || SIN_REVISIONES;
    const hrefCerrar = hrefLote(lote.codigo);
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">${original ? `Editar revisión del ${formatearFecha(original.fecha)}` : `Revisar ${escaparHtml(lote.codigo)} · ${escaparHtml(lote.nombre)}`}</h2>
      </header>
      <form id="formulario-revision" class="formulario formulario-rapido" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        ${grupoOpciones("estado", "Estado", ESTADOS, [previa.estado])}
        ${campoPlagas("Problemas vistos", PROBLEMAS_ANIMALES, previa, CAMPO_PROBLEMAS)}
        <div id="zona-afectados" ${previa.problemas.length ? "" : "hidden"}>
          ${campoEnvoltura("afectados", "¿Cuántos afectados?",
            `<input id="campo-afectados" name="afectados" type="number" min="1" step="1" inputmode="numeric" value="${original ? original.afectados ?? "" : ""}">`,
            { ayuda: `Opcional. Hoy hay ${escaparHtml(textoAnimales(cantidad, lote))}.` })}
        </div>
        ${grupoOpciones("prioridad", "Prioridad", PRIORIDADES, [previa.prioridad])}
        <div class="campo-ancho">
          <span class="etiqueta-grupo">Foto (opcional)</span>
          ${htmlZonaFoto(urlFoto, { alt: "Foto de la revisión", iconoVacia: iconoLote(lote) })}
        </div>
        ${campoTexto("nota", "Nota (opcional)", original && original.nota, { largo: true })}
        <details class="mas-opciones" id="mas-opciones" ${original ? "open" : ""}>
          <summary>Más opciones: fecha y próxima revisión</summary>
          <fieldset>
            ${campoEnvoltura("fecha", "Fecha de la revisión",
              `<input id="campo-fecha" name="fecha" type="date" max="${hoy}" value="${original ? original.fecha : hoy}">`)}
            ${campoEnvoltura("proximaRevision", "Próxima revisión",
              `<input id="campo-proximaRevision" name="proximaRevision" type="date" value="${original ? original.proximaRevision ?? "" : proximaRevisionSugerida(hoy, previa.prioridad)}">`,
              { ayuda: "Se calcula según la prioridad. Puedes cambiarla o borrarla." })}
          </fieldset>
        </details>
        <div class="formulario-acciones">
          <a class="boton" href="${hrefCerrar}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Guardar</button>
        </div>
      </form>`;
  }

  // La próxima revisión sigue a la fecha y la prioridad hasta que el usuario la cambia a mano
  function montarProximaRevision(formulario) {
    const fecha = $("#campo-fecha", formulario);
    const proxima = $("#campo-proximaRevision", formulario);
    const inicial = $('input[name="prioridad"]:checked', formulario);
    // Al editar, una próxima revisión distinta a la sugerida ya se había puesto a mano
    let cambiadaAMano = Boolean(inicial) && proxima.value !== proximaRevisionSugerida(fecha.value, inicial.value);
    proxima.addEventListener("input", () => { cambiadaAMano = true; });
    const recalcular = () => {
      const prioridad = $('input[name="prioridad"]:checked', formulario);
      if (!cambiadaAMano && prioridad && fechaValida(fecha.value)) proxima.value = proximaRevisionSugerida(fecha.value, prioridad.value);
    };
    fecha.addEventListener("input", recalcular);
    $$('input[name="prioridad"]', formulario).forEach((p) => p.addEventListener("change", recalcular));
  }

  // "¿Cuántos afectados?" solo con algún problema marcado
  function montarAfectados(formulario) {
    $$(`input[name="${CAMPO_PROBLEMAS.campo}"]`, formulario).forEach((casilla) => casilla.addEventListener("change", () => {
      $("#zona-afectados", formulario).hidden = !$(`input[name="${CAMPO_PROBLEMAS.campo}"]:checked:not([value="ninguna"])`, formulario);
    }));
  }

  async function guardarFormulario(formulario, lote, original, foto) {
    const leidos = leerFormulario(formulario);
    const problemas = leerPlagas(formulario, leidos, CAMPO_PROBLEMAS);
    const datos = {
      estado: leidos.estado || null,
      prioridad: leidos.prioridad || null,
      ...problemas,
      afectados: problemas.problemas.length ? leidos.afectados : null,
      nota: leidos.nota,
      fecha: leidos.fecha,
      proximaRevision: leidos.proximaRevision
    };
    // Los movimientos se leen de nuevo: los afectados se comparan con los animales de esa fecha
    const errores = validarRevision(datos, { codigo: lote.codigo, hoy: hoyIso(), movimientos: await leerMovimientos() });
    $$('input[type="date"], input[type="number"]', formulario).forEach((control) => {
      if (control.validity.badInput && !control.closest("[hidden]")) errores[control.name] = control.type === "date" ? "Fecha no válida." : "Escribe solo números.";
    });
    // Los campos con error deben verse antes de enfocarlos
    if (errores.fecha || errores.proximaRevision) $("#mas-opciones", formulario).open = true;
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return;

    await foto.lista();
    const cambioFoto = foto.cambio();
    const ahora = ahoraIso();
    datos.afectados = datos.afectados === null ? null : Number(datos.afectados);
    if (original) await editarRevision(original, datos, cambioFoto, ahora);
    else await guardarRevision({
      id: `${lote.codigo}:${ahora}`,
      codigoLote: lote.codigo,
      ...datos,
      fotoId: null,
      origen: "app",
      creado: ahora
    }, cambioFoto && cambioFoto.blob);
    navegar(hrefLote(lote.codigo));
  }

  // fila: un lote activo de leerAnimales. original: una de sus revisiones, para corregirla.
  // vigente(): falso si ya se abrió otra ruta mientras se leía la foto
  async function abrirRevision(fila, original = null, vigente = () => true) {
    const { lote } = fila;
    const urlFoto = original && original.fotoId ? await urlFotoGuardada(original.fotoId) : null;
    if (!vigente()) return;
    abrirPanel(formularioRevision(fila, hoyIso(), original, urlFoto), `${original ? "Editar revisión de" : "Revisar"} ${lote.nombre} · Raíz`, hrefLote(lote.codigo));
    const formulario = $("#formulario-revision");
    const foto = montarZonaFoto(formulario, { alt: "Foto de la revisión", iconoVacia: iconoLote(lote) });
    montarPlagas(formulario, CAMPO_PROBLEMAS);
    montarAfectados(formulario);
    montarProximaRevision(formulario);

    const guardar = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (guardar.disabled) return; // un doble toque no guarda dos veces
      guardar.disabled = true;
      try {
        await guardarFormulario(formulario, lote, original, foto);
      } catch (error) {
        console.error("Raíz: no se pudo guardar la revisión.", error);
        const general = $("#error-general", formulario);
        general.textContent = "No se pudo guardar. Intenta de nuevo.";
        general.hidden = false;
      } finally {
        guardar.disabled = false;
      }
    });
  }

  Raiz.animales.revision = { abrirRevision };
})(window.Raiz = window.Raiz || {});

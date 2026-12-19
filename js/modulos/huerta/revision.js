/* js/modulos/huerta/revision.js
   Revisión rápida de un cultivo en el panel: viene llena con lo de la última, para guardar en pocos toques.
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
  const { PLAGAS_HUERTA, nombreCultivo, proximaRevisionSugerida } = Raiz.huerta.modelo;
  const { validarRevision } = Raiz.huerta.validaciones;
  const { guardarRevision, editarRevision } = Raiz.huerta.repositorio;
  const { hrefHuerta } = Raiz.huerta.lista;

  const OPCIONES_FOTO = { alt: "Foto de la revisión", iconoVacia: "brote" };
  const SIN_REVISIONES = { estado: null, prioridad: "normal", plagas: [], otraPlaga: null };

  // original: la revisión que se corrige, o null si es nueva
  function formularioRevision({ cultivo, actual }, hoy, original, urlFoto) {
    const previa = original || actual || SIN_REVISIONES;
    const hrefCerrar = hrefHuerta(cultivo.codigo);
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">${original ? `Editar revisión del ${formatearFecha(original.fecha)}` : `Revisar ${escaparHtml(cultivo.codigo)} · ${escaparHtml(nombreCultivo(cultivo))}`}</h2>
      </header>
      <form id="formulario-revision" class="formulario formulario-rapido" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        ${grupoOpciones("estado", "Estado", ESTADOS, [previa.estado])}
        ${campoPlagas("Plaga vista", PLAGAS_HUERTA, previa)}
        ${grupoOpciones("prioridad", "Prioridad", PRIORIDADES, [previa.prioridad])}
        <div class="campo-ancho">
          <span class="etiqueta-grupo">Foto (opcional)</span>
          ${htmlZonaFoto(urlFoto, OPCIONES_FOTO)}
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

  async function guardarFormulario(formulario, cultivo, original, foto) {
    const leidos = leerFormulario(formulario);
    const datos = {
      fecha: leidos.fecha,
      estado: leidos.estado || null,
      prioridad: leidos.prioridad || null,
      ...leerPlagas(formulario, leidos),
      nota: leidos.nota,
      proximaRevision: leidos.proximaRevision
    };
    const errores = validarRevision(datos, { hoy: hoyIso() });
    $$('input[type="date"]', formulario).forEach((control) => {
      if (control.validity.badInput) errores[control.name] = "Fecha no válida.";
    });
    // Los campos con error deben verse antes de enfocarlos
    if (errores.fecha || errores.proximaRevision) $("#mas-opciones", formulario).open = true;
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return;

    await foto.lista();
    const cambioFoto = foto.cambio();
    const ahora = ahoraIso();
    if (original) await editarRevision(original, datos, cambioFoto, ahora);
    else await guardarRevision({
      id: `${cultivo.codigo}:${ahora}`,
      codigoCultivo: cultivo.codigo,
      ...datos,
      fotoId: null,
      origen: "app",
      creado: ahora
    }, cambioFoto && cambioFoto.blob);
    navegar(hrefHuerta(cultivo.codigo));
  }

  // fila: un cultivo sin terminar de leerHuerta. original: una de sus revisiones, para corregirla.
  // vigente(): falso si ya se abrió otra ruta mientras se leía la foto
  async function abrirRevision(fila, original = null, vigente = () => true) {
    const { cultivo } = fila;
    const urlFoto = original && original.fotoId ? await urlFotoGuardada(original.fotoId) : null;
    if (!vigente()) return;
    abrirPanel(formularioRevision(fila, hoyIso(), original, urlFoto), `${original ? "Editar revisión de" : "Revisar"} ${nombreCultivo(cultivo)} · Raíz`, hrefHuerta(cultivo.codigo));
    const formulario = $("#formulario-revision");
    const foto = montarZonaFoto(formulario, OPCIONES_FOTO);
    montarPlagas(formulario);
    montarProximaRevision(formulario);

    const guardar = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (guardar.disabled) return; // un doble toque no guarda dos veces
      guardar.disabled = true;
      try {
        await guardarFormulario(formulario, cultivo, original, foto);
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

  Raiz.huerta.revision = { abrirRevision };
})(window.Raiz = window.Raiz || {});

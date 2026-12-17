/* js/modulos/arboles/revision.js
   Revisión rápida de un árbol en el panel: viene llena con lo de la última, para guardar en pocos toques. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso, fechaValida } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { navegar } = Raiz.router;
  const {
    campoTexto, campoEnvoltura, leerFormulario, mostrarErrores, htmlZonaFoto, montarZonaFoto,
    grupoOpciones, montarPlagas, leerPlagas
  } = Raiz.componentes;
  const { proximaRevisionSugerida, validarRevision } = Raiz.arboles.modelo;
  const { guardarRevision } = Raiz.arboles.repositorio;
  const { hrefArbol } = Raiz.arboles.lista;
  const { campoEstado, campoPrioridad, campoPlagas } = Raiz.arboles.campos;

  const OPCIONES_FOTO = { alt: "Foto de la revisión", iconoVacia: "arbol" };
  const SIN_REVISIONES = { estado: null, prioridad: "normal", plagas: [], otraPlaga: null };

  // No viene nada marcado, para no dar por revisada una banda que no se miró
  function campoBanda(banda) {
    const opciones = banda ? { bien: "Sigue bien", cambiada: "La cambié", quitada: "La quité" } : { puesta: "Puse banda" };
    return grupoOpciones("banda", "Banda de Sáfertac", opciones, [], {
      ayuda: banda ? "Déjalo sin marcar si no la miraste." : "Márcalo solo si acabas de instalarla."
    });
  }

  function formularioRevision({ arbol, actual, banda }, hoy) {
    const previa = actual || SIN_REVISIONES;
    const hrefCerrar = hrefArbol(arbol.codigo);
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">Revisar ${escaparHtml(arbol.codigo)} · ${escaparHtml(arbol.nombre)}</h2>
      </header>
      <form id="formulario-revision" class="formulario formulario-rapido" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        ${campoEstado(previa.estado)}
        ${campoPlagas("Plaga vista", previa)}
        ${campoBanda(banda)}
        ${campoPrioridad(previa.prioridad)}
        <div class="campo-ancho">
          <span class="etiqueta-grupo">Foto (opcional)</span>
          ${htmlZonaFoto(null, OPCIONES_FOTO)}
        </div>
        ${campoTexto("nota", "Nota (opcional)", null, { largo: true })}
        <details class="mas-opciones" id="mas-opciones">
          <summary>Más opciones: fecha y próxima revisión</summary>
          <fieldset>
            ${campoEnvoltura("fecha", "Fecha de la revisión",
              `<input id="campo-fecha" name="fecha" type="date" max="${hoy}" value="${hoy}">`)}
            ${campoEnvoltura("proximaRevision", "Próxima revisión",
              `<input id="campo-proximaRevision" name="proximaRevision" type="date" value="${proximaRevisionSugerida(hoy, previa.prioridad)}">`,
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
    let cambiadaAMano = false;
    proxima.addEventListener("input", () => { cambiadaAMano = true; });
    const recalcular = () => {
      const prioridad = $('input[name="prioridad"]:checked', formulario);
      if (!cambiadaAMano && prioridad && fechaValida(fecha.value)) proxima.value = proximaRevisionSugerida(fecha.value, prioridad.value);
    };
    fecha.addEventListener("input", recalcular);
    $$('input[name="prioridad"]', formulario).forEach((p) => p.addEventListener("change", recalcular));
  }

  // Un toque sobre la opción de banda ya marcada la desmarca (un botón de radio normal no lo permite)
  function permitirDesmarcar(formulario, nombre) {
    let marcada = null;
    $$(`input[name="${nombre}"]`, formulario).forEach((opcion) => opcion.addEventListener("click", () => {
      if (marcada === opcion) opcion.checked = false;
      marcada = opcion.checked ? opcion : null;
    }));
  }

  async function guardarFormulario(formulario, arbol, foto) {
    const leidos = leerFormulario(formulario);
    const datos = {
      estado: leidos.estado || null,
      prioridad: leidos.prioridad || null,
      ...leerPlagas(formulario, leidos),
      banda: leidos.banda || null,
      nota: leidos.nota,
      fecha: leidos.fecha,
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
    await guardarRevision({
      id: `${arbol.codigo}:${ahora}`,
      codigoArbol: arbol.codigo,
      ...datos,
      fotoId: null,
      origen: "app",
      creado: ahora
    }, cambioFoto && cambioFoto.blob);
    navegar(hrefArbol(arbol.codigo));
  }

  // fila: un árbol de listarFilas
  function abrirRevision(fila) {
    const { arbol } = fila;
    abrirPanel(formularioRevision(fila, hoyIso()), `Revisar ${arbol.nombre} · Raíz`, hrefArbol(arbol.codigo));
    const formulario = $("#formulario-revision");
    const foto = montarZonaFoto(formulario, OPCIONES_FOTO);
    montarPlagas(formulario);
    montarProximaRevision(formulario);
    permitirDesmarcar(formulario, "banda");

    const guardar = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (guardar.disabled) return; // un doble toque no guarda dos veces
      guardar.disabled = true;
      try {
        await guardarFormulario(formulario, arbol, foto);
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

  Raiz.arboles.revision = { abrirRevision };
})(window.Raiz = window.Raiz || {});

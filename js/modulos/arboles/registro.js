/* js/modulos/arboles/registro.js
   Formulario "Registrar": en un solo lugar, todo lo que se hizo en un árbol un día. Se marca cada actividad y solo se abren sus campos.
   El mismo formulario corrige un día del historial: lo que se desmarca, se borra. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso, fechaValida, formatearFecha } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { urlFotoGuardada, mezclaEnCurso } = Raiz.datos;
  const { navegar } = Raiz.router;
  const { campoTexto, campoEnvoltura, leerFormulario, mostrarErrores, htmlZonaFoto, montarZonaFoto, grupoOpciones, montarPlagas, leerPlagas } = Raiz.componentes;
  const { BANDA, estadoBanda, nombresPlagas, validarRevision } = Raiz.arboles.modelo;
  const { proximaRevisionSugerida, proximaRevisionDe } = Raiz.arboles.rutina;
  const { actividadDe } = Raiz.arboles.dia;
  const { guardarDia } = Raiz.arboles.repositorio;
  const { hrefArbol } = Raiz.arboles.lista;
  const { pasosDe, textoFechas } = Raiz.arboles.vistaRutina;
  const { campoEstado, campoPrioridad, campoPlagas } = Raiz.arboles.campos;
  const { htmlTratamiento, montarTratamiento, leerTratamiento } = Raiz.arboles.camposTratamiento;

  const OPCIONES_FOTO = { alt: "Foto de la revisión", iconoVacia: "arbol" };
  const SIN_REVISIONES = { estado: null, prioridad: "normal", plagas: [], otraPlaga: null };
  const ACTIVIDADES = {
    revisar: ["calendario", "Revisión general"],
    plagas: ["insecto", "Manejo de plagas"],
    banda: ["banda", "Banda de Sáfertac"],
    fertilizar: ["brote", "Fertilización"],
    labor: ["libreta", "Otra labor o producto"]
  };

  /* ---------- Qué bloques lleva ---------- */

  // → [{ clave, n, original, marcada, fija }]: uno por actividad y, al corregir un día, uno por cada tratamiento que tenía
  function armarBloques(dia, marcadas) {
    const revision = dia && dia.revision;
    return Object.keys(ACTIVIDADES).flatMap((clave) => {
      if (clave === "revisar") return [{ clave, marcada: Boolean(revision) || marcadas.includes(clave), fija: Boolean(revision) && revision.origen !== "app" }];
      if (clave === "banda") return [{ clave, marcada: Boolean(revision && revision.banda) || marcadas.includes(clave) }];
      const guardados = dia ? dia.tratamientos.filter((a) => actividadDe(a) === clave) : [];
      return guardados.length ? guardados.map((original) => ({ clave, original, marcada: true })) : [{ clave, original: null, marcada: marcadas.includes(clave) }];
    }).map((bloque, n) => ({ ...bloque, n }));
  }

  /* ---------- HTML ---------- */

  function camposRevision({ actual }, original, hoy, urlFoto) {
    const previa = original || actual || SIN_REVISIONES;
    return `
      ${campoEstado(previa.estado)}
      ${campoPlagas("Plaga vista", previa)}
      ${campoPrioridad(previa.prioridad)}
      ${campoTexto("nota", "Nota (opcional)", original && original.nota, { largo: true })}
      <details class="mas-opciones" ${original && (original.fotoId || original.proximaElegida) ? "open" : ""}>
        <summary>Foto y próxima revisión</summary>
        ${htmlZonaFoto(urlFoto, OPCIONES_FOTO)}
        <fieldset>
          ${campoEnvoltura("proximaRevision", "Próxima revisión",
            `<input id="campo-proximaRevision" name="proximaRevision" type="date" value="${original ? proximaRevisionDe(original) ?? "" : proximaRevisionSugerida(hoy)}">`,
            { ayuda: "La ronda es todos los lunes. Puedes cambiarla o borrarla." })}
        </fieldset>
      </details>`;
  }

  // Lo que se puede hacer según la banda que había antes. Sin banda, solo ponerla
  function camposBanda({ revisiones, tareas }, original) {
    const anteriores = original ? revisiones.slice(revisiones.findIndex((r) => r.id === original.id) + 1) : revisiones;
    const claves = estadoBanda(anteriores) ? ["bien", "cambiada", "quitada"] : ["puesta"];
    const guardada = original && original.banda;
    if (guardada && !claves.includes(guardada)) claves.push(guardada);
    const tocaCambiar = tareas.some((t) => t.tipo === "cambiarBanda" && t.cuando !== "futura");
    const elegida = guardada || (claves.includes("cambiada") && tocaCambiar ? "cambiada" : claves[0]);
    return grupoOpciones("banda", "¿Qué se hizo?", Object.fromEntries(claves.map((c) => [c, BANDA[c]])), [elegida],
      { ayuda: "Poner o cambiar la banda anota también el Sáfertac." });
  }

  function htmlBloque({ clave, n, original, marcada, fija }, campos, detalle) {
    const [nombreIcono, titulo] = ACTIVIDADES[clave];
    return `
      <section class="actividad" data-bloque="${n}" data-actividad="${clave}">
        <label class="actividad-titulo">
          <input type="checkbox" class="casilla" data-marca="${clave}" ${marcada ? "checked" : ""} ${fija ? "disabled" : ""} ${original || fija ? "data-guardada" : ""}>
          <span class="rutina-icono">${icono(nombreIcono)}</span>
          <span class="rutina-cuerpo"><strong>${titulo}</strong>${detalle ? `<span class="rutina-fechas">${detalle}</span>` : ""}</span>
        </label>
        <p class="actividad-se-borra" hidden>Al guardar se borra de este día.</p>
        <div class="actividad-campos formulario-rapido" ${marcada ? "" : "hidden"}>${campos}</div>
      </section>`;
  }

  function formularioRegistro(fila, dia, bloques, { insumos, hoy, urlFoto, mezcla, hrefCerrar }) {
    const { arbol } = fila;
    const revision = dia && dia.revision;
    const pasos = new Map(dia ? [] : pasosDe(fila).map((p) => [p.clave, textoFechas(p)]));
    const campos = ({ clave, n, original }) => {
      if (clave === "revisar") return camposRevision(fila, revision, hoy, urlFoto);
      return clave === "banda" ? camposBanda(fila, revision) : htmlTratamiento(n, clave, original, insumos, mezcla && actividadDe(mezcla.valores) === clave ? mezcla.valores : null);
    };
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">${dia ? `Editar ${formatearFecha(dia.fecha)}` : "Registrar"} · ${escaparHtml(arbol.nombre)}</h2>
      </header>
      <form id="formulario-registro" class="formulario formulario-rapido" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        ${campoEnvoltura("fecha", "¿Cuándo se hizo?", `<input id="campo-fecha" name="fecha" type="date" max="${hoy}" value="${dia ? dia.fecha : hoy}">`)}
        <div class="actividades" role="group" aria-label="Marca lo que hiciste">
          <p class="ayuda">${dia ? "Corrige lo que haga falta. Lo que desmarques se borra de ese día." : "Marca lo que hiciste."}</p>
          ${bloques.map((b) => htmlBloque(b, campos(b), pasos.get(b.clave))).join("")}
        </div>
        <div class="formulario-acciones">
          <a class="boton" href="${hrefCerrar}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Guardar</button>
        </div>
      </form>`;
  }

  /* ---------- Comportamiento ---------- */

  function montarCasillas(formulario) {
    const casillas = $$(".casilla", formulario);
    const pintar = () => casillas.forEach((c) => {
      const bloque = c.closest(".actividad");
      $(".actividad-campos", bloque).hidden = !c.checked;
      $(".actividad-se-borra", bloque).hidden = c.checked || !("guardada" in c.dataset);
    });
    const revisar = casillas.find((c) => c.dataset.marca === "revisar");
    const banda = casillas.find((c) => c.dataset.marca === "banda");
    casillas.forEach((c) => c.addEventListener("change", () => {
      // La banda se anota en la revisión de ese día: van juntas
      if (c === banda && banda.checked) revisar.checked = true;
      if (c === revisar && !revisar.checked) banda.checked = false;
      pintar();
    }));
    if (banda.checked) revisar.checked = true;
    pintar();
  }

  // La próxima revisión sigue a la fecha hasta que se cambia a mano
  function montarProximaRevision(formulario) {
    const fecha = $("#campo-fecha", formulario);
    const proxima = $("#campo-proximaRevision", formulario);
    let cambiadaAMano = proxima.value !== proximaRevisionSugerida(fecha.value);
    proxima.addEventListener("input", () => { cambiadaAMano = true; });
    fecha.addEventListener("input", () => {
      if (!cambiadaAMano && fechaValida(fecha.value)) proxima.value = proximaRevisionSugerida(fecha.value);
    });
  }

  // → { leido: lo que espera planearDia, errores }
  function leerRegistro(formulario, fila, bloques) {
    const hoy = hoyIso();
    const leidos = leerFormulario(formulario);
    const { fecha } = leidos;
    const marcado = (n) => $(`[data-bloque="${n}"] .casilla`, formulario).checked;
    const [revisar, banda] = ["revisar", "banda"].map((clave) => marcado(bloques.find((b) => b.clave === clave).n));
    const errores = {};
    if (!fecha || !fechaValida(fecha)) errores.fecha = "Escribe la fecha.";
    else if (fecha > hoy) errores.fecha = "La fecha no puede ser futura.";

    let revision = null;
    if (revisar) {
      revision = {
        estado: leidos.estado || null, prioridad: leidos.prioridad || null, ...leerPlagas(formulario, leidos),
        banda: banda ? leidos.banda || null : null, nota: leidos.nota, proximaRevision: leidos.proximaRevision
      };
      Object.assign(errores, { ...validarRevision({ ...revision, fecha }, { hoy }), ...errores });
      if ($("#campo-proximaRevision", formulario).validity.badInput) errores.proximaRevision = "Fecha no válida.";
    }
    const vista = revision || fila.actual;
    const motivo = (vista && nombresPlagas(vista).join(", ")) || null;
    const tratamientos = bloques.filter((b) => "original" in b).map(({ clave, n, original }) => {
      if (!marcado(n)) return { clave, original, marcado: false };
      const tratamiento = leerTratamiento($(`[data-bloque="${n}"]`, formulario), n, clave, leidos, { fecha, hoy, motivo, original });
      Object.assign(errores, tratamiento.errores);
      return { clave, original, marcado: true, datos: tratamiento.datos };
    });
    return { leido: { fecha, revision, tratamientos }, errores };
  }

  async function guardarFormulario(formulario, fila, dia, bloques, foto, mezcla) {
    const { leido, errores } = leerRegistro(formulario, fila, bloques);
    mostrarErrores(formulario, errores);
    // Un campo con error puede estar en "Más datos": se abre para que se vea
    $$(".campo.con-error", formulario).forEach((campo) => { const detalles = campo.closest("details"); if (detalles) detalles.open = true; });
    if (Object.keys(errores).length) return;
    if (!leido.revision && !leido.tratamientos.some((t) => t.marcado)) {
      const general = $("#error-general", formulario);
      general.textContent = dia ? "No queda nada marcado. Para borrar todo el día, usa «Eliminar» en el historial." : "Marca al menos una actividad.";
      general.hidden = false;
      return;
    }
    await foto.lista();
    await guardarDia(fila, dia, leido, foto.cambio(), ahoraIso());
    // Si desmarcaron su actividad, la mezcla no se usó aquí
    if (mezcla && leido.tratamientos.some((t) => t.marcado && t.clave === actividadDe(mezcla.valores))) mezclaEnCurso.registrada(fila.arbol.codigo);
    navegar(mezcla ? mezcla.volver : hrefArbol(fila.arbol.codigo));
  }

  // fila: un árbol de listarFilas. insumos: en el orden en que se muestran. dia: uno de agruparPorDia para corregirlo, o null.
  // mezcla: la parte de este árbol de la mezcla en curso, o null; su actividad sale marcada y llena, y al terminar vuelve a la calculadora.
  // marcadas: actividades que salen ya marcadas. vigente(): falso si ya se abrió otra ruta mientras se leía la foto
  async function abrirRegistro(fila, insumos, { dia = null, marcadas = [], mezcla = null, vigente = () => true } = {}) {
    const { arbol } = fila;
    const revision = dia && dia.revision;
    const urlFoto = revision && revision.fotoId ? await urlFotoGuardada(revision.fotoId) : null;
    if (!vigente()) return;
    const hoy = hoyIso();
    const bloques = armarBloques(dia, mezcla ? [actividadDe(mezcla.valores)] : marcadas);
    const hrefCerrar = mezcla ? mezcla.volver : hrefArbol(arbol.codigo);
    abrirPanel(formularioRegistro(fila, dia, bloques, { insumos, hoy, urlFoto, mezcla, hrefCerrar }), `${dia ? "Editar" : "Registrar"} ${arbol.nombre} · Raíz`, hrefCerrar);
    const formulario = $("#formulario-registro");
    const foto = montarZonaFoto(formulario, OPCIONES_FOTO);
    montarPlagas(formulario);
    montarProximaRevision(formulario);
    montarCasillas(formulario);
    bloques.filter((b) => "original" in b).forEach(({ n, original }) =>
      montarTratamiento($(`[data-bloque="${n}"]`, formulario), n, insumos, hoy, original));

    const guardar = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (guardar.disabled) return; // un doble toque no guarda dos veces
      guardar.disabled = true;
      try {
        await guardarFormulario(formulario, fila, dia, bloques, foto, mezcla);
      } catch (error) {
        console.error("Raíz: no se pudo guardar el registro.", error);
        const general = $("#error-general", formulario);
        general.textContent = "No se pudo guardar. Intenta de nuevo.";
        general.hidden = false;
      } finally {
        guardar.disabled = false;
      }
    });
  }

  Raiz.arboles.registro = { ACTIVIDADES, abrirRegistro };
})(window.Raiz = window.Raiz || {});

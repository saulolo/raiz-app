/* js/modulos/huerta/formulario-cultivo.js
   Formulario de cultivo en el panel: crear (con su primera revisión) y editar, con foto. El código se asigna solo. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { navegar } = Raiz.router;
  const {
    campoTexto, campoEnvoltura, leerFormulario, mostrarErrores, htmlZonaFoto, montarZonaFoto,
    grupoOpciones, campoPlagas, montarPlagas, leerPlagas
  } = Raiz.componentes;
  const { ESTADOS, PRIORIDADES } = Raiz.arboles.modelo;
  const { ESPECIES_HUERTA, PLAGAS_HUERTA, nombreCultivo, proximaRevisionSugerida } = Raiz.huerta.modelo;
  const { validarCultivo, validarRevision } = Raiz.huerta.validaciones;
  const { proponerCodigoCultivo, guardarCultivo } = Raiz.huerta.repositorio;
  const { hrefHuerta } = Raiz.huerta.lista;

  const OPCIONES_FOTO = { alt: "Foto del cultivo", iconoVacia: "brote" };
  const SEMILLERO = "semillero";
  const hrefCerrarDe = (cultivo) => (cultivo ? hrefHuerta(cultivo.codigo) : "#/huerta");

  const campoFecha = (nombre, etiqueta, valor, { max = "", ayuda = "" } = {}) => campoEnvoltura(nombre, etiqueta,
    `<input id="campo-${nombre}" name="${nombre}" type="date" ${max ? `max="${max}"` : ""} value="${valor ?? ""}">`, { ayuda });

  const opciones = (pares, elegida) => pares.map(([valor, texto]) =>
    `<option value="${escaparHtml(valor)}" ${valor === elegida ? "selected" : ""}>${escaparHtml(texto)}</option>`).join("");

  // Uno nuevo va al semillero o a una cama. Al editar, el del semillero solo cambia de lugar con "Trasplantar"
  function campoLugar(cultivo, camas, camaElegida) {
    if (cultivo && cultivo.codigoCama === null) {
      return `
        <div class="lugar-fijo">
          <span class="etiqueta-grupo">¿Dónde?</span>
          <p class="valor-fijo">En semillero</p>
          <small class="ayuda">Para pasarlo a una cama: <a href="${hrefHuerta(cultivo.codigo)}/trasplantar">Trasplantar</a>.</small>
        </div>`;
    }
    const pares = [...(cultivo ? [] : [["", "Elige dónde está…"], [SEMILLERO, "En semillero"]]),
      ...camas.map((c) => [c.codigo, `${c.nombre} · ${c.codigo}`])];
    return campoEnvoltura("lugar", "¿Dónde? *",
      `<select id="campo-lugar" name="lugar">${opciones(pares, cultivo ? cultivo.codigoCama : camaElegida)}</select>`);
  }

  // Al crear se pide cómo está; después solo cambia con una revisión
  const grupoEstado = (cultivo) => (cultivo
    ? `<p class="ayuda nota-estado">El estado, la prioridad y las plagas se cambian con una revisión: <a href="${hrefHuerta(cultivo.codigo)}/revisar">Revisar este cultivo</a>.</p>`
    : `
      <fieldset>
        <legend>Cómo está hoy</legend>
        ${grupoOpciones("estado", "Estado", ESTADOS, ["bueno"])}
        ${grupoOpciones("prioridad", "Prioridad", PRIORIDADES, ["normal"])}
        ${campoPlagas("Plaga vista", PLAGAS_HUERTA, { plagas: [], otraPlaga: null })}
      </fieldset>`);

  function formularioCultivo({ cultivo, urlFoto, camas, camaElegida, hoy }) {
    const v = cultivo || { fechaSiembra: hoy };
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrarDe(cultivo)}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">${cultivo ? `Editar ${escaparHtml(v.codigo)}` : "Nuevo cultivo"}</h2>
      </header>
      <form id="formulario-cultivo" class="formulario" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        <fieldset>
          <legend>Siembra</legend>
          ${campoEnvoltura("especie", "¿Qué sembraste? *",
            `<select id="campo-especie" name="especie">${opciones([["", "Elige un cultivo…"], ...Object.entries(ESPECIES_HUERTA)], v.especie || "")}</select>`)}
          ${campoTexto("variedad", "Variedad", v.variedad, { atributos: `autocomplete="off"` })}
          <div id="zona-otra-especie" class="campo-ancho" ${v.especie === "otra" ? "" : "hidden"}>
            ${campoTexto("otraEspecie", "¿Cuál otro? *", v.otraEspecie, { atributos: `autocomplete="off"` })}
          </div>
          ${campoLugar(cultivo, camas, camaElegida)}
          ${campoFecha("fechaSiembra", "Fecha de siembra *", v.fechaSiembra, { max: hoy })}
          ${v.fechaTrasplante ? campoFecha("fechaTrasplante", "Fecha de trasplante *", v.fechaTrasplante, { max: hoy }) : ""}
          <div id="zona-trasplante" ${cultivo && cultivo.codigoCama === null ? "" : "hidden"}>
            ${campoFecha("trasplanteEsperado", "¿Cuándo esperas trasplantarlo?", v.trasplanteEsperado, { ayuda: "Opcional. Ese día sale un recordatorio." })}
          </div>
          ${campoEnvoltura("plantas", "Número de plantas",
            `<input id="campo-plantas" name="plantas" type="number" min="1" step="1" inputmode="numeric" value="${v.plantas ?? ""}">`)}
          ${campoFecha("proximaCosecha", "Próxima cosecha", v.proximaCosecha, { ayuda: "Opcional, la que esperas. La app no la calcula." })}
        </fieldset>

        ${grupoEstado(cultivo)}

        <fieldset>
          <legend>Foto y notas</legend>
          ${htmlZonaFoto(urlFoto, OPCIONES_FOTO)}
          ${campoTexto("notas", "Notas", v.notas, { largo: true })}
        </fieldset>

        <div class="formulario-acciones">
          <a class="boton" href="${hrefCerrarDe(cultivo)}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Guardar</button>
        </div>
      </form>`;
  }

  // Lo que no aplica (otra especie, trasplante esperado en una cama) queda oculto y no se guarda
  function leerCultivo(formulario, leidos, original) {
    const lugar = original && original.codigoCama === null ? SEMILLERO : leidos.lugar;
    return {
      especie: leidos.especie,
      otraEspecie: leidos.especie === "otra" ? leidos.otraEspecie : null,
      variedad: leidos.variedad,
      lugar,
      fechaSiembra: leidos.fechaSiembra,
      trasplanteEsperado: lugar === SEMILLERO ? leidos.trasplanteEsperado : null,
      fechaTrasplante: leidos.fechaTrasplante || null,
      plantas: leidos.plantas,
      proximaCosecha: leidos.proximaCosecha,
      notas: leidos.notas
    };
  }

  // Primera revisión de un cultivo nuevo, con lo marcado en "Cómo está hoy"
  function leerPrimeraRevision(formulario, leidos, hoy) {
    const prioridad = leidos.prioridad || null;
    return {
      fecha: hoy, estado: leidos.estado || null, prioridad, ...leerPlagas(formulario, leidos),
      nota: null, proximaRevision: prioridad && proximaRevisionSugerida(hoy, prioridad)
    };
  }

  async function guardarFormulario(formulario, original, camas, foto) {
    const hoy = hoyIso();
    const leidos = leerFormulario(formulario);
    const datos = leerCultivo(formulario, leidos, original);
    const primera = original ? null : leerPrimeraRevision(formulario, leidos, hoy);
    const trasplantado = Boolean(original && original.fechaTrasplante);
    const errores = {
      ...validarCultivo(datos, { hoy, camas: camas.map((c) => c.codigo), trasplantado }),
      ...(primera ? validarRevision(primera, { hoy }) : {})
    };
    $$('input[type="number"], input[type="date"]', formulario).forEach((control) => {
      if (control.validity.badInput) errores[control.name] = control.type === "date" ? "Fecha no válida." : "Escribe solo números, sin puntos ni letras.";
    });
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return;

    await foto.lista();
    const ahora = ahoraIso();
    const { lugar, ...campos } = datos;
    // El código se calcula al guardar: otra pestaña pudo crear un cultivo mientras tanto
    const base = original || { codigo: await proponerCodigoCultivo(), fotoId: null, cierre: null, creado: ahora };
    const cultivo = {
      ...base,
      ...campos,
      codigoCama: lugar === SEMILLERO ? null : lugar,
      plantas: campos.plantas === null ? null : Number(campos.plantas),
      actualizado: ahora
    };
    const revision = primera && { id: `${cultivo.codigo}:${ahora}`, codigoCultivo: cultivo.codigo, ...primera, fotoId: null, origen: "alta", creado: ahora };
    await guardarCultivo(cultivo, { cambioFoto: foto.cambio(), revision, ahora });
    navegar(hrefHuerta(cultivo.codigo));
  }

  // "Otra" pide el nombre, y el semillero, la fecha esperada de trasplante
  function montarZonas(formulario) {
    const especie = $("#campo-especie", formulario);
    especie.addEventListener("change", () => { $("#zona-otra-especie", formulario).hidden = especie.value !== "otra"; });
    const lugar = $("#campo-lugar", formulario);
    if (lugar) lugar.addEventListener("change", () => { $("#zona-trasplante", formulario).hidden = lugar.value !== SEMILLERO; });
  }

  // fila: un cultivo de leerHuerta, o null para crear. camas: las que están en uso. camaElegida: código, o "" sin elegir
  function abrirFormularioCultivo(fila, camas, camaElegida = "") {
    const cultivo = fila && fila.cultivo;
    abrirPanel(formularioCultivo({ cultivo, urlFoto: fila && fila.urlFoto, camas, camaElegida, hoy: hoyIso() }),
      `${cultivo ? `Editar ${nombreCultivo(cultivo)}` : "Nuevo cultivo"} · Raíz`, hrefCerrarDe(cultivo));
    const formulario = $("#formulario-cultivo");
    $("#campo-especie", formulario).focus();
    const foto = montarZonaFoto(formulario, OPCIONES_FOTO);
    montarZonas(formulario);
    if (!cultivo) montarPlagas(formulario);

    const guardar = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (guardar.disabled) return; // un doble toque no guarda dos veces
      guardar.disabled = true;
      try {
        await guardarFormulario(formulario, cultivo, camas, foto);
      } catch (error) {
        console.error("Raíz: no se pudo guardar el cultivo.", error);
        const general = $("#error-general", formulario);
        general.textContent = "No se pudo guardar. Intenta de nuevo.";
        general.hidden = false;
      } finally {
        guardar.disabled = false;
      }
    });
  }

  Raiz.huerta.formularioCultivo = { abrirFormularioCultivo };
})(window.Raiz = window.Raiz || {});

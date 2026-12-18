/* js/modulos/animales/formulario.js
   Formulario de lote en el panel: crear (con sus animales y su primera revisión) y editar, con foto. El código se asigna solo. */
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
  const { ESPECIES_ANIMALES, TIPOS_MOVIMIENTO, PROBLEMAS_ANIMALES, nombreEspecie, proximaRevisionSugerida } = Raiz.animales.modelo;
  const { validarLote } = Raiz.animales.validaciones;
  const { proponerCodigoLote, leerMovimientos, guardarLote } = Raiz.animales.repositorio;
  const { hrefLote, iconoLote } = Raiz.animales.lista;

  const hrefCerrarDe = (lote) => (lote ? hrefLote(lote.codigo) : "#/animales");

  // Los problemas usan el campo de plagas, con sus propios nombres y textos
  const CAMPO_PROBLEMAS = { campo: "problemas", campoOtra: "otroProblema", claveOtra: "otro", textoNinguna: "Sin problemas", textoOtra: "¿Cuál otro?" };

  const opcionesFoto = (lote) => ({ alt: "Foto del lote", iconoVacia: lote ? iconoLote(lote) : "huella" });

  const TIPOS_ENTRADA = Object.fromEntries(Object.entries(TIPOS_MOVIMIENTO)
    .filter(([, tipo]) => tipo.sentido === "entrada").map(([clave, tipo]) => [clave, tipo.nombre]));
  const conValor = (tipo) => Boolean(TIPOS_MOVIMIENTO[tipo] && TIPOS_MOVIMIENTO[tipo].conValor);

  const campoFecha = (nombre, etiqueta, valor, hoy, ayuda) => campoEnvoltura(nombre, etiqueta,
    `<input id="campo-${nombre}" name="${nombre}" type="date" max="${hoy}" value="${valor ?? ""}">`, { ayuda });

  // La especie de un lote con traslados no cambia: el otro lote es de la misma
  function campoEspecie(lote, tieneTraslados) {
    if (tieneTraslados) {
      return `
        <div class="campo-fijo">
          <span class="etiqueta-grupo">Especie</span>
          <p>${escaparHtml(nombreEspecie(lote))}</p>
          <small class="ayuda">No se puede cambiar: el lote tiene traslados.</small>
        </div>`;
    }
    const actual = lote ? lote.especie : "";
    const opciones = [["", "Elige una especie…"], ...Object.keys(ESPECIES_ANIMALES).map((clave) => [clave, nombreEspecie({ especie: clave })])];
    return `
      ${campoEnvoltura("especie", "Especie *", `
        <select id="campo-especie" name="especie">${opciones.map(([clave, texto]) =>
          `<option value="${clave}" ${clave === actual ? "selected" : ""}>${escaparHtml(texto)}</option>`).join("")}</select>`)}
      <div id="zona-otra-especie" class="campo-ancho" ${actual === "otra" ? "" : "hidden"}>
        ${campoTexto("otraEspecie", "¿Qué animales son? *", lote && lote.otraEspecie, { atributos: `autocomplete="off"` })}
      </div>`;
  }

  // Al crear se pide cómo están; después solo cambia con una revisión
  const grupoEstado = (lote) => (lote
    ? `<p class="ayuda nota-estado">El estado, la prioridad y los problemas no se cambian aquí, sino con una
        <a href="${hrefLote(lote.codigo)}/revisar">revisión</a>.</p>`
    : `
      <fieldset>
        <legend>Cómo están hoy</legend>
        ${grupoOpciones("estado", "Estado", ESTADOS, ["bueno"])}
        ${grupoOpciones("prioridad", "Prioridad", PRIORIDADES, ["normal"])}
        ${campoPlagas("Problemas", PROBLEMAS_ANIMALES, { problemas: [], otroProblema: null }, CAMPO_PROBLEMAS)}
      </fieldset>`);

  function formularioLote({ lote, inicial, tieneTraslados, urlFoto, hoy }) {
    const v = lote || {};
    const m = inicial || { tipo: "yaEstaban", fecha: hoy };
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrarDe(lote)}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">${lote ? `Editar ${escaparHtml(v.codigo)}` : "Nuevo lote"}</h2>
      </header>
      <form id="formulario-lote" class="formulario" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        <fieldset>
          <legend>El lote</legend>
          ${campoTexto("nombre", "Nombre *", v.nombre, { ancho: true, atributos: `autocomplete="off" placeholder="Por ejemplo: Gallinas del galpón"` })}
          ${campoEspecie(lote, tieneTraslados)}
          ${campoTexto("raza", "Raza", v.raza, { atributos: `autocomplete="off"` })}
          ${campoTexto("lugar", "Lugar", v.lugar, { atributos: `autocomplete="off"` })}
          ${campoFecha("fechaNacimiento", "Nacimiento aproximado", v.fechaNacimiento, hoy, "Opcional. Sirve para calcular la edad.")}
          <div class="campo-ancho">
            <label class="interruptor">
              <input type="checkbox" id="campo-anotarHuevos" name="anotarHuevos" value="si" ${v.anotarHuevos ? "checked" : ""}>
              <span class="interruptor-pista"></span><span>Anotar huevos</span>
            </label>
            <small class="ayuda">Márcalo si ya ponen y quieres llevar la cuenta de cada día.</small>
          </div>
        </fieldset>

        <fieldset>
          <legend>${lote ? "Con cuántos empezó" : "Cuántos hay"}</legend>
          ${campoEnvoltura("cantidad", "Cantidad de animales *",
            `<input id="campo-cantidad" name="cantidad" type="number" min="1" step="1" inputmode="numeric" value="${m.cantidad ?? ""}">`,
            { ayuda: lote ? "Solo para corregir el dato inicial. Los que llegaron o salieron después no se cambian aquí." : "" })}
          ${campoFecha("fecha", "Fecha *", m.fecha, hoy, "El día en que llegaron, o desde el que llevas la cuenta.")}
          ${grupoOpciones("tipo", "¿Cómo llegaron?", TIPOS_ENTRADA, [m.tipo])}
          <div id="zona-valor" ${conValor(m.tipo) ? "" : "hidden"}>
            ${campoEnvoltura("valorCop", "Valor total (pesos)",
              `<input id="campo-valorCop" name="valorCop" type="number" min="0" step="any" inputmode="decimal" value="${m.valorCop ?? ""}">`, { ayuda: "Opcional." })}
          </div>
        </fieldset>

        ${grupoEstado(lote)}

        <fieldset>
          <legend>Foto y notas</legend>
          ${htmlZonaFoto(urlFoto, opcionesFoto(lote))}
          ${campoTexto("notas", "Notas", v.notas, { largo: true })}
        </fieldset>

        <div class="formulario-acciones">
          <a class="boton" href="${hrefCerrarDe(lote)}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Guardar</button>
        </div>
      </form>`;
  }

  // → { campos, entrada }: lo del lote y lo de su movimiento inicial. Lo que no aplica queda oculto y no se guarda
  function leerLote(leidos, original, tieneTraslados) {
    const especie = tieneTraslados ? original.especie : leidos.especie;
    return {
      campos: {
        nombre: leidos.nombre,
        especie,
        otraEspecie: especie !== "otra" ? null : tieneTraslados ? original.otraEspecie : leidos.otraEspecie,
        raza: leidos.raza,
        lugar: leidos.lugar,
        fechaNacimiento: leidos.fechaNacimiento,
        anotarHuevos: leidos.anotarHuevos === "si",
        notas: leidos.notas
      },
      entrada: {
        tipo: leidos.tipo || null,
        cantidad: leidos.cantidad,
        fecha: leidos.fecha,
        valorCop: conValor(leidos.tipo) ? leidos.valorCop : null
      }
    };
  }

  // Números y fechas que el navegador no entiende. Los ocultos no cuentan
  function erroresIlegibles(formulario) {
    const ilegibles = $$('input[type="number"], input[type="date"]', formulario).filter((c) => c.validity.badInput && !c.closest("[hidden]"));
    return Object.fromEntries(ilegibles.map((c) => [c.name, c.type === "date" ? "Fecha no válida." : "Escribe solo números, sin puntos ni letras."]));
  }

  // original: { lote, inicial, tieneTraslados }, o null al crear
  async function guardarFormulario(formulario, original, foto) {
    const hoy = hoyIso();
    const leidos = leerFormulario(formulario);
    const { campos, entrada } = leerLote(leidos, original && original.lote, Boolean(original && original.tieneTraslados));
    const primera = original ? null : { estado: leidos.estado || null, prioridad: leidos.prioridad || null, ...leerPlagas(formulario, leidos, CAMPO_PROBLEMAS) };
    const edicion = original && { ...original, movimientos: await leerMovimientos() };
    const errores = { ...validarLote({ ...campos, ...entrada, ...primera }, { hoy, edicion }), ...erroresIlegibles(formulario) };
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return;

    await foto.lista();
    const ahora = ahoraIso();
    // El código se calcula al guardar: otra pestaña pudo crear un lote mientras tanto
    const base = original ? original.lote : { codigo: await proponerCodigoLote(), raciones: [], fotoId: null, cierre: null, creado: ahora };
    const lote = { ...base, ...campos, actualizado: ahora };
    const { codigo } = lote;
    const inicial = original ? original.inicial
      : { id: `MOV:${ahora}:${codigo}`, codigoLote: codigo, loteDestino: null, causa: null, nota: null, inicial: true, creado: ahora };
    const movimiento = {
      ...inicial, ...entrada,
      cantidad: Number(entrada.cantidad),
      valorCop: entrada.valorCop === null ? null : Number(entrada.valorCop)
    };
    const revision = primera && {
      id: `${codigo}:${ahora}`, codigoLote: codigo, fecha: hoy, ...primera, afectados: null, nota: null, fotoId: null,
      proximaRevision: proximaRevisionSugerida(hoy, primera.prioridad), origen: "alta", creado: ahora
    };
    await guardarLote(lote, { movimiento, revision, cambioFoto: foto.cambio(), ahora });
    navegar(hrefLote(codigo));
  }

  // "Otra" pide el nombre y una compra, su valor. En un lote nuevo, las aves traen marcado "Anotar huevos" hasta que la persona lo cambie
  function montarZonas(formulario, esNuevo) {
    const especie = $("#campo-especie", formulario);
    const huevos = $("#campo-anotarHuevos", formulario);
    let elegidoAMano = !esNuevo;
    huevos.addEventListener("change", () => { elegidoAMano = true; });
    if (especie) {
      especie.addEventListener("change", () => {
        $("#zona-otra-especie", formulario).hidden = especie.value !== "otra";
        if (!elegidoAMano) huevos.checked = Boolean(especie.value) && ESPECIES_ANIMALES[especie.value].ave;
      });
    }
    $$('input[name="tipo"]', formulario).forEach((opcion) => opcion.addEventListener("change", () => {
      $("#zona-valor", formulario).hidden = !conValor(opcion.value);
    }));
  }

  // fila: un lote de leerAnimales, o null para crear
  function abrirFormulario(fila) {
    const original = fila && {
      lote: fila.lote,
      inicial: fila.movimientos.find((m) => m.inicial && m.codigoLote === fila.lote.codigo),
      tieneTraslados: fila.movimientos.some((m) => m.tipo === "traslado")
    };
    const lote = fila && fila.lote;
    abrirPanel(formularioLote({ ...original, lote, urlFoto: fila && fila.urlFoto, hoy: hoyIso() }),
      `${lote ? `Editar ${lote.nombre}` : "Nuevo lote"} · Raíz`, hrefCerrarDe(lote));
    const formulario = $("#formulario-lote");
    $("#campo-nombre", formulario).focus();
    const foto = montarZonaFoto(formulario, opcionesFoto(lote));
    montarZonas(formulario, !lote);
    if (!lote) montarPlagas(formulario, CAMPO_PROBLEMAS);

    const guardar = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (guardar.disabled) return; // un doble toque no guarda dos veces
      guardar.disabled = true;
      try {
        await guardarFormulario(formulario, original, foto);
      } catch (error) {
        console.error("Raíz: no se pudo guardar el lote.", error);
        const general = $("#error-general", formulario);
        general.textContent = "No se pudo guardar. Intenta de nuevo.";
        general.hidden = false;
      } finally {
        guardar.disabled = false;
      }
    });
  }

  Raiz.animales.formulario = { CAMPO_PROBLEMAS, abrirFormulario };
})(window.Raiz = window.Raiz || {});

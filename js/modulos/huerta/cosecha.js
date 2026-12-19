/* js/modulos/huerta/cosecha.js
   Registrar o corregir una cosecha en el panel, con la advertencia de carencia (no impide guardar) y lo que sigue: otra cosecha o terminar el cultivo. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso, fechaValida, formatearFecha } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { campoTexto, campoEnvoltura, leerFormulario, mostrarErrores, grupoOpciones } = Raiz.componentes;
  const { UNIDADES_COSECHA, nombreCultivo, esperaCosecha } = Raiz.huerta.modelo;
  const { validarCosecha } = Raiz.huerta.validaciones;
  const { guardarCosecha, editarCosecha } = Raiz.huerta.repositorio;
  const { hrefHuerta } = Raiz.huerta.lista;

  // La unidad viene con la de la última cosecha. La próxima, solo si la que se esperaba aún no llega.
  // Al editar (original) solo se corrige la cosecha: no cambian la próxima ni el cultivo
  function formularioCosecha({ cultivo, cosechas }, hoy, original) {
    const hrefCerrar = hrefHuerta(cultivo.codigo);
    const unidad = original ? original.unidad : cosechas.length ? cosechas[0].unidad : "";
    const proxima = cultivo.proximaCosecha && cultivo.proximaCosecha > hoy ? cultivo.proximaCosecha : "";
    const unidades = [["", "Elige una unidad…"], ...Object.entries(UNIDADES_COSECHA).map(([clave, [, plural]]) => [clave, plural])];
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">${original ? `Editar cosecha del ${formatearFecha(original.fecha)}` : `Cosechar ${escaparHtml(cultivo.codigo)} · ${escaparHtml(nombreCultivo(cultivo))}`}</h2>
      </header>
      <form id="formulario-cosecha" class="formulario formulario-rapido" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        <div id="advertencia-carencia" aria-live="polite"></div>
        <fieldset>
          ${campoEnvoltura("cantidad", "¿Cuánto cosechaste? *",
            `<input id="campo-cantidad" name="cantidad" type="number" min="0" step="any" inputmode="decimal" value="${original ? original.cantidad : ""}">`)}
          ${campoEnvoltura("unidad", "Unidad *", `
            <select id="campo-unidad" name="unidad">
              ${unidades.map(([clave, texto]) => `<option value="${clave}" ${clave === unidad ? "selected" : ""}>${texto}</option>`).join("")}
            </select>`)}
          ${campoEnvoltura("fecha", "Fecha *",
            `<input id="campo-fecha" name="fecha" type="date" min="${cultivo.fechaSiembra}" max="${hoy}" value="${original ? original.fecha : hoy}">`)}
          ${campoTexto("nota", "Nota (opcional)", original && original.nota, { largo: true })}
        </fieldset>
        ${original ? "" : `
        ${grupoOpciones("despues", "Después de esta cosecha", { sigue: "Sigue produciendo", ultima: "Fue la última" }, ["sigue"])}
        <div id="zona-proxima">
          ${campoEnvoltura("proximaCosecha", "Próxima cosecha (opcional)",
            `<input id="campo-proximaCosecha" name="proximaCosecha" type="date" value="${proxima}">`, { ayuda: "Ese día sale un recordatorio." })}
        </div>
        <p class="ayuda" id="aviso-ultima" hidden>El cultivo queda terminado como «Cosechado» y sale de su cama. Se puede reabrir.</p>`}
        <div class="formulario-acciones">
          <a class="boton" href="${hrefCerrar}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Guardar</button>
        </div>
      </form>`;
  }

  // Avisa si a la fecha elegida le falta cumplir la espera de algo aplicado. insumos: Map código → insumo
  function htmlAdvertencia(aplicaciones, insumos, fecha) {
    const espera = fechaValida(fecha) ? esperaCosecha(aplicaciones, fecha) : null;
    if (!espera) return "";
    const insumo = insumos.get(espera.codigoInsumo);
    const nombre = insumo ? `${insumo.nombre} (${espera.codigoInsumo})` : espera.codigoInsumo;
    return `<p class="advertencia" role="alert">No cosechar antes del ${formatearFecha(espera.fecha)}, por la aplicación de ${escaparHtml(nombre)}. Si ya cosechaste, puedes guardarlo.</p>`;
  }

  function montarCampos(formulario, { aplicaciones }, insumos) {
    const fecha = $("#campo-fecha", formulario);
    const advertir = () => { $("#advertencia-carencia", formulario).innerHTML = htmlAdvertencia(aplicaciones, insumos, fecha.value); };
    fecha.addEventListener("change", advertir);
    advertir();
    $$('input[name="despues"]', formulario).forEach((opcion) => opcion.addEventListener("change", () => {
      $("#zona-proxima", formulario).hidden = opcion.value !== "sigue";
      $("#aviso-ultima", formulario).hidden = opcion.value !== "ultima";
    }));
  }

  async function guardarFormulario(formulario, cultivo, original) {
    const { fecha, cantidad, unidad, nota, despues = original ? "sigue" : null, proximaCosecha = null } = leerFormulario(formulario);
    const errores = validarCosecha({ fecha, cantidad, unidad, despues, proximaCosecha }, { cultivo, hoy: hoyIso() });
    const ultima = despues === "ultima";
    $$('input[type="number"], input[type="date"]', formulario).forEach((control) => {
      if (!control.validity.badInput || (ultima && control.name === "proximaCosecha")) return;
      errores[control.name] = control.type === "date" ? "Fecha no válida." : "Escribe solo números.";
    });
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return;

    if (original) {
      await editarCosecha({ ...original, fecha, cantidad: Number(cantidad), unidad, nota });
      navegar(hrefHuerta(cultivo.codigo));
      return;
    }
    const ahora = ahoraIso();
    await guardarCosecha(
      { id: `COS:${ahora}:${cultivo.codigo}`, codigoCultivo: cultivo.codigo, fecha, cantidad: Number(cantidad), unidad, nota, creado: ahora },
      {
        ...cultivo,
        proximaCosecha: ultima ? null : proximaCosecha,
        cierre: ultima ? { fecha, motivo: "cosechado", nota: null } : null,
        actualizado: ahora
      }
    );
    navegar(hrefHuerta(cultivo.codigo));
  }

  // fila: un cultivo en cama de leerHuerta. insumos: Map código → insumo.
  // original: la cosecha que se corrige, o null
  function abrirCosecha(fila, insumos, original = null) {
    const { cultivo } = fila;
    abrirPanel(formularioCosecha(fila, hoyIso(), original), `${original ? "Editar cosecha de" : "Cosechar"} ${nombreCultivo(cultivo)} · Raíz`, hrefHuerta(cultivo.codigo));
    const formulario = $("#formulario-cosecha");
    montarCampos(formulario, fila, insumos);
    $("#campo-cantidad", formulario).focus();

    const guardar = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (guardar.disabled) return; // un doble toque no guarda dos veces
      guardar.disabled = true;
      try {
        await guardarFormulario(formulario, cultivo, original);
      } catch (error) {
        console.error("Raíz: no se pudo guardar la cosecha.", error);
        const general = $("#error-general", formulario);
        general.textContent = "No se pudo guardar. Intenta de nuevo.";
        general.hidden = false;
      } finally {
        guardar.disabled = false;
      }
    });
  }

  Raiz.huerta.cosecha = { abrirCosecha };
})(window.Raiz = window.Raiz || {});

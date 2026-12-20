/* js/modulos/animales/alimento.js
   Alimento de un lote en el panel, con tres opciones: entró alimento, cuánto queda (conteo) y cambiar la ración.
   Con una entrada o un conteo ya guardado (original), lo corrige. La cuenta del lote va aparte; una entrada de Insumos también descuenta de la bodega. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso, formatearFecha } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { campoTexto, campoEnvoltura, leerFormulario, mostrarErrores, grupoOpciones, montarBodega } = Raiz.componentes;
  const { VEREDICTOS } = Raiz.insumos.modelo;
  const { textosBodega } = Raiz.insumos.bodega;
  const { racionVigente, cambiarRacion } = Raiz.animales.produccion;
  const { validarAlimento } = Raiz.animales.validaciones;
  const { guardarAlimento, guardarRaciones } = Raiz.animales.repositorio;
  const { hrefLote } = Raiz.animales.lista;
  const { textoNumero } = Raiz.animales.historial;

  const OPCIONES = { entrada: "Entró alimento", conteo: "Quedan X kg", racion: "Cambiar la ración" };
  const numero = (id, nombre, valor = null) => `<input id="campo-${id}" name="${nombre}" type="number" min="0" step="any" inputmode="decimal" value="${valor ?? ""}">`;

  const textoKilos = (opcion) => (opcion === "conteo" ? "Kilos que quedan al terminar ese día" : "Kilos que entraron");

  // La entrada trae el producto de la última entrada, o de la que se edita: si ya borraron su insumo, conserva el código.
  // insumos: en el orden en que se muestran
  function zonaEntrada(ultima, insumos, original) {
    const deInsumo = Boolean(ultima && ultima.codigoInsumo);
    const opciones = insumos.map((i) => `<option value="${escaparHtml(i.codigo)}" ${deInsumo && i.codigo === ultima.codigoInsumo ? "selected" : ""}>
      ${escaparHtml(i.nombre)} · ${escaparHtml(i.codigo)} (${escaparHtml(VEREDICTOS[i.veredicto] || "")})</option>`).join("");
    const borrado = original && deInsumo && !insumos.some((i) => i.codigo === ultima.codigoInsumo)
      ? `<option value="${escaparHtml(ultima.codigoInsumo)}" selected>${escaparHtml(ultima.codigoInsumo)} (ya no está en Insumos)</option>` : "";
    return `
      <div id="zona-entrada" class="campo-ancho" ${original && original.tipo === "entrada" ? "" : "hidden"}>
        ${grupoOpciones("de", "¿Qué alimento?", { producto: "Escrito", insumo: "De Insumos" }, [deInsumo ? "insumo" : "producto"])}
        <div id="zona-de-producto" ${deInsumo ? "hidden" : ""}>
          ${campoTexto("producto", "Nombre del alimento *", ultima && !deInsumo ? ultima.producto : null,
            { atributos: `autocomplete="off" placeholder="Por ejemplo: Concentrado ponedoras"` })}
        </div>
        <div id="zona-de-insumo" ${deInsumo ? "" : "hidden"}>
          ${campoEnvoltura("codigoInsumo", "Insumo *", `<select id="campo-codigoInsumo" name="codigoInsumo"><option value="">Elige un insumo…</option>${borrado}${opciones}</select>`)}
          <div id="bodega-insumo" class="bodega-insumo" aria-live="polite"></div>
          <p class="ayuda">Los kilos que entran al lote se descuentan de la bodega.</p>
        </div>
      </div>`;
  }

  function formularioAlimento({ lote, alimentos }, insumos, hoy, original) {
    const hrefCerrar = hrefLote(lote.codigo);
    const ultima = original || alimentos.find((a) => a.tipo === "entrada") || null;
    const esEntrada = Boolean(original && original.tipo === "entrada");
    const actual = racionVigente(lote.raciones, hoy);
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">${original ? `Editar ${esEntrada ? "entrada" : "conteo"} del ${formatearFecha(original.fecha)}` : `Alimento · ${escaparHtml(lote.nombre)}`}</h2>
      </header>
      <form id="formulario-alimento" class="formulario formulario-rapido" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        ${original ? `<input type="hidden" name="opcion" value="${original.tipo}">` : grupoOpciones("opcion", "¿Qué quieres anotar?", OPCIONES)}
        ${zonaEntrada(ultima, insumos, original)}
        <fieldset id="zona-cuenta" ${original ? "" : "hidden"}>
          ${campoEnvoltura("kg", `<span id="etiqueta-kg">${original ? textoKilos(original.tipo) : "Kilos"}</span> *`, numero("kg", "kg", original && original.kg))}
          ${campoEnvoltura("fecha", "Fecha *", `<input id="campo-fecha" name="fecha" type="date" max="${hoy}" value="${original ? original.fecha : hoy}">`)}
          <div id="zona-valor" ${esEntrada ? "" : "hidden"}>
            ${campoEnvoltura("valorCop", "Valor (pesos)", numero("valorCop", "valorCop", original && original.valorCop), { ayuda: "Opcional." })}
          </div>
          <div id="zona-nota" class="campo-ancho" ${esEntrada ? "" : "hidden"}>${campoTexto("nota", "Nota (opcional)", original && original.nota, { largo: true })}</div>
        </fieldset>
        <fieldset id="zona-racion" hidden>
          ${campoEnvoltura("kgDia", "Kilos al día para todo el lote *", numero("kgDia", "kgDia"),
            { ayuda: actual ? `Hoy: ${textoNumero(actual.kgDia)} kg al día, desde el ${formatearFecha(actual.desde)}.` : "Todavía no tiene ración." })}
          ${campoEnvoltura("desde", "Desde *", `<input id="campo-desde" name="desde" type="date" max="${hoy}" value="${hoy}">`,
            { ayuda: "Los días anteriores siguen con la ración que tenían." })}
        </fieldset>
        <div class="formulario-acciones">
          <a class="boton" href="${hrefCerrar}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Guardar</button>
        </div>
      </form>`;
  }

  // Cada opción muestra solo sus campos
  function montarCampos(formulario) {
    const zona = (id) => $(`#zona-${id}`, formulario);
    $$('input[name="opcion"]', formulario).forEach((opcion) => opcion.addEventListener("change", () => {
      const elegida = opcion.value;
      zona("entrada").hidden = elegida !== "entrada";
      zona("cuenta").hidden = elegida === "racion";
      zona("valor").hidden = elegida !== "entrada";
      zona("nota").hidden = elegida !== "entrada";
      zona("racion").hidden = elegida !== "racion";
      $("#etiqueta-kg", formulario).textContent = textoKilos(elegida);
    }));
    $$('input[name="de"]', formulario).forEach((de) => de.addEventListener("change", () => {
      zona("de-producto").hidden = de.value !== "producto";
      zona("de-insumo").hidden = de.value !== "insumo";
    }));
  }

  async function guardarFormulario(formulario, lote, original) {
    const leidos = leerFormulario(formulario);
    const opcion = leidos.opcion || null;
    if (!opcion) {
      mostrarErrores(formulario, { opcion: "Elige una opción." });
      return;
    }
    const errores = validarAlimento(leidos, { opcion, hoy: hoyIso() });
    $$('input[type="number"], input[type="date"]', formulario).forEach((control) => {
      if (control.validity.badInput && !control.closest("[hidden]")) errores[control.name] = control.type === "date" ? "Fecha no válida." : "Escribe solo números.";
    });
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return;

    const ahora = ahoraIso();
    if (opcion === "racion") {
      await guardarRaciones(lote, cambiarRacion(lote.raciones, { desde: leidos.desde, kgDia: Number(leidos.kgDia) }), ahora);
    } else {
      const esEntrada = opcion === "entrada";
      const deInsumo = esEntrada && leidos.de === "insumo";
      await guardarAlimento({
        ...(original || { id: `ALI:${ahora}:${lote.codigo}`, codigoLote: lote.codigo, creado: ahora }),
        fecha: leidos.fecha,
        tipo: opcion,
        kg: Number(leidos.kg),
        codigoInsumo: deInsumo ? leidos.codigoInsumo : null,
        producto: esEntrada && !deInsumo ? leidos.producto : null,
        valorCop: esEntrada && leidos.valorCop !== null ? Number(leidos.valorCop) : null,
        nota: esEntrada ? leidos.nota : null
      });
    }
    navegar(hrefLote(lote.codigo));
  }

  // fila: un lote activo. insumos: en el orden en que se muestran.
  // original: la entrada o el conteo que se corrige, o null
  function abrirAlimento(fila, insumos, original = null) {
    const { lote } = fila;
    abrirPanel(formularioAlimento(fila, insumos, hoyIso(), original), `${original ? "Editar alimento" : "Alimento"} · ${lote.nombre} · Raíz`, hrefLote(lote.codigo));
    const formulario = $("#formulario-alimento");
    montarCampos(formulario);
    montarBodega({
      lista: $("#campo-codigoInsumo", formulario), fecha: $("#campo-fecha", formulario), zona: $("#bodega-insumo", formulario),
      insumos, textosBodega, original
    });
    $(original ? "#campo-kg" : 'input[name="opcion"]', formulario).focus();

    const guardar = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (guardar.disabled) return; // un doble toque no guarda dos veces
      guardar.disabled = true;
      try {
        await guardarFormulario(formulario, lote, original);
      } catch (error) {
        console.error("Raíz: no se pudo guardar el alimento.", error);
        const general = $("#error-general", formulario);
        general.textContent = "No se pudo guardar. Intenta de nuevo.";
        general.hidden = false;
      } finally {
        guardar.disabled = false;
      }
    });
  }

  Raiz.animales.alimento = { abrirAlimento };
})(window.Raiz = window.Raiz || {});

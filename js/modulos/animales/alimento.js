/* js/modulos/animales/alimento.js
   Alimento de un lote en el panel, con tres opciones: entró alimento, cuánto queda (conteo) y cambiar la ración.
   Es una cuenta aparte: no descuenta de la bodega. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso, formatearFecha } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { campoTexto, campoEnvoltura, leerFormulario, mostrarErrores, grupoOpciones } = Raiz.componentes;
  const { VEREDICTOS } = Raiz.insumos.modelo;
  const { racionVigente, cambiarRacion } = Raiz.animales.produccion;
  const { validarAlimento } = Raiz.animales.validaciones;
  const { guardarAlimento, guardarRaciones } = Raiz.animales.repositorio;
  const { hrefLote } = Raiz.animales.lista;
  const { textoNumero } = Raiz.animales.historial;

  const OPCIONES = { entrada: "Entró alimento", conteo: "Quedan X kg", racion: "Cambiar la ración" };
  const numero = (id, nombre, minimo = 0) => `<input id="campo-${id}" name="${nombre}" type="number" min="${minimo}" step="any" inputmode="decimal">`;

  // La entrada trae el producto de la última entrada. insumos: en el orden en que se muestran
  function zonaEntrada(ultima, insumos) {
    const deInsumo = Boolean(ultima && ultima.codigoInsumo);
    const opciones = insumos.map((i) => `<option value="${escaparHtml(i.codigo)}" ${deInsumo && i.codigo === ultima.codigoInsumo ? "selected" : ""}>
      ${escaparHtml(i.nombre)} · ${escaparHtml(i.codigo)} (${escaparHtml(VEREDICTOS[i.veredicto] || "")})</option>`).join("");
    return `
      <div id="zona-entrada" class="campo-ancho" hidden>
        ${grupoOpciones("de", "¿Qué alimento?", { producto: "Escrito", insumo: "De Insumos" }, [deInsumo ? "insumo" : "producto"])}
        <div id="zona-de-producto" ${deInsumo ? "hidden" : ""}>
          ${campoTexto("producto", "Nombre del alimento *", ultima && !deInsumo ? ultima.producto : null,
            { atributos: `autocomplete="off" placeholder="Por ejemplo: Concentrado ponedoras"` })}
        </div>
        <div id="zona-de-insumo" ${deInsumo ? "" : "hidden"}>
          ${campoEnvoltura("codigoInsumo", "Insumo *", `<select id="campo-codigoInsumo" name="codigoInsumo"><option value="">Elige un insumo…</option>${opciones}</select>`)}
        </div>
      </div>`;
  }

  function formularioAlimento({ lote, alimentos }, insumos, hoy) {
    const hrefCerrar = hrefLote(lote.codigo);
    const ultima = alimentos.find((a) => a.tipo === "entrada") || null;
    const actual = racionVigente(lote.raciones, hoy);
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">Alimento · ${escaparHtml(lote.nombre)}</h2>
      </header>
      <form id="formulario-alimento" class="formulario formulario-rapido" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        ${grupoOpciones("opcion", "¿Qué quieres anotar?", OPCIONES)}
        ${zonaEntrada(ultima, insumos)}
        <fieldset id="zona-cuenta" hidden>
          ${campoEnvoltura("kg", `<span id="etiqueta-kg">Kilos</span> *`, numero("kg", "kg"))}
          ${campoEnvoltura("fecha", "Fecha *", `<input id="campo-fecha" name="fecha" type="date" max="${hoy}" value="${hoy}">`)}
          <div id="zona-valor" hidden>
            ${campoEnvoltura("valorCop", "Valor (pesos)", numero("valorCop", "valorCop"), { ayuda: "Opcional." })}
          </div>
          <div id="zona-nota" class="campo-ancho" hidden>${campoTexto("nota", "Nota (opcional)", null, { largo: true })}</div>
        </fieldset>
        <fieldset id="zona-racion" hidden>
          ${campoEnvoltura("kgDia", "Kilos al día para todo el lote *", numero("kgDia", "kgDia"),
            { ayuda: actual ? `Hoy: ${textoNumero(actual.kgDia)} kg al día, desde el ${formatearFecha(actual.desde)}.` : "Todavía no tiene ración." })}
          ${campoEnvoltura("desde", "Desde *", `<input id="campo-desde" name="desde" type="date" max="${hoy}" value="${hoy}">`,
            { ayuda: "Los días anteriores siguen con la ración que tenían." })}
        </fieldset>
        <p class="ayuda">Esto no descuenta de la bodega.</p>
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
      $("#etiqueta-kg", formulario).textContent = elegida === "conteo" ? "Kilos que quedan al terminar ese día" : "Kilos que entraron";
    }));
    $$('input[name="de"]', formulario).forEach((de) => de.addEventListener("change", () => {
      zona("de-producto").hidden = de.value !== "producto";
      zona("de-insumo").hidden = de.value !== "insumo";
    }));
  }

  async function guardarFormulario(formulario, lote) {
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
        id: `ALI:${ahora}:${lote.codigo}`,
        codigoLote: lote.codigo,
        fecha: leidos.fecha,
        tipo: opcion,
        kg: Number(leidos.kg),
        codigoInsumo: deInsumo ? leidos.codigoInsumo : null,
        producto: esEntrada && !deInsumo ? leidos.producto : null,
        valorCop: esEntrada && leidos.valorCop !== null ? Number(leidos.valorCop) : null,
        nota: esEntrada ? leidos.nota : null,
        creado: ahora
      });
    }
    navegar(hrefLote(lote.codigo));
  }

  // fila: un lote activo. insumos: en el orden en que se muestran
  function abrirAlimento(fila, insumos) {
    const { lote } = fila;
    abrirPanel(formularioAlimento(fila, insumos, hoyIso()), `Alimento · ${lote.nombre} · Raíz`, hrefLote(lote.codigo));
    const formulario = $("#formulario-alimento");
    montarCampos(formulario);
    $('input[name="opcion"]', formulario).focus();

    const guardar = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (guardar.disabled) return; // un doble toque no guarda dos veces
      guardar.disabled = true;
      try {
        await guardarFormulario(formulario, lote);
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

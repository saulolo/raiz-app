/* js/modulos/arboles/tratamiento.js
   Registrar en el panel un tratamiento ya hecho: con un insumo o como labor. La dosis de la etiqueta solo se muestra, nunca se llena. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { campoTexto, campoEnvoltura, leerFormulario, mostrarErrores, chipVeredicto, dato, grupoFicha } = Raiz.componentes;
  const { VEREDICTOS, UNIDADES } = Raiz.insumos.modelo;
  const { LABORES, advertenciasInsumo, validarAplicacion } = Raiz.arboles.modelo;
  const { guardarAplicacion } = Raiz.arboles.repositorio;
  const { hrefArbol } = Raiz.arboles.lista;
  const { grupoOpciones } = Raiz.arboles.campos;

  // [[valor, texto]] → <option>, con una primera opción vacía
  const opcionesLista = (vacia, pares) => [["", vacia], ...pares]
    .map(([valor, texto]) => `<option value="${escaparHtml(valor)}">${escaparHtml(texto)}</option>`).join("");

  const campoNumero = (nombre, etiqueta) => campoEnvoltura(nombre, etiqueta,
    `<input id="campo-${nombre}" name="${nombre}" type="number" min="0" step="any" inputmode="decimal">`);

  // Lo que dice la etiqueta del insumo elegido, solo para leer
  function etiquetaInsumo(insumo, hoy) {
    return `
      ${advertenciasInsumo(insumo, hoy).map((texto) => `<p class="advertencia" role="alert">${escaparHtml(texto)}</p>`).join("")}
      <div class="etiqueta-insumo">
        ${chipVeredicto(insumo.veredicto, VEREDICTOS[insumo.veredicto])}
        ${grupoFicha("Lo que dice la etiqueta", [
          dato("Dosis (la de la etiqueta)", insumo.dosis, { ancho: true }),
          dato("Precauciones", insumo.precauciones, { ancho: true })
        ])}
      </div>`;
  }

  function formularioTratamiento({ arbol }, insumos, hoy) {
    const hrefCerrar = hrefArbol(arbol.codigo);
    const deInsumos = insumos.map((i) => [i.codigo, `${i.nombre} · ${i.codigo} (${VEREDICTOS[i.veredicto]})`]);
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">Tratamiento de ${escaparHtml(arbol.codigo)} · ${escaparHtml(arbol.nombre)}</h2>
      </header>
      <form id="formulario-tratamiento" class="formulario formulario-rapido" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        ${grupoOpciones("tipo", "¿Qué se hizo?", { insumo: "Con insumo", labor: "Labor" }, ["insumo"])}
        <div id="zona-insumo">
          ${campoEnvoltura("codigoInsumo", "Insumo",
            `<select id="campo-codigoInsumo" name="codigoInsumo">${opcionesLista("Elige un insumo…", deInsumos)}</select>`)}
          <div id="detalle-insumo" aria-live="polite"></div>
        </div>
        <div id="zona-labor" hidden>
          ${campoEnvoltura("labor", "Labor",
            `<select id="campo-labor" name="labor">${opcionesLista("Elige una labor…", LABORES.map((l) => [l, l]))}</select>`)}
        </div>
        <fieldset>
          ${campoEnvoltura("fecha", "Fecha", `<input id="campo-fecha" name="fecha" type="date" max="${hoy}" value="${hoy}">`)}
          ${campoTexto("plagaOMotivo", "Plaga o motivo", null)}
          ${campoTexto("dosisUsada", "Dosis usada", null, { ancho: true, ayuda: "Escribe la que usaste. La app no la calcula." })}
          ${campoNumero("cantidadGastada", "Cantidad gastada")}
          ${campoEnvoltura("unidad", "Unidad",
            `<select id="campo-unidad" name="unidad">${opcionesLista("Sin unidad", UNIDADES.map((u) => [u, u]))}</select>`)}
          ${campoNumero("aguaLitros", "Agua (litros)")}
          ${campoTexto("quienAplico", "Quién aplicó", null)}
          ${campoTexto("observaciones", "Observaciones", null, { largo: true })}
        </fieldset>
        <p class="ayuda">Esto no descuenta de la bodega.</p>
        <div class="formulario-acciones">
          <a class="boton" href="${hrefCerrar}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Guardar</button>
        </div>
      </form>`;
  }

  const tipoElegido = (formulario) => $('input[name="tipo"]:checked', formulario).value;

  async function guardarFormulario(formulario, arbol) {
    const { tipo, ...leidos } = leerFormulario(formulario);
    // Lo elegido en la otra opción queda oculto y no se guarda
    const datos = {
      ...leidos,
      codigoInsumo: tipo === "insumo" ? leidos.codigoInsumo : null,
      labor: tipo === "labor" ? leidos.labor : null
    };
    const errores = validarAplicacion(datos, { tipo, hoy: hoyIso() });
    $$('input[type="number"], input[type="date"]', formulario).forEach((control) => {
      if (control.validity.badInput) {
        errores[control.name] = control.type === "date" ? "Fecha no válida." : "Escribe solo números, sin puntos ni letras.";
      }
    });
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return;

    const ahora = ahoraIso();
    const numero = (valor) => (valor === null ? null : Number(valor));
    await guardarAplicacion({
      id: `APL:${ahora}:${arbol.codigo}`,
      arbolOCultivo: arbol.codigo,
      ...datos,
      cantidadGastada: numero(datos.cantidadGastada),
      aguaLitros: numero(datos.aguaLitros),
      revisionId: null,
      creado: ahora
    });
    navegar(hrefArbol(arbol.codigo));
  }

  // fila: un árbol de listarFilas. insumos: los de la base, en el orden en que se muestran
  function abrirTratamiento(fila, insumos) {
    const { arbol } = fila;
    const hoy = hoyIso();
    abrirPanel(formularioTratamiento(fila, insumos, hoy), `Tratamiento de ${arbol.nombre} · Raíz`, hrefArbol(arbol.codigo));
    const formulario = $("#formulario-tratamiento");

    $$('input[name="tipo"]', formulario).forEach((opcion) => opcion.addEventListener("change", () => {
      const esInsumo = tipoElegido(formulario) === "insumo";
      $("#zona-insumo", formulario).hidden = !esInsumo;
      $("#zona-labor", formulario).hidden = esInsumo;
    }));
    const lista = $("#campo-codigoInsumo", formulario);
    lista.addEventListener("change", () => {
      const insumo = insumos.find((i) => i.codigo === lista.value);
      $("#detalle-insumo", formulario).innerHTML = insumo ? etiquetaInsumo(insumo, hoy) : "";
    });

    const guardar = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (guardar.disabled) return; // un doble toque no guarda dos veces
      guardar.disabled = true;
      try {
        await guardarFormulario(formulario, arbol);
      } catch (error) {
        console.error("Raíz: no se pudo guardar el tratamiento.", error);
        const general = $("#error-general", formulario);
        general.textContent = "No se pudo guardar. Intenta de nuevo.";
        general.hidden = false;
      } finally {
        guardar.disabled = false;
      }
    });
  }

  Raiz.arboles.tratamiento = { abrirTratamiento };
})(window.Raiz = window.Raiz || {});

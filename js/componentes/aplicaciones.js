/* js/componentes/aplicaciones.js
   Aplicaciones de insumos, labores y otros productos: historial, insumos aplicados y los campos para registrar una.
   La dosis de la etiqueta solo se muestra, nunca se llena. Las listas (veredictos, labores, clases…) llegan del módulo. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { formatearFecha, sumarDias } = Raiz.fechas;
  const { campoTexto, campoEnvoltura, leerFormulario, chipVeredicto, dato, grupoFicha, botonEliminar, enlaceEditar, botonesHistorial, textoVacio, grupoOpciones } = Raiz.componentes;

  /* ---------- Para la ficha ---------- */

  // Enlace a la ficha del insumo. Si ya lo borraron, queda el código sin enlace
  function enlaceInsumo(codigo, insumos) {
    const insumo = insumos.get(codigo);
    if (!insumo) return `<span>${escaparHtml(codigo)} <span class="sin-dato">(ya no está en Insumos)</span></span>`;
    return `<a href="#/insumos/${encodeURIComponent(codigo)}">${escaparHtml(insumo.nombre)} <span class="historial-codigo">${escaparHtml(codigo)}</span></a>`;
  }

  // "14 (hasta el 29/12/2026)": ese día ya se puede cosechar o consumir. Sin días (o si el módulo no los lleva), el mismo valor
  const textoEspera = (fecha, dias) => (dias ? `${dias} (hasta el ${formatearFecha(sumarDias(fecha, dias))})` : dias);

  // aplicaciones: de la más reciente a la más antigua. insumos: Map código → insumo.
  // etiqueta(aplicacion) → texto corto junto a la fecha, o "". eliminable(aplicacion) → si lleva los botones "Editar" y "Eliminar".
  // hrefEditar(aplicacion) → la ruta de su formulario
  // acciones(aplicacion) → HTML de los botones propios del módulo, o ""
  function historialAplicaciones(aplicaciones, insumos, { vacio, queEs, etiqueta = () => "", eliminable = () => true, hrefEditar, acciones = () => "" }) {
    if (!aplicaciones.length) return textoVacio(vacio);
    const conUnidad = (a) => (a.cantidadGastada === null ? null : `${a.cantidadGastada.toLocaleString("es-CO")} ${a.unidad || ""}`.trim());
    const conDatos = (datos) => datos.filter(([, valor]) => valor !== null && valor !== undefined && valor !== "")
      .map(([etiquetaDato, valor, ancho]) => dato(etiquetaDato, valor, { ancho })).join("");
    return `
      <ol class="historial">
        ${aplicaciones.map((a) => `
          <li data-aplicacion="${escaparHtml(a.id)}">
            <div class="historial-encabezado">
              <strong>${formatearFecha(a.fecha)}</strong>
              ${a.codigoInsumo ? enlaceInsumo(a.codigoInsumo, insumos) : `<span>${escaparHtml(a.producto || a.labor)}</span>`}
              ${etiqueta(a) ? `<span class="historial-origen">${escaparHtml(etiqueta(a))}</span>` : ""}
              ${eliminable(a) ? botonesHistorial(
                enlaceEditar(hrefEditar(a), `${queEs} del ${formatearFecha(a.fecha)}`),
                botonEliminar("data-eliminar-aplicacion", a.id, `${queEs} del ${formatearFecha(a.fecha)}`)) : ""}
            </div>
            <dl class="historial-datos">${conDatos([
              ["Motivo", a.plagaOMotivo, true],
              ["Dosis usada", a.dosisUsada, true],
              ["Días de espera para cosechar", textoEspera(a.fecha, a.diasCarencia), true],
              ["Días sin consumir huevos", textoEspera(a.fecha, a.diasRetiroHuevos)],
              ["Días sin consumir carne", textoEspera(a.fecha, a.diasRetiroCarne)],
              ["Próxima dosis", a.proximaDosis ? formatearFecha(a.proximaDosis) : null],
              ["Cantidad gastada", conUnidad(a)],
              ["Agua", a.aguaLitros === null ? null : `${a.aguaLitros.toLocaleString("es-CO")} L`],
              ["Aplicó", a.quienAplico]
            ])}</dl>
            ${a.observaciones ? `<p class="historial-nota">${escaparHtml(a.observaciones)}</p>` : ""}
            ${acciones(a)}
          </li>`).join("")}
      </ol>`;
  }

  // Un renglón por insumo: enlace, número de veces y última fecha. usados: [{ codigoInsumo, veces, ultima }]
  function listaInsumosAplicados(usados, insumos) {
    if (!usados.length) return textoVacio("Todavía no se le ha aplicado ningún insumo.");
    return `
      <ul class="insumos-aplicados">
        ${usados.map(({ codigoInsumo, veces, ultima }) => `
          <li>
            ${enlaceInsumo(codigoInsumo, insumos)}
            <span class="historial-etiqueta">${veces} ${veces === 1 ? "vez" : "veces"} · última ${formatearFecha(ultima)}</span>
          </li>`).join("")}
      </ul>`;
  }

  /* ---------- Para el formulario ---------- */

  // [[valor, texto]] → <option>, con una primera opción vacía (sin ella si vacia es null)
  const opcionesLista = (vacia, pares, elegida = null) => [...(vacia === null ? [] : [["", vacia]]), ...pares]
    .map(([valor, texto]) => `<option value="${escaparHtml(valor)}" ${valor === elegida ? "selected" : ""}>${escaparHtml(texto)}</option>`).join("");

  // Opciones de insumos: [[código, texto]] sueltas, o en grupos [{ etiqueta, pares, vacio }] con <optgroup>.
  // Un grupo sin insumos muestra su texto vacio como opción deshabilitada.
  // Al editar, si ya borraron el insumo aplicado, su código sigue como opción para no perderlo
  function opcionesInsumos(pares, grupos, elegida) {
    const borrado = elegida && !pares.some(([codigo]) => codigo === elegida) ? [[elegida, `${elegida} (ya no está en Insumos)`]] : [];
    if (!grupos) return opcionesLista("Elige un insumo…", [...borrado, ...pares], elegida);
    return opcionesLista("Elige un insumo…", borrado, elegida) + grupos.map((g) => `
      <optgroup label="${escaparHtml(g.etiqueta)}">
        ${g.pares.length ? opcionesLista(null, g.pares, elegida) : `<option value="" disabled>${escaparHtml(g.vacio)}</option>`}
      </optgroup>`).join("");
  }

  const campoNumero = (nombre, etiqueta, valor) => campoEnvoltura(nombre, etiqueta,
    `<input id="campo-${nombre}" name="${nombre}" type="number" min="0" step="any" inputmode="decimal" value="${valor ?? ""}">`);

  // Lo que dice la etiqueta del insumo elegido, solo para leer. advertencias: textos que no impiden guardar
  function etiquetaInsumo(insumo, veredictos, advertencias, conCarencia) {
    return `
      ${advertencias.map((texto) => `<p class="advertencia" role="alert">${escaparHtml(texto)}</p>`).join("")}
      <div class="etiqueta-insumo">
        ${chipVeredicto(insumo.veredicto, veredictos[insumo.veredicto])}
        ${grupoFicha("Lo que dice la etiqueta", [
          dato("Dosis (la de la etiqueta)", insumo.dosis, { texto: true }),
          dato("Precauciones", insumo.precauciones, { texto: true }),
          ...(conCarencia ? [dato("Carencia y reentrada", insumo.carenciaReentrada, { texto: true })] : [])
        ])}
      </div>`;
  }

  // Lo que queda en bodega del insumo elegido, junto a su lista. lista, unidad (o null si no se elige) y fecha: los controles.
  // zona: donde se escribe. insumos: copias con su bodega. textosBodega(insumo, { fecha, original }) → textos, del módulo.
  // original: el registro que se corrige, o null. La unidad vacía toma la del insumo; abrir uno guardado no la cambia
  function montarBodega({ lista, unidad = null, fecha, zona, insumos, textosBodega, original = null }) {
    let puesta = ""; // la que se llenó sola: si se elige otro insumo, sigue al nuevo
    const elegido = () => insumos.find((i) => i.codigo === lista.value);
    const pintar = () => {
      const insumo = elegido();
      zona.innerHTML = insumo ? textosBodega(insumo, { fecha: fecha.value, original }).map((t) => `<p>${escaparHtml(t)}</p>`).join("") : "";
    };
    const llenarUnidad = () => {
      const insumo = elegido();
      if (!unidad || !insumo || (unidad.value && unidad.value !== puesta)) return;
      puesta = insumo.unidad || "";
      unidad.value = puesta;
    };
    lista.addEventListener("change", () => { llenarUnidad(); pintar(); });
    fecha.addEventListener("input", pintar);
    if (!original) llenarUnidad();
    pintar();
  }

  // La labor, o el nombre escrito de un producto que no está en Insumos
  const zonaLabor = (labores, labor) => `
        <div id="zona-labor" ${labor ? "" : "hidden"}>
          ${campoEnvoltura("labor", "Labor",
            `<select id="campo-labor" name="labor">${opcionesLista("Elige una labor…", labores.map((l) => [l, l]), labor)}</select>`)}
        </div>`;
  const zonaProducto = (producto) => `
        <div id="zona-producto" ${producto ? "" : "hidden"}>
          ${campoTexto("producto", "Nombre del producto", producto, { atributos: `autocomplete="off"` })}
        </div>`;

  // Días de retiro y próxima dosis: vacíos, salvo al editar (de: campo → su valor guardado). conHuevos: si a estos animales se les anotan los huevos
  function camposSalud({ conHuevos }, de) {
    const campoDias = (nombre, etiqueta) => campoEnvoltura(nombre, etiqueta,
      `<input id="campo-${nombre}" name="${nombre}" type="number" min="0" step="1" inputmode="numeric" value="${de(nombre) ?? ""}">`,
      { ayuda: "Escribe los de la etiqueta o los que dio el veterinario. La app no los calcula." });
    return `
        <fieldset>
          ${conHuevos ? campoDias("diasRetiroHuevos", "Días sin consumir huevos") : ""}
          ${campoDias("diasRetiroCarne", "Días sin consumir carne")}
          ${campoEnvoltura("proximaDosis", "Próxima dosis", `<input id="campo-proximaDosis" name="proximaDosis" type="date" value="${de("proximaDosis") ?? ""}">`, { ayuda: "Opcional." })}
        </fieldset>`;
  }

  // Insumo o labor, fecha y cantidades. insumos: en el orden en que se muestran. hoy: "AAAA-MM-DD".
  // conInsumo: HTML de los campos del módulo que solo salen con un insumo.
  // animales: { clases: { clave: "Etiqueta" }, conHuevos, previa: { clase, codigoInsumo, producto } | null }. Con él se elige la clase y
  // entre un insumo y otro producto, en vez de una labor; salen los retiros y la próxima dosis, y no sale el agua.
  // gruposInsumos: [{ etiqueta, insumos, vacio }] para mostrar los insumos en grupos, en ese orden (Animales: Salud animal primero)
  // original: la aplicación que se edita, o null. mezcla: los valores de una mezcla de la calculadora, para llenar una nueva, o null
  function camposAplicacion({ insumos, veredictos, unidades, labores = [], hoy, conInsumo = "", animales = null, gruposInsumos = null, original = null, mezcla = null }) {
    const inicial = original || mezcla;
    const de = (campo) => (inicial ? inicial[campo] ?? null : null);
    const texto = (i) => [i.codigo, `${i.nombre} · ${i.codigo} (${veredictos[i.veredicto]})`];
    const deInsumos = insumos.map(texto);
    const grupos = gruposInsumos && gruposInsumos.map((g) => ({ etiqueta: g.etiqueta, vacio: g.vacio, pares: g.insumos.map(texto) }));
    const previa = inicial || (animales && animales.previa) || { clase: null, codigoInsumo: null, producto: null };
    return `
        ${animales ? `
        ${grupoOpciones("clase", "Clase", animales.clases, [previa.clase])}
        ${grupoOpciones("tipo", "¿Qué se aplicó?", { insumo: "De Insumos", producto: "Otro producto" }, [previa.producto ? "producto" : "insumo"])}`
        : grupoOpciones("tipo", "¿Qué se hizo?", { insumo: "Con insumo", labor: "Labor" }, [de("labor") ? "labor" : "insumo"])}
        <div id="zona-insumo" ${previa.producto || de("labor") ? "hidden" : ""}>
          ${campoEnvoltura("codigoInsumo", "Insumo",
            `<select id="campo-codigoInsumo" name="codigoInsumo">${opcionesInsumos(deInsumos, grupos, previa.codigoInsumo)}</select>`)}
          <div id="detalle-insumo" aria-live="polite"></div>
          <div id="bodega-insumo" class="bodega-insumo" aria-live="polite"></div>
          <p class="ayuda">La cantidad gastada se descuenta de la bodega.</p>
          ${conInsumo}
        </div>
        ${animales ? zonaProducto(previa.producto) : zonaLabor(labores, de("labor"))}
        <fieldset>
          ${campoEnvoltura("fecha", "Fecha", `<input id="campo-fecha" name="fecha" type="date" max="${hoy}" value="${de("fecha") || hoy}">`)}
          ${campoTexto("plagaOMotivo", animales ? "Motivo" : "Plaga o motivo", de("plagaOMotivo"))}
          ${campoTexto("dosisUsada", "Dosis usada", de("dosisUsada"), { ancho: true, ayuda: mezcla ? "Viene de la calculadora. Corrígela si usaste otra." : "Escribe la que usaste. La app no la calcula." })}
          ${campoNumero("cantidadGastada", "Cantidad gastada", de("cantidadGastada"))}
          ${campoEnvoltura("unidad", "Unidad",
            `<select id="campo-unidad" name="unidad">${opcionesLista("Sin unidad", unidades.map((u) => [u, u]), de("unidad"))}</select>`)}
          ${animales ? "" : campoNumero("aguaLitros", "Agua (litros)", de("aguaLitros"))}
          ${campoTexto("quienAplico", "Quién aplicó", de("quienAplico"))}
          ${campoTexto("observaciones", "Observaciones", de("observaciones"), { largo: true })}
        </fieldset>
        ${animales ? camposSalud(animales, de) : ""}`;
  }

  // Muestra los campos de insumo, de labor o de otro producto, y la etiqueta del insumo elegido. advertir(insumo) → textos.
  // conCarencia: mostrar también la carencia de la etiqueta. textosBodega y original: ver montarBodega
  function montarCamposAplicacion(formulario, { insumos, veredictos, advertir, conCarencia = false, textosBodega, original = null }) {
    $$('input[name="tipo"]', formulario).forEach((opcion) => opcion.addEventListener("change", () => {
      ["insumo", "labor", "producto"].forEach((tipo) => {
        const zona = $(`#zona-${tipo}`, formulario);
        if (zona) zona.hidden = tipo !== opcion.value;
      });
    }));
    const lista = $("#campo-codigoInsumo", formulario);
    const pintarEtiqueta = () => {
      const insumo = insumos.find((i) => i.codigo === lista.value);
      $("#detalle-insumo", formulario).innerHTML = insumo ? etiquetaInsumo(insumo, veredictos, advertir(insumo), conCarencia) : "";
    };
    lista.addEventListener("change", pintarEtiqueta);
    pintarEtiqueta(); // puede venir un insumo ya elegido
    montarBodega({
      lista, unidad: $("#campo-unidad", formulario), fecha: $("#campo-fecha", formulario), zona: $("#bodega-insumo", formulario),
      insumos, textosBodega, original
    });
  }

  // → { tipo, datos, errores }. Lo elegido en la otra opción queda oculto y no se guarda.
  // errores: solo los números y fechas que el navegador no entiende; el resto lo valida el modelo
  function leerAplicacion(formulario) {
    const { tipo, ...leidos } = leerFormulario(formulario);
    const datos = {
      ...leidos,
      codigoInsumo: tipo === "insumo" ? leidos.codigoInsumo : null,
      labor: tipo === "labor" ? leidos.labor : null,
      // Solo en los módulos que aceptan otro producto
      ...("producto" in leidos ? { producto: tipo === "producto" ? leidos.producto : null } : {})
    };
    const errores = {};
    $$('input[type="number"], input[type="date"]', formulario).forEach((control) => {
      if (control.validity.badInput) {
        errores[control.name] = control.type === "date" ? "Fecha no válida." : "Escribe solo números, sin puntos ni letras.";
      }
    });
    return { tipo, datos, errores };
  }

  Object.assign(Raiz.componentes, { enlaceInsumo, historialAplicaciones, listaInsumosAplicados, camposAplicacion, montarCamposAplicacion, leerAplicacion, opcionesLista, etiquetaInsumo, montarBodega });
})(window.Raiz = window.Raiz || {});

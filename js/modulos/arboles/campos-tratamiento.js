/* js/modulos/arboles/campos-tratamiento.js
   Campos de un tratamiento dentro del formulario "Registrar": sin producto (o la labor) o con un insumo. Puede haber varios:
   cada uno lleva su número n al final de los nombres (dosisUsada-2). La dosis de la etiqueta solo se muestra, nunca se llena. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { campoTexto, campoEnvoltura, grupoOpciones, opcionesLista, etiquetaInsumo, montarBodega } = Raiz.componentes;
  const { VEREDICTOS, UNIDADES } = Raiz.insumos.modelo;
  const { textosBodega } = Raiz.insumos.bodega;
  const { LABORES, advertenciasInsumo, validarAplicacion } = Raiz.arboles.modelo;
  const { LABOR_DE, OTRAS_LABORES } = Raiz.arboles.dia;

  const CAMPOS = ["codigoInsumo", "labor", "plagaOMotivo", "dosisUsada", "cantidadGastada", "unidad", "aguaLitros", "quienAplico", "observaciones"];
  const MODOS = {
    plagas: { labor: "Control manual", insumo: "Con un producto" },
    fertilizar: { labor: "Abono", insumo: "Con un producto" },
    labor: { labor: "Una labor", insumo: "Con un producto" }
  };

  // Cada actividad ofrece los insumos de su categoría; "Otra labor", los demás
  function insumosDe(clave, insumos) {
    const propia = { FIT: "plagas", FER: "fertilizar" };
    return insumos.filter((i) => (propia[i.categoria] || "labor") === clave);
  }

  // original: el tratamiento que se corrige, o null. mezcla: los valores de una mezcla de la calculadora para uno nuevo, o null
  function htmlTratamiento(n, clave, original, insumos, mezcla = null) {
    const inicial = original || mezcla;
    const de = (campo) => (inicial ? inicial[campo] : null);
    const conInsumo = Boolean(de("codigoInsumo"));
    const pares = insumosDe(clave, insumos).map((i) => [i.codigo, `${i.nombre} · ${i.codigo} (${VEREDICTOS[i.veredicto]})`]);
    // Si ya borraron el insumo, su código sigue como opción para no perderlo
    if (conInsumo && !pares.some(([codigo]) => codigo === de("codigoInsumo"))) pares.unshift([de("codigoInsumo"), `${de("codigoInsumo")} (ya no está en Insumos)`]);
    const numero = (campo, etiqueta) => campoEnvoltura(`${campo}-${n}`, etiqueta,
      `<input id="campo-${campo}-${n}" name="${campo}-${n}" type="number" min="0" step="any" inputmode="decimal" value="${de(campo) ?? ""}">`);
    const lista = (campo, etiqueta, vacia, opciones) => campoEnvoltura(`${campo}-${n}`, etiqueta,
      `<select id="campo-${campo}-${n}" name="${campo}-${n}">${opcionesLista(vacia, opciones, de(campo))}</select>`);
    const detalles = ["plagaOMotivo", "aguaLitros", "quienAplico", "observaciones"].some((c) => de(c) !== null && de(c) !== "");
    return `
      ${grupoOpciones(`modo-${n}`, "¿Cómo se hizo?", MODOS[clave], [conInsumo ? "insumo" : "labor"])}
      ${clave === "labor" ? `<div data-zona="labor" ${conInsumo ? "hidden" : ""}>${lista("labor", "Labor", "Elige una labor…", OTRAS_LABORES.map((l) => [l, l]))}</div>` : ""}
      <div data-zona="insumo" ${conInsumo ? "" : "hidden"}>
        ${lista("codigoInsumo", "Producto", "Elige un producto…", pares)}
        <div class="detalle-insumo" aria-live="polite"></div>
        <div class="bodega-insumo" aria-live="polite"></div>
        <fieldset>
          ${campoTexto(`dosisUsada-${n}`, "Dosis usada", de("dosisUsada"), { ancho: true, ayuda: mezcla ? "Viene de la calculadora. Corrígela si usaste otra." : "Escribe la que usaste. La app no la calcula." })}
          ${numero("cantidadGastada", "Cantidad gastada")}
          ${lista("unidad", "Unidad", "Sin unidad", UNIDADES.map((u) => [u, u]))}
        </fieldset>
        <p class="ayuda">La cantidad gastada se descuenta de la bodega.</p>
      </div>
      <details class="mas-opciones" ${detalles ? "open" : ""}>
        <summary>Más datos (opcional)</summary>
        <fieldset>
          ${campoTexto(`plagaOMotivo-${n}`, "Plaga o motivo", de("plagaOMotivo"))}
          ${campoTexto(`quienAplico-${n}`, "Quién lo hizo", de("quienAplico"))}
          ${numero("aguaLitros", "Agua (litros)")}
          ${campoTexto(`observaciones-${n}`, "Observaciones", de("observaciones"), { largo: true })}
        </fieldset>
      </details>`;
  }

  // zona: el elemento con los campos de ese tratamiento. hoy: "AAAA-MM-DD". original: el que se corrige, o null
  function montarTratamiento(zona, n, insumos, hoy, original) {
    $$(`input[name="modo-${n}"]`, zona).forEach((modo) => modo.addEventListener("change", () => {
      $$("[data-zona]", zona).forEach((z) => { z.hidden = z.dataset.zona !== modo.value; });
    }));
    const lista = $(`#campo-codigoInsumo-${n}`, zona);
    const pintarEtiqueta = () => {
      const insumo = insumos.find((i) => i.codigo === lista.value);
      $(".detalle-insumo", zona).innerHTML = insumo ? etiquetaInsumo(insumo, VEREDICTOS, advertenciasInsumo(insumo, hoy), false) : "";
    };
    lista.addEventListener("change", pintarEtiqueta);
    pintarEtiqueta(); // puede venir un insumo ya elegido
    montarBodega({
      lista, unidad: $(`#campo-unidad-${n}`, zona), fecha: $("#campo-fecha", zona.closest("form")), zona: $(".bodega-insumo", zona),
      insumos, textosBodega, original
    });
  }

  // leidos: lo que devolvió leerFormulario. Lo oculto no se guarda. motivo: la plaga de la revisión, si no se escribió otra cosa
  // → { datos, errores } con los nombres numerados en errores
  function leerTratamiento(zona, n, clave, leidos, { fecha, hoy, motivo = null, original }) {
    const datos = Object.fromEntries(CAMPOS.map((campo) => [campo, leidos[`${campo}-${n}`] ?? null]));
    const tipo = leidos[`modo-${n}`];
    if (tipo === "insumo") datos.labor = null;
    else {
      // Una labor no pide dosis ni cantidad; las que ya tenía anotadas se conservan
      const { dosisUsada = null, cantidadGastada = null, unidad = null } = original && original.labor ? original : {};
      Object.assign(datos, { codigoInsumo: null, dosisUsada, cantidadGastada, unidad, labor: LABOR_DE[clave] || datos.labor });
    }
    if (!original && clave === "plagas") datos.plagaOMotivo = datos.plagaOMotivo || motivo;
    const errores = validarAplicacion({ ...datos, fecha }, { tipo, hoy, labores: LABORES });
    delete errores.fecha; // la del formulario, que se valida una sola vez
    $$('input[type="number"]', zona).forEach((control) => {
      if (control.validity.badInput) errores[control.name.replace(`-${n}`, "")] = "Escribe solo números, sin puntos ni letras.";
    });
    for (const campo of ["cantidadGastada", "aguaLitros"]) if (datos[campo] !== null) datos[campo] = Number(datos[campo]);
    return { datos, errores: Object.fromEntries(Object.entries(errores).map(([campo, texto]) => [`${campo}-${n}`, escaparHtml(texto)])) };
  }

  Raiz.arboles.camposTratamiento = { htmlTratamiento, montarTratamiento, leerTratamiento };
})(window.Raiz = window.Raiz || {});

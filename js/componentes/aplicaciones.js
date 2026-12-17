/* js/componentes/aplicaciones.js
   Aplicaciones de insumos y labores: historial, insumos aplicados y los campos para registrar una.
   La dosis de la etiqueta solo se muestra, nunca se llena. Las listas (veredictos, labores…) llegan del módulo. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { formatearFecha, sumarDias } = Raiz.fechas;
  const { campoTexto, campoEnvoltura, leerFormulario, chipVeredicto, dato, grupoFicha, lineaHistorial, botonEliminar, textoVacio, grupoOpciones } = Raiz.componentes;

  /* ---------- Para la ficha ---------- */

  // Enlace a la ficha del insumo. Si ya lo borraron, queda el código sin enlace
  function enlaceInsumo(codigo, insumos) {
    const insumo = insumos.get(codigo);
    if (!insumo) return `<span>${escaparHtml(codigo)} <span class="sin-dato">(ya no está en Insumos)</span></span>`;
    return `<a href="#/insumos/${encodeURIComponent(codigo)}">${escaparHtml(insumo.nombre)} <span class="historial-codigo">${escaparHtml(codigo)}</span></a>`;
  }

  // "14 (hasta el 29/12/2026)": ese día ya se puede cosechar. Las de Árboles no llevan días de espera
  const textoEspera = ({ fecha, diasCarencia }) =>
    (diasCarencia ? `${diasCarencia} (hasta el ${formatearFecha(sumarDias(fecha, diasCarencia))})` : diasCarencia);

  // aplicaciones: de la más reciente a la más antigua. insumos: Map código → insumo.
  // etiqueta(aplicacion) → texto corto junto a la fecha, o "". eliminable(aplicacion) → si lleva el botón "Eliminar"
  function historialAplicaciones(aplicaciones, insumos, { vacio, queEs, etiqueta = () => "", eliminable = () => true }) {
    if (!aplicaciones.length) return textoVacio(vacio);
    const conUnidad = (a) => (a.cantidadGastada === null ? null : `${a.cantidadGastada.toLocaleString("es-CO")} ${a.unidad || ""}`.trim());
    return `
      <ol class="historial">
        ${aplicaciones.map((a) => `
          <li data-aplicacion="${escaparHtml(a.id)}">
            <div class="historial-encabezado">
              <strong>${formatearFecha(a.fecha)}</strong>
              ${a.codigoInsumo ? enlaceInsumo(a.codigoInsumo, insumos) : `<span>${escaparHtml(a.labor)}</span>`}
              ${etiqueta(a) ? `<span class="historial-origen">${escaparHtml(etiqueta(a))}</span>` : ""}
              ${eliminable(a) ? botonEliminar("data-eliminar-aplicacion", a.id, `${queEs} del ${formatearFecha(a.fecha)}`) : ""}
            </div>
            ${lineaHistorial("Motivo", a.plagaOMotivo)}
            ${lineaHistorial("Dosis usada", a.dosisUsada)}
            ${lineaHistorial("Días de espera para cosechar", textoEspera(a))}
            ${lineaHistorial("Cantidad gastada", conUnidad(a))}
            ${lineaHistorial("Agua", a.aguaLitros === null ? null : `${a.aguaLitros.toLocaleString("es-CO")} L`)}
            ${lineaHistorial("Aplicó", a.quienAplico)}
            ${a.observaciones ? `<p class="historial-nota">${escaparHtml(a.observaciones)}</p>` : ""}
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

  // [[valor, texto]] → <option>, con una primera opción vacía
  const opcionesLista = (vacia, pares) => [["", vacia], ...pares]
    .map(([valor, texto]) => `<option value="${escaparHtml(valor)}">${escaparHtml(texto)}</option>`).join("");

  const campoNumero = (nombre, etiqueta) => campoEnvoltura(nombre, etiqueta,
    `<input id="campo-${nombre}" name="${nombre}" type="number" min="0" step="any" inputmode="decimal">`);

  // Lo que dice la etiqueta del insumo elegido, solo para leer. advertencias: textos que no impiden guardar
  function etiquetaInsumo(insumo, veredictos, advertencias, conCarencia) {
    return `
      ${advertencias.map((texto) => `<p class="advertencia" role="alert">${escaparHtml(texto)}</p>`).join("")}
      <div class="etiqueta-insumo">
        ${chipVeredicto(insumo.veredicto, veredictos[insumo.veredicto])}
        ${grupoFicha("Lo que dice la etiqueta", [
          dato("Dosis (la de la etiqueta)", insumo.dosis, { ancho: true }),
          dato("Precauciones", insumo.precauciones, { ancho: true }),
          ...(conCarencia ? [dato("Carencia y reentrada", insumo.carenciaReentrada, { ancho: true })] : [])
        ])}
      </div>`;
  }

  // Insumo o labor, fecha y cantidades. insumos: en el orden en que se muestran. hoy: "AAAA-MM-DD".
  // conInsumo: HTML de los campos del módulo que solo salen con un insumo
  function camposAplicacion({ insumos, veredictos, unidades, labores, hoy, conInsumo = "" }) {
    const deInsumos = insumos.map((i) => [i.codigo, `${i.nombre} · ${i.codigo} (${veredictos[i.veredicto]})`]);
    return `
        ${grupoOpciones("tipo", "¿Qué se hizo?", { insumo: "Con insumo", labor: "Labor" }, ["insumo"])}
        <div id="zona-insumo">
          ${campoEnvoltura("codigoInsumo", "Insumo",
            `<select id="campo-codigoInsumo" name="codigoInsumo">${opcionesLista("Elige un insumo…", deInsumos)}</select>`)}
          <div id="detalle-insumo" aria-live="polite"></div>
          ${conInsumo}
        </div>
        <div id="zona-labor" hidden>
          ${campoEnvoltura("labor", "Labor",
            `<select id="campo-labor" name="labor">${opcionesLista("Elige una labor…", labores.map((l) => [l, l]))}</select>`)}
        </div>
        <fieldset>
          ${campoEnvoltura("fecha", "Fecha", `<input id="campo-fecha" name="fecha" type="date" max="${hoy}" value="${hoy}">`)}
          ${campoTexto("plagaOMotivo", "Plaga o motivo", null)}
          ${campoTexto("dosisUsada", "Dosis usada", null, { ancho: true, ayuda: "Escribe la que usaste. La app no la calcula." })}
          ${campoNumero("cantidadGastada", "Cantidad gastada")}
          ${campoEnvoltura("unidad", "Unidad",
            `<select id="campo-unidad" name="unidad">${opcionesLista("Sin unidad", unidades.map((u) => [u, u]))}</select>`)}
          ${campoNumero("aguaLitros", "Agua (litros)")}
          ${campoTexto("quienAplico", "Quién aplicó", null)}
          ${campoTexto("observaciones", "Observaciones", null, { largo: true })}
        </fieldset>
        <p class="ayuda">Esto no descuenta de la bodega.</p>`;
  }

  // Muestra los campos de insumo o de labor y la etiqueta del insumo elegido. advertir(insumo) → textos.
  // conCarencia: mostrar también la carencia de la etiqueta
  function montarCamposAplicacion(formulario, { insumos, veredictos, advertir, conCarencia = false }) {
    $$('input[name="tipo"]', formulario).forEach((opcion) => opcion.addEventListener("change", () => {
      const esInsumo = opcion.value === "insumo";
      $("#zona-insumo", formulario).hidden = !esInsumo;
      $("#zona-labor", formulario).hidden = esInsumo;
    }));
    const lista = $("#campo-codigoInsumo", formulario);
    lista.addEventListener("change", () => {
      const insumo = insumos.find((i) => i.codigo === lista.value);
      $("#detalle-insumo", formulario).innerHTML = insumo ? etiquetaInsumo(insumo, veredictos, advertir(insumo), conCarencia) : "";
    });
  }

  // → { tipo, datos, errores }. Lo elegido en la otra opción queda oculto y no se guarda.
  // errores: solo los números y fechas que el navegador no entiende; el resto lo valida el modelo
  function leerAplicacion(formulario) {
    const { tipo, ...leidos } = leerFormulario(formulario);
    const datos = {
      ...leidos,
      codigoInsumo: tipo === "insumo" ? leidos.codigoInsumo : null,
      labor: tipo === "labor" ? leidos.labor : null
    };
    const errores = {};
    $$('input[type="number"], input[type="date"]', formulario).forEach((control) => {
      if (control.validity.badInput) {
        errores[control.name] = control.type === "date" ? "Fecha no válida." : "Escribe solo números, sin puntos ni letras.";
      }
    });
    return { tipo, datos, errores };
  }

  Object.assign(Raiz.componentes, { historialAplicaciones, listaInsumosAplicados, camposAplicacion, montarCamposAplicacion, leerAplicacion });
})(window.Raiz = window.Raiz || {});

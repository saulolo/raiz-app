/* js/modulos/dosificacion/lugares.js
   "Usar en registro": panel para elegir dónde se usó la mezcla y cuánta. Deja esa parte en la mezcla en curso
   y abre el formulario del lugar. También el aviso con lo que queda. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { mezclaEnCurso } = Raiz.datos;
  const { navegar } = Raiz.router;
  const { campoEnvoltura, mostrarErrores } = Raiz.componentes;
  const { textoPreparar, textoDosisUsada, parteDe, errorDeParte, nombreFavorita } = Raiz.dosificacion.calculo;
  const { coincideLugar, rutaConMezcla } = Raiz.dosificacion.modelo;

  const VOLVER = "#/dosificacion";

  // "Alisín · Cítricos · 20 L". Si ya borraron el insumo, su código
  const nombreMezcla = (mezcla, insumos) =>
    nombreFavorita(mezcla, insumos.find((i) => i.codigo === mezcla.codigoInsumo) || { nombre: mezcla.codigoInsumo });

  /* ---------- Aviso sobre la calculadora ---------- */

  function htmlMezclaEnCurso(insumos) {
    const actual = mezclaEnCurso.leer();
    if (!actual || !actual.ultimo) return "";
    const { mezcla, queda, ultimo } = actual;
    const resto = queda > 0 ? `quedan ${textoPreparar(queda, mezcla.medida)} de esta mezcla` : "no queda nada de esta mezcla";
    return `
      <section class="tarjeta mezcla-en-curso" role="status">
        <p><strong>Registrado en ${escaparHtml(ultimo)} · ${resto}</strong><small>${escaparHtml(nombreMezcla(mezcla, insumos))}</small></p>
        ${queda > 0 ? `<a class="boton boton-primario" href="${VOLVER}/usar">Usar en otro lugar</a>` : ""}
      </section>`;
  }

  /* ---------- Panel ---------- */

  const htmlLugar = ({ codigo, nombre, detalle }) => `
    <label class="opcion opcion-lugar" data-lugar="${escaparHtml(codigo)}">
      <input type="radio" name="lugar" value="${escaparHtml(codigo)}">
      <span><strong>${escaparHtml(nombre)}</strong><small>${escaparHtml([codigo, detalle].filter(Boolean).join(" · "))}</small></span>
    </label>`;

  function htmlPanel(grupos, insumos, { mezcla, queda }) {
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${VOLVER}" aria-label="Cerrar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">Usar en registro</h2>
      </header>
      <form id="formulario-lugar" class="formulario formulario-rapido" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        <p class="mezcla-elegida"><strong>${escaparHtml(nombreMezcla(mezcla, insumos))}</strong><br>${escaparHtml(textoDosisUsada({ ...mezcla, uso: null }))} · quedan ${textoPreparar(queda, mezcla.medida)}</p>
        ${campoEnvoltura("gastado", mezcla.medida === "m2" ? "Metros cuadrados que trataste allí" : "Litros que gastaste allí",
          `<input id="campo-gastado" name="gastado" type="number" min="0" step="any" inputmode="decimal" autocomplete="off" value="${queda}">`)}
        <div class="campo" data-campo="lugar">
          <label for="campo-buscar-lugar">¿Dónde?</label>
          <input id="campo-buscar-lugar" type="search" placeholder="Buscar por nombre o código" autocomplete="off">
          <small class="error-campo" id="error-lugar" aria-live="polite"></small>
          ${grupos.map(({ titulo, lugares }) => `
            <div class="grupo-lugares" role="group" aria-label="${titulo}">
              <span class="etiqueta-grupo">${titulo}</span>
              ${lugares.map(htmlLugar).join("")}
            </div>`).join("")}
          <p class="ayuda" id="sin-lugares" ${grupos.length ? "hidden" : ""}>No hay lugares con ese nombre o código.</p>
        </div>
        <div class="formulario-acciones">
          <a class="boton" href="${VOLVER}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Continuar</button>
        </div>
      </form>`;
  }

  // Lo que va en los campos de la aplicación; el resto queda vacío, como en un registro normal.
  // El formulario de un lote no tiene agua: los litros van al final de la dosis usada
  function valoresPara(codigo, mezcla, gastado) {
    const deLote = codigo.startsWith("LOT-");
    const { cantidadGastada, unidad, aguaLitros } = parteDe(mezcla, gastado);
    return {
      codigoInsumo: mezcla.codigoInsumo, labor: null, producto: null, clase: null, plagaOMotivo: null,
      dosisUsada: textoDosisUsada(mezcla, deLote ? gastado : null),
      cantidadGastada, unidad, aguaLitros: deLote ? null : aguaLitros,
      quienAplico: null, observaciones: null
    };
  }

  // grupos: los de lugaresActivos. Debe haber una mezcla en curso de la que quede algo
  function abrirLugares(grupos, insumos) {
    const { mezcla, queda } = mezclaEnCurso.leer();
    abrirPanel(htmlPanel(grupos, insumos, { mezcla, queda }), "Usar en registro · Raíz", VOLVER);
    const formulario = $("#formulario-lugar");
    const lugares = new Map(grupos.flatMap((g) => g.lugares).map((l) => [l.codigo, l]));

    // El elegido sigue a la vista aunque no coincida con lo que se busca
    $("#campo-buscar-lugar", formulario).addEventListener("input", ({ target }) => {
      $$("[data-lugar]", formulario).forEach((el) => {
        el.hidden = !$("input", el).checked && !coincideLugar(lugares.get(el.dataset.lugar), target.value);
      });
      const gruposHtml = $$(".grupo-lugares", formulario);
      gruposHtml.forEach((g) => { g.hidden = !$("[data-lugar]:not([hidden])", g); });
      $("#sin-lugares", formulario).hidden = gruposHtml.some((g) => !g.hidden);
    });

    formulario.addEventListener("submit", (e) => {
      e.preventDefault();
      const control = $("#campo-gastado", formulario);
      const gastado = control.validity.badInput || control.value === "" ? NaN : Number(control.value);
      const elegido = $('input[name="lugar"]:checked', formulario);
      const errorGastado = errorDeParte(gastado, queda, mezcla.medida);
      const errores = { ...(errorGastado ? { gastado: errorGastado } : {}), ...(elegido ? {} : { lugar: "Elige el lugar." }) };
      mostrarErrores(formulario, errores);
      if (Object.keys(errores).length) return;
      const codigo = elegido.value;
      mezclaEnCurso.elegirParte({ codigo, gastado, valores: valoresPara(codigo, mezcla, gastado), volver: VOLVER });
      navegar(rutaConMezcla(codigo));
    });
  }

  Raiz.dosificacion.lugares = { htmlMezclaEnCurso, nombreMezcla, abrirLugares };
})(window.Raiz = window.Raiz || {});

/* js/modulos/insumos/formulario-bodega.js
   Actualizar bodega en el panel: «Hay» fija lo contado y «Llegaron» suma una compra sin mover el conteo. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, formatearFechaHora } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel, confirmar } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { campoEnvoltura, leerFormulario, mostrarErrores, grupoOpciones } = Raiz.componentes;
  const { UNIDADES } = Raiz.insumos.modelo;
  const { llevaCuenta, unidadesCompatibles, textoCantidad } = Raiz.insumos.bodega;
  const { actualizarBodega } = Raiz.insumos.repositorio;

  const OPCIONES = { hay: "Hay (conteo)", llegaron: "Llegaron (compra)" };
  const AYUDAS = {
    hay: "Lo que contaste ahora. Déjalo vacío para no llevar la cuenta.",
    llegaron: "Se suma a lo que queda."
  };

  const hrefFicha = ({ codigo }) => `#/insumos/${encodeURIComponent(codigo)}`;

  // En una compra solo salen las unidades que se pueden sumar a la cuenta
  const unidadesDe = (insumo, opcion) => (opcion === "llegaron" && llevaCuenta(insumo) ? unidadesCompatibles(insumo.unidad) : UNIDADES);

  const opcionesUnidad = (insumo, opcion, elegida) => [["", "Elige la unidad…"], ...unidadesDe(insumo, opcion).map((u) => [u, u])]
    .map(([clave, texto]) => `<option value="${clave}" ${clave === elegida ? "selected" : ""}>${texto}</option>`).join("");

  function textoActual({ queda, gastoDeMas, unidad, conteo }) {
    if (queda === null) return "Todavía no llevas la cuenta de este insumo.";
    const nota = gastoDeMas ? " Se gastó más de lo contado: cuenta de nuevo." : "";
    return `Según la cuenta quedan ${textoCantidad(queda, unidad)}. Último conteo: ${formatearFechaHora(conteo)}.${nota}`;
  }

  function htmlFormulario({ insumo, bodega }) {
    const hrefCerrar = hrefFicha(insumo);
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">Actualizar bodega · ${escaparHtml(insumo.nombre)}</h2>
      </header>
      <form id="formulario-bodega" class="formulario formulario-rapido" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        <p class="ayuda">${escaparHtml(textoActual(bodega))}</p>
        ${grupoOpciones("opcion", "¿Qué quieres anotar?", OPCIONES, ["hay"])}
        <fieldset>
          ${campoEnvoltura("cantidad", "Cantidad",
            `<input id="campo-cantidad" name="cantidad" type="number" min="0" step="any" inputmode="decimal" value="${bodega.queda ?? ""}">`,
            { ayuda: `<span id="ayuda-cantidad">${AYUDAS.hay}</span>` })}
          ${campoEnvoltura("unidad", "Unidad", `<select id="campo-unidad" name="unidad">${opcionesUnidad(insumo, "hay", insumo.unidad)}</select>`)}
        </fieldset>
        <div class="formulario-acciones">
          <a class="boton" href="${hrefCerrar}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Guardar</button>
        </div>
      </form>`;
  }

  // Cada opción conserva la cantidad que se escribió en ella, para que lo contado no pase por una compra
  function montarOpciones(formulario, insumo) {
    const cantidad = $("#campo-cantidad", formulario);
    const unidad = $("#campo-unidad", formulario);
    const escrito = { hay: cantidad.value, llegaron: "" };
    let actual = "hay";
    $$('input[name="opcion"]', formulario).forEach((opcion) => opcion.addEventListener("change", () => {
      escrito[actual] = cantidad.value;
      actual = opcion.value;
      cantidad.value = escrito[actual];
      const elegida = unidadesDe(insumo, actual).includes(unidad.value) ? unidad.value : insumo.unidad;
      unidad.innerHTML = opcionesUnidad(insumo, actual, elegida);
      $("#ayuda-cantidad", formulario).textContent = AYUDAS[actual];
      mostrarErrores(formulario, {});
    }));
  }

  async function guardarFormulario(formulario, insumo) {
    const { opcion, cantidad, unidad } = leerFormulario(formulario);
    // Un texto que el navegador no entiende llega vacío: sin este aviso, «Hay» dejaría de llevar la cuenta
    if ($("#campo-cantidad", formulario).validity.badInput) {
      mostrarErrores(formulario, { cantidad: "Escribe solo números." });
      return;
    }
    const guardar = (opciones) => actualizarBodega(insumo.codigo, opcion, { cantidad, unidad }, ahoraIso(), opciones);
    let resultado = await guardar();
    if (resultado.quitaMinimo) {
      const aceptado = await confirmar({
        titulo: "Se quitará el mínimo",
        mensaje: `El aviso de cuándo reponer este insumo está en otra unidad y no se puede convertir a ${unidad}. Al guardar se quita; después puedes escribir otro.`,
        textoAceptar: "Guardar y quitarlo"
      });
      if (!aceptado) return;
      resultado = await guardar({ aceptaQuitarMinimo: true });
    }
    mostrarErrores(formulario, resultado.errores || {});
    if (!resultado.errores) navegar(hrefFicha(insumo));
  }

  // fila: { insumo, bodega }
  function abrirFormularioBodega(fila) {
    const { insumo } = fila;
    abrirPanel(htmlFormulario(fila), `Actualizar bodega · ${insumo.nombre} · Raíz`, hrefFicha(insumo));
    const formulario = $("#formulario-bodega");
    montarOpciones(formulario, insumo);
    $("#campo-cantidad", formulario).select();

    const boton = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (boton.disabled) return; // un doble toque no suma dos veces la compra
      boton.disabled = true;
      try {
        await guardarFormulario(formulario, insumo);
      } catch (error) {
        console.error("Raíz: no se pudo actualizar la bodega.", error);
        const general = $("#error-general", formulario);
        general.textContent = "No se pudo guardar. Intenta de nuevo.";
        general.hidden = false;
      } finally {
        boton.disabled = false;
      }
    });
  }

  Raiz.insumos.formularioBodega = { abrirFormularioBodega };
})(window.Raiz = window.Raiz || {});

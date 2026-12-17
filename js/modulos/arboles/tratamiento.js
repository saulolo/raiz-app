/* js/modulos/arboles/tratamiento.js
   Registrar en el panel un tratamiento ya hecho: con un insumo o como labor. La dosis de la etiqueta solo se muestra, nunca se llena. */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { mostrarErrores, camposAplicacion, montarCamposAplicacion, leerAplicacion } = Raiz.componentes;
  const { VEREDICTOS, UNIDADES } = Raiz.insumos.modelo;
  const { LABORES, advertenciasInsumo, validarAplicacion } = Raiz.arboles.modelo;
  const { guardarAplicacion } = Raiz.arboles.repositorio;
  const { hrefArbol } = Raiz.arboles.lista;

  function formularioTratamiento({ arbol }, insumos, hoy) {
    const hrefCerrar = hrefArbol(arbol.codigo);
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">Tratamiento de ${escaparHtml(arbol.codigo)} · ${escaparHtml(arbol.nombre)}</h2>
      </header>
      <form id="formulario-tratamiento" class="formulario formulario-rapido" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        ${camposAplicacion({ insumos, veredictos: VEREDICTOS, unidades: UNIDADES, labores: LABORES, hoy })}
        <div class="formulario-acciones">
          <a class="boton" href="${hrefCerrar}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Guardar</button>
        </div>
      </form>`;
  }

  async function guardarFormulario(formulario, arbol) {
    const { tipo, datos, errores: ilegibles } = leerAplicacion(formulario);
    const errores = { ...validarAplicacion(datos, { tipo, hoy: hoyIso() }), ...ilegibles };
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

    montarCamposAplicacion(formulario, { insumos, veredictos: VEREDICTOS, advertir: (insumo) => advertenciasInsumo(insumo, hoy) });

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

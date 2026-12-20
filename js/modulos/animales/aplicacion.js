/* js/modulos/animales/aplicacion.js
   Registrar o corregir en el panel una vacuna, un medicamento u otro producto aplicado a un lote, de Insumos o con nombre escrito.
   Los días de retiro y la dosis los escribe el usuario: la app no los calcula. */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso, formatearFecha } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel, confirmar } = Raiz.ui;
  const { mezclaEnCurso } = Raiz.datos;
  const { navegar } = Raiz.router;
  const { mostrarErrores, camposAplicacion, montarCamposAplicacion, leerAplicacion } = Raiz.componentes;
  const { CATEGORIAS, VEREDICTOS, UNIDADES } = Raiz.insumos.modelo;
  const { textosBodega } = Raiz.insumos.bodega;
  const { advertenciasInsumo } = Raiz.arboles.modelo;
  const { CLASES_APLICACION, nombreProducto } = Raiz.animales.modelo;
  const { validarAplicacion } = Raiz.animales.validaciones;
  const { guardarAplicacion } = Raiz.animales.repositorio;
  const { hrefLote } = Raiz.animales.lista;

  // Primero "Salud animal" (VET) y después los demás; cada grupo conserva el orden por nombre de la lista
  const gruposDeInsumos = (insumos) => [
    { etiqueta: CATEGORIAS.VET.nombre, insumos: insumos.filter((i) => i.categoria === "VET"), vacio: "Todavía no hay insumos de Salud animal" },
    { etiqueta: "Otros insumos", insumos: insumos.filter((i) => i.categoria !== "VET"), vacio: "No hay otros insumos" }
  ];

  // Los huevos también cuentan si la aplicación que se edita ya traía sus días
  const conHuevos = (lote, original) => lote.anotarHuevos || Boolean(original && original.diasRetiroHuevos !== null);

  // previa: { clase, codigoInsumo, producto } de un recordatorio de dosis, o null
  function formularioAplicacion({ lote }, insumos, previa, hoy, original, mezcla) {
    const hrefCerrar = mezcla ? mezcla.volver : hrefLote(lote.codigo);
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">${original ? `Editar aplicación del ${formatearFecha(original.fecha)}` : `Aplicar a ${escaparHtml(lote.codigo)} · ${escaparHtml(lote.nombre)}`}</h2>
      </header>
      <form id="formulario-aplicacion" class="formulario formulario-rapido" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        ${camposAplicacion({
          insumos, veredictos: VEREDICTOS, unidades: UNIDADES, hoy, gruposInsumos: gruposDeInsumos(insumos), original, mezcla: mezcla && mezcla.valores,
          animales: { clases: CLASES_APLICACION, conHuevos: conHuevos(lote, original), previa }
        })}
        <div class="formulario-acciones">
          <a class="boton" href="${hrefCerrar}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Guardar</button>
        </div>
      </form>`;
  }

  async function guardarFormulario(formulario, lote, original, mezcla) {
    const { tipo, datos: leidos, errores: ilegibles } = leerAplicacion(formulario);
    const datos = { ...leidos, clase: leidos.clase || null, diasRetiroHuevos: conHuevos(lote, original) ? leidos.diasRetiroHuevos : null };
    const errores = { ...validarAplicacion(datos, { tipo: tipo || null, hoy: hoyIso() }), ...ilegibles };
    if (!tipo) errores.tipo = "Elige una opción.";
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return;

    const ahora = ahoraIso();
    const numero = (valor) => (valor === null || valor === undefined ? null : Number(valor));
    await guardarAplicacion({
      ...(original || { id: `APL:${ahora}:${lote.codigo}`, arbolOCultivo: lote.codigo, revisionId: null, creado: ahora }),
      clase: datos.clase,
      codigoInsumo: datos.codigoInsumo,
      producto: datos.producto,
      labor: null,
      fecha: datos.fecha,
      plagaOMotivo: datos.plagaOMotivo,
      dosisUsada: datos.dosisUsada,
      cantidadGastada: numero(datos.cantidadGastada),
      unidad: datos.unidad,
      aguaLitros: null,
      quienAplico: datos.quienAplico,
      observaciones: datos.observaciones,
      diasRetiroHuevos: numero(datos.diasRetiroHuevos),
      diasRetiroCarne: numero(datos.diasRetiroCarne),
      proximaDosis: datos.proximaDosis
    });
    if (mezcla) mezclaEnCurso.registrada(lote.codigo);
    navegar(mezcla ? mezcla.volver : hrefLote(lote.codigo));
  }

  // fila: un lote activo. insumos: en el orden en que se muestran. pendiente: la aplicación de un recordatorio de dosis, o null:
  // con ella vienen puestos la clase y el producto, y la dosis y los retiros quedan vacíos.
  // original: la aplicación que se corrige, o null. mezcla: la parte de este lote de la mezcla en curso, o null; con ella,
  // los campos salen llenos (menos la clase) y al terminar vuelve a la calculadora
  function abrirAplicacion(fila, insumos, pendiente = null, original = null, mezcla = null) {
    const { lote } = fila;
    const hoy = hoyIso();
    const previa = pendiente && { clase: pendiente.clase, codigoInsumo: pendiente.codigoInsumo, producto: pendiente.producto };
    abrirPanel(formularioAplicacion(fila, insumos, previa, hoy, original, mezcla), `${original ? "Editar aplicación de" : "Aplicar a"} ${lote.nombre} · Raíz`, mezcla ? mezcla.volver : hrefLote(lote.codigo));
    const formulario = $("#formulario-aplicacion");
    montarCamposAplicacion(formulario, {
      insumos, veredictos: VEREDICTOS, advertir: (insumo) => advertenciasInsumo(insumo, hoy), conCarencia: true,
      textosBodega, original
    });

    const guardar = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (guardar.disabled) return; // un doble toque no guarda dos veces
      guardar.disabled = true;
      try {
        await guardarFormulario(formulario, lote, original, mezcla);
      } catch (error) {
        console.error("Raíz: no se pudo guardar la aplicación.", error);
        const general = $("#error-general", formulario);
        general.textContent = "No se pudo guardar. Intenta de nuevo.";
        general.hidden = false;
      } finally {
        guardar.disabled = false;
      }
    });
  }

  /* ---------- "Ya no toca" ---------- */

  // Vacía la próxima dosis de una aplicación, con confirmación. insumos: Map código → insumo
  async function quitarProximaDosis(codigo, aplicacion, insumos) {
    const aceptado = await confirmar({
      titulo: "¿Ya no toca esta dosis?",
      mensaje: `Se quita la próxima dosis de ${nombreProducto(aplicacion, insumos)} del ${formatearFecha(aplicacion.proximaDosis)} y deja de recordarse. La aplicación queda en el historial.`,
      textoAceptar: "Ya no toca"
    });
    if (!aceptado) return;
    try {
      await guardarAplicacion({ ...aplicacion, proximaDosis: null });
    } catch (error) {
      console.error("Raíz: no se pudo quitar la próxima dosis.", error);
      await confirmar({ titulo: "No se pudo guardar", mensaje: "Intenta de nuevo.", textoAceptar: "Entendido", soloAceptar: true });
      return;
    }
    navegar(hrefLote(codigo));
  }

  Raiz.animales.aplicacion = { abrirAplicacion, quitarProximaDosis };
})(window.Raiz = window.Raiz || {});

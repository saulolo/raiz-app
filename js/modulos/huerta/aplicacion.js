/* js/modulos/huerta/aplicacion.js
   Registrar o corregir en el panel una aplicación ya hecha (insumo o labor) a un cultivo o a toda una cama.
   Los días de espera antes de cosechar los escribe el usuario: la app nunca los saca de la etiqueta. */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso, formatearFecha } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { mezclaEnCurso } = Raiz.datos;
  const { navegar } = Raiz.router;
  const { campoEnvoltura, mostrarErrores, grupoOpciones, camposAplicacion, montarCamposAplicacion, leerAplicacion } = Raiz.componentes;
  const { VEREDICTOS, UNIDADES } = Raiz.insumos.modelo;
  const { textosBodega } = Raiz.insumos.bodega;
  const { advertenciasInsumo } = Raiz.arboles.modelo;
  const { LABORES_HUERTA, nombreCultivo } = Raiz.huerta.modelo;
  const { validarAplicacion } = Raiz.huerta.validaciones;
  const { guardarAplicacion } = Raiz.huerta.repositorio;
  const { hrefHuerta } = Raiz.huerta.lista;

  const campoDonde = () => grupoOpciones("donde", "¿Dónde?", { cultivo: "Solo en este cultivo", cama: "En toda la cama" }, ["cultivo"]);

  const campoEspera = (dias) => campoEnvoltura("diasCarencia", "Días de espera antes de cosechar",
    `<input id="campo-diasCarencia" name="diasCarencia" type="number" min="0" step="1" inputmode="numeric" value="${dias ?? ""}">`,
    { ayuda: "Escribe los de la etiqueta para este cultivo. La app no los calcula." });

  // Solo se elige dónde si el cultivo está en una cama: en semillero es el cultivo, y desde la ficha de la cama, toda la cama.
  // Al editar no se cambia dónde
  function formularioAplicacion({ cultivo, cama, titulo, hrefCerrar, original, mezcla }, insumos, hoy) {
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">${escaparHtml(titulo)}</h2>
      </header>
      <form id="formulario-aplicacion" class="formulario formulario-rapido" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        ${cultivo && cama && !original ? campoDonde() : ""}
        ${camposAplicacion({ insumos, veredictos: VEREDICTOS, unidades: UNIDADES, labores: LABORES_HUERTA, hoy, conInsumo: campoEspera(original && original.diasCarencia), original, mezcla: mezcla && mezcla.valores })}
        <div class="formulario-acciones">
          <a class="boton" href="${hrefCerrar}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Guardar</button>
        </div>
      </form>`;
  }

  async function guardarFormulario(formulario, { cultivo, cama, hrefCerrar, original, mezcla }) {
    const { tipo, datos: { donde, ...leidos }, errores: ilegibles } = leerAplicacion(formulario);
    const datos = { ...leidos, diasCarencia: tipo === "insumo" ? leidos.diasCarencia : null };
    if (tipo === "labor") delete ilegibles.diasCarencia; // quedó oculto y no se guarda
    const errores = { ...validarAplicacion(datos, { tipo, hoy: hoyIso() }), ...ilegibles };
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return;

    const ahora = ahoraIso();
    const numero = (valor) => (valor === null ? null : Number(valor));
    const codigo = !cultivo || donde === "cama" ? cama.codigo : cultivo.codigo;
    await guardarAplicacion({
      ...(original || { id: `APL:${ahora}:${codigo}`, arbolOCultivo: codigo, revisionId: null, creado: ahora }),
      ...datos,
      cantidadGastada: numero(datos.cantidadGastada),
      aguaLitros: numero(datos.aguaLitros),
      diasCarencia: numero(datos.diasCarencia)
    });
    if (mezcla) mezclaEnCurso.registrada(codigo);
    navegar(hrefCerrar);
  }

  // cultivo: null para aplicar a toda la cama. cama: null si el cultivo está en semillero. insumos: en el orden en que se muestran.
  // original: la aplicación que se corrige, o null. mezcla: la parte de este lugar de la mezcla en curso, o null; con ella,
  // los campos salen llenos y al terminar vuelve a la calculadora
  function abrirAplicacion({ cultivo = null, cama = null }, insumos, original = null, mezcla = null) {
    const hoy = hoyIso();
    const destino = {
      cultivo,
      cama,
      original,
      mezcla,
      titulo: original ? `Editar aplicación del ${formatearFecha(original.fecha)}`
        : cultivo ? `Aplicar a ${cultivo.codigo} · ${nombreCultivo(cultivo)}` : `Aplicar a toda la cama ${cama.codigo} · ${cama.nombre}`,
      hrefCerrar: mezcla ? mezcla.volver : hrefHuerta((cultivo || cama).codigo)
    };
    abrirPanel(formularioAplicacion(destino, insumos, hoy), `${destino.titulo} · Raíz`, destino.hrefCerrar);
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
        await guardarFormulario(formulario, destino);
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

  Raiz.huerta.aplicacion = { abrirAplicacion };
})(window.Raiz = window.Raiz || {});

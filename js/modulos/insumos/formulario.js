/* js/modulos/insumos/formulario.js
   Formulario de insumo en el panel: crear y editar, con validación por campo y foto. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { ahoraIso } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { campoTexto, campoEnvoltura, mostrarErrores, htmlZonaFoto, montarZonaFoto } = Raiz.componentes;
  const { VEREDICTOS, UNIDADES, siguienteCodigo, validarInsumo } = Raiz.insumos.modelo;
  const { urlFoto: urlFotoDe, existeCodigo, guardarConFoto } = Raiz.insumos.repositorio;

  function formularioInsumo(insumo, codigoPropuesto, urlFoto) {
    const nuevo = !insumo;
    const v = insumo || {};
    const hrefCerrar = nuevo ? "#/insumos" : `#/insumos/${encodeURIComponent(v.codigo)}`;
    const opcionesVeredicto = Object.entries(VEREDICTOS).map(([clave, etiqueta]) =>
      `<option value="${clave}" ${v.veredicto === clave ? "selected" : ""}>${etiqueta}</option>`).join("");
    const opcionesUnidad = [`<option value="">Sin unidad</option>`, ...UNIDADES.map((u) =>
      `<option value="${u}" ${v.unidad === u ? "selected" : ""}>${u}</option>`)].join("");

    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">${nuevo ? "Nuevo insumo" : `Editar ${escaparHtml(v.codigo)}`}</h2>
      </header>
      <form id="formulario-insumo" class="formulario" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>

        <fieldset>
          <legend>Foto</legend>
          ${htmlZonaFoto(urlFoto)}
        </fieldset>

        <fieldset>
          <legend>Identificación</legend>
          ${campoTexto("codigo", "Código *", nuevo ? codigoPropuesto : v.codigo, {
            ayuda: nuevo ? "Formato INS-NN. Después de crearlo no se puede cambiar." : "El código no se puede cambiar.",
            atributos: nuevo ? `required autocomplete="off"` : "readonly"
          })}
          ${campoTexto("nombre", "Nombre *", v.nombre, { atributos: `required autocomplete="off"` })}
          ${campoTexto("presentacion", "Presentación", v.presentacion, { ayuda: "Tamaño y marca" })}
          ${campoTexto("tipo", "Tipo", v.tipo)}
          ${campoEnvoltura("veredicto", "Veredicto *", `<select id="campo-veredicto" name="veredicto">${opcionesVeredicto}</select>`)}
          ${campoTexto("composicion", "Composición", v.composicion)}
          ${campoTexto("registro", "Registro", v.registro, { ayuda: "Tal como aparece en la etiqueta" })}
          ${campoTexto("registroIca", "Registro ICA", v.registroIca, { ayuda: "Solo el número" })}
          ${campoTexto("vencimiento", "Vencimiento", v.vencimiento, { ayuda: "AAAA-MM-DD, o AAAA-MM si la etiqueta solo da mes y año" , atributos: `placeholder="2028-08-13" inputmode="numeric"` })}
          ${campoTexto("vencimientoTexto", "Texto de la etiqueta", v.vencimientoTexto, { ayuda: "Lo que dice la etiqueta, p. ej. 13/08/2028" })}
        </fieldset>

        <fieldset>
          <legend>Uso</legend>
          ${campoTexto("paraQueSirve", "Para qué sirve", v.paraQueSirve, { largo: true })}
          ${campoTexto("controlaPreviene", "Controla o previene (plagas)", v.controlaPreviene, { largo: true })}
          ${campoTexto("dondeSeUsa", "Dónde se usa (cultivos)", v.dondeSeUsa, { largo: true })}
        </fieldset>

        <fieldset>
          <legend>Aplicación y seguridad</legend>
          ${campoTexto("dosis", "Dosis", v.dosis, { largo: true, ayuda: "Siempre la de la etiqueta. Si no la trae, escribe “Pendiente”." })}
          ${campoTexto("comoAplicar", "Cómo aplicar", v.comoAplicar, { largo: true })}
          ${campoTexto("carenciaReentrada", "Carencia y reentrada", v.carenciaReentrada, { largo: true })}
          ${campoTexto("precauciones", "Precauciones", v.precauciones, { largo: true })}
        </fieldset>

        <fieldset>
          <legend>Bodega y compra</legend>
          ${campoEnvoltura("cantidadEnBodega", "Cantidad en bodega",
            `<input id="campo-cantidadEnBodega" name="cantidadEnBodega" type="number" min="0" step="any" inputmode="decimal" value="${v.cantidadEnBodega ?? ""}">`)}
          ${campoEnvoltura("unidad", "Unidad", `<select id="campo-unidad" name="unidad">${opcionesUnidad}</select>`)}
          ${campoEnvoltura("fechaCompra", "Fecha de compra",
            `<input id="campo-fechaCompra" name="fechaCompra" type="date" value="${escaparHtml(v.fechaCompra ?? "")}">`)}
          ${campoEnvoltura("precioCop", "Precio (COP)",
            `<input id="campo-precioCop" name="precioCop" type="number" min="0" step="1" inputmode="numeric" value="${v.precioCop ?? ""}">`)}
          ${campoTexto("lugarCompra", "Lugar de compra", v.lugarCompra, { ancho: true })}
          ${campoTexto("notas", "Notas", v.notas, { largo: true })}
        </fieldset>

        <div class="formulario-acciones">
          <a class="boton" href="${hrefCerrar}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Guardar</button>
        </div>
      </form>`;
  }

  // Valores del formulario con los vacíos convertidos en null
  function leerFormulario(formulario) {
    const datos = {};
    for (const [clave, valor] of new FormData(formulario).entries()) {
      const limpio = String(valor).trim();
      datos[clave] = limpio === "" ? null : limpio;
    }
    return datos;
  }

  async function guardarFormularioInsumo(formulario, original, cambioFoto = null) {
    const nuevo = !original;
    const datos = leerFormulario(formulario);
    if (datos.codigo) datos.codigo = datos.codigo.toUpperCase();
    if (!nuevo) datos.codigo = original.codigo;

    const codigoExiste = nuevo && datos.codigo ? await existeCodigo(datos.codigo) : false;
    const errores = validarInsumo(datos, { nuevo, codigoExiste });
    // Texto que el navegador no entiende como número (p. ej. "45.000") llega vacío: se avisa en vez de perderlo
    $$('input[type="number"], input[type="date"]', formulario).forEach((control) => {
      if (control.validity.badInput) {
        errores[control.name] = control.type === "date" ? "Fecha no válida." : "Escribe solo números, sin puntos ni letras.";
      }
    });
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return;

    const ahora = ahoraIso();
    const insumo = {
      ...(original || { foto: null, fotoId: null, creado: ahora }),
      ...datos,
      cantidadEnBodega: datos.cantidadEnBodega === null ? null : Number(datos.cantidadEnBodega),
      precioCop: datos.precioCop === null ? null : Number(datos.precioCop),
      actualizado: ahora
    };
    try {
      await guardarConFoto(insumo, cambioFoto, ahora);
    } catch (error) {
      console.error("Raíz: no se pudo guardar el insumo.", error);
      const general = $("#error-general", formulario);
      general.textContent = "No se pudo guardar. Intenta de nuevo.";
      general.hidden = false;
      return;
    }
    navegar(`#/insumos/${encodeURIComponent(insumo.codigo)}`);
  }

  // insumo: null para crear. insumos: todos, para proponer el código siguiente
  async function abrirFormulario(insumo, insumos) {
    const nuevo = !insumo;
    const hrefCerrar = nuevo ? "#/insumos" : `#/insumos/${encodeURIComponent(insumo.codigo)}`;
    const urlFoto = nuevo ? null : await urlFotoDe(insumo);
    abrirPanel(formularioInsumo(insumo, siguienteCodigo(insumos), urlFoto),
      `${nuevo ? "Nuevo insumo" : `Editar ${insumo.nombre}`} · Raíz`, hrefCerrar);
    const formulario = $("#formulario-insumo");
    $(nuevo ? "#campo-codigo" : "#campo-nombre").focus();
    const foto = montarZonaFoto(formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      await guardarFormularioInsumo(formulario, insumo, foto.cambio());
    });
  }

  Raiz.insumos.formulario = { abrirFormulario };
})(window.Raiz = window.Raiz || {});

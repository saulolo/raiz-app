/* js/modulos/insumos/formulario.js
   Formulario de insumo en el panel: crear y editar, con categoría, subtipo según la categoría, código automático,
   validación por campo y foto. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { ahoraIso } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { campoTexto, campoEnvoltura, leerFormulario, mostrarErrores, htmlZonaFoto, montarZonaFoto } = Raiz.componentes;
  const { CATEGORIAS, SUBTIPOS, TIPOS_INSUMO, VEREDICTOS, UNIDADES, CATEGORIAS_TOXICOLOGICAS, validarInsumo } = Raiz.insumos.modelo;
  const { fechaConteo, textoCantidad, minimoEn } = Raiz.insumos.bodega;
  const { urlFoto: urlFotoDe, existeCodigo, codigoSiguiente, leerInsumo, guardarConFoto } = Raiz.insumos.repositorio;

  const { htmlCamposDosis, montarCamposDosis, leerCamposDosis } = Raiz.insumos.camposDosis;

  const SIN_CODIGO = "Se asigna al guardar";

  // [clave, etiqueta] → <option>…, con una primera opción vacía si se da su texto
  const opciones = (pares, seleccionado, vacia = null) => [
    ...(vacia === null ? [] : [`<option value="">${vacia}</option>`]),
    ...pares.map(([clave, etiqueta]) => `<option value="${clave}" ${seleccionado === clave ? "selected" : ""}>${escaparHtml(etiqueta)}</option>`)
  ].join("");

  const opcionesSubtipo = (categoria, seleccionado) =>
    opciones(Object.entries(SUBTIPOS[categoria] || {}), seleccionado, categoria ? "Elige un subtipo" : "Primero elige la categoría");

  const campoMinimo = (minimo, unidad) => campoEnvoltura("minimoBodega", "Avisar cuando queden",
    `<input id="campo-minimoBodega" name="minimoBodega" type="number" min="0" step="any" inputmode="decimal" value="${minimo ?? ""}">`,
    { ayuda: `${unidad ? `En ${unidad}` : "En la misma unidad de la cantidad"}, o menos. Vacío: sin aviso.` });

  // La cantidad se escribe al crear. Después es de solo lectura: cambia con las salidas y con Actualizar bodega
  function camposBodega(insumo, bodega) {
    if (!insumo) {
      return `
        ${campoEnvoltura("cantidadEnBodega", "Cantidad en bodega",
          `<input id="campo-cantidadEnBodega" name="cantidadEnBodega" type="number" min="0" step="any" inputmode="decimal">`,
          { ayuda: "Lo que hay hoy. Lo que apliques se irá descontando." })}
        ${campoEnvoltura("unidad", "Unidad", `<select id="campo-unidad" name="unidad">${opciones(UNIDADES.map((u) => [u, u]), null, "Sin unidad")}</select>`)}
        ${campoMinimo(null, null)}`;
    }
    const queda = bodega.queda === null ? "Sin cuenta" : textoCantidad(bodega.queda, bodega.unidad);
    return `
      ${campoEnvoltura("cantidadEnBodega", "Queda en bodega",
        `<input id="campo-cantidadEnBodega" type="text" value="${escaparHtml(queda)}" readonly tabindex="-1">`,
        { ayuda: `Se cambia en <a href="#/insumos/${encodeURIComponent(insumo.codigo)}/bodega">Actualizar bodega</a>.` })}
      ${campoMinimo(insumo.minimoBodega, insumo.unidad)}`;
  }

  function formularioInsumo(insumo, bodega, urlFoto) {
    const nuevo = !insumo;
    const v = insumo || {};
    const hrefCerrar = nuevo ? "#/insumos" : `#/insumos/${encodeURIComponent(v.codigo)}`;
    const opcionesCategoria = opciones(Object.entries(CATEGORIAS).map(([clave, { nombre }]) => [clave, nombre]), v.categoria,
      nuevo ? "Elige una categoría" : null);
    const opcionesVeredicto = opciones(Object.entries(VEREDICTOS), v.veredicto);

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
          ${campoEnvoltura("categoria", "Categoría *",
            `<select id="campo-categoria" name="categoria" ${nuevo ? "required" : "disabled"}>${opcionesCategoria}</select>`,
            { ayuda: nuevo ? "Después de crearlo no se puede cambiar." : "La categoría no se puede cambiar." })}
          ${campoEnvoltura("subtipo", "Subtipo *", `<select id="campo-subtipo" name="subtipo" required>${opcionesSubtipo(v.categoria, v.subtipo)}</select>`)}
          ${campoEnvoltura("codigo", "Código",
            `<input id="campo-codigo" type="text" value="${escaparHtml(nuevo ? SIN_CODIGO : v.codigo)}" readonly tabindex="-1">`,
            { ayuda: nuevo ? "Lo asigna la app según la categoría y no se puede cambiar." : "El código no se puede cambiar." })}
          ${campoTexto("nombre", "Nombre *", v.nombre, { atributos: `required autocomplete="off"` })}
          ${campoTexto("presentacion", "Presentación", v.presentacion, { ayuda: "Tamaño y marca" })}
          ${campoEnvoltura("tipo", "Tipo",
            `<select id="campo-tipo" name="tipo">${opciones(Object.entries(TIPOS_INSUMO), v.tipo, "Sin tipo")}</select>`)}
          ${campoEnvoltura("veredicto", "Veredicto *", `<select id="campo-veredicto" name="veredicto">${opcionesVeredicto}</select>`)}
          ${campoTexto("registro", "Registro", v.registro, { ayuda: "Tal como aparece en la etiqueta" })}
          ${campoEnvoltura("categoriaToxicologica", "Categoría toxicológica",
            `<select id="campo-categoriaToxicologica" name="categoriaToxicologica">${opciones(CATEGORIAS_TOXICOLOGICAS.map((c) => [c, c]), v.categoriaToxicologica, "La etiqueta no la dice")}</select>`)}
          ${campoTexto("composicion", "Composición", v.composicion, { ancho: true })}
          ${campoTexto("elaboracionLote", "Fecha de elaboración / lote", v.elaboracionLote, { ayuda: "Tal como aparece en la etiqueta" })}
          ${campoEnvoltura("vencimiento", "Vencimiento",
            `<input id="campo-vencimiento" name="vencimiento" type="date" value="${escaparHtml(v.vencimiento ?? "")}">`,
            { ayuda: "Si la etiqueta solo trae mes y año, elige el último día del mes." })}
        </fieldset>

        <fieldset>
          <legend>Uso</legend>
          ${campoTexto("paraQueSirve", "Para qué sirve", v.paraQueSirve, { largo: true })}
          ${campoTexto("controlaPreviene", "Controla o previene (plagas)", v.controlaPreviene, { largo: true })}
          ${campoTexto("dondeSeUsa", "Dónde se usa (cultivos)", v.dondeSeUsa, {
            largo: true, ayuda: "Usa los códigos de los árboles y cultivos (ARB-01, CUL-03) para que queden enlazados."
          })}
        </fieldset>

        <fieldset>
          <legend>Aplicación y seguridad</legend>
          ${campoTexto("dosis", "Dosis", v.dosis, { largo: true, ayuda: "Siempre la de la etiqueta. Si no la trae, escribe “Pendiente”." })}
          ${htmlCamposDosis(v.dosisEtiqueta || [])}
          ${campoTexto("comoAplicar", "Cómo aplicar", v.comoAplicar, { largo: true })}
          ${campoTexto("carenciaReentrada", "Carencia y reentrada", v.carenciaReentrada, { largo: true })}
          ${campoTexto("precauciones", "Precauciones", v.precauciones, { largo: true })}
        </fieldset>

        <fieldset>
          <legend>Bodega y compra</legend>
          ${camposBodega(insumo, bodega)}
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

  // Lo de la bodega que no se edita aquí. La fecha del conteo se guarda siempre, porque al editar cambia "actualizado"
  const cuentaDe = (insumo) => ({
    cantidadEnBodega: insumo.cantidadEnBodega ?? null, unidad: insumo.unidad ?? null, conteoBodega: fechaConteo(insumo)
  });

  async function guardarFormularioInsumo(formulario, original, cambioFoto = null) {
    const nuevo = !original;
    const datos = leerFormulario(formulario);
    // La categoría y el código no cambian al editar; al crear, el código se calcula de nuevo al guardar
    // La cuenta de la bodega se toma de la base: otra pestaña pudo contarla con este formulario abierto
    if (!nuevo) Object.assign(datos, { categoria: original.categoria, codigo: original.codigo }, cuentaDe(await leerInsumo(original.codigo) || original));
    else datos.codigo = CATEGORIAS[datos.categoria] ? await codigoSiguiente(datos.categoria) : null;

    const codigoExiste = nuevo && datos.codigo ? await existeCodigo(datos.codigo) : false;
    const { dosis, errores: erroresDosis } = leerCamposDosis(formulario);
    const errores = { ...validarInsumo(datos, { nuevo, codigoExiste }), ...erroresDosis };
    // Texto que el navegador no entiende como número (p. ej. "45.000") llega vacío: se avisa en vez de perderlo
    $$('input[type="number"], input[type="date"]', formulario).forEach((control) => {
      if (control.name && control.validity.badInput) {
        errores[control.name] = control.type === "date" ? "Fecha no válida." : "Escribe solo números, sin puntos ni letras.";
      }
    });
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return;

    const ahora = ahoraIso();
    const insumo = {
      ...(original || { foto: null, fotoId: null, conteoBodega: datos.cantidadEnBodega === null ? null : ahora, creado: ahora }),
      ...datos,
      dosisEtiqueta: dosis,
      cantidadEnBodega: datos.cantidadEnBodega === null ? null : Number(datos.cantidadEnBodega),
      // El mínimo se escribió en la unidad que tenía el insumo al abrir el formulario
      minimoBodega: datos.minimoBodega === null ? null
        : minimoEn({ minimoBodega: Number(datos.minimoBodega), unidad: original && original.unidad }, datos.unidad),
      precioCop: datos.precioCop === null ? null : Number(datos.precioCop),
      actualizado: ahora
    };
    delete insumo.estado; // SPEC 06 quitó el estado: un insumo que lo traiga de antes lo pierde al guardarlo
    try {
      await guardarConFoto(insumo, cambioFoto, ahora, { nuevo });
    } catch (error) {
      console.error("Raíz: no se pudo guardar el insumo.", error);
      const general = $("#error-general", formulario);
      general.textContent = "No se pudo guardar. Intenta de nuevo.";
      general.hidden = false;
      return;
    }
    navegar(`#/insumos/${encodeURIComponent(insumo.codigo)}`);
  }

  // Al cambiar la categoría: subtipos de esa categoría (sin elegir) y el código que se propone
  function montarCategoria(formulario) {
    const categoria = $("#campo-categoria", formulario);
    categoria.addEventListener("change", async () => {
      $("#campo-subtipo", formulario).innerHTML = opcionesSubtipo(categoria.value, null);
      const elegida = categoria.value;
      const codigo = elegida ? await codigoSiguiente(elegida) : SIN_CODIGO;
      if (categoria.value === elegida) $("#campo-codigo", formulario).value = codigo; // otro cambio pudo llegar antes
    });
  }

  // insumo: null para crear. bodega: lo que calculó resumirBodega, o null
  async function abrirFormulario(insumo, bodega = null) {
    const nuevo = !insumo;
    const hrefCerrar = nuevo ? "#/insumos" : `#/insumos/${encodeURIComponent(insumo.codigo)}`;
    const urlFoto = nuevo ? null : await urlFotoDe(insumo);
    abrirPanel(formularioInsumo(insumo, bodega, urlFoto), `${nuevo ? "Nuevo insumo" : `Editar ${insumo.nombre}`} · Raíz`, hrefCerrar);
    const formulario = $("#formulario-insumo");
    $(nuevo ? "#campo-categoria" : "#campo-nombre").focus();
    if (nuevo) montarCategoria(formulario);
    montarCamposDosis(formulario);
    const foto = montarZonaFoto(formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      await guardarFormularioInsumo(formulario, insumo, foto.cambio());
    });
  }

  Raiz.insumos.formulario = { abrirFormulario };
})(window.Raiz = window.Raiz || {});

/* js/modulos/arboles/formulario.js
   Formulario de árbol en el panel: crear (con su primera revisión) y editar, con validación por campo y foto. */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso, formatearFecha } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { navegar } = Raiz.router;
  const {
    campoTexto, campoEnvoltura, leerFormulario, mostrarErrores, htmlZonaFoto, montarZonaFoto,
    montarPlagas, leerPlagas
  } = Raiz.componentes;
  const { ESPECIES, siguienteCodigo, validarArbol, validarRevision } = Raiz.arboles.modelo;
  const { proximaRevisionSugerida } = Raiz.arboles.rutina;
  const { urlFoto: urlFotoDe, existeCodigo, guardarArbol } = Raiz.arboles.repositorio;
  const { hrefArbol } = Raiz.arboles.lista;
  const { campoEstado, campoPrioridad, campoPlagas } = Raiz.arboles.campos;

  const OPCIONES_FOTO = { alt: "Foto del árbol", iconoVacia: "arbol" };
  const hrefCerrarDe = (arbol) => (arbol ? hrefArbol(arbol.codigo) : "#/arboles");

  // Al crear se pide el estado; después solo cambia con una revisión
  function grupoEstado(arbol) {
    if (!arbol) {
      return `
        <fieldset>
          <legend>Cómo está hoy</legend>
          ${campoEstado(null)}
          ${campoPrioridad("normal")}
          ${campoPlagas("Plagas activas", { plagas: [], otraPlaga: null })}
        </fieldset>`;
    }
    if (arbol.baja) return "";
    return `<p class="ayuda nota-estado">El estado, la prioridad y las plagas se cambian con una revisión: <a href="${hrefArbol(arbol.codigo)}/revisar">Revisar este árbol</a>.</p>`;
  }

  // Antes se podía guardar solo el mes ("2024-05"), que el calendario no sabe mostrar
  const soloMes = (fecha) => /^\d{4}-\d{2}$/.test(fecha || "");

  const campoFechaSiembra = (fecha) => campoEnvoltura("fechaSiembra", "Fecha de siembra",
    `<input id="campo-fechaSiembra" name="fechaSiembra" type="date" max="${hoyIso()}" value="${soloMes(fecha) ? "" : escaparHtml(fecha ?? "")}">`,
    { ayuda: soloMes(fecha) ? `Guardada como ${formatearFecha(fecha)}. Se conserva si no eliges un día.` : "Si no sabes el día, elige uno aproximado." });

  function formularioArbol(arbol, codigoPropuesto, urlFoto) {
    const nuevo = !arbol;
    const v = arbol || {};
    const hrefCerrar = hrefCerrarDe(arbol);
    const opcionesEspecie = [["", "Elige una especie…"], ...Object.entries(ESPECIES)].map(([clave, etiqueta]) =>
      `<option value="${clave}" ${(v.especie || "") === clave ? "selected" : ""}>${etiqueta}</option>`).join("");

    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">${nuevo ? "Nuevo árbol" : `Editar ${escaparHtml(v.codigo)}`}</h2>
      </header>
      <form id="formulario-arbol" class="formulario" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>

        <fieldset>
          <legend>Foto</legend>
          ${htmlZonaFoto(urlFoto, OPCIONES_FOTO)}
        </fieldset>

        <fieldset>
          <legend>Identificación</legend>
          ${campoTexto("codigo", "Código *", nuevo ? codigoPropuesto : v.codigo, {
            ayuda: nuevo ? "El de la placa, con formato ARB-NN. Después de crearlo no se puede cambiar." : "El código no se puede cambiar.",
            atributos: nuevo ? `required autocomplete="off"` : "readonly"
          })}
          ${campoTexto("nombre", "Nombre *", v.nombre, { atributos: `required autocomplete="off"` })}
          ${campoEnvoltura("especie", "Especie *", `<select id="campo-especie" name="especie">${opcionesEspecie}</select>`)}
          ${campoTexto("nombreCientifico", "Nombre científico", v.nombreCientifico, { ayuda: "Por ejemplo: Persea americana" })}
          ${campoTexto("variedad", "Variedad", v.variedad, { ancho: true })}
          ${campoTexto("ubicacion", "Ubicación", v.ubicacion, { ancho: true })}
          ${campoFechaSiembra(v.fechaSiembra)}
          ${campoEnvoltura("alturaCm", "Altura (cm)",
            `<input id="campo-alturaCm" name="alturaCm" type="number" min="1" step="1" inputmode="numeric" value="${v.alturaCm ?? ""}">`)}
        </fieldset>

        ${grupoEstado(arbol)}

        <fieldset>
          <legend>Diagnóstico y manejo</legend>
          ${campoTexto("diagnostico", "Diagnóstico", v.diagnostico, { largo: true })}
          ${campoTexto("tratamiento", "Manejo recomendado", v.tratamiento, { largo: true, ayuda: "Lo que conviene hacer. Lo ya hecho se anota con «Registrar»." })}
          ${campoTexto("notas", "Notas", v.notas, { largo: true })}
        </fieldset>

        <div class="formulario-acciones">
          <a class="boton" href="${hrefCerrar}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Guardar</button>
        </div>
      </form>`;
  }

  // Primera revisión de un árbol nuevo, con lo marcado en "Cómo está hoy"
  function leerPrimeraRevision(formulario, leidos, hoy) {
    const prioridad = leidos.prioridad || null;
    return {
      fecha: hoy,
      estado: leidos.estado || null,
      prioridad,
      ...leerPlagas(formulario, leidos),
      banda: null,
      nota: null,
      proximaRevision: prioridad && proximaRevisionSugerida(hoy),
      proximaElegida: false
    };
  }

  async function guardarFormulario(formulario, original, foto) {
    const nuevo = !original;
    const hoy = hoyIso();
    const leidos = leerFormulario(formulario);
    const codigo = nuevo ? leidos.codigo && leidos.codigo.toUpperCase() : original.codigo;
    const datos = {
      codigo,
      nombre: leidos.nombre,
      especie: leidos.especie,
      nombreCientifico: leidos.nombreCientifico,
      variedad: leidos.variedad,
      ubicacion: leidos.ubicacion,
      fechaSiembra: leidos.fechaSiembra || (original && soloMes(original.fechaSiembra) ? original.fechaSiembra : null),
      alturaCm: leidos.alturaCm,
      diagnostico: leidos.diagnostico,
      tratamiento: leidos.tratamiento,
      notas: leidos.notas
    };
    const primera = nuevo ? leerPrimeraRevision(formulario, leidos, hoy) : null;
    const codigoExiste = nuevo && codigo ? await existeCodigo(codigo) : false;
    const errores = {
      ...validarArbol(datos, { nuevo, codigoExiste, hoy }),
      ...(primera ? validarRevision(primera, { hoy }) : {})
    };
    if ($("#campo-alturaCm", formulario).validity.badInput) errores.alturaCm = "Escribe solo números, sin puntos ni letras.";
    if ($("#campo-fechaSiembra", formulario).validity.badInput) errores.fechaSiembra = "Fecha incompleta o que no existe.";
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return;

    await foto.lista();
    const ahora = ahoraIso();
    const arbol = {
      ...(original || { foto: null, fotoId: null, baja: null, creado: ahora }),
      ...datos,
      alturaCm: datos.alturaCm === null ? null : Number(datos.alturaCm),
      actualizado: ahora
    };
    const revision = primera && { id: `${codigo}:${ahora}`, codigoArbol: codigo, ...primera, fotoId: null, origen: "alta", creado: ahora };
    await guardarArbol(arbol, { cambioFoto: foto.cambio(), revision, ahora });
    navegar(hrefArbol(codigo));
  }

  // arbol: null para crear. arboles: todos, también los dados de baja, para proponer el código siguiente
  async function abrirFormulario(arbol, arboles) {
    const urlFoto = arbol ? await urlFotoDe(arbol) : null;
    abrirPanel(formularioArbol(arbol, siguienteCodigo(arboles), urlFoto),
      `${arbol ? `Editar ${arbol.nombre}` : "Nuevo árbol"} · Raíz`, hrefCerrarDe(arbol));
    const formulario = $("#formulario-arbol");
    $("#campo-nombre", formulario).focus();
    const foto = montarZonaFoto(formulario, OPCIONES_FOTO);
    if (!arbol) montarPlagas(formulario);

    const guardar = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (guardar.disabled) return; // un doble toque no guarda dos veces
      guardar.disabled = true;
      try {
        await guardarFormulario(formulario, arbol, foto);
      } catch (error) {
        console.error("Raíz: no se pudo guardar el árbol.", error);
        const general = $("#error-general", formulario);
        general.textContent = "No se pudo guardar. Intenta de nuevo.";
        general.hidden = false;
      } finally {
        guardar.disabled = false;
      }
    });
  }

  Raiz.arboles.formulario = { abrirFormulario };
})(window.Raiz = window.Raiz || {});

/* js/modulos/huerta/formulario-cama.js
   Formulario de cama en el panel: crear y editar. El código se asigna solo. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { ahoraIso } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { campoTexto, campoEnvoltura, leerFormulario, mostrarErrores } = Raiz.componentes;
  const { validarCama } = Raiz.huerta.validaciones;
  const { proponerCodigoCama, guardarCama } = Raiz.huerta.repositorio;
  const { hrefHuerta } = Raiz.huerta.lista;

  const hrefCerrarDe = (cama) => (cama ? hrefHuerta(cama.codigo) : "#/huerta");

  const campoMetros = (nombre, etiqueta, valor) => campoEnvoltura(nombre, etiqueta,
    `<input id="campo-${nombre}" name="${nombre}" type="number" min="0" step="any" inputmode="decimal" value="${valor ?? ""}">`);

  function formularioCama(cama, codigo) {
    const v = cama || {};
    const hrefCerrar = hrefCerrarDe(cama);
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">${cama ? `Editar ${escaparHtml(codigo)}` : "Nueva cama"}</h2>
      </header>
      <form id="formulario-cama" class="formulario" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        <fieldset>
          ${campoTexto("nombre", "Nombre *", v.nombre, { ancho: true, atributos: `required autocomplete="off" placeholder="Por ejemplo: Cama de arriba"` })}
          ${campoTexto("codigo", "Código", codigo, { ancho: true, atributos: "readonly", ayuda: "Se asigna solo y no se puede cambiar." })}
          ${campoMetros("largoM", "Largo (metros)", v.largoM)}
          ${campoMetros("anchoM", "Ancho (metros)", v.anchoM)}
          ${campoTexto("notas", "Notas", v.notas, { largo: true })}
        </fieldset>
        <div class="formulario-acciones">
          <a class="boton" href="${hrefCerrar}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Guardar</button>
        </div>
      </form>`;
  }

  async function guardarFormulario(formulario, original) {
    const { nombre, largoM, anchoM, notas } = leerFormulario(formulario);
    const errores = validarCama({ nombre, largoM, anchoM });
    $$('input[type="number"]', formulario).forEach((control) => {
      if (control.validity.badInput) errores[control.name] = "Escribe solo números.";
    });
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return;

    const ahora = ahoraIso();
    const metros = (valor) => (valor === null ? null : Number(valor));
    // El código se calcula al guardar: otra pestaña pudo crear una cama mientras tanto
    const base = original || { codigo: await proponerCodigoCama(), baja: null, creado: ahora };
    const cama = { ...base, nombre, largoM: metros(largoM), anchoM: metros(anchoM), notas, actualizado: ahora };
    await guardarCama(cama);
    navegar(hrefHuerta(cama.codigo));
  }

  // cama: null para crear. codigo: el suyo, o el que se propone
  function abrirFormularioCama(cama, codigo) {
    abrirPanel(formularioCama(cama, codigo), `${cama ? `Editar ${cama.nombre}` : "Nueva cama"} · Raíz`, hrefCerrarDe(cama));
    const formulario = $("#formulario-cama");
    $("#campo-nombre", formulario).focus();

    const guardar = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (guardar.disabled) return; // un doble toque no guarda dos veces
      guardar.disabled = true;
      try {
        await guardarFormulario(formulario, cama);
      } catch (error) {
        console.error("Raíz: no se pudo guardar la cama.", error);
        const general = $("#error-general", formulario);
        general.textContent = "No se pudo guardar. Intenta de nuevo.";
        general.hidden = false;
      } finally {
        guardar.disabled = false;
      }
    });
  }

  Raiz.huerta.formularioCama = { abrirFormularioCama };
})(window.Raiz = window.Raiz || {});

/* js/modulos/huerta/cierre.js
   Terminar y reabrir cultivos, y dar de baja y reactivar camas. Nada se borra: conservan su historial y su código. */
(function (Raiz) {
  "use strict";
  const { $ } = Raiz.utilidades;
  const { ahoraIso, hoyIso } = Raiz.fechas;
  const { confirmar } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { campoTexto, campoEnvoltura, leerFormulario, mostrarErrores } = Raiz.componentes;
  const { MOTIVOS_CIERRE, nombreCultivo } = Raiz.huerta.modelo;
  const { validarBaja, validarCierre } = Raiz.huerta.validaciones;
  const { leerHuerta, guardarBajaCama, guardarCierre } = Raiz.huerta.repositorio;
  const { hrefHuerta, textoCultivos } = Raiz.huerta.lista;

  const avisar = (titulo, mensaje) => confirmar({ titulo, mensaje, textoAceptar: "Entendido", soloAceptar: true });

  // Valida y guarda el formulario de un modal → true si se guardó; false deja el modal abierto con los errores a la vista
  async function guardarDesdeModal(modal, validar, guardar) {
    const formulario = $("form", modal);
    const datos = leerFormulario(formulario);
    const errores = validar(datos);
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return false;
    try {
      await guardar(datos);
      return true;
    } catch (error) {
      console.error("Raíz: no se pudo guardar.", error);
      const general = $("#error-general", formulario);
      general.textContent = "No se pudo guardar. Intenta de nuevo.";
      general.hidden = false;
      return false;
    }
  }

  const campoFecha = (hoy) => campoEnvoltura("fecha", "Fecha",
    `<input id="campo-fecha" name="fecha" type="date" max="${hoy}" value="${hoy}">`);

  /* ---------- Cultivos ---------- */

  const contenidoCierre = (hoy) => `
    <p>Sale de su lugar y de los recordatorios, pero conserva su historial. Lo puedes reabrir.</p>
    <form class="formulario-baja" novalidate>
      <p class="error-general" id="error-general" role="alert" hidden></p>
      ${campoEnvoltura("motivo", "Motivo *", `
        <select id="campo-motivo" name="motivo" data-foco>
          <option value="">Elige un motivo…</option>
          ${Object.entries(MOTIVOS_CIERRE).map(([clave, texto]) => `<option value="${clave}">${texto}</option>`).join("")}
        </select>`)}
      ${campoFecha(hoy)}
      ${campoTexto("nota", "Nota (opcional)", null, { largo: true })}
    </form>`;

  async function terminarCultivo(cultivo) {
    const aceptado = await confirmar({
      titulo: `¿Terminar ${cultivo.codigo} · ${nombreCultivo(cultivo)}?`,
      mensaje: contenidoCierre(hoyIso()),
      html: true,
      textoAceptar: "Terminar cultivo",
      peligro: true,
      alAceptar: (modal) => guardarDesdeModal(modal,
        (datos) => validarCierre(datos, { cultivo, hoy: hoyIso() }),
        ({ motivo, fecha, nota }) => guardarCierre(cultivo, { fecha, motivo, nota }, ahoraIso()))
    });
    if (aceptado) navegar(hrefHuerta(cultivo.codigo));
  }

  // Vuelve a su cama o al semillero. Si la cama está dada de baja, primero hay que reactivarla.
  // Se vuelve a leer la base: otra pestaña pudo dar de baja la cama
  async function reabrirCultivo(cultivo) {
    const resumen = (await leerHuerta()).camas.find((c) => c.cama.codigo === cultivo.codigoCama);
    if (resumen && resumen.cama.baja) {
      await avisar("Su cama está dada de baja",
        `${resumen.cama.nombre} (${resumen.cama.codigo}) está dada de baja. Reactívala primero y después reabre el cultivo. No se cambió nada.`);
      return;
    }
    try {
      await guardarCierre(cultivo, null, ahoraIso());
    } catch (error) {
      console.error("Raíz: no se pudo reabrir el cultivo.", error);
      await avisar("No se pudo reabrir", "Intenta de nuevo.");
      return;
    }
    navegar(hrefHuerta(cultivo.codigo));
  }

  /* ---------- Camas ---------- */

  function contenidoBaja(hoy) {
    return `
      <p>Sale de la pantalla principal, pero conserva su historial. La encuentras en «Camas dadas de baja» y la puedes reactivar.</p>
      <form class="formulario-baja" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        ${campoTexto("motivo", "Motivo *", null, { atributos: `data-foco autocomplete="off" placeholder="Por ejemplo: se volvió gallinero"` })}
        ${campoFecha(hoy)}
      </form>`;
  }

  // Con cultivos sin terminar solo avisa. Se vuelve a leer la base: otra pestaña pudo sembrar en ella
  async function darDeBajaCama(cama) {
    const resumen = (await leerHuerta()).camas.find((c) => c.cama.codigo === cama.codigo);
    if (resumen && resumen.activos.length) {
      const { activos } = resumen;
      const nombres = activos.map(({ cultivo }) => `${nombreCultivo(cultivo)} (${cultivo.codigo})`).join(", ");
      await avisar("Esta cama tiene cultivos",
        `Tiene ${textoCultivos(activos.length)} sin terminar: ${nombres}. Termínalos antes de dar de baja la cama. No se cambió nada.`);
      return;
    }
    const aceptado = await confirmar({
      titulo: `¿Dar de baja ${cama.codigo} · ${cama.nombre}?`,
      mensaje: contenidoBaja(hoyIso()),
      html: true,
      textoAceptar: "Dar de baja",
      peligro: true,
      alAceptar: (modal) => guardarDesdeModal(modal,
        (datos) => validarBaja(datos, { hoy: hoyIso() }),
        ({ motivo, fecha }) => guardarBajaCama(cama, { fecha, motivo }, ahoraIso()))
    });
    if (aceptado) navegar(hrefHuerta(cama.codigo));
  }

  async function reactivarCama(cama) {
    try {
      await guardarBajaCama(cama, null, ahoraIso());
    } catch (error) {
      console.error("Raíz: no se pudo reactivar la cama.", error);
      await avisar("No se pudo reactivar", "Intenta de nuevo.");
      return;
    }
    navegar(hrefHuerta(cama.codigo));
  }

  Raiz.huerta.cierre = { terminarCultivo, reabrirCultivo, darDeBajaCama, reactivarCama };
})(window.Raiz = window.Raiz || {});

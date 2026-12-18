/* js/modulos/animales/cierre.js
   Terminar y reabrir un lote. Nada se borra: conserva su historial y su código. */
(function (Raiz) {
  "use strict";
  const { $ } = Raiz.utilidades;
  const { ahoraIso, hoyIso } = Raiz.fechas;
  const { confirmar } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { campoTexto, campoEnvoltura, leerFormulario, mostrarErrores } = Raiz.componentes;
  const { MOTIVOS_CIERRE_LOTE, cantidadEn, textoAnimales } = Raiz.animales.modelo;
  const { validarCierre } = Raiz.animales.validaciones;
  const { leerMovimientos, guardarCierre } = Raiz.animales.repositorio;
  const { hrefLote } = Raiz.animales.lista;

  const avisar = (titulo, mensaje) => confirmar({ titulo, mensaje, textoAceptar: "Entendido", soloAceptar: true });

  // cantidad: los animales que tiene hoy. Con animales solo se acepta "Registrado por error"
  const contenidoCierre = (lote, cantidad, hoy) => `
    <p>Sale de la pantalla principal y de los recordatorios, pero conserva su historial. Lo puedes reabrir.</p>
    ${cantidad > 0 ? `<p class="aviso-baja">Todavía tiene ${textoAnimales(cantidad, lote)}. Si salieron, registra antes la salida desde «Entrada o salida».
      Sin eso, solo se puede terminar si el lote se registró por error.</p>` : ""}
    <form class="formulario-baja" novalidate>
      <p class="error-general" id="error-general" role="alert" hidden></p>
      ${campoEnvoltura("motivo", "Motivo *", `
        <select id="campo-motivo" name="motivo" data-foco>
          <option value="">Elige un motivo…</option>
          ${Object.entries(MOTIVOS_CIERRE_LOTE).map(([clave, texto]) => `<option value="${clave}">${texto}</option>`).join("")}
        </select>`)}
      ${campoEnvoltura("fecha", "Fecha", `<input id="campo-fecha" name="fecha" type="date" max="${hoy}" value="${hoy}">`)}
      ${campoTexto("nota", "Nota (opcional)", null, { largo: true })}
    </form>`;

  // Valida y guarda → true si se guardó; false deja el modal abierto con los errores a la vista
  async function guardarDesdeModal(modal, lote, cantidad) {
    const formulario = $("form", modal);
    const { motivo, fecha, nota } = leerFormulario(formulario);
    const errores = validarCierre({ motivo, fecha }, { cantidad, hoy: hoyIso() });
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return false;
    try {
      await guardarCierre(lote, { fecha, motivo, nota }, ahoraIso());
      return true;
    } catch (error) {
      console.error("Raíz: no se pudo terminar el lote.", error);
      const general = $("#error-general", formulario);
      general.textContent = "No se pudo guardar. Intenta de nuevo.";
      general.hidden = false;
      return false;
    }
  }

  // Se cuentan los animales con los movimientos recién leídos: otra pestaña pudo registrar una salida
  async function terminarLote(lote) {
    const hoy = hoyIso();
    const cantidad = cantidadEn(lote.codigo, await leerMovimientos(), hoy);
    const aceptado = await confirmar({
      titulo: `¿Terminar ${lote.codigo} · ${lote.nombre}?`,
      mensaje: contenidoCierre(lote, cantidad, hoy),
      html: true,
      textoAceptar: "Terminar lote",
      peligro: true,
      alAceptar: (modal) => guardarDesdeModal(modal, lote, cantidad)
    });
    if (aceptado) navegar(hrefLote(lote.codigo));
  }

  async function reabrirLote(lote) {
    try {
      await guardarCierre(lote, null, ahoraIso());
    } catch (error) {
      console.error("Raíz: no se pudo reabrir el lote.", error);
      await avisar("No se pudo reabrir", "Intenta de nuevo.");
      return;
    }
    navegar(hrefLote(lote.codigo));
  }

  Raiz.animales.cierre = { terminarLote, reabrirLote };
})(window.Raiz = window.Raiz || {});

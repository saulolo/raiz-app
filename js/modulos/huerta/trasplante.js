/* js/modulos/huerta/trasplante.js
   Trasplantar un cultivo del semillero a una cama, en el panel. Conserva su código y su historial. */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso, formatearFecha } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { campoEnvoltura, leerFormulario, mostrarErrores } = Raiz.componentes;
  const { nombreCultivo } = Raiz.huerta.modelo;
  const { validarTrasplante } = Raiz.huerta.validaciones;
  const { guardarCultivo } = Raiz.huerta.repositorio;
  const { hrefHuerta } = Raiz.huerta.lista;

  const encabezado = (cultivo) => `
    <header class="panel-encabezado">
      <a class="boton-icono" href="${hrefHuerta(cultivo.codigo)}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
      <h2 id="panel-titulo" class="panel-titulo">Trasplantar ${escaparHtml(cultivo.codigo)} · ${escaparHtml(nombreCultivo(cultivo))}</h2>
    </header>`;

  const sinCamas = () => `
    <div class="ficha">
      <p>No hay ninguna cama en uso a donde llevarlo. Crea una y vuelve a trasplantar.</p>
      <a class="boton boton-primario" href="#/huerta/cama-nueva">Crear una cama</a>
    </div>`;

  function formularioTrasplante(cultivo, camas, hoy) {
    const unica = camas.length === 1;
    return `
      <form id="formulario-trasplante" class="formulario" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        <fieldset>
          ${campoEnvoltura("codigoCama", "¿A qué cama? *", `
            <select id="campo-codigoCama" name="codigoCama">
              ${unica ? "" : `<option value="">Elige una cama…</option>`}
              ${camas.map((c) => `<option value="${escaparHtml(c.codigo)}">${escaparHtml(`${c.nombre} · ${c.codigo}`)}</option>`).join("")}
            </select>`, { ancho: true })}
          ${campoEnvoltura("fecha", "Fecha del trasplante *",
            `<input id="campo-fecha" name="fecha" type="date" min="${cultivo.fechaSiembra}" max="${hoy}" value="${hoy}">`,
            { ayuda: `Sembrado el ${formatearFecha(cultivo.fechaSiembra)}.` })}
          ${campoEnvoltura("plantas", "Número de plantas",
            `<input id="campo-plantas" name="plantas" type="number" min="1" step="1" inputmode="numeric" value="${cultivo.plantas ?? ""}">`,
            { ayuda: "Las que pasan a la cama." })}
        </fieldset>
        <div class="formulario-acciones">
          <a class="boton" href="${hrefHuerta(cultivo.codigo)}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Trasplantar</button>
        </div>
      </form>`;
  }

  async function guardarFormulario(formulario, cultivo, camas) {
    const { codigoCama = null, fecha, plantas } = leerFormulario(formulario);
    const errores = validarTrasplante({ codigoCama, fecha, plantas }, { cultivo, hoy: hoyIso(), camas: camas.map((c) => c.codigo) });
    if ($("#campo-fecha", formulario).validity.badInput) errores.fecha = "Fecha no válida.";
    if ($("#campo-plantas", formulario).validity.badInput) errores.plantas = "Escribe solo números, sin puntos ni letras.";
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return;

    const ahora = ahoraIso();
    await guardarCultivo({
      ...cultivo,
      codigoCama,
      fechaTrasplante: fecha,
      trasplanteEsperado: null, // ya se cumplió: solo vale en semillero
      plantas: plantas === null ? null : Number(plantas),
      actualizado: ahora
    }, { ahora });
    navegar(hrefHuerta(cultivo.codigo));
  }

  // fila: un cultivo en semillero de leerHuerta. camas: las que están en uso
  function abrirTrasplante({ cultivo }, camas) {
    abrirPanel(encabezado(cultivo) + (camas.length ? formularioTrasplante(cultivo, camas, hoyIso()) : sinCamas()),
      `Trasplantar ${nombreCultivo(cultivo)} · Raíz`, hrefHuerta(cultivo.codigo));
    const formulario = $("#formulario-trasplante");
    if (!formulario) return;
    $("#campo-codigoCama", formulario).focus();

    const guardar = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (guardar.disabled) return; // un doble toque no guarda dos veces
      guardar.disabled = true;
      try {
        await guardarFormulario(formulario, cultivo, camas);
      } catch (error) {
        console.error("Raíz: no se pudo guardar el trasplante.", error);
        const general = $("#error-general", formulario);
        general.textContent = "No se pudo guardar. Intenta de nuevo.";
        general.hidden = false;
      } finally {
        guardar.disabled = false;
      }
    });
  }

  Raiz.huerta.trasplante = { abrirTrasplante };
})(window.Raiz = window.Raiz || {});

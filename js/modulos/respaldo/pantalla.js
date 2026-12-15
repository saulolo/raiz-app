/* js/modulos/respaldo/pantalla.js
   Pantalla "Respaldo y ajustes": días de anticipación, exportar e importar el respaldo JSON y exportar CSV.
   De Insumos solo lee constantes puras del modelo (VEREDICTOS, DIAS_POR_VENCER_DEFECTO). */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, formatearFechaHora, fechaArchivo } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { listar, leerAjuste, guardarAjuste } = Raiz.datos;
  const { confirmar, descargar, RESPALDO } = Raiz.ui;
  const { navegar, tomarTurno, turnoVigente, registrar } = Raiz.router;
  const { VEREDICTOS, DIAS_POR_VENCER_DEFECTO } = Raiz.insumos.modelo;
  const { validarRespaldo, leerParaRespaldo, importarEnLaBase } = Raiz.respaldo.json;
  const { armarCsv } = Raiz.respaldo.csv;

  async function renderizar(contenido) {
    const turno = tomarTurno();
    const [dias, ultimo, insumos, fotos] = await Promise.all([
      leerAjuste("diasPorVencer", DIAS_POR_VENCER_DEFECTO),
      leerAjuste("ultimoRespaldo"),
      listar("insumos"),
      listar("fotos")
    ]);
    if (!turnoVigente(turno)) return;

    contenido.innerHTML = `
      <h1 class="titulo-pantalla">${icono(RESPALDO.icono)}${RESPALDO.nombre}</h1>
      <div class="ajustes">
        <section class="tarjeta seccion-ajuste">
          <h2>Alertas de vencimiento</h2>
          <p>Un insumo sale “por vencer” cuando le faltan estos días o menos.</p>
          <form id="form-dias" class="fila-ajuste" novalidate>
            <label for="dias-por-vencer">Días de anticipación</label>
            <input id="dias-por-vencer" type="number" min="1" max="365" step="1" inputmode="numeric" value="${dias}">
            <button type="submit" class="boton boton-primario">Guardar</button>
            <small id="estado-dias" class="ayuda" aria-live="polite">Entre 1 y 365. Por defecto, 30.</small>
          </form>
        </section>

        <section class="tarjeta seccion-ajuste">
          <h2>Respaldo completo</h2>
          <p>Guarda en un archivo JSON todos los insumos, las fotos subidas en la app y los ajustes.
             Hoy hay ${insumos.length} insumos y ${fotos.length} ${fotos.length === 1 ? "foto subida" : "fotos subidas"}.</p>
          <p class="ayuda">Las fotos de la carpeta <code>fotos/</code> no van en el JSON: copia esa carpeta junto con el archivo.</p>
          <div class="fila-botones">
            <button type="button" class="boton boton-primario" id="exportar-json">${icono("descargar")}Exportar respaldo JSON</button>
            <label class="boton">
              ${icono("subir")}<span>Importar respaldo JSON</span>
              <input type="file" id="importar-json" accept=".json,application/json" class="solo-lectores">
            </label>
          </div>
          <p class="ayuda" id="ultimo-respaldo">${ultimo ? `Último respaldo exportado: ${escaparHtml(formatearFechaHora(ultimo))}.` : "Todavía no has exportado ningún respaldo."}</p>
          <p class="ayuda">Importar <strong>reemplaza todo</strong> lo que hay en la app por lo que traiga el archivo.</p>
        </section>

        <section class="tarjeta seccion-ajuste">
          <h2>Exportar insumos a Excel</h2>
          <p>Descarga un archivo CSV que Excel abre con columnas y tildes correctas. No incluye fotos.</p>
          <div class="fila-botones">
            <button type="button" class="boton" id="exportar-csv">${icono("descargar")}Exportar insumos CSV</button>
          </div>
        </section>
      </div>`;

    // La insignia del menú se actualiza sola: Insumos escucha los cambios de ajustes en la base
    $("#form-dias").addEventListener("submit", async (e) => {
      e.preventDefault();
      const entrada = $("#dias-por-vencer");
      const estado = $("#estado-dias");
      const valor = Number(entrada.value);
      if (entrada.validity.badInput || !Number.isInteger(valor) || valor < 1 || valor > 365) {
        estado.textContent = "Escribe un número entero entre 1 y 365.";
        estado.className = "error-campo";
        entrada.setAttribute("aria-invalid", "true");
        return;
      }
      entrada.removeAttribute("aria-invalid");
      await guardarAjuste("diasPorVencer", valor);
      estado.textContent = `Guardado: ${valor} ${valor === 1 ? "día" : "días"}.`;
      estado.className = "ayuda exito";
    });
    $("#exportar-json").addEventListener("click", exportarRespaldo);
    $("#exportar-csv").addEventListener("click", exportarCsv);
    const importar = $("#importar-json");
    importar.addEventListener("change", async () => {
      const archivo = importar.files[0];
      importar.value = "";
      if (archivo) await importarRespaldo(archivo);
    });
  }

  async function exportarRespaldo() {
    const exportado = ahoraIso();
    const respaldo = await leerParaRespaldo(exportado);
    descargar(new Blob([JSON.stringify(respaldo, null, 2)], { type: "application/json" }), `raiz-respaldo-${fechaArchivo()}.json`);
    const ultimo = $("#ultimo-respaldo");
    if (ultimo) ultimo.textContent = `Último respaldo exportado: ${formatearFechaHora(exportado)}.`;
  }

  // Valida, muestra un resumen y, si se acepta, reemplaza todo
  async function importarRespaldo(archivo) {
    let datos;
    try {
      datos = JSON.parse(await archivo.text());
    } catch {
      datos = null;
    }
    const error = validarRespaldo(datos);
    if (error) {
      await confirmar({ titulo: "No se puede importar", mensaje: `${error} No se cambió nada.`, textoAceptar: "Entendido", soloAceptar: true });
      return;
    }

    const dias = datos.ajustes.find((a) => a.clave === "diasPorVencer");
    const aceptado = await confirmar({
      titulo: "¿Reemplazar todo con este respaldo?",
      html: true,
      mensaje: `
        <p>Archivo <strong>${escaparHtml(archivo.name)}</strong>, exportado el ${escaparHtml(formatearFechaHora(datos.exportado))}. Trae:</p>
        <ul class="resumen-importacion">
          <li>${datos.insumos.length} insumos</li>
          <li>${datos.fotos.length} ${datos.fotos.length === 1 ? "foto" : "fotos"}</li>
          <li>${datos.ajustes.length} ajustes${dias ? ` (días de anticipación: ${escaparHtml(dias.valor)})` : ""}</li>
        </ul>
        <p>Todo lo que hay ahora en la app se borrará y se cambiará por esto.</p>`,
      textoAceptar: "Reemplazar todo",
      peligro: true
    });
    if (!aceptado) return;

    try {
      await importarEnLaBase(datos, ahoraIso());
    } catch (e) {
      console.error("Raíz: no se pudo importar el respaldo.", e);
      await confirmar({ titulo: "No se pudo importar", mensaje: "El archivo tiene datos dañados. No se cambió nada.", textoAceptar: "Entendido", soloAceptar: true });
      return;
    }
    await confirmar({
      titulo: "Respaldo importado",
      mensaje: `Se cargaron ${datos.insumos.length} insumos y ${datos.fotos.length} ${datos.fotos.length === 1 ? "foto" : "fotos"}.`,
      textoAceptar: "Ver insumos",
      soloAceptar: true
    });
    navegar("#/insumos");
  }

  async function exportarCsv() {
    const contenido = armarCsv(await listar("insumos"), VEREDICTOS);
    descargar(new Blob([contenido], { type: "text/csv;charset=utf-8" }), `raiz-insumos-${fechaArchivo()}.csv`);
  }

  registrar(RESPALDO.ruta, { titulo: RESPALDO.nombre, icono: RESPALDO.icono, renderizar });
})(window.Raiz = window.Raiz || {});

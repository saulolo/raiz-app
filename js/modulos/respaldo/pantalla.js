/* js/modulos/respaldo/pantalla.js
   Pantalla "Respaldo y ajustes": días de anticipación, exportar el respaldo JSON, importarlo
   (con copia previa de lo actual) y exportar CSV de insumos y de árboles.
   De Insumos solo usa constantes del modelo (VEREDICTOS, DIAS_POR_VENCER_DEFECTO). */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, formatearFechaHora, hoyIso, fechaArchivo } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { listar, leerAjuste, guardarAjuste } = Raiz.datos;
  const { confirmar, descargar, RESPALDO } = Raiz.ui;
  const { navegar, tomarTurno, turnoVigente, registrar } = Raiz.router;
  const { VEREDICTOS, DIAS_POR_VENCER_DEFECTO } = Raiz.insumos.modelo;
  const { validarRespaldo, traeArboles, leerParaRespaldo, importarEnLaBase } = Raiz.respaldo.json;
  const { armarCsv, armarCsvArboles } = Raiz.respaldo.csv;

  const contar = (n, singular, plural) => `${n} ${n === 1 ? singular : plural}`;

  async function renderizar(contenido) {
    const turno = tomarTurno();
    const [dias, ultimo, insumos, arboles, fotos] = await Promise.all([
      leerAjuste("diasPorVencer", DIAS_POR_VENCER_DEFECTO),
      leerAjuste("ultimoRespaldo"),
      listar("insumos"),
      listar("arboles"),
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
          <p>Guarda en un archivo JSON todos los insumos, los árboles con su historial, las fotos subidas en la app y los ajustes.
             Hoy hay ${contar(insumos.length, "insumo", "insumos")}, ${contar(arboles.length, "árbol", "árboles")} y ${contar(fotos.length, "foto subida", "fotos subidas")}.</p>
          <p class="ayuda">Las fotos de la carpeta <code>fotos/</code> no van en el JSON: copia esa carpeta junto con el archivo.</p>
          <div class="fila-botones">
            <button type="button" class="boton boton-primario" id="exportar-json">${icono("descargar")}Exportar respaldo JSON</button>
            <label class="boton">
              ${icono("subir")}<span>Importar respaldo JSON</span>
              <input type="file" id="importar-json" accept=".json,application/json" class="solo-lectores">
            </label>
          </div>
          <p class="ayuda" id="ultimo-respaldo">${ultimo ? `Último respaldo exportado: ${escaparHtml(formatearFechaHora(ultimo))}.` : "Todavía no has exportado ningún respaldo."}</p>
          <p class="ayuda">Importar <strong>reemplaza todo</strong> lo que hay en la app por lo que traiga el archivo. Antes se descarga una copia de lo que tienes.</p>
        </section>

        <section class="tarjeta seccion-ajuste">
          <h2>Exportar a Excel</h2>
          <p>Descarga un archivo CSV que Excel abre con columnas y tildes correctas. No incluye fotos. El de árboles trae cómo está cada uno hoy; el historial completo va en el respaldo JSON.</p>
          <div class="fila-botones">
            <button type="button" class="boton" id="exportar-csv">${icono("descargar")}Exportar insumos CSV</button>
            <button type="button" class="boton" id="exportar-csv-arboles">${icono("descargar")}Exportar árboles CSV</button>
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
    $("#exportar-csv-arboles").addEventListener("click", exportarCsvArboles);
    const importar = $("#importar-json");
    importar.addEventListener("change", async () => {
      const archivo = importar.files[0];
      importar.value = "";
      if (archivo) await importarRespaldo(archivo);
    });
  }

  const descargarJson = (respaldo, nombre) =>
    descargar(new Blob([JSON.stringify(respaldo, null, 2)], { type: "application/json" }), nombre);

  async function exportarRespaldo() {
    const exportado = ahoraIso();
    descargarJson(await leerParaRespaldo(exportado), `raiz-respaldo-${fechaArchivo()}.json`);
    const ultimo = $("#ultimo-respaldo");
    if (ultimo) ultimo.textContent = `Último respaldo exportado: ${formatearFechaHora(exportado)}.`;
  }

  // Descarga lo que hay ahora en la app, como un respaldo normal. → nombre del archivo
  async function descargarCopiaPrevia() {
    const ahora = ahoraIso();
    const nombre = `raiz-respaldo-antes-de-importar-${ahora.slice(0, 10)}-${ahora.slice(11, 16).replace(":", "")}.json`;
    descargarJson(await leerParaRespaldo(ahora, { registrar: false }), nombre);
    return nombre;
  }

  // Valida, muestra un resumen, descarga una copia de lo actual y, con un segundo aviso, reemplaza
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
    const conArboles = traeArboles(datos);
    const aceptado = await confirmar({
      titulo: "¿Importar este respaldo?",
      html: true,
      mensaje: `
        <p>Archivo <strong>${escaparHtml(archivo.name)}</strong>, exportado el ${escaparHtml(formatearFechaHora(datos.exportado))}. Trae:</p>
        <ul class="resumen-importacion">
          <li>${contar(datos.insumos.length, "insumo", "insumos")}</li>
          ${conArboles ? `
          <li>${contar(datos.arboles.length, "árbol", "árboles")}</li>
          <li>${contar(datos.revisiones.length, "revisión", "revisiones")}</li>
          <li>${contar(datos.aplicaciones.length, "tratamiento", "tratamientos")}</li>` : ""}
          <li>${contar(datos.fotos.length, "foto", "fotos")}</li>
          <li>${datos.ajustes.length} ajustes${dias ? ` (días de anticipación: ${escaparHtml(dias.valor)})` : ""}</li>
        </ul>
        ${conArboles
          ? "<p>Todo lo que hay ahora en la app se cambiará por esto.</p>"
          : "<p>Los insumos, sus fotos y los ajustes se cambiarán por esto. Es un respaldo anterior al módulo Árboles: tus árboles, su historial y sus fotos <strong>no cambian</strong>.</p>"}
        <p>Primero se descarga una copia de lo que tienes ahora.</p>`,
      textoAceptar: "Guardar copia y continuar"
    });
    if (!aceptado) return;

    let copia;
    try {
      copia = await descargarCopiaPrevia();
    } catch (e) {
      console.error("Raíz: no se pudo crear la copia previa.", e);
      await confirmar({ titulo: "No se pudo crear la copia", mensaje: "Por seguridad, no se importó nada. Intenta de nuevo.", textoAceptar: "Entendido", soloAceptar: true });
      return;
    }
    // El navegador no dice si la descarga se guardó: lo comprueba la persona antes de reemplazar
    const reemplazar = await confirmar({
      titulo: "Comprueba que la copia se guardó",
      html: true,
      mensaje: `
        <p>Busca este archivo en tu carpeta de Descargas:</p>
        <p class="nombre-archivo">${escaparHtml(copia)}</p>
        <p>Si está, ya puedes reemplazar. Si te equivocas de respaldo, impórtalo para volver a como estabas.</p>`,
      textoAceptar: "Reemplazar todo",
      peligro: true
    });
    if (!reemplazar) return;

    try {
      await importarEnLaBase(datos, ahoraIso());
    } catch (e) {
      console.error("Raíz: no se pudo importar el respaldo.", e);
      await confirmar({ titulo: "No se pudo importar", mensaje: "El archivo tiene datos dañados. No se cambió nada.", textoAceptar: "Entendido", soloAceptar: true });
      return;
    }
    await confirmar({
      titulo: "Respaldo importado",
      mensaje: `Se cargaron ${contar(datos.insumos.length, "insumo", "insumos")}${conArboles ? `, ${contar(datos.arboles.length, "árbol", "árboles")}` : ""} y ${contar(datos.fotos.length, "foto", "fotos")}.`,
      textoAceptar: "Ver insumos",
      soloAceptar: true
    });
    navegar("#/insumos");
  }

  const descargarCsv = (contenido, nombre) =>
    descargar(new Blob([contenido], { type: "text/csv;charset=utf-8" }), nombre);

  async function exportarCsv() {
    descargarCsv(armarCsv(await listar("insumos"), VEREDICTOS), `raiz-insumos-${fechaArchivo()}.csv`);
  }

  async function exportarCsvArboles() {
    const [arboles, revisiones] = await Promise.all([listar("arboles"), listar("revisiones")]);
    descargarCsv(armarCsvArboles(arboles, revisiones, hoyIso()), `raiz-arboles-${fechaArchivo()}.csv`);
  }

  registrar(RESPALDO.ruta, { titulo: RESPALDO.nombre, icono: RESPALDO.icono, renderizar });
})(window.Raiz = window.Raiz || {});

/* js/modulos/respaldo/pantalla.js
   Pantalla "Respaldo y ajustes": días de anticipación, exportar el respaldo JSON, importarlo
   (con copia previa de lo actual) y exportar CSV de insumos, árboles, huerta, animales y del historial de aplicaciones.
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
  const { validarRespaldo, traeArboles, traeHuerta, traeAnimales, traeCategorias, esTareaDeAnimales, leerParaRespaldo, importarEnLaBase } = Raiz.respaldo.json;
  const { armarCsv, armarCsvArboles, armarCsvHuerta, armarCsvAnimales, armarCsvAplicaciones } = Raiz.respaldo.csv;

  const contar = (n, singular, plural) => `${n} ${n === 1 ? singular : plural}`;

  // Qué cambia al importar, según la versión del respaldo
  // Un respaldo de versión 1 a 4 trae los insumos con los códigos viejos (INS-01)
  const avisoCodigos = (datos) => (traeCategorias(datos) ? ""
    : "<p>Sus insumos pasarán a los códigos nuevos por categoría (por ejemplo, INS-01 → FIT-001), como al migrar.</p>");

  function avisoImportacion(datos) {
    return avisoModulos(datos) + avisoCodigos(datos);
  }

  function avisoModulos(datos) {
    if (traeAnimales(datos)) return "<p>Todo lo que hay ahora en la app se cambiará por esto.</p>";
    if (traeHuerta(datos)) {
      return `<p>Los insumos, los árboles y la huerta con su historial, sus fotos y los ajustes se cambiarán por esto. Es un respaldo anterior al módulo Animales:
        tus animales, sus tareas, sus aplicaciones y sus fotos <strong>no cambian</strong>.</p>`;
    }
    if (traeArboles(datos)) {
      return `<p>Los insumos, los árboles con su historial, sus fotos y los ajustes se cambiarán por esto. Es un respaldo anterior a los módulos Huerta y Animales:
        tu huerta, tus animales, sus tareas, sus aplicaciones y sus fotos <strong>no cambian</strong>.</p>`;
    }
    return `<p>Los insumos, sus fotos y los ajustes se cambiarán por esto. Es un respaldo anterior a los módulos Árboles, Huerta y Animales:
      tus árboles, tu huerta, tus animales, su historial y sus fotos <strong>no cambian</strong>.</p>`;
  }

  async function renderizar(contenido) {
    const turno = tomarTurno();
    const [dias, ultimo, insumos, arboles, cultivos, lotes, fotos] = await Promise.all([
      leerAjuste("diasPorVencer", DIAS_POR_VENCER_DEFECTO),
      leerAjuste("ultimoRespaldo"),
      listar("insumos"),
      listar("arboles"),
      listar("cultivos"),
      listar("lotes"),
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
          <p>Guarda en un archivo JSON todos los insumos, los árboles, la huerta y los animales con su historial, las fotos subidas en la app y los ajustes.
             Hoy hay ${contar(insumos.length, "insumo", "insumos")}, ${contar(arboles.length, "árbol", "árboles")}, ${contar(cultivos.length, "cultivo", "cultivos")}, ${contar(lotes.length, "lote de animales", "lotes de animales")} y ${contar(fotos.length, "foto subida", "fotos subidas")}.</p>
          <p class="ayuda">Las fotos de la carpeta <code>fotos/</code> no van en el JSON: copia esa carpeta junto con el archivo.</p>
          <div class="fila-botones">
            <button type="button" class="boton boton-primario" id="exportar-json">${icono("descargar")}Exportar respaldo JSON</button>
            <label class="boton">
              ${icono("subir")}<span>Importar respaldo JSON</span>
              <input type="file" id="importar-json" accept=".json,application/json" class="solo-lectores">
            </label>
          </div>
          <p class="ayuda" id="ultimo-respaldo">${ultimo ? `Último respaldo exportado: ${escaparHtml(formatearFechaHora(ultimo))}.` : "Todavía no has exportado ningún respaldo."}</p>
          <p class="ayuda">Importar <strong>reemplaza todo</strong> lo que hay en la app por lo que traiga el archivo. Si el respaldo es de antes de un módulo, lo de ese módulo no cambia. Antes se descarga una copia de lo que tienes.</p>
        </section>

        <section class="tarjeta seccion-ajuste">
          <h2>Exportar a Excel</h2>
          <p>Descarga un archivo CSV que Excel abre con columnas y tildes correctas. No incluye fotos. Los de árboles y huerta traen cómo está cada árbol o cultivo hoy. El de aplicaciones trae todo lo aplicado en árboles, huerta y animales; el historial completo va en el respaldo JSON.</p>
          <div class="fila-botones">
            <button type="button" class="boton" id="exportar-csv">${icono("descargar")}Exportar insumos CSV</button>
            <button type="button" class="boton" id="exportar-csv-arboles">${icono("descargar")}Exportar árboles CSV</button>
            <button type="button" class="boton" id="exportar-csv-huerta">${icono("descargar")}Exportar huerta CSV</button>
            <button type="button" class="boton" id="exportar-csv-animales">${icono("descargar")}Exportar animales CSV</button>
            <button type="button" class="boton" id="exportar-csv-aplicaciones">${icono("descargar")}Exportar aplicaciones CSV</button>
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
    $("#exportar-csv-huerta").addEventListener("click", exportarCsvHuerta);
    $("#exportar-csv-animales").addEventListener("click", exportarCsvAnimales);
    $("#exportar-csv-aplicaciones").addEventListener("click", exportarCsvAplicaciones);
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
    const conHuerta = traeHuerta(datos);
    const conAnimales = traeAnimales(datos);
    // Huerta y Animales comparten el almacén de tareas
    const tareasAnimales = conAnimales ? datos.tareas.filter(esTareaDeAnimales).length : 0;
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
          ${conHuerta ? `
          <li>Huerta: ${contar(datos.camas.length, "cama", "camas")}, ${contar(datos.cultivos.length, "cultivo", "cultivos")},
            ${contar(datos.revisionesCultivo.length, "revisión", "revisiones")}, ${contar(datos.cosechas.length, "cosecha", "cosechas")}
            y ${contar(datos.tareas.length - tareasAnimales, "tarea", "tareas")}</li>` : ""}
          ${conAnimales ? `
          <li>Animales: ${contar(datos.lotes.length, "lote", "lotes")}, ${contar(datos.movimientos.length, "entrada o salida", "entradas y salidas")},
            ${contar(datos.revisionesLote.length, "revisión", "revisiones")}, ${contar(datos.posturas.length, "día de huevos", "días de huevos")},
            ${contar(datos.alimentos.length, "registro de alimento", "registros de alimento")} y ${contar(tareasAnimales, "tarea", "tareas")}</li>` : ""}
          <li>${contar(datos.fotos.length, "foto", "fotos")}</li>
          <li>${datos.ajustes.length} ajustes${dias ? ` (días de anticipación: ${escaparHtml(dias.valor)})` : ""}</li>
        </ul>
        ${avisoImportacion(datos)}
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
      textoAceptar: conAnimales ? "Reemplazar todo" : "Reemplazar",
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
      mensaje: `Se cargaron ${contar(datos.insumos.length, "insumo", "insumos")}${conArboles ? `, ${contar(datos.arboles.length, "árbol", "árboles")}` : ""}${conHuerta ? `, ${contar(datos.cultivos.length, "cultivo", "cultivos")}` : ""}${conAnimales ? `, ${contar(datos.lotes.length, "lote de animales", "lotes de animales")}` : ""} y ${contar(datos.fotos.length, "foto", "fotos")}.`,
      textoAceptar: "Ver insumos",
      soloAceptar: true
    });
    navegar("#/insumos");
  }

  const descargarCsv = (contenido, nombre) =>
    descargar(new Blob([contenido], { type: "text/csv;charset=utf-8" }), nombre);

  async function exportarCsv() {
    const [insumos, aplicaciones, alimentos] = await Promise.all([listar("insumos"), listar("aplicaciones"), listar("alimentos")]);
    descargarCsv(armarCsv(insumos, VEREDICTOS, aplicaciones, alimentos), `raiz-insumos-${fechaArchivo()}.csv`);
  }

  async function exportarCsvArboles() {
    const [arboles, revisiones, aplicaciones] = await Promise.all([listar("arboles"), listar("revisiones"), listar("aplicaciones")]);
    descargarCsv(armarCsvArboles(arboles, revisiones, hoyIso(), aplicaciones), `raiz-arboles-${fechaArchivo()}.csv`);
  }

  async function exportarCsvHuerta() {
    const almacenes = ["camas", "cultivos", "revisionesCultivo", "aplicaciones", "cosechas", "tareas"];
    const listas = await Promise.all(almacenes.map((a) => listar(a)));
    const datos = Object.fromEntries(almacenes.map((a, i) => [a, listas[i]]));
    descargarCsv(armarCsvHuerta(datos, hoyIso()), `raiz-huerta-${fechaArchivo()}.csv`);
  }

  async function exportarCsvAnimales() {
    const almacenes = ["lotes", "movimientos", "revisionesLote", "posturas", "alimentos", "aplicaciones", "tareas", "insumos"];
    const listas = await Promise.all(almacenes.map((a) => listar(a)));
    const datos = Object.fromEntries(almacenes.map((a, i) => [a, listas[i]]));
    descargarCsv(armarCsvAnimales(datos, hoyIso()), `raiz-animales-${fechaArchivo()}.csv`);
  }

  async function exportarCsvAplicaciones() {
    const almacenes = ["aplicaciones", "insumos", "arboles", "cultivos", "camas", "lotes"];
    const listas = await Promise.all(almacenes.map((a) => listar(a)));
    const datos = Object.fromEntries(almacenes.map((a, i) => [a, listas[i]]));
    descargarCsv(armarCsvAplicaciones(datos), `raiz-aplicaciones-${fechaArchivo()}.csv`);
  }

  registrar(RESPALDO.ruta, { titulo: RESPALDO.nombre, icono: RESPALDO.icono, renderizar });
})(window.Raiz = window.Raiz || {});

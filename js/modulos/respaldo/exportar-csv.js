/* js/modulos/respaldo/exportar-csv.js
   PURO: contenido CSV de los insumos y de los árboles para Excel en Colombia (UTF-8 con BOM, ";", coma decimal, "\r\n").
   Sin DOM, sin base de datos y sin la fecha del sistema. Del modelo de Árboles usa solo constantes y funciones puras. */
(function (Raiz) {
  "use strict";
  const { ESPECIES, ESTADOS, PRIORIDADES, TAREAS, nombresPlagas, resumirArbol } = Raiz.arboles.modelo;

  const COLUMNAS_CSV = [
    ["codigo", "Código"], ["nombre", "Nombre"], ["presentacion", "Presentación"], ["tipo", "Tipo"],
    ["veredicto", "Veredicto"], ["composicion", "Composición"], ["registro", "Registro"], ["registroIca", "Registro ICA"],
    ["vencimiento", "Vencimiento"], ["vencimientoTexto", "Vencimiento (etiqueta)"], ["paraQueSirve", "Para qué sirve"],
    ["controlaPreviene", "Controla o previene"], ["dondeSeUsa", "Dónde se usa"], ["dosis", "Dosis"],
    ["comoAplicar", "Cómo aplicar"], ["carenciaReentrada", "Carencia y reentrada"], ["precauciones", "Precauciones"],
    ["cantidadEnBodega", "Cantidad en bodega"], ["unidad", "Unidad"], ["fechaCompra", "Fecha de compra"],
    ["precioCop", "Precio (COP)"], ["lugarCompra", "Lugar de compra"], ["notas", "Notas"],
    ["creado", "Creado"], ["actualizado", "Actualizado"]
  ];

  function celdaCsv(valor) {
    if (valor === null || valor === undefined) return "";
    // Excel en Colombia usa coma decimal
    const texto = typeof valor === "number" ? String(valor).replace(".", ",") : String(valor);
    return /[;"\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
  }

  // titulos: ["Código", …]. filas: [[valor, …], …] → texto completo del archivo
  const unirCsv = (titulos, filas) =>
    "\uFEFF" + [titulos, ...filas].map((celdas) => celdas.map(celdaCsv).join(";")).join("\r\n") + "\r\n";

  const porCodigo = (registros) => [...registros].sort((a, b) => a.codigo.localeCompare(b.codigo, "es", { numeric: true }));

  // insumos: registros de la base. etiquetasVeredicto: { usar: "Usar", … } → texto completo del archivo
  function armarCsv(insumos, etiquetasVeredicto) {
    const ordenados = porCodigo(insumos);
    return unirCsv(COLUMNAS_CSV.map(([, titulo]) => titulo), ordenados.map((insumo) => COLUMNAS_CSV.map(([clave]) =>
      (clave === "veredicto" ? (etiquetasVeredicto[insumo.veredicto] || insumo.veredicto) : insumo[clave]))));
  }

  // Cada columna: [título, fila → valor]. La fila es el resultado de resumirArbol
  const COLUMNAS_CSV_ARBOLES = [
    ["Código", ({ arbol }) => arbol.codigo],
    ["Nombre", ({ arbol }) => arbol.nombre],
    ["Especie", ({ arbol }) => ESPECIES[arbol.especie] || arbol.especie],
    ["Variedad", ({ arbol }) => arbol.variedad],
    ["Ubicación", ({ arbol }) => arbol.ubicacion],
    ["Fecha de siembra", ({ arbol }) => arbol.fechaSiembra],
    ["Altura (cm)", ({ arbol }) => arbol.alturaCm],
    ["Estado", ({ actual }) => actual && ESTADOS[actual.estado]],
    ["Prioridad", ({ actual }) => actual && PRIORIDADES[actual.prioridad]],
    ["Plagas activas", ({ actual }) => actual && (nombresPlagas(actual).join(", ") || "Sin plaga")],
    ["Última revisión", ({ actual }) => actual && actual.fecha],
    ["Próxima tarea", ({ tarea }) => tarea && TAREAS[tarea.tipo]],
    ["Fecha de la próxima tarea", ({ tarea }) => tarea && tarea.fecha],
    ["Banda puesta", ({ banda }) => banda && banda.puesta],
    ["Diagnóstico", ({ arbol }) => arbol.diagnostico],
    ["Manejo recomendado", ({ arbol }) => arbol.tratamiento],
    ["Notas", ({ arbol }) => arbol.notas],
    ["Fecha de baja", ({ arbol }) => arbol.baja && arbol.baja.fecha],
    ["Motivo de baja", ({ arbol }) => arbol.baja && arbol.baja.motivo],
    ["Creado", ({ arbol }) => arbol.creado],
    ["Actualizado", ({ arbol }) => arbol.actualizado]
  ];

  // Una fila por árbol, también los dados de baja. hoy: "AAAA-MM-DD"
  function armarCsvArboles(arboles, revisiones, hoy) {
    const filas = porCodigo(arboles).map((arbol) =>
      resumirArbol(arbol, revisiones.filter((r) => r.codigoArbol === arbol.codigo), hoy));
    return unirCsv(COLUMNAS_CSV_ARBOLES.map(([titulo]) => titulo),
      filas.map((fila) => COLUMNAS_CSV_ARBOLES.map(([, valor]) => valor(fila))));
  }

  Raiz.respaldo = Raiz.respaldo || {};
  Raiz.respaldo.csv = { COLUMNAS_CSV, COLUMNAS_CSV_ARBOLES, celdaCsv, armarCsv, armarCsvArboles };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

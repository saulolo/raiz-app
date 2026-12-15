/* js/modulos/respaldo/exportar-csv.js
   PURO: contenido CSV de los insumos para Excel en Colombia (UTF-8 con BOM, ";", coma decimal, "\r\n").
   Sin DOM, sin base de datos y sin la fecha del sistema. */
(function (Raiz) {
  "use strict";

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

  // insumos: registros de la base. etiquetasVeredicto: { usar: "Usar", … } → texto completo del archivo
  function armarCsv(insumos, etiquetasVeredicto) {
    const ordenados = [...insumos].sort((a, b) => a.codigo.localeCompare(b.codigo, "es", { numeric: true }));
    const filas = [
      COLUMNAS_CSV.map(([, titulo]) => celdaCsv(titulo)).join(";"),
      ...ordenados.map((insumo) => COLUMNAS_CSV.map(([clave]) =>
        celdaCsv(clave === "veredicto" ? (etiquetasVeredicto[insumo.veredicto] || insumo.veredicto) : insumo[clave])).join(";"))
    ];
    return "﻿" + filas.join("\r\n") + "\r\n";
  }

  Raiz.respaldo = Raiz.respaldo || {};
  Raiz.respaldo.csv = { COLUMNAS_CSV, celdaCsv, armarCsv };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

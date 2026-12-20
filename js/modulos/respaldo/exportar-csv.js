/* js/modulos/respaldo/exportar-csv.js
   PURO: contenido CSV de los insumos, los árboles, la huerta, los animales y el historial de aplicaciones para Excel en Colombia (UTF-8 con BOM, ";",
   coma decimal, "\r\n"). Sin DOM, sin base de datos y sin la fecha del sistema. De los modelos de los módulos usa solo constantes
   y funciones puras. */
(function (Raiz) {
  "use strict";
  const { ESPECIES, ESTADOS, PRIORIDADES, nombresPlagas, resumirArbol } = Raiz.arboles.modelo;
  const { TAREAS } = Raiz.arboles.rutina;
  const { UNIDADES_COSECHA, MOTIVOS_CIERRE, ETAPAS, nombreCultivo, nombresPlagas: nombresPlagasHuerta, resumirHuerta } = Raiz.huerta.modelo;
  const { TIPOS_MOVIMIENTO, MOTIVOS_CIERRE_LOTE, nombreEspecie, nombresProblemas, totalesPorTipo, resumirAnimales } = Raiz.animales.modelo;
  const { huevosUltimosDias, racionVigente } = Raiz.animales.produccion;
  const { nombreCategoria, nombreSubtipo, nombreTipo } = Raiz.insumos.modelo;
  const { conBodega } = Raiz.insumos.bodega;
  const { MODULOS_LUGAR, ACTIVIDADES_HISTORIAL, filasHistorial } = Raiz.dosificacion.modelo;

  // [clave, título]. Categoría, subtipo, tipo y veredicto salen con su etiqueta, y lo de la bodega, calculado (ver valorInsumo)
  const COLUMNAS_CSV = [
    ["codigo", "Código"], ["nombre", "Nombre"], ["categoria", "Categoría"], ["subtipo", "Subtipo"],
    ["presentacion", "Presentación"], ["tipo", "Tipo"], ["veredicto", "Veredicto"], ["composicion", "Composición"],
    ["registro", "Registro"], ["vencimiento", "Vencimiento"], ["elaboracionLote", "Fecha de elaboración / lote"],
    ["paraQueSirve", "Para qué sirve"],
    ["controlaPreviene", "Controla o previene"], ["dondeSeUsa", "Dónde se usa"], ["dosis", "Dosis"],
    ["comoAplicar", "Cómo aplicar"], ["carenciaReentrada", "Carencia y reentrada"], ["precauciones", "Precauciones"],
    ["categoriaToxicologica", "Categoría toxicológica"],
    ["cantidadEnBodega", "Cantidad en bodega"], ["unidad", "Unidad"],
    ["conteoBodega", "Contado el"], ["minimoBodega", "Avisar cuando queden"], ["fechaCompra", "Fecha de compra"],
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

  // Valor de una columna: las claves de lista van con su etiqueta (si no la tienen, con el valor tal cual)
  // La cantidad es lo que queda, no lo que se contó
  function valorInsumo(insumo, clave, etiquetasVeredicto) {
    const { queda, conteo } = insumo.bodega;
    if (clave === "cantidadEnBodega") return queda;
    if (clave === "conteoBodega") return conteo && conteo.slice(0, 10);
    const etiquetas = {
      categoria: () => nombreCategoria(insumo.categoria),
      subtipo: () => nombreSubtipo(insumo.categoria, insumo.subtipo),
      tipo: () => nombreTipo(insumo.tipo),
      veredicto: () => etiquetasVeredicto[insumo.veredicto]
    };
    return etiquetas[clave] ? (etiquetas[clave]() || insumo[clave]) : insumo[clave];
  }

  // insumos: registros de la base. etiquetasVeredicto: { usar: "Usar", … }. aplicaciones y alimentos: lo que pudo
  // descontar de la bodega → texto completo del archivo
  function armarCsv(insumos, etiquetasVeredicto, aplicaciones = [], alimentos = []) {
    const ordenados = porCodigo(conBodega(insumos, aplicaciones, alimentos));
    return unirCsv(COLUMNAS_CSV.map(([, titulo]) => titulo),
      ordenados.map((insumo) => COLUMNAS_CSV.map(([clave]) => valorInsumo(insumo, clave, etiquetasVeredicto))));
  }

  // Cada columna: [título, fila → valor]. La fila es el resultado de resumirArbol
  const COLUMNAS_CSV_ARBOLES = [
    ["Código", ({ arbol }) => arbol.codigo],
    ["Nombre", ({ arbol }) => arbol.nombre],
    ["Especie", ({ arbol }) => ESPECIES[arbol.especie] || arbol.especie],
    ["Nombre científico", ({ arbol }) => arbol.nombreCientifico],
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
    ["Última fertilización", ({ fertilizacion }) => fertilizacion.ultima],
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
  function armarCsvArboles(arboles, revisiones, hoy, aplicaciones = []) {
    const filas = porCodigo(arboles).map((arbol) =>
      resumirArbol(arbol, revisiones.filter((r) => r.codigoArbol === arbol.codigo), hoy,
        aplicaciones.filter((a) => a.arbolOCultivo === arbol.codigo)));
    return unirCsv(COLUMNAS_CSV_ARBOLES.map(([titulo]) => titulo),
      filas.map((fila) => COLUMNAS_CSV_ARBOLES.map(([, valor]) => valor(fila))));
  }

  // Lo cosechado en una unidad, como número para poder sumarlo en Excel. null si no hay cosechas en esa unidad
  function cosechadoEn(unidad, cosechas) {
    const cantidades = cosechas.filter((c) => c.unidad === unidad).map((c) => c.cantidad);
    // toFixed: 0,1 + 0,2 no debe salir como 0,30000000000000004
    return cantidades.length ? Number(cantidades.reduce((suma, n) => suma + n, 0).toFixed(3)) : null;
  }

  // Cada columna: [título, fila → valor]. La fila es el resultado de resumirCultivo
  const COLUMNAS_CSV_HUERTA = [
    ["Código", ({ cultivo }) => cultivo.codigo],
    ["Especie", ({ cultivo }) => nombreCultivo(cultivo)],
    ["Variedad", ({ cultivo }) => cultivo.variedad],
    ["Etapa", ({ etapa }) => ETAPAS[etapa]],
    ["Código de la cama", ({ cultivo }) => cultivo.codigoCama],
    ["Cama", ({ cama }) => cama && cama.nombre],
    ["Fecha de siembra", ({ cultivo }) => cultivo.fechaSiembra],
    ["Trasplante esperado", ({ cultivo }) => cultivo.trasplanteEsperado],
    ["Fecha de trasplante", ({ cultivo }) => cultivo.fechaTrasplante],
    ["Plantas", ({ cultivo }) => cultivo.plantas],
    ["Estado", ({ actual }) => actual && ESTADOS[actual.estado]],
    ["Prioridad", ({ actual }) => actual && PRIORIDADES[actual.prioridad]],
    ["Plagas activas", ({ actual }) => actual && (nombresPlagasHuerta(actual).join(", ") || "Sin plaga")],
    ["Última revisión", ({ actual }) => actual && actual.fecha],
    ["Próxima cosecha", ({ cultivo }) => cultivo.proximaCosecha],
    ["No cosechar antes del", ({ espera }) => espera && espera.fecha],
    ["Próxima tarea", ({ proximo }) => proximo && proximo.texto],
    ["Fecha de la próxima tarea", ({ proximo }) => proximo && proximo.fecha],
    ...Object.entries(UNIDADES_COSECHA).map(([unidad, [, plural]]) =>
      [`Cosechado (${plural})`, ({ cosechas }) => cosechadoEn(unidad, cosechas)]),
    ["Fecha de cierre", ({ cultivo }) => cultivo.cierre && cultivo.cierre.fecha],
    ["Motivo de cierre", ({ cultivo }) => cultivo.cierre && (MOTIVOS_CIERRE[cultivo.cierre.motivo] || cultivo.cierre.motivo)],
    ["Nota de cierre", ({ cultivo }) => cultivo.cierre && cultivo.cierre.nota],
    ["Notas", ({ cultivo }) => cultivo.notas],
    ["Creado", ({ cultivo }) => cultivo.creado],
    ["Actualizado", ({ cultivo }) => cultivo.actualizado]
  ];

  // Una fila por cultivo, también los terminados. datos: los almacenes que recibe resumirHuerta. hoy: "AAAA-MM-DD"
  function armarCsvHuerta(datos, hoy) {
    return unirCsv(COLUMNAS_CSV_HUERTA.map(([titulo]) => titulo),
      resumirHuerta(datos, hoy).filas.map((fila) => COLUMNAS_CSV_HUERTA.map(([, valor]) => valor(fila))));
  }

  // Totales por tipo de movimiento: los de cada tipo, y los traslados separados en los que llegaron y los que salieron
  const TOTALES_MOVIMIENTO = [
    ...Object.entries(TIPOS_MOVIMIENTO).filter(([clave]) => clave !== "traslado").map(([clave, { nombre }]) => [clave, nombre]),
    ["trasladoEntra", "Traslado desde otro lote"], ["trasladoSale", "Traslado a otro lote"]
  ];

  // Cada columna: [título, (fila, hoy) → valor]. La fila es un resultado de resumirAnimales
  const COLUMNAS_CSV_ANIMALES = [
    ["Código", ({ lote }) => lote.codigo],
    ["Nombre", ({ lote }) => lote.nombre],
    ["Especie", ({ lote }) => nombreEspecie(lote)],
    ["Raza", ({ lote }) => lote.raza],
    ["Lugar", ({ lote }) => lote.lugar],
    ["Fecha de nacimiento", ({ lote }) => lote.fechaNacimiento],
    ["Cantidad", ({ cantidad }) => cantidad],
    ...TOTALES_MOVIMIENTO.map(([clave, nombre]) => [nombre, ({ lote, movimientos }) => totalesPorTipo(lote.codigo, movimientos)[clave] || 0]),
    ["Estado", ({ actual }) => actual && ESTADOS[actual.estado]],
    ["Prioridad", ({ actual }) => actual && PRIORIDADES[actual.prioridad]],
    ["Problemas", ({ actual }) => actual && (nombresProblemas(actual).join(", ") || "Sin problemas")],
    ["Animales afectados", ({ actual }) => actual && actual.afectados],
    ["Última revisión", ({ actual }) => actual && actual.fecha],
    ["Próxima tarea", ({ proximo }) => proximo && proximo.texto],
    ["Fecha de la próxima tarea", ({ proximo }) => proximo && proximo.fecha],
    ["Huevos (últimos 7 días)", ({ lote, posturas }, hoy) => (lote.anotarHuevos || posturas.length ? huevosUltimosDias(posturas, 7, hoy) : null)],
    ["Huevos (últimos 30 días)", ({ lote, posturas }, hoy) => (lote.anotarHuevos || posturas.length ? huevosUltimosDias(posturas, 30, hoy) : null)],
    ["Ración (kg al día)", ({ lote }, hoy) => { const racion = racionVigente(lote.raciones, hoy); return racion && racion.kgDia; }],
    ["Fecha de cierre", ({ lote }) => lote.cierre && lote.cierre.fecha],
    ["Motivo de cierre", ({ lote }) => lote.cierre && (MOTIVOS_CIERRE_LOTE[lote.cierre.motivo] || lote.cierre.motivo)],
    ["Nota de cierre", ({ lote }) => lote.cierre && lote.cierre.nota],
    ["Notas", ({ lote }) => lote.notas],
    ["Creado", ({ lote }) => lote.creado],
    ["Actualizado", ({ lote }) => lote.actualizado]
  ];

  // Una fila por lote, también los terminados, en orden de código. datos: los almacenes que recibe resumirAnimales. hoy: "AAAA-MM-DD"
  function armarCsvAnimales(datos, hoy) {
    return unirCsv(COLUMNAS_CSV_ANIMALES.map(([titulo]) => titulo),
      resumirAnimales(datos, hoy).filas.map((fila) => COLUMNAS_CSV_ANIMALES.map(([, valor]) => valor(fila, hoy))));
  }

  // Cada columna: [título, fila → valor]. La fila es una de filasHistorial
  const COLUMNAS_CSV_APLICACIONES = [
    ["Fecha", ({ aplicacion }) => aplicacion.fecha],
    ["Módulo", ({ modulo }) => MODULOS_LUGAR[modulo]],
    ["Código del lugar", ({ lugar }) => lugar.codigo],
    ["Lugar", ({ lugar }) => lugar.nombre],
    ["Actividad", ({ actividad }) => ACTIVIDADES_HISTORIAL[actividad]],
    ["Código del insumo", ({ aplicacion }) => aplicacion.codigoInsumo],
    ["Insumo, labor o producto", ({ nombre }) => nombre],
    ["Motivo", ({ aplicacion }) => aplicacion.plagaOMotivo],
    ["Dosis usada", ({ aplicacion }) => aplicacion.dosisUsada],
    ["Cantidad gastada", ({ aplicacion }) => aplicacion.cantidadGastada],
    ["Unidad", ({ aplicacion }) => aplicacion.unidad],
    ["Agua (L)", ({ aplicacion }) => aplicacion.aguaLitros],
    ["Días de espera para cosechar", ({ aplicacion }) => aplicacion.diasCarencia],
    ["Días sin consumir huevos", ({ aplicacion }) => aplicacion.diasRetiroHuevos],
    ["Días sin consumir carne", ({ aplicacion }) => aplicacion.diasRetiroCarne],
    ["Próxima dosis", ({ aplicacion }) => aplicacion.proximaDosis],
    ["Aplicó", ({ aplicacion }) => aplicacion.quienAplico],
    ["Observaciones", ({ aplicacion }) => aplicacion.observaciones]
  ];

  // Una fila por aplicación, de la más antigua a la más reciente. datos: los almacenes que recibe filasHistorial
  function armarCsvAplicaciones(datos) {
    return unirCsv(COLUMNAS_CSV_APLICACIONES.map(([titulo]) => titulo),
      filasHistorial(datos).reverse().map((fila) => COLUMNAS_CSV_APLICACIONES.map(([, valor]) => valor(fila))));
  }

  Raiz.respaldo = Raiz.respaldo || {};
  Raiz.respaldo.csv = {
    COLUMNAS_CSV, COLUMNAS_CSV_ARBOLES, COLUMNAS_CSV_HUERTA, COLUMNAS_CSV_ANIMALES, COLUMNAS_CSV_APLICACIONES,
    celdaCsv, armarCsv, armarCsvArboles, armarCsvHuerta, armarCsvAnimales, armarCsvAplicaciones
  };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

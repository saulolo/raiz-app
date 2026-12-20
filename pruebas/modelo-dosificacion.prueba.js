/* pruebas/modelo-dosificacion.prueba.js
   Modelo de Dosificación: lugares donde se puede usar una mezcla, e historial con "hoy" fijo en 2026-12-19. */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const {
    lugaresActivos, coincideLugar, rutaConMezcla, filasHistorial, filtrarHistorial, errorDeRango, agruparPorMes, totalesPorInsumo, textoDescuento
  } = Raiz.dosificacion.modelo;

  const CIERRE = { fecha: "2026-12-01", motivo: "otro", nota: null };
  const datos = {
    arboles: [
      { codigo: "ARB-10", nombre: "Papayo", ubicacion: null, baja: null },
      { codigo: "ARB-02", nombre: "Limón", ubicacion: "Entrada", baja: null },
      { codigo: "ARB-03", nombre: "Seco", baja: CIERRE }
    ],
    cultivos: [
      { codigo: "CUL-01", especie: "tomate", codigoCama: "CAM-01", cierre: null },
      { codigo: "CUL-02", especie: "lechuga", codigoCama: null, cierre: null },
      { codigo: "CUL-03", especie: "lechuga", codigoCama: "CAM-01", cierre: CIERRE }
    ],
    camas: [{ codigo: "CAM-01", nombre: "Cama norte", baja: null }, { codigo: "CAM-02", nombre: "Vieja", baja: CIERRE }],
    lotes: [{ codigo: "LOT-01", nombre: "Ponedoras", cierre: null }, { codigo: "LOT-02", nombre: "Vendidas", cierre: CIERRE }]
  };

  describir("Dosificación: lugares", () => {
    probar("solo los activos, agrupados y por código", () => {
      esperarQue(lugaresActivos(datos).map((g) => [g.titulo, g.lugares.map((l) => l.codigo).join()])).seaIgualA([
        ["Árboles", "ARB-02,ARB-10"], ["Cultivos", "CUL-01,CUL-02"], ["Camas completas", "CAM-01"], ["Lotes de animales", "LOT-01"]
      ]);
    });
    probar("el cultivo dice su cama o que está en semillero", () => {
      esperarQue(lugaresActivos(datos)[1].lugares.map((l) => l.detalle)).seaIgualA(["Cama norte", "En semillero"]);
    });
    probar("un grupo sin lugares no sale", () => {
      esperarQue(lugaresActivos({ ...datos, cultivos: [], camas: [], lotes: [] }).map((g) => g.titulo)).seaIgualA(["Árboles"]);
    });
    probar("el buscador no mira tildes ni mayúsculas, y encuentra el código", () => {
      const limon = { codigo: "ARB-02", nombre: "Limón", detalle: "Entrada" };
      esperarQue(["LIMON", "arb-02", "entr", "", "papayo"].map((t) => coincideLugar(limon, t))).seaIgualA([true, true, true, true, false]);
    });
    probar("ruta del formulario de cada lugar", () => {
      esperarQue(["ARB-05", "CUL-01", "CAM-01", "LOT-01"].map(rutaConMezcla)).seaIgualA([
        "#/arboles/ARB-05/registrar/mezcla", "#/huerta/CUL-01/aplicar/mezcla", "#/huerta/CAM-01/aplicar/mezcla", "#/animales/LOT-01/aplicar/mezcla"
      ]);
    });
  });

  const HOY = "2026-12-19";
  const aplicacion = (id, fecha, arbolOCultivo, cambios) => ({
    id, fecha, arbolOCultivo, codigoInsumo: null, labor: null, plagaOMotivo: null, dosisUsada: null, cantidadGastada: null, unidad: null,
    aguaLitros: null, quienAplico: null, observaciones: null, creado: `${fecha}T08:00:00`, ...cambios
  });
  const filas = filasHistorial({
    ...datos, insumos: INSUMOS_SEMILLA,
    aplicaciones: [
      aplicacion("A", "2025-12-30", "ARB-02", { codigoInsumo: "FIT-002", cantidadGastada: 500, unidad: "ml", plagaOMotivo: "Pulgón" }),
      aplicacion("B", "2026-11-19", "CUL-01", { codigoInsumo: "FIT-002", cantidadGastada: 1, unidad: "L" }),
      aplicacion("C", "2026-11-20", "CAM-01", { codigoInsumo: "FER-001" }),
      aplicacion("D", "2026-12-01", "ARB-10", { labor: "Poda", quienAplico: "Saúl" }),
      aplicacion("E", "2026-12-19", "LOT-01", { producto: "Newcastle", clase: "vacuna" }),
      aplicacion("F", "2026-12-19", "ARB-03", { codigoInsumo: "FIT-099", cantidadGastada: 3, observaciones: "Con viento", creado: "2026-12-19T09:00:00" })
    ]
  });
  const SIN = { texto: "", fecha: "todo", desde: "", hasta: "", insumo: "todos", modulo: "todos", lugar: "todos", actividad: "todos" };
  const ids = (filtros) => filtrarHistorial(filas, { ...SIN, ...filtros }, HOY).map((f) => f.aplicacion.id).join("");

  describir("Dosificación: historial", () => {
    probar("de la más reciente a la más antigua, con su nombre, su lugar y su actividad", () => {
      esperarQue(filas.map((f) => [f.aplicacion.id, f.nombre, f.lugar.nombre, f.modulo, f.actividad, f.borrado])).seaIgualA([
        ["F", "FIT-099", "Seco", "arboles", "plagas", true], ["E", "Newcastle", "Ponedoras", "animales", "salud", false],
        ["D", "Poda", "Papayo", "arboles", "labor", false], ["C", "Tierra de diatomeas", "Cama norte", "huerta", "fertilizar", false],
        ["B", "Alisín", "Tomate", "huerta", "plagas", false], ["A", "Alisín", "Limón", "arboles", "plagas", false]
      ]);
    });
    probar("filtros de fecha", () => {
      esperarQue(["todo", "mes", "dias30", "anio"].map((fecha) => ids({ fecha }))).seaIgualA(["FEDCBA", "FED", "FEDC", "FEDCB"]);
      const rango = (desde, hasta) => ids({ fecha: "rango", desde, hasta });
      esperarQue([rango("2026-11-20", "2026-12-01"), rango("", "2026-11-19"), rango("2026-12-01", ""), rango("", "")]).seaIgualA(["DC", "BA", "FED", "FEDCBA"]);
    });
    probar("«desde» posterior a «hasta» es un error, solo con un rango", () => {
      const error = (fecha, desde, hasta) => errorDeRango({ fecha, desde, hasta }) !== null;
      esperarQue([error("rango", "2026-12-02", "2026-12-01"), error("rango", "2026-12-01", "2026-12-01"), error("rango", "2026-12-02", ""), error("todo", "2026-12-02", "2026-12-01")])
        .seaIgualA([true, false, false, false]);
    });
    probar("filtros de insumo, módulo, lugar y actividad, también combinados", () => {
      esperarQue([ids({ insumo: "FIT-002" }), ids({ modulo: "huerta" }), ids({ lugar: "ARB-02" }), ids({ actividad: "plagas" }), ids({ actividad: "salud" })]).seaIgualA(["BA", "CB", "A", "FBA", "E"]);
      esperarQue([ids({ insumo: "FIT-002", modulo: "huerta" }), ids({ actividad: "plagas", fecha: "anio" }), ids({ insumo: "FIT-002", lugar: "ARB-10" })]).seaIgualA(["B", "FB", ""]);
    });
    probar("el buscador mira producto, código, lugar, motivo, quién aplicó y observaciones", () => {
      esperarQue(["alisin", "fer-001", "cama norte", "PULGON", "saul", "viento", "newcastle", "arb-10"].map((texto) => ids({ texto }))).seaIgualA(["BA", "C", "C", "A", "D", "F", "E", "D"]);
    });
    probar("grupos por mes", () => {
      esperarQue(agruparPorMes(filas).map((m) => [m.titulo, m.filas.length])).seaIgualA([["Diciembre de 2026", 3], ["Noviembre de 2026", 2], ["Diciembre de 2025", 1]]);
    });
    probar("totales: 500 ml y 1 L son 1,5 L; lo que no tiene cantidad se cuenta; labores y otros productos no salen", () => {
      esperarQue(totalesPorInsumo(filas)).seaIgualA([
        { codigo: "FIT-002", nombre: "Alisín", borrado: false, veces: 2, cantidades: [{ cantidad: 1.5, unidad: "L" }], sinCantidad: 0 },
        { codigo: "FIT-099", nombre: "FIT-099", borrado: true, veces: 1, cantidades: [{ cantidad: 3, unidad: null }], sinCantidad: 0 },
        { codigo: "FER-001", nombre: "Tierra de diatomeas", borrado: false, veces: 1, cantidades: [], sinCantidad: 1 }
      ]);
    });
    probar("las unidades que no se pueden sumar salen aparte", () => {
      const gasto = (cantidadGastada, unidad) => ({ aplicacion: { codigoInsumo: "X", cantidadGastada, unidad }, nombre: "X", borrado: false });
      const [{ cantidades }] = totalesPorInsumo([gasto(300, "g"), gasto(0.5, "kg"), gasto(2, "ml"), gasto(1, "unidad"), gasto(0.1, "kg")]);
      esperarQue(cantidades).seaIgualA([{ cantidad: 900, unidad: "g" }, { cantidad: 2, unidad: "ml" }, { cantidad: 1, unidad: "unidad" }]);
    });
    probar("dice si descontó de la bodega, o por qué no", () => {
      const insumo = { codigo: "FIT-002", cantidadEnBodega: 2, unidad: "L", conteoBodega: "2026-12-10T08:00:00" };
      const texto = (fecha, cantidadGastada, unidad, cambios = {}) =>
        textoDescuento({ insumo: { ...insumo, ...cambios }, aplicacion: aplicacion("Z", fecha, "ARB-02", { codigoInsumo: "FIT-002", cantidadGastada, unidad }) });
      esperarQue(texto("2026-12-15", 500, "ml")).sea("Descontó 0,5 L de la bodega.");
      esperarQue([texto("2026-12-01", 500, "ml"), texto("2026-12-15", null, "ml"), texto("2026-12-15", 1, null), texto("2026-12-15", 1, "kg"), texto("2026-12-15", 1, "L", { cantidadEnBodega: null })]
        .map((t) => t.replace("No descontó de la bodega: ", ""))).seaIgualA([
        "es anterior al último conteo.", "no tiene cantidad gastada.", "la cantidad no tiene unidad.",
        "su unidad no se puede convertir a la del insumo.", "no llevas la cuenta de este insumo."
      ]);
      esperarQue(textoDescuento(filas[0])).seaNulo();
    });
  });
})();

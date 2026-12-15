/* pruebas/modelo-insumos.prueba.js
   Reglas puras de Insumos con los 23 insumos de la semilla y "hoy" fijo en 2026-12-14 (casos de SPEC 01). */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const { VEREDICTOS, fechaVencimiento, estadoVencimiento, tieneAlerta, siguienteCodigo, validarInsumo, pasaFiltros } = Raiz.insumos.modelo;

  const HOY = new Date(2026, 11, 14);
  const SIN_FILTROS = { texto: "", veredicto: "todos", soloAlerta: false };

  const filasCon = (dias) => INSUMOS_SEMILLA.map((insumo) => ({ insumo, estado: estadoVencimiento(insumo, dias, HOY) }));
  const codigosQuePasan = (filtros, dias = 30) =>
    filasCon(dias).filter((fila) => pasaFiltros(fila, { ...SIN_FILTROS, ...filtros })).map((f) => f.insumo.codigo);
  const codigosEn = (estado, dias) => filasCon(dias).filter((f) => f.estado === estado).map((f) => f.insumo.codigo);

  // Un insumo completo como lo entrega el formulario (vacíos en null)
  const datosValidos = (cambios = {}) => ({
    codigo: "INS-24", nombre: "Caldo bordelés", presentacion: null, tipo: null, veredicto: "usar",
    composicion: null, registro: null, registroIca: null, vencimiento: null, vencimientoTexto: null,
    paraQueSirve: null, controlaPreviene: null, dondeSeUsa: null, dosis: null, comoAplicar: null,
    carenciaReentrada: null, precauciones: null, cantidadEnBodega: null, unidad: null, fechaCompra: null,
    precioCop: null, lugarCompra: null, notas: null, ...cambios
  });

  describir("Modelo de Insumos", () => {
    describir("Semilla", () => {
      probar("trae 23 insumos", () => {
        esperarQue(INSUMOS_SEMILLA.length).sea(23);
      });
    });

    describir("Búsqueda y filtros (SPEC 01)", () => {
      probar('buscar "arriera" muestra INS-01, INS-03, INS-04, INS-12 e INS-15', () => {
        esperarQue(codigosQuePasan({ texto: "arriera" })).seaIgualA(["INS-01", "INS-03", "INS-04", "INS-12", "INS-15"]);
      });
      probar('buscar "lulo" muestra INS-02, INS-05 e INS-14', () => {
        esperarQue(codigosQuePasan({ texto: "lulo" })).seaIgualA(["INS-02", "INS-05", "INS-14"]);
      });
      probar("la búsqueda ignora mayúsculas, tildes y espacios de los lados", () => {
        esperarQue(codigosQuePasan({ texto: "  ARRÍERA " })).seaIgualA(codigosQuePasan({ texto: "arriera" }));
      });
      probar("sin texto ni filtros pasan los 23", () => {
        esperarQue(codigosQuePasan({}).length).sea(23);
      });
      probar('el filtro "No usar" muestra INS-03, INS-07, INS-08, INS-09 e INS-15', () => {
        esperarQue(codigosQuePasan({ veredicto: "noUsar" })).seaIgualA(["INS-03", "INS-07", "INS-08", "INS-09", "INS-15"]);
      });
      probar('"Solo con alerta" con 30 días deja los vencidos y por vencer', () => {
        esperarQue(codigosQuePasan({ soloAlerta: true })).seaIgualA(["INS-09", "INS-10", "INS-11", "INS-14"]);
      });
      probar("los filtros se combinan: arriera + No usar", () => {
        esperarQue(codigosQuePasan({ texto: "arriera", veredicto: "noUsar" })).seaIgualA(["INS-03", "INS-15"]);
      });
    });

    describir("Vencimiento (hoy = 2026-12-14)", () => {
      probar("con 30 días, INS-09, INS-10 e INS-11 están vencidos", () => {
        esperarQue(codigosEn("vencido", 30)).seaIgualA(["INS-09", "INS-10", "INS-11"]);
      });
      probar("con 30 días, INS-14 (2026-12) está por vencer", () => {
        esperarQue(codigosEn("porVencer", 30)).seaIgualA(["INS-14"]);
      });
      probar("con 365 días, se suman INS-12, INS-13, INS-19 e INS-20 como por vencer", () => {
        esperarQue(codigosEn("porVencer", 365)).seaIgualA(["INS-12", "INS-13", "INS-14", "INS-19", "INS-20"]);
      });
      probar("con 365 días, INS-06 (2027-12) sigue vigente", () => {
        esperarQue(INSUMOS_SEMILLA.find((i) => i.codigo === "INS-06").vencimiento).sea("2027-12");
        esperarQue(codigosEn("vigente", 365)).contenga("INS-06");
      });
      probar("AAAA-MM vence el último día del mes", () => {
        esperarQue(fechaVencimiento("2026-12")).seaIgualA(new Date(2026, 11, 31));
        esperarQue(fechaVencimiento("2028-02")).seaIgualA(new Date(2028, 1, 29));
      });
      probar("AAAA-MM del mes actual está por vencer, no vencido", () => {
        esperarQue(estadoVencimiento({ vencimiento: "2026-12" }, 30, HOY)).sea("porVencer");
        esperarQue(estadoVencimiento({ vencimiento: "2026-11" }, 30, HOY)).sea("vencido");
      });
      probar("vence hoy → por vencer; venció ayer → vencido", () => {
        esperarQue(estadoVencimiento({ vencimiento: "2026-12-14" }, 30, HOY)).sea("porVencer");
        esperarQue(estadoVencimiento({ vencimiento: "2026-12-13" }, 30, HOY)).sea("vencido");
      });
      probar("el último día de la anticipación cuenta como por vencer", () => {
        esperarQue(estadoVencimiento({ vencimiento: "2027-01-13" }, 30, HOY)).sea("porVencer");
        esperarQue(estadoVencimiento({ vencimiento: "2027-01-14" }, 30, HOY)).sea("vigente");
      });
      probar("sin fecha o con fecha ilegible → sinFecha", () => {
        esperarQue(estadoVencimiento({ vencimiento: null }, 30, HOY)).sea("sinFecha");
        esperarQue(estadoVencimiento({ vencimiento: "13/08/2028" }, 30, HOY)).sea("sinFecha");
      });
      probar("tieneAlerta solo para vencido y por vencer", () => {
        esperarQue(["vencido", "porVencer", "vigente", "sinFecha"].map(tieneAlerta)).seaIgualA([true, true, false, false]);
      });
    });

    describir("Código siguiente", () => {
      probar("con la semilla propone INS-24", () => {
        esperarQue(siguienteCodigo(INSUMOS_SEMILLA)).sea("INS-24");
      });
      probar("sin insumos propone INS-01", () => {
        esperarQue(siguienteCodigo([])).sea("INS-01");
      });
      probar("sigue al mayor número, no al último de la lista", () => {
        esperarQue(siguienteCodigo([{ codigo: "INS-100" }, { codigo: "INS-07" }])).sea("INS-101");
      });
      probar("ignora códigos con otro formato", () => {
        esperarQue(siguienteCodigo([{ codigo: "INS-05" }, { codigo: "ARB-99" }])).sea("INS-06");
      });
    });

    describir("Validación", () => {
      probar("un insumo completo no tiene errores", () => {
        esperarQue(validarInsumo(datosValidos(), { nuevo: true, codigoExiste: false })).seaIgualA({});
      });
      probar("código repetido es error (INS-24 ya existe)", () => {
        esperarQue(validarInsumo(datosValidos(), { nuevo: true, codigoExiste: true }).codigo)
          .sea("Ya existe un insumo con el código INS-24.");
      });
      probar("código vacío o con otro formato es error", () => {
        esperarQue(validarInsumo(datosValidos({ codigo: null }), { nuevo: true, codigoExiste: false }).codigo).sea("Escribe un código.");
        esperarQue(Object.keys(validarInsumo(datosValidos({ codigo: "INS-4" }), { nuevo: true, codigoExiste: false }))).seaIgualA(["codigo"]);
      });
      probar("al editar, el código no se valida", () => {
        esperarQue(validarInsumo(datosValidos({ codigo: "otro" }), { nuevo: false, codigoExiste: true })).seaIgualA({});
      });
      probar("nombre y veredicto son obligatorios", () => {
        const errores = validarInsumo(datosValidos({ nombre: null, veredicto: "talVez" }), { nuevo: true, codigoExiste: false });
        esperarQue(Object.keys(errores).sort()).seaIgualA(["nombre", "veredicto"]);
      });
      probar("vencimiento acepta AAAA-MM-DD y AAAA-MM, y rechaza lo demás", () => {
        const opciones = { nuevo: true, codigoExiste: false };
        esperarQue(validarInsumo(datosValidos({ vencimiento: "2028-08-13" }), opciones)).seaIgualA({});
        esperarQue(validarInsumo(datosValidos({ vencimiento: "2028-08" }), opciones)).seaIgualA({});
        esperarQue(Object.keys(validarInsumo(datosValidos({ vencimiento: "2028-13" }), opciones))).seaIgualA(["vencimiento"]);
      });
      probar("fecha de compra exige día", () => {
        esperarQue(Object.keys(validarInsumo(datosValidos({ fechaCompra: "2026-12" }), { nuevo: true, codigoExiste: false }))).seaIgualA(["fechaCompra"]);
      });
      probar("cantidad negativa, precio con decimales y unidad desconocida son errores", () => {
        const errores = validarInsumo(datosValidos({ cantidadEnBodega: "-1", precioCop: "45000.5", unidad: "litros" }), { nuevo: true, codigoExiste: false });
        esperarQue(Object.keys(errores).sort()).seaIgualA(["cantidadEnBodega", "precioCop", "unidad"]);
      });
      probar("cantidad con decimales y precio entero son válidos", () => {
        esperarQue(validarInsumo(datosValidos({ cantidadEnBodega: "0.5", precioCop: "45000", unidad: "L" }), { nuevo: true, codigoExiste: false })).seaIgualA({});
      });
      probar("hay 5 veredictos con sus etiquetas", () => {
        esperarQue(Object.values(VEREDICTOS)).seaIgualA(["Usar", "Último recurso", "Solo casa", "Solo potreros", "No usar"]);
      });
    });
  });
})();

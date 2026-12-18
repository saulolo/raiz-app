/* pruebas/migracion-insumos.prueba.js
   Migración pura de los insumos INS-NN a los códigos por categoría (SPEC 06), con la semilla vieja
   (INSUMOS_VIEJOS) más una Gallinaza de ejemplo, aplicaciones, alimento y fotos guardadas. */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const { TABLA_MIGRACION, planearMigracion, quedanCodigosViejos, finDeMes, rutaFoto } = Raiz.insumos.migracion;

  const AHORA = "2026-12-14T10:00:00";
  const copia = (x) => JSON.parse(JSON.stringify(x));

  // Como la guardó la app: con la ruta de foto reescrita por la semilla y con creado
  const sembrados = () => copia(INSUMOS_VIEJOS).map((i) => ({
    ...i, foto: i.foto.replace(/^fotos\//, "fotos/insumos/"), fotoId: null,
    creado: "2026-12-14T16:46:00", actualizado: "2026-12-14T16:46:00"
  }));

  const gallinaza = () => ({
    codigo: "INS-24", nombre: "Gallinaza Agricola", presentacion: "Abono Orgánico granulado", tipo: "Bolsa sin etiqueta",
    veredicto: "usar", composicion: null, registro: "Sin registro", registroIca: null,
    vencimiento: "2027-12-17", vencimientoTexto: "17/12/2026", paraQueSirve: null, controlaPreviene: null,
    dondeSeUsa: "Frutales (todos), huerta, semilleros y trasplantes.", dosis: null, comoAplicar: null,
    carenciaReentrada: null, precauciones: null, cantidadEnBodega: 1, unidad: "kg", fechaCompra: "2026-11-01",
    precioCop: 3000, lugarCompra: "Vivero Versalles", notas: null, foto: null, fotoId: "insumo:INS-24",
    creado: "2026-12-17T17:46:59", actualizado: "2026-12-17T17:55:00"
  });

  const datosCompletos = () => ({
    insumos: [...sembrados(), gallinaza()],
    aplicaciones: [
      { id: "APL:1", arbolOCultivo: "ARB-01", codigoInsumo: "INS-01", revisionId: "ARB-01:2026-12-17T16:25:11" },
      { id: "APL:2", arbolOCultivo: "CUL-01", codigoInsumo: "INS-05" },
      { id: "APL:3", arbolOCultivo: "LOT-01", codigoInsumo: "INS-08", clase: "otro" },
      { id: "APL:4", arbolOCultivo: "LOT-01", codigoInsumo: null, producto: "Ivermectina" }
    ],
    alimentos: [
      { id: "ALM:1", tipo: "entrada", codigoInsumo: "INS-18" },
      { id: "ALM:2", tipo: "conteo" }
    ],
    fotos: [
      { id: "insumo:INS-24", blob: "B24", fecha: "2026-12-17T17:46:59" },
      { id: "arbol:ARB-05", blob: "B5", fecha: "2026-12-15T10:00:00" }
    ]
  });

  const guardados = (plan, almacen) => plan.guardar.filter((g) => g.almacen === almacen).map((g) => g.registro);
  const insumo = (plan, codigo) => guardados(plan, "insumos").find((i) => i.codigo === codigo);

  describir("Migración de Insumos (SPEC 06)", () => {
    const plan = planearMigracion(datosCompletos(), AHORA);

    describir("Los 23 de la semilla más Gallinaza", () => {
      probar("no hay desconocidos y se migran los 24", () => {
        esperarQue(plan.desconocidos).seaIgualA([]);
        esperarQue(plan.migrados).sea(24);
        esperarQue(guardados(plan, "insumos").length).sea(24);
      });
      probar("cada insumo recibe el código, la categoría, el subtipo y el tipo de la tabla, y ningún estado", () => {
        for (const [viejo, regla] of Object.entries(TABLA_MIGRACION)) {
          const migrado = insumo(plan, regla.codigo);
          esperarQue([viejo, migrado.categoria, migrado.subtipo, migrado.tipo, "estado" in migrado])
            .seaIgualA([viejo, regla.categoria, regla.subtipo, regla.tipo, false]);
        }
      });
      probar("se borra cada llave vieja y no queda ningún INS- en lo que se guarda", () => {
        esperarQue(plan.eliminar.filter((e) => e.almacen === "insumos").length).sea(24);
        esperarQue(JSON.stringify(plan.guardar)).noContenga("INS-");
      });
      probar("INS-01 queda como FIT-001 con el mismo creado, dosis y precauciones", () => {
        const antes = sembrados()[0];
        const fit001 = insumo(plan, "FIT-001");
        esperarQue([fit001.creado, fit001.dosis, fit001.precauciones]).seaIgualA([antes.creado, antes.dosis, antes.precauciones]);
        esperarQue(fit001.actualizado).sea(AHORA);
        esperarQue(fit001.foto).sea("fotos/insumos/FIT-001.jpg");
      });
      probar("los campos registroIca y vencimientoTexto desaparecen", () => {
        esperarQue(guardados(plan, "insumos").some((i) => "registroIca" in i || "vencimientoTexto" in i)).seaFalso();
      });
      probar("FIT-002 tiene registro \"ICA registro de venta 4356 · categoría IV\"", () => {
        esperarQue(insumo(plan, "FIT-002").registro).sea("ICA registro de venta 4356 · categoría IV");
      });
      probar("un número ICA que no está en el registro se agrega al final", () => {
        const datos = { insumos: [{ ...sembrados()[1], registro: "Etiqueta vieja", registroIca: "4356" }] };
        esperarQue(insumo(planearMigracion(datos, AHORA), "FIT-002").registro).sea("Etiqueta vieja · ICA 4356");
      });
      probar("FIT-005 vence el 2028-02-29 y DES-001 el 2027-12-31", () => {
        esperarQue(insumo(plan, "FIT-005").vencimiento).sea("2028-02-29");
        esperarQue(insumo(plan, "DES-001").vencimiento).sea("2027-12-31");
      });
      probar("FER-001 de la semilla tiene \"Empacada 06/03/2025\" en elaboración / lote", () => {
        esperarQue(insumo(plan, "FER-001").elaboracionLote).sea("Empacada 06/03/2025");
      });
      probar("con vencimiento, el texto de etiqueta se descarta salvo en los marcados \"sí\"", () => {
        esperarQue(insumo(plan, "FIT-004").elaboracionLote).seaNulo();
        esperarQue(insumo(plan, "FER-008").elaboracionLote).sea("17/12/2026");
        const forza = { ...sembrados()[19], vencimiento: "2027-02-03", vencimientoTexto: "03-08-2025 Lote 143" };
        esperarQue(insumo(planearMigracion({ insumos: [forza] }, AHORA), "FER-004").elaboracionLote).sea("03-08-2025 Lote 143");
      });
      probar("FIT-001 tiene notas que empiezan con \"Tipo anterior: Adhesivo atrapa insectos\"", () => {
        esperarQue(insumo(plan, "FIT-001").notas.startsWith("Tipo anterior: Adhesivo atrapa insectos")).seaVerdadero();
      });
      probar("el tipo anterior va antes de las notas que había, con un salto de línea", () => {
        const datos = { insumos: [{ ...sembrados()[0], notas: "Comprado en Rionegro" }] };
        esperarQue(insumo(planearMigracion(datos, AHORA), "FIT-001").notas).sea("Tipo anterior: Adhesivo atrapa insectos\nComprado en Rionegro");
      });
      probar("el dondeSeUsa de FIT-001 y el comoAplicar de FER-002 son los textos nuevos", () => {
        esperarQue(insumo(plan, "FIT-001").dondeSeUsa)
          .sea("Cítricos ARB-01, ARB-03, ARB-05, ARB-07, ARB-09, ARB-12 · aguacates ARB-08, ARB-14 · huerta (trampas)");
        esperarQue(insumo(plan, "DES-004").dondeSeUsa).sea("Ninguno. Lo reemplaza la creolina (DES-005)");
        esperarQue(insumo(plan, "FER-002").comoAplicar).contenga("(ARB-03, ARB-05, ARB-12)");
      });
      probar("un texto editado por el usuario queda tal cual", () => {
        const datos = { insumos: [{ ...sembrados()[0], dondeSeUsa: "Solo en los cítricos de abajo" }] };
        esperarQue(insumo(planearMigracion(datos, AHORA), "FIT-001").dondeSeUsa).sea("Solo en los cítricos de abajo");
      });
      probar("ultimosCodigos queda en FER 8, FIT 11 y DES 5, y se guarda con migracionInsumos", () => {
        esperarQue(plan.ultimosCodigos).seaIgualA({ FER: 8, FIT: 11, DES: 5 });
        esperarQue(guardados(plan, "ajustes")).seaIgualA([
          { clave: "ultimosCodigosInsumo", valor: { FER: 8, FIT: 11, DES: 5 } },
          { clave: "migracionInsumos", valor: AHORA }
        ]);
      });
      probar("sin INS-08 la migración no se detiene y DES-003 queda reservado", () => {
        const datos = { insumos: sembrados().filter((i) => i.codigo !== "INS-08") };
        const sinAcido = planearMigracion(datos, AHORA);
        esperarQue(sinAcido.desconocidos).seaIgualA([]);
        esperarQue(sinAcido.migrados).sea(22);
        esperarQue(sinAcido.ultimosCodigos.DES).sea(5);
      });
      probar("reconoce INS-21 por \"mezcla\" con el nombre real", () => {
        const datos = { insumos: [{ ...sembrados()[20], nombre: "Mezcla Producción" }] };
        esperarQue(insumo(planearMigracion(datos, AHORA), "FER-005").nombre).sea("Mezcla Producción");
      });
    });

    describir("Fuera del almacén insumos", () => {
      probar("aplicaciones de árbol, cultivo y lote pasan al código nuevo", () => {
        esperarQue(guardados(plan, "aplicaciones").map((a) => [a.id, a.codigoInsumo, a.arbolOCultivo]))
          .seaIgualA([["APL:1", "FIT-001", "ARB-01"], ["APL:2", "FIT-005", "CUL-01"], ["APL:3", "DES-003", "LOT-01"]]);
        esperarQue(guardados(plan, "aplicaciones")[0].revisionId).sea("ARB-01:2026-12-17T16:25:11");
      });
      probar("una aplicación sin insumo de la tabla no se toca", () => {
        esperarQue(guardados(plan, "aplicaciones").some((a) => a.id === "APL:4")).seaFalso();
      });
      probar("la entrada de alimento con insumo pasa al código nuevo", () => {
        esperarQue(guardados(plan, "alimentos")).seaIgualA([{ id: "ALM:1", tipo: "entrada", codigoInsumo: "FER-002" }]);
      });
      probar("la foto guardada se copia con el id nuevo y se borra la vieja", () => {
        esperarQue(guardados(plan, "fotos")).seaIgualA([{ id: "insumo:FER-008", blob: "B24", fecha: "2026-12-17T17:46:59" }]);
        esperarQue(plan.eliminar).contenga(plan.eliminar.find((e) => e.almacen === "fotos" && e.clave === "insumo:INS-24"));
        esperarQue(insumo(plan, "FER-008").fotoId).sea("insumo:FER-008");
        esperarQue(insumo(plan, "FER-008").foto).seaNulo();
      });
      probar("una foto insumo:INS-NN sin fotoId en el insumo también se mueve", () => {
        const datos = { insumos: [sembrados()[0]], fotos: [{ id: "insumo:INS-01", blob: "B1" }] };
        const conFoto = planearMigracion(datos, AHORA);
        esperarQue(guardados(conFoto, "fotos")).seaIgualA([{ id: "insumo:FIT-001", blob: "B1" }]);
        esperarQue(insumo(conFoto, "FIT-001").fotoId).sea("insumo:FIT-001");
      });
      probar("las fotos de otros módulos no se tocan", () => {
        esperarQue(JSON.stringify(plan.eliminar)).noContenga("arbol:ARB-05");
      });
    });

    describir("Desconocidos: detienen todo", () => {
      probar("un insumo que no está en la tabla no cambia nada y se lista", () => {
        const datos = datosCompletos();
        datos.insumos.push({ codigo: "INS-25", nombre: "Caldo bordelés" });
        const detenido = planearMigracion(datos, AHORA);
        esperarQue(detenido.guardar).seaIgualA([]);
        esperarQue(detenido.eliminar).seaIgualA([]);
        esperarQue(detenido.desconocidos).seaIgualA([{ codigo: "INS-25", nombre: "Caldo bordelés", motivo: "No está en la tabla" }]);
      });
      probar("un INS-05 con otro nombre es desconocido", () => {
        const datos = { insumos: [{ ...sembrados()[4], nombre: "Caldo bordelés" }] };
        esperarQue(planearMigracion(datos, AHORA).desconocidos.map((d) => d.codigo)).seaIgualA(["INS-05"]);
      });
      probar("una aplicación con un código viejo fuera de la tabla es desconocida", () => {
        const datos = { insumos: [], aplicaciones: [{ id: "APL:9", codigoInsumo: "INS-30" }] };
        esperarQue(planearMigracion(datos, AHORA).desconocidos.map((d) => d.codigo)).seaIgualA(["INS-30"]);
      });
      probar("si el código nuevo ya existe, el viejo es desconocido (no se pisa)", () => {
        const datos = { insumos: [{ ...sembrados()[0] }, { codigo: "FIT-001", nombre: "Sáfertac" }] };
        esperarQue(planearMigracion(datos, AHORA).desconocidos)
          .seaIgualA([{ codigo: "INS-01", nombre: "Sáfertac", motivo: "Ya existe un insumo FIT-001" }]);
      });
    });

    describir("Ayudantes", () => {
      probar("quedanCodigosViejos mira insumos, aplicaciones y alimentos", () => {
        esperarQue(quedanCodigosViejos({ insumos: [{ codigo: "FIT-001" }] })).seaFalso();
        esperarQue(quedanCodigosViejos({ insumos: [{ codigo: "FIT-001" }], aplicaciones: [{ codigoInsumo: "INS-01" }] })).seaVerdadero();
        esperarQue(quedanCodigosViejos({ alimentos: [{ codigoInsumo: "INS-18" }] })).seaVerdadero();
        esperarQue(quedanCodigosViejos({ insumos: [{ codigo: "INS-24" }] })).seaVerdadero();
      });
      probar("finDeMes pasa AAAA-MM al último día y deja lo demás", () => {
        esperarQue([finDeMes("2028-02"), finDeMes("2027-12"), finDeMes("2026-04"), finDeMes("2028-08-13"), finDeMes(null)])
          .seaIgualA(["2028-02-29", "2027-12-31", "2026-04-30", "2028-08-13", null]);
      });
      probar("rutaFoto cambia solo las rutas de insumos INS-", () => {
        esperarQue(rutaFoto("fotos/INS-04.jpg", "FIT-004")).sea("fotos/insumos/FIT-004.jpg");
        esperarQue(rutaFoto("fotos/insumos/INS-04.jpg", "FIT-004")).sea("fotos/insumos/FIT-004.jpg");
        esperarQue(rutaFoto("mis-fotos/trompa.png", "FIT-004")).sea("mis-fotos/trompa.png");
        esperarQue(rutaFoto(null, "FIT-004")).seaNulo();
      });
      probar("migrar dos veces da lo mismo: lo ya migrado no se vuelve a tocar", () => {
        const migrados = guardados(plan, "insumos");
        const otraVez = planearMigracion({ insumos: migrados, aplicaciones: guardados(plan, "aplicaciones") }, AHORA);
        esperarQue(otraVez.migrados).sea(0);
        esperarQue(otraVez.guardar.filter((g) => g.almacen !== "ajustes")).seaIgualA([]);
      });
    });
  });
})();

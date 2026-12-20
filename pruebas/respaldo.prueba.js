/* pruebas/respaldo.prueba.js
   Partes puras del respaldo: validarRespaldo, armarRespaldo, prepararImportacion (con la migración de insumos de
   SPEC 06 para las versiones 1 a 4) y las celdas y el archivo CSV. */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const { validarRespaldo, armarRespaldo, prepararImportacion, migrarRespaldo } = Raiz.respaldo.json;
  const { planearMigracion } = Raiz.insumos.migracion;
  const {
    celdaCsv, armarCsv, armarCsvArboles, armarCsvHuerta, armarCsvAnimales, armarCsvAplicaciones, COLUMNAS_CSV, COLUMNAS_CSV_ARBOLES, COLUMNAS_CSV_HUERTA, COLUMNAS_CSV_ANIMALES
  } = Raiz.respaldo.csv;
  const { VEREDICTOS } = Raiz.insumos.modelo;

  // Respaldo mínimo válido, con la forma de los que exporta la app
  const respaldo = (cambios = {}) => ({
    app: "raiz",
    version: 1,
    exportado: "2026-12-14T10:00:00",
    insumos: [{ codigo: "INS-01", nombre: "Sáfertac" }],
    fotos: [{ id: "insumo:INS-01", tipo: "image/jpeg", fecha: "2026-12-01T08:00:00", base64: "AAAA" }],
    ajustes: [{ clave: "diasPorVencer", valor: 30 }, { clave: "semillaCargada", valor: "2026-12-01T08:00:00" }],
    ...cambios
  });

  // Respaldo de versión 2: agrega árboles, revisiones y aplicaciones
  const respaldo2 = (cambios = {}) => respaldo({
    version: 2,
    arboles: [{ codigo: "ARB-01", nombre: "Limón aguardientero" }],
    revisiones: [{ id: "ARB-01:2026-12-15T10:00:00", codigoArbol: "ARB-01", fecha: "2026-12-15", plagas: [], creado: "2026-12-15T10:00:00" }],
    aplicaciones: [{ id: "APL:1", fecha: "2026-12-15", creado: "2026-12-15T10:00:00" }],
    ...cambios
  });

  // Respaldo de versión 3: agrega la huerta
  const respaldo3 = (cambios = {}) => respaldo2({
    version: 3,
    camas: [{ codigo: "CAM-01", nombre: "Cama de arriba" }],
    cultivos: [{ codigo: "CUL-01", especie: "lechuga", codigoCama: "CAM-01", fechaSiembra: "2026-12-01" }],
    revisionesCultivo: [{ id: "CUL-01:2026-12-15T10:00:00", codigoCultivo: "CUL-01", fecha: "2026-12-15", plagas: [], creado: "2026-12-15T10:00:00" }],
    cosechas: [{ id: "COS:1", codigoCultivo: "CUL-01", fecha: "2026-12-15", cantidad: 1.5, unidad: "kg", creado: "2026-12-15T10:00:00" }],
    tareas: [{ codigo: "TAR-01", texto: "Regar", referencia: null, fecha: null, hechas: ["2026-12-15"] }],
    ...cambios
  });
  const HUERTA = ["camas", "cultivos", "revisionesCultivo", "cosechas", "tareas"];

  // Respaldo de versión 4: agrega los animales, con una tarea y una aplicación suyas en los almacenes compartidos
  const respaldo4 = (cambios = {}) => respaldo3({
    version: 4,
    aplicaciones: [...respaldo2().aplicaciones, { id: "APL:2", arbolOCultivo: "LOT-01", producto: "Newcastle", fecha: "2026-12-16", creado: "2026-12-16T10:00:00" }],
    tareas: [...respaldo3().tareas, { codigo: "TAN-01", texto: "Cambiar la cama", referencia: "animales", fecha: "2026-12-16", hechas: [] }],
    lotes: [{ codigo: "LOT-01", nombre: "Gallinas", especie: "gallina", raciones: [] }],
    movimientos: [{ id: "MOV:1", codigoLote: "LOT-01", loteDestino: null, fecha: "2026-12-16", tipo: "compra", cantidad: 60, creado: "2026-12-16T10:00:00" }],
    revisionesLote: [{ id: "LOT-01:2026-12-16T10:00:00", codigoLote: "LOT-01", fecha: "2026-12-16", problemas: [], creado: "2026-12-16T10:00:00" }],
    posturas: [{ id: "LOT-01:2026-12-16", codigoLote: "LOT-01", fecha: "2026-12-16", cantidad: 0, creado: "2026-12-16T10:00:00" }],
    alimentos: [{ id: "ALI:1", codigoLote: "LOT-01", fecha: "2026-12-16", tipo: "entrada", kg: 40, creado: "2026-12-16T10:00:00" }],
    ...cambios
  });
  const ANIMALES = ["lotes", "movimientos", "revisionesLote", "posturas", "alimentos"];

  // Respaldo de versión 5: los insumos con categoría, subtipo y código por categoría
  const respaldo5 = (cambios = {}) => respaldo4({
    version: 5,
    insumos: [{ codigo: "FIT-001", categoria: "FIT", subtipo: "insecticida", nombre: "Sáfertac" }],
    fotos: [{ id: "insumo:FIT-001", tipo: "image/jpeg", fecha: "2026-12-01T08:00:00", base64: "AAAA" }],
    ajustes: [...respaldo().ajustes, { clave: "ultimosCodigosInsumo", valor: { FER: 8, FIT: 12, DES: 5 } }],
    ...cambios
  });

  describir("Respaldo JSON", () => {
    describir("validarRespaldo", () => {
      probar("un respaldo bien formado es válido", () => {
        esperarQue(validarRespaldo(respaldo())).seaNulo();
      });
      probar("rechaza lo que no es un objeto", () => {
        esperarQue(validarRespaldo(null)).sea("El archivo no tiene el formato de un respaldo.");
        esperarQue(validarRespaldo("texto")).sea("El archivo no tiene el formato de un respaldo.");
      });
      probar("rechaza un archivo de otra app", () => {
        esperarQue(validarRespaldo(respaldo({ app: "otra" }))).sea("Este archivo no es un respaldo de Raíz.");
      });
      probar("rechaza otra versión del formato", () => {
        esperarQue(validarRespaldo(respaldo({ version: 6 }))).contenga("versión 6");
      });
      probar("acepta las versiones 1 (sin árboles), 2 (con árboles), 3 (con huerta), 4 (con animales) y 5 (insumos por categoría)", () => {
        esperarQue(validarRespaldo(respaldo())).seaNulo();
        esperarQue(validarRespaldo(respaldo2())).seaNulo();
        esperarQue(validarRespaldo(respaldo3())).seaNulo();
        esperarQue(validarRespaldo(respaldo4())).seaNulo();
        esperarQue(validarRespaldo(respaldo5())).seaNulo();
      });
      probar("la versión 5 exige categoría y subtipo válidos y un código de su categoría", () => {
        const insumo = respaldo5().insumos[0];
        const con = (cambio) => validarRespaldo(respaldo5({ insumos: [{ ...insumo, ...cambio }] }));
        const mensaje = (codigo) => `Hay insumos sin categoría o subtipo válidos en el respaldo: ${codigo}.`;
        esperarQue(con({ categoria: null })).sea(mensaje("FIT-001"));
        esperarQue(con({ subtipo: "organico" })).sea(mensaje("FIT-001"));
        esperarQue(con({ estado: "perdido" })).seaNulo();
        esperarQue(con({ codigo: "INS-01" })).sea(mensaje("INS-01"));
        esperarQue(con({ codigo: "FER-001" })).sea(mensaje("FER-001"));
      });
      probar("las versiones 1 a 4 con un insumo fuera de la tabla de la migración no se importan y lo listan", () => {
        const conDesconocido = respaldo4({ insumos: [...respaldo4().insumos, { codigo: "INS-25", nombre: "Caldo bordelés" }] });
        esperarQue(validarRespaldo(conDesconocido))
          .sea("Este respaldo tiene insumos que no están en la tabla de la migración a los códigos nuevos: INS-25 (Caldo bordelés): No está en la tabla.");
        esperarQue(validarRespaldo(respaldo({ insumos: [{ codigo: "INS-05", nombre: "Otro" }] }))).contenga("INS-05 (Otro)");
      });
      probar("la versión 4 exige los animales completos y bien formados, y también revisa la huerta", () => {
        ANIMALES.forEach((a) => esperarQue(validarRespaldo(respaldo4({ [a]: undefined }))).sea("Al respaldo le faltan datos de los animales."));
        const danado = (almacen, cambio) => validarRespaldo(respaldo4({ [almacen]: [{ ...respaldo4()[almacen][0], ...cambio }] }));
        esperarQue(danado("lotes", { raciones: null })).sea("Hay lotes de animales dañados en el respaldo.");
        esperarQue(danado("movimientos", { cantidad: "60" })).sea("Hay entradas o salidas de animales dañadas en el respaldo.");
        esperarQue(danado("revisionesLote", { problemas: null })).sea("Hay revisiones de animales dañadas en el respaldo.");
        esperarQue(danado("posturas", { codigoLote: "" })).sea("Hay registros de huevos dañados en el respaldo.");
        esperarQue(danado("alimentos", { kg: null })).sea("Hay registros de alimento dañados en el respaldo.");
        esperarQue(validarRespaldo(respaldo4({ camas: [{}] }))).sea("Hay camas dañadas en el respaldo.");
      });
      probar("la versión 3 exige la huerta completa y bien formada", () => {
        HUERTA.forEach((a) => esperarQue(validarRespaldo(respaldo3({ [a]: undefined }))).sea("Al respaldo le faltan datos de la huerta."));
        esperarQue(validarRespaldo(respaldo3({ camas: [{ codigo: "CAM-01" }] }))).sea("Hay camas dañadas en el respaldo.");
        esperarQue(validarRespaldo(respaldo3({ cultivos: [{ codigo: "CUL-01" }] }))).sea("Hay cultivos dañados en el respaldo.");
        esperarQue(validarRespaldo(respaldo3({ revisionesCultivo: [{ id: "x" }] }))).sea("Hay revisiones de cultivos dañadas en el respaldo.");
        esperarQue(validarRespaldo(respaldo3({ cosechas: [{ ...respaldo3().cosechas[0], cantidad: "1,5" }] }))).sea("Hay cosechas dañadas en el respaldo.");
        esperarQue(validarRespaldo(respaldo3({ tareas: [null] }))).sea("Hay tareas dañadas en el respaldo.");
      });
      probar("la versión 3 también revisa los árboles", () => {
        esperarQue(validarRespaldo(respaldo3({ arboles: [{}] }))).sea("Hay árboles sin código en el respaldo.");
      });
      probar("la versión 2 exige árboles, revisiones y tratamientos bien formados", () => {
        esperarQue(validarRespaldo(respaldo({ version: 2 }))).sea("Al respaldo le faltan árboles, revisiones o tratamientos.");
        esperarQue(validarRespaldo(respaldo2({ arboles: [{ nombre: "Sin código" }] }))).sea("Hay árboles sin código en el respaldo.");
        esperarQue(validarRespaldo(respaldo2({ revisiones: [{ id: "x" }] }))).sea("Hay revisiones dañadas en el respaldo.");
        esperarQue(validarRespaldo(respaldo2({ aplicaciones: [null] }))).sea("Hay tratamientos dañados en el respaldo.");
      });
      probar("rechaza si faltan insumos, fotos o ajustes", () => {
        esperarQue(validarRespaldo(respaldo({ fotos: undefined }))).sea("Al respaldo le faltan insumos, fotos o ajustes.");
      });
      probar("rechaza insumos sin código", () => {
        esperarQue(validarRespaldo(respaldo({ insumos: [{ nombre: "Sin código" }] }))).sea("Hay insumos sin código en el respaldo.");
      });
      probar("rechaza fotos sin base64", () => {
        esperarQue(validarRespaldo(respaldo({ fotos: [{ id: "insumo:INS-01" }] }))).sea("Hay fotos dañadas en el respaldo.");
      });
      probar("rechaza ajustes sin clave", () => {
        esperarQue(validarRespaldo(respaldo({ ajustes: [{ valor: 30 }] }))).sea("Hay ajustes dañados en el respaldo.");
      });
    });

    describir("armarRespaldo", () => {
      const entrada = { exportado: "2026-12-14T10:00:00", insumos: [{ codigo: "INS-10" }, { codigo: "INS-9" }, { codigo: "INS-02" }],
        arboles: [{ codigo: "ARB-10" }, { codigo: "ARB-02" }], revisiones: [], aplicaciones: [],
        camas: [{ codigo: "CAM-02" }, { codigo: "CAM-01" }], cultivos: [{ codigo: "CUL-10" }, { codigo: "CUL-09" }],
        revisionesCultivo: [], cosechas: [], tareas: [{ codigo: "TAR-02" }, { codigo: "TAR-01" }],
        lotes: [{ codigo: "LOT-10" }, { codigo: "LOT-09" }], movimientos: [], revisionesLote: [], posturas: [], alimentos: [], fotos: [], ajustes: [] };
      probar("tiene las claves del formato versión 5, en orden", () => {
        esperarQue(Object.keys(armarRespaldo(entrada))).seaIgualA(["app", "version", "exportado", "insumos", "arboles", "revisiones", "aplicaciones", ...HUERTA, ...ANIMALES, "fotos", "ajustes"]);
        esperarQue(armarRespaldo(entrada).app).sea("raiz");
        esperarQue(armarRespaldo(entrada).version).sea(5);
      });
      probar("ordena por número de código los insumos, los árboles, la huerta y los lotes", () => {
        esperarQue(armarRespaldo(entrada).insumos.map((i) => i.codigo)).seaIgualA(["INS-02", "INS-9", "INS-10"]);
        esperarQue(armarRespaldo(entrada).arboles.map((a) => a.codigo)).seaIgualA(["ARB-02", "ARB-10"]);
        esperarQue(["camas", "cultivos", "tareas", "lotes"].map((a) => armarRespaldo(entrada)[a][0].codigo)).seaIgualA(["CAM-01", "CUL-09", "TAR-01", "LOT-09"]);
      });
      probar("no cambia el arreglo que recibe", () => {
        armarRespaldo(entrada);
        esperarQue(entrada.insumos.map((i) => i.codigo)).seaIgualA(["INS-10", "INS-9", "INS-02"]);
      });
      probar("lo que arma pasa su propia validación", () => {
        esperarQue(validarRespaldo(armarRespaldo({ ...respaldo5(), exportado: "2026-12-15T10:00:00" }))).seaNulo();
      });
    });

    describir("prepararImportacion", () => {
      const AHORA = "2026-12-14T11:00:00";
      probar("si el respaldo no trae semillaCargada, la agrega (no se vuelve a sembrar)", () => {
        const { ajustes } = prepararImportacion(respaldo5({ ajustes: [{ clave: "diasPorVencer", valor: 30 }] }), AHORA);
        esperarQue(ajustes).seaIgualA([{ clave: "diasPorVencer", valor: 30 }, { clave: "semillaCargada", valor: AHORA }, { clave: "semillaArbolesCargada", valor: AHORA }]);
      });
      probar("si la trae, la conserva", () => {
        const { ajustes } = prepararImportacion(respaldo(), AHORA);
        esperarQue(ajustes.filter((a) => a.clave === "semillaCargada")).seaIgualA([{ clave: "semillaCargada", valor: "2026-12-01T08:00:00" }]);
      });
      probar("la fecha de una foto sin fecha es la del respaldo, y si no hay, ahora", () => {
        const sinFecha = [{ id: "insumo:INS-01", tipo: "image/jpeg", base64: "AAAA" }];
        esperarQue(prepararImportacion(respaldo({ fotos: sinFecha }), AHORA).fotos[0].fecha).sea("2026-12-14T10:00:00");
        esperarQue(prepararImportacion(respaldo({ fotos: sinFecha, exportado: null }), AHORA).fotos[0].fecha).sea(AHORA);
      });
      probar("los ajustes quedan solo con clave y valor", () => {
        const { ajustes } = prepararImportacion(respaldo({ ajustes: [{ clave: "diasPorVencer", valor: 15, extra: true }] }), AHORA);
        esperarQue(ajustes[0]).seaIgualA({ clave: "diasPorVencer", valor: 15 });
      });
      probar("la versión 2 trae sus árboles y la marca para no volver a sembrarlos", () => {
        const listo = prepararImportacion(respaldo2(), AHORA, { fotos: [{ id: "arbol:ARB-05" }], aplicaciones: [], tareas: [], ajustes: [] });
        esperarQue([listo.arboles.length, listo.revisiones.length, listo.aplicaciones.length]).seaIgualA([1, 1, 1]);
        esperarQue(listo.fotosConservadas).seaIgualA([]);
        esperarQue(listo.ajustes.some((a) => a.clave === "semillaArbolesCargada")).seaVerdadero();
      });
      // Lo que hay en la app antes de importar, con árboles, huerta y animales
      const ACTUAL = {
        fotos: ["insumo:INS-02", "arbol:ARB-05", "revision:ARB-05:x", "cultivo:CUL-01", "revisionCultivo:CUL-01:x", "lote:LOT-01", "revisionLote:LOT-01:x"].map((id) => ({ id })),
        aplicaciones: [{ id: "A", arbolOCultivo: "ARB-05" }, { id: "B", arbolOCultivo: "CUL-01" }, { id: "C", arbolOCultivo: "CAM-01" }, { id: "D", arbolOCultivo: null }, { id: "E", arbolOCultivo: "LOT-01" }],
        tareas: [null, "CUL-01", "CAM-01", "LOT-01", "animales"].map((referencia, i) => ({ codigo: `T-${i}`, referencia })),
        ajustes: []
      };
      probar("la versión 4 reemplaza todo, también los animales, sus tareas, sus aplicaciones y sus fotos", () => {
        const listo = prepararImportacion(respaldo4(), AHORA, ACTUAL);
        [...HUERTA, ...ANIMALES, "aplicaciones"].forEach((a) => esperarQue(listo[a]).seaIgualA(respaldo4()[a]));
        esperarQue(listo.fotosConservadas).seaIgualA([]);
      });
      probar("la versión 3 cambia la huerta y deja intactos los animales, sus tareas, sus aplicaciones y sus fotos", () => {
        const listo = prepararImportacion(respaldo3(), AHORA, ACTUAL);
        HUERTA.filter((a) => a !== "tareas").forEach((a) => esperarQue(listo[a]).seaIgualA(respaldo3()[a]));
        esperarQue(ANIMALES.filter((a) => a in listo)).seaIgualA([]);
        esperarQue(listo.tareas.map((t) => t.codigo)).seaIgualA(["TAR-01", "T-3", "T-4"]);
        esperarQue(listo.aplicaciones.map((a) => a.id)).seaIgualA(["APL:1", "E"]);
        esperarQue(listo.fotosConservadas.map((f) => f.id)).seaIgualA(["lote:LOT-01", "revisionLote:LOT-01:x"]);
      });
      probar("la versión 2 cambia los árboles y deja intactos la huerta y los animales, con sus aplicaciones y sus fotos", () => {
        const listo = prepararImportacion(respaldo2(), AHORA, ACTUAL);
        esperarQue([...HUERTA, ...ANIMALES].filter((a) => a in listo)).seaIgualA([]);
        esperarQue(listo.aplicaciones.map((a) => a.id)).seaIgualA(["APL:1", "B", "C", "E"]);
        esperarQue(listo.fotosConservadas.map((f) => f.id)).seaIgualA(["cultivo:CUL-01", "revisionCultivo:CUL-01:x", "lote:LOT-01", "revisionLote:LOT-01:x"]);
      });
      probar("la versión 1 no toca la huerta, los animales, las aplicaciones ni las fotos que no son de insumos", () => {
        const listo = prepararImportacion(respaldo(), AHORA, ACTUAL);
        esperarQue([...HUERTA, ...ANIMALES, "aplicaciones"].filter((a) => a in listo)).seaIgualA([]);
        esperarQue(listo.fotosConservadas.map((f) => f.id)).seaIgualA(ACTUAL.fotos.slice(1).map((f) => f.id));
      });
      probar("la versión 5 se importa sin migrar", () => {
        const listo = prepararImportacion(respaldo5(), AHORA, ACTUAL);
        esperarQue(listo.insumos).seaIgualA(respaldo5().insumos);
        esperarQue(listo.fotos.map((f) => f.id)).seaIgualA(["insumo:FIT-001"]);
        esperarQue(listo.ajustes.some((a) => a.clave === "migracionInsumos")).seaFalso();
      });
      probar("las versiones 1 a 4 pasan por la migración: insumos, fotos, aplicaciones, alimento y ajustes", () => {
        const viejo = respaldo4({
          aplicaciones: [...respaldo4().aplicaciones, { id: "APL:3", arbolOCultivo: "ARB-01", codigoInsumo: "INS-01", fecha: "2026-12-16", creado: "2026-12-16T10:00:00" }],
          alimentos: [{ ...respaldo4().alimentos[0], codigoInsumo: "INS-18" }]
        });
        const listo = prepararImportacion(viejo, AHORA, ACTUAL);
        esperarQue(listo.insumos.map((i) => [i.codigo, i.categoria, i.subtipo, "estado" in i])).seaIgualA([["FIT-001", "FIT", "insecticida", false]]);
        esperarQue(listo.fotos.map((f) => f.id)).seaIgualA(["insumo:FIT-001"]);
        esperarQue(listo.aplicaciones.map((a) => a.codigoInsumo ?? null)).seaIgualA([null, null, "FIT-001"]);
        esperarQue(listo.alimentos[0].codigoInsumo).sea("FER-002");
        esperarQue(listo.ajustes.find((a) => a.clave === "ultimosCodigosInsumo").valor).seaIgualA({ FER: 8, FIT: 11, DES: 5 });
        esperarQue(listo.ajustes.find((a) => a.clave === "migracionInsumos").valor).sea(AHORA);
        esperarQue(validarRespaldo({ ...armarRespaldo({ ...viejo, ...listo, exportado: AHORA }) })).seaNulo();
      });
      probar("la versión 1 también migra sus insumos y sus fotos", () => {
        const listo = prepararImportacion(respaldo(), AHORA, ACTUAL);
        esperarQue([listo.insumos[0].codigo, listo.fotos[0].id]).seaIgualA(["FIT-001", "insumo:FIT-001"]);
      });
      probar("importar un respaldo de versión 4 deja los mismos insumos que la migración automática", () => {
        const insumos = INSUMOS_VIEJOS.map((i) => ({ ...i, creado: "2026-12-14T16:46:00", actualizado: "2026-12-14T16:46:00" }));
        const importados = prepararImportacion(respaldo4({ insumos, fotos: [] }), AHORA, ACTUAL).insumos;
        const automaticos = planearMigracion({ insumos }, AHORA).guardar.filter((g) => g.almacen === "insumos").map((g) => g.registro);
        esperarQue(importados).seaIgualA(automaticos);
        esperarQue(importados.length).sea(23);
      });
      probar("migrarRespaldo no cambia el respaldo que recibe", () => {
        const viejo = respaldo4();
        migrarRespaldo(viejo, AHORA);
        esperarQue(viejo).seaIgualA(respaldo4());
      });
      probar("la versión 1 no toca los árboles, su historial, sus fotos ni su marca", () => {
        const actual = {
          aplicaciones: [],
          fotos: [{ id: "insumo:INS-02" }, { id: "arbol:ARB-05" }, { id: "revision:ARB-05:x" }],
          ajustes: [{ clave: "semillaArbolesCargada", valor: "2026-12-15T10:00:00" }, { clave: "diasPorVencer", valor: 99 }]
        };
        const listo = prepararImportacion(respaldo(), AHORA, actual);
        esperarQue(["arboles", "revisiones", "aplicaciones"].filter((a) => a in listo)).seaIgualA([]);
        esperarQue(listo.fotosConservadas.map((f) => f.id)).seaIgualA(["arbol:ARB-05", "revision:ARB-05:x"]);
        esperarQue(listo.ajustes.find((a) => a.clave === "semillaArbolesCargada").valor).sea("2026-12-15T10:00:00");
        esperarQue(listo.ajustes.find((a) => a.clave === "diasPorVencer").valor).sea(30);
      });
    });
  });

  describir("Exportar CSV", () => {
    describir("celdaCsv", () => {
      probar("vacío para null y undefined", () => {
        esperarQue(celdaCsv(null)).sea("");
        esperarQue(celdaCsv(undefined)).sea("");
      });
      probar("los números usan coma decimal", () => {
        esperarQue(celdaCsv(0.5)).sea("0,5");
        esperarQue(celdaCsv(45000)).sea("45000");
      });
      probar("el texto con ; va entre comillas", () => {
        esperarQue(celdaCsv("a;b")).sea('"a;b"');
      });
      probar("las comillas se duplican", () => {
        esperarQue(celdaCsv('dijo "hola"')).sea('"dijo ""hola"""');
      });
      probar("el texto con saltos de línea va entre comillas", () => {
        esperarQue(celdaCsv("línea 1\nlínea 2")).sea('"línea 1\nlínea 2"');
      });
      probar("el texto simple queda igual, con tildes", () => {
        esperarQue(celdaCsv("Último recurso")).sea("Último recurso");
      });
    });

    describir("armarCsvArboles con la semilla", () => {
      const partes = ARBOLES_SEMILLA.flatMap((s) => Raiz.datos.partirArbol(s, "2026-12-14T10:00:00"));
      const de = (almacen) => partes.filter((p) => p.almacen === almacen).map((p) => p.registro);
      const arboles = de("arboles").map((a) => (a.codigo === "ARB-14" ? { ...a, notas: null, baja: { fecha: "2026-12-13", motivo: "Se secó; plaga" } } : a));
      const csv = armarCsvArboles(arboles.reverse(), de("revisiones"), "2026-12-14");
      const filas = csv.slice(1).split("\r\n");
      const valores = (codigo) => {
        const arbol = arboles.find((a) => a.codigo === codigo);
        const fila = Raiz.arboles.modelo.resumirArbol(arbol, de("revisiones").filter((r) => r.codigoArbol === codigo), "2026-12-14");
        return Object.fromEntries(COLUMNAS_CSV_ARBOLES.map(([titulo, valor]) => [titulo, valor(fila)]));
      };
      probar("BOM, encabezado y una fila por árbol, en orden de código", () => {
        esperarQue(csv.charCodeAt(0)).sea(0xFEFF);
        esperarQue(filas[0].split(";").length).sea(COLUMNAS_CSV_ARBOLES.length);
        esperarQue(filas.slice(1, -1).map((f) => f.slice(0, 6))).seaIgualA(ARBOLES_SEMILLA.map((a) => a.codigo));
      });
      probar("trae el nombre científico antes de la variedad", () => {
        const titulos = COLUMNAS_CSV_ARBOLES.map(([titulo]) => titulo);
        esperarQue(titulos.indexOf("Variedad") - titulos.indexOf("Nombre científico")).sea(1);
        esperarQue(valores("ARB-08")["Nombre científico"]).sea("Persea americana");
      });
      probar("trae el estado actual, la última revisión y la próxima tarea", () => {
        const v = valores("ARB-05");
        esperarQue([v["Especie"], v["Estado"], v["Prioridad"], v["Plagas activas"], v["Última revisión"], v["Próxima tarea"], v["Fecha de la próxima tarea"]])
          .seaIgualA(["Naranjo", "Malo", "Urgente", "Arriera, Pulgón", "2026-12-03", "Revisar árbol", "2026-12-07"]);
      });
      probar("un árbol dado de baja sale con su motivo y sin próxima tarea", () => {
        const v = valores("ARB-14");
        esperarQue([v["Fecha de baja"], v["Próxima tarea"]]).seaIgualA(["2026-12-13", null]);
        esperarQue(filas[14]).contenga('"Se secó; plaga"');
      });
    });

    describir("armarCsvHuerta", () => {
      const HOY = "2026-12-15";
      const cultivo = (codigo, cambios = {}) => ({
        codigo, especie: "lechuga", otraEspecie: null, variedad: null, codigoCama: "CAM-01", fechaSiembra: "2026-12-01", trasplanteEsperado: null,
        fechaTrasplante: null, plantas: 20, proximaCosecha: null, notas: null, cierre: null, creado: "2026-12-01T10:00:00", actualizado: "2026-12-01T10:00:00", ...cambios
      });
      const cosecha = (cantidad, unidad) => ({ codigoCultivo: "CUL-01", fecha: HOY, cantidad, unidad, creado: `${HOY}T08:00:00` });
      const datos = {
        camas: [{ codigo: "CAM-01", nombre: "Cama de arriba", baja: null }],
        cultivos: [
          cultivo("CUL-10", { especie: "otra", otraEspecie: "Arracacha", codigoCama: null }),
          cultivo("CUL-02", { proximaCosecha: "2026-12-16", cierre: { fecha: "2026-12-10", motivo: "perdido", nota: "Babosas; todas" } }),
          cultivo("CUL-01", { proximaCosecha: "2026-12-20" })
        ],
        revisionesCultivo: [{ codigoCultivo: "CUL-01", fecha: HOY, estado: "regular", prioridad: "alta", plagas: ["babosas"], otraPlaga: null, proximaRevision: "2026-12-19", creado: `${HOY}T08:00:00` }],
        aplicaciones: [{ arbolOCultivo: "CUL-01", codigoInsumo: "INS-14", fecha: HOY, diasCarencia: 14, creado: `${HOY}T08:00:00` }],
        cosechas: [cosecha(0.1, "kg"), cosecha(0.2, "kg"), cosecha(3, "atado")],
        tareas: []
      };
      const csv = armarCsvHuerta(datos, HOY);
      const lineas = csv.slice(1).split("\r\n");
      const { filas } = Raiz.huerta.modelo.resumirHuerta(datos, HOY);
      const valores = (codigo) => {
        const fila = filas.find((f) => f.cultivo.codigo === codigo);
        return Object.fromEntries(COLUMNAS_CSV_HUERTA.map(([titulo, valor]) => [titulo, valor(fila)]));
      };
      probar("BOM, encabezado y una fila por cultivo, en orden de código y con los terminados", () => {
        esperarQue(csv.charCodeAt(0)).sea(0xFEFF);
        esperarQue(lineas[0].split(";").length).sea(COLUMNAS_CSV_HUERTA.length);
        esperarQue(lineas.slice(1, -1).map((l) => l.slice(0, 6))).seaIgualA(["CUL-01", "CUL-02", "CUL-10"]);
      });
      probar("trae la cama, el estado, las plagas, la espera y la próxima tarea", () => {
        const v = valores("CUL-01");
        esperarQue([v["Cama"], v["Estado"], v["Plagas activas"], v["No cosechar antes del"], v["Próxima tarea"], v["Fecha de la próxima tarea"]])
          .seaIgualA(["Cama de arriba", "Regular", "Babosas o caracoles", "2026-12-29", "Revisar", "2026-12-19"]);
      });
      probar("suma lo cosechado en una columna por unidad, con coma decimal", () => {
        const v = valores("CUL-01");
        esperarQue([v["Cosechado (kg)"], v["Cosechado (atados)"], v["Cosechado (lb)"]]).seaIgualA([0.3, 3, null]);
        esperarQue(lineas[1]).contenga(";0,3;");
      });
      probar("un cultivo terminado sale con su cierre y sin próxima tarea", () => {
        const v = valores("CUL-02");
        esperarQue([v["Etapa"], v["Motivo de cierre"], v["Próxima tarea"]]).seaIgualA(["Terminado", "Perdido", null]);
        esperarQue(lineas[2]).contenga('"Babosas; todas"');
      });
      probar("uno en semillero sale sin cama, y la especie escrita, con su nombre", () => {
        const v = valores("CUL-10");
        esperarQue([v["Especie"], v["Etapa"], v["Cama"]]).seaIgualA(["Arracacha", "En semillero", null]);
      });
      probar("sin cultivos queda solo el encabezado", () => {
        const vacia = armarCsvHuerta({ camas: [], cultivos: [], revisionesCultivo: [], aplicaciones: [], cosechas: [], tareas: [] }, HOY);
        esperarQue(vacia.split("\r\n").length).sea(2);
      });
    });

    describir("armarCsvAnimales", () => {
      const HOY = "2026-12-15";
      const lote = (codigo, cambios = {}) => ({
        codigo, nombre: `Lote ${codigo}`, especie: "gallina", otraEspecie: null, raza: null, lugar: null, fechaNacimiento: null, anotarHuevos: true,
        raciones: [], notas: null, fotoId: null, cierre: null, creado: "2026-12-01T10:00:00", actualizado: "2026-12-01T10:00:00", ...cambios
      });
      const mov = (id, codigoLote, tipo, cantidad, cambios = {}) => ({
        id, codigoLote, loteDestino: null, fecha: "2026-12-01", tipo, cantidad, causa: null, valorCop: null, nota: null, inicial: false,
        creado: `2026-12-01T10:00:0${id}`, ...cambios
      });
      const postura = (fecha, cantidad) => ({ id: `LOT-01:${fecha}`, codigoLote: "LOT-01", fecha, cantidad, rotos: null, nota: null, creado: `${fecha}T08:00:00` });
      const datos = {
        lotes: [
          lote("LOT-02", { especie: "conejo", anotarHuevos: false, cierre: { fecha: "2026-12-10", motivo: "acabado", nota: "Vendidos; todos" } }),
          lote("LOT-01", { raciones: [{ desde: "2026-12-01", kgDia: 5 }, { desde: "2026-12-14", kgDia: 6.5 }] }),
          lote("LOT-03", { especie: "otra", otraEspecie: "Codornices" })
        ],
        movimientos: [
          mov(1, "LOT-01", "compra", 60, { inicial: true }), mov(2, "LOT-01", "muerte", 2), mov(3, "LOT-01", "traslado", 5, { loteDestino: "LOT-03" }),
          mov(4, "LOT-02", "yaEstaban", 3, { inicial: true }), mov(5, "LOT-02", "venta", 3, { fecha: "2026-12-10" }), mov(6, "LOT-03", "yaEstaban", 10, { inicial: true })
        ],
        revisionesLote: [{ id: "R1", codigoLote: "LOT-01", fecha: HOY, estado: "regular", prioridad: "alta", problemas: ["respiratorio"], otroProblema: null,
          afectados: 3, nota: null, fotoId: null, proximaRevision: "2026-12-18", origen: "app", creado: `${HOY}T08:00:00` }],
        posturas: [postura("2026-12-15", 40), postura("2026-12-09", 50), postura("2026-12-01", 30), postura("2026-11-10", 99)],
        alimentos: [],
        aplicaciones: [],
        tareas: [],
        insumos: []
      };
      const csv = armarCsvAnimales(datos, HOY);
      const lineas = csv.slice(1).split("\r\n");
      const { filas } = Raiz.animales.modelo.resumirAnimales(datos, HOY);
      const valores = (codigo) => {
        const fila = filas.find((f) => f.lote.codigo === codigo);
        return Object.fromEntries(COLUMNAS_CSV_ANIMALES.map(([titulo, valor]) => [titulo, valor(fila, HOY)]));
      };
      probar("BOM, encabezado y una fila por lote, en orden de código y con los terminados", () => {
        esperarQue(csv.charCodeAt(0)).sea(0xFEFF);
        esperarQue(lineas[0].split(";").length).sea(COLUMNAS_CSV_ANIMALES.length);
        esperarQue(lineas.slice(1, -1).map((l) => l.slice(0, 6))).seaIgualA(["LOT-01", "LOT-02", "LOT-03"]);
      });
      probar("trae la cantidad y los totales por tipo, con los traslados separados", () => {
        const v = valores("LOT-01");
        esperarQue([v["Cantidad"], v["Compra"], v["Muerte"], v["Traslado a otro lote"], v["Venta"]]).seaIgualA([53, 60, 2, 5, 0]);
        esperarQue(valores("LOT-03")["Traslado desde otro lote"]).sea(5);
      });
      probar("trae el estado, los problemas y la próxima tarea", () => {
        const v = valores("LOT-01");
        esperarQue([v["Estado"], v["Prioridad"], v["Problemas"], v["Animales afectados"], v["Próxima tarea"], v["Fecha de la próxima tarea"]])
          .seaIgualA(["Regular", "Alta", "Respiratorio", 3, "Revisar", "2026-12-18"]);
      });
      probar("huevos de 7 y 30 días y la ración de hoy, con coma decimal", () => {
        const v = valores("LOT-01");
        esperarQue([v["Huevos (últimos 7 días)"], v["Huevos (últimos 30 días)"], v["Ración (kg al día)"]]).seaIgualA([90, 120, 6.5]);
        esperarQue(lineas[1]).contenga(";6,5;");
      });
      probar("un lote terminado sale con su cierre, y uno que no anota huevos, sin huevos", () => {
        const v = valores("LOT-02");
        esperarQue([v["Especie"], v["Cantidad"], v["Motivo de cierre"], v["Huevos (últimos 7 días)"], v["Próxima tarea"]])
          .seaIgualA(["Conejo", 0, "Se acabó el lote", null, null]);
        esperarQue(lineas[2]).contenga('"Vendidos; todos"');
      });
      probar("la especie escrita sale con su nombre", () => {
        esperarQue(valores("LOT-03")["Especie"]).sea("Codornices");
      });
      probar("sin lotes queda solo el encabezado", () => {
        const vacia = armarCsvAnimales({ lotes: [], movimientos: [], revisionesLote: [], posturas: [], alimentos: [], aplicaciones: [], tareas: [], insumos: [] }, HOY);
        esperarQue(vacia.split("\r\n").length).sea(2);
      });
    });

    describir("armarCsv con la semilla", () => {
      const csv = armarCsv(INSUMOS_SEMILLA, VEREDICTOS);
      const lineas = csv.slice(1).split("\r\n");
      probar("empieza con BOM y termina en \\r\\n", () => {
        esperarQue(csv.charCodeAt(0)).sea(0xFEFF);
        esperarQue(csv.endsWith("\r\n")).seaVerdadero();
      });
      probar("encabezado + 22 filas, separadas por \\r\\n", () => {
        esperarQue(lineas.length).sea(1 + 22 + 1); // la última queda vacía por el \r\n final
        esperarQue(lineas[0].split(";")[0]).sea("Código");
        esperarQue(lineas[0].split(";").length).sea(COLUMNAS_CSV.length);
      });
      probar("trae Categoría, Subtipo y Fecha de elaboración / lote, y ya no Registro ICA ni Vencimiento (etiqueta)", () => {
        const titulos = lineas[0].split(";");
        esperarQue(titulos.slice(0, 7)).seaIgualA(["Código", "Nombre", "Categoría", "Subtipo", "Presentación", "Tipo", "Veredicto"]);
        esperarQue(titulos).noContenga("Estado");
        esperarQue(titulos).contenga("Fecha de elaboración / lote");
        esperarQue(titulos).noContenga("Registro ICA");
        esperarQue(titulos).noContenga("Vencimiento (etiqueta)");
      });
      probar("categoría, subtipo y tipo salen con su etiqueta", () => {
        esperarQue(lineas.find((l) => l.startsWith("DES-002;"))).contenga(";Desinfección y control en casa;Insecticida doméstico;Frasco empezado, tapa rota;Líquido;");
        esperarQue(lineas.find((l) => l.startsWith("FER-001;")).split(";")[5]).sea("Polvo");
        esperarQue(lineas.find((l) => l.startsWith("FER-001;"))).contenga(";Empacada 06/03/2025;");
      });
      probar("los insumos van ordenados por código", () => {
        esperarQue(lineas[1].startsWith("DES-001;")).seaVerdadero();
        esperarQue(lineas[22].startsWith("FIT-011;")).seaVerdadero();
      });
      probar("el veredicto sale con su etiqueta, no con la clave", () => {
        esperarQue(lineas.find((l) => l.startsWith("FIT-004;"))).contenga(";Último recurso;");
        esperarQue(csv).noContenga(";ultimoRecurso;");
      });
      probar("la bodega sale con lo que queda, el día del conteo y el mínimo; sin cuenta, vacía", () => {
        const insumos = INSUMOS_SEMILLA.map((i) => (i.codigo !== "FIT-002" ? { ...i, cantidadEnBodega: null } : {
          ...i, cantidadEnBodega: 2, unidad: "L", conteoBodega: "2026-12-01T08:00:00", minimoBodega: 0.25, categoriaToxicologica: "III"
        }));
        const aplicaciones = [{ id: "A", codigoInsumo: "FIT-002", arbolOCultivo: "ARB-01", fecha: "2026-12-10", creado: "2026-12-10T08:00:00", cantidadGastada: 300, unidad: "ml" }];
        const titulos = lineas[0].split(";");
        const columnas = ["Categoría toxicológica", "Cantidad en bodega", "Unidad", "Contado el", "Avisar cuando queden"];
        const datosDe = (codigo) => {
          const celdas = armarCsv(insumos.filter((i) => i.codigo === codigo).map((i) => ({ // sin textos largos, que pueden traer ";"
            codigo, cantidadEnBodega: i.cantidadEnBodega, unidad: i.unidad, conteoBodega: i.conteoBodega, minimoBodega: i.minimoBodega, categoriaToxicologica: i.categoriaToxicologica
          })), VEREDICTOS, aplicaciones).split("\r\n")[1].split(";");
          return columnas.map((c) => celdas[titulos.indexOf(c)]);
        };
        esperarQue(datosDe("FIT-002")).seaIgualA(["III", "1,7", "L", "2026-12-01", "0,25"]);
        esperarQue(datosDe("FIT-004").slice(1, 2).concat(datosDe("FIT-004").slice(3))).seaIgualA(["", "", ""]);
      });
    });

    describir("armarCsvAplicaciones", () => {
      const base = { insumos: INSUMOS_SEMILLA, arboles: [{ codigo: "ARB-02", nombre: "Limón; el de atrás" }], cultivos: [], camas: [], lotes: [{ codigo: "LOT-01", nombre: "Ponedoras" }] };
      const csv = armarCsvAplicaciones({
        ...base,
        aplicaciones: [
          { id: "B", fecha: "2026-12-14", creado: "2026-12-14T08:00:00", arbolOCultivo: "LOT-01", codigoInsumo: null, labor: null, producto: "Newcastle", clase: "vacuna", plagaOMotivo: null, dosisUsada: "1 gota",
            cantidadGastada: null, unidad: null, aguaLitros: null, diasCarencia: null, diasRetiroHuevos: 0, diasRetiroCarne: 21, proximaDosis: "2027-01-14", quienAplico: "Saúl", observaciones: null },
          { id: "A", fecha: "2026-12-01", creado: "2026-12-01T08:00:00", arbolOCultivo: "ARB-02", codigoInsumo: "FIT-002", labor: null, plagaOMotivo: "Pulgón", dosisUsada: "2 ml por 1 L",
            cantidadGastada: 12.5, unidad: "ml", aguaLitros: 6.25, diasCarencia: 3, quienAplico: null, observaciones: "Con viento" }
        ]
      });
      const lineas = csv.slice(1).split("\r\n");
      probar("empieza con BOM y trae las columnas de la spec", () => {
        esperarQue(csv.charCodeAt(0)).sea(0xFEFF);
        esperarQue(lineas[0]).sea("Fecha;Módulo;Código del lugar;Lugar;Actividad;Código del insumo;Insumo, labor o producto;Motivo;Dosis usada;Cantidad gastada;Unidad;Agua (L);Días de espera para cosechar;Días sin consumir huevos;Días sin consumir carne;Próxima dosis;Aplicó;Observaciones");
      });
      probar("una fila por aplicación, de la más antigua a la más reciente, con coma decimal", () => {
        esperarQue(lineas.slice(1)).seaIgualA([
          '2026-12-01;Árboles;ARB-02;"Limón; el de atrás";Manejo de plagas;FIT-002;Alisín;Pulgón;2 ml por 1 L;12,5;ml;6,25;3;;;;;Con viento',
          "2026-12-14;Animales;LOT-01;Ponedoras;Salud animal;;Newcastle;;1 gota;;;;;0;21;2027-01-14;Saúl;", ""
        ]);
      });
      probar("sin aplicaciones solo trae los títulos", () => {
        esperarQue(armarCsvAplicaciones({ ...base, aplicaciones: [] }).split("\r\n").length).sea(2);
      });
    });
  });
})();

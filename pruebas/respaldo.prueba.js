/* pruebas/respaldo.prueba.js
   Partes puras del respaldo: validarRespaldo, armarRespaldo, prepararImportacion y las celdas y el archivo CSV. */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const { validarRespaldo, armarRespaldo, prepararImportacion } = Raiz.respaldo.json;
  const { celdaCsv, armarCsv, COLUMNAS_CSV } = Raiz.respaldo.csv;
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
        esperarQue(validarRespaldo(respaldo({ version: 2 }))).contenga("versión 2");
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
      const entrada = { exportado: "2026-12-14T10:00:00", insumos: [{ codigo: "INS-10" }, { codigo: "INS-9" }, { codigo: "INS-02" }], fotos: [], ajustes: [] };
      probar("tiene las claves del formato versión 1, en orden", () => {
        esperarQue(Object.keys(armarRespaldo(entrada))).seaIgualA(["app", "version", "exportado", "insumos", "fotos", "ajustes"]);
        esperarQue(armarRespaldo(entrada).app).sea("raiz");
        esperarQue(armarRespaldo(entrada).version).sea(1);
      });
      probar("ordena los insumos por número de código", () => {
        esperarQue(armarRespaldo(entrada).insumos.map((i) => i.codigo)).seaIgualA(["INS-02", "INS-9", "INS-10"]);
      });
      probar("no cambia el arreglo que recibe", () => {
        armarRespaldo(entrada);
        esperarQue(entrada.insumos.map((i) => i.codigo)).seaIgualA(["INS-10", "INS-9", "INS-02"]);
      });
      probar("lo que arma pasa su propia validación", () => {
        esperarQue(validarRespaldo(armarRespaldo({ ...entrada, fotos: [{ id: "x", base64: "" }], ajustes: [{ clave: "a", valor: 1 }] }))).seaNulo();
      });
    });

    describir("prepararImportacion", () => {
      const AHORA = "2026-12-14T11:00:00";
      probar("si el respaldo no trae semillaCargada, la agrega (no se vuelve a sembrar)", () => {
        const { ajustes } = prepararImportacion(respaldo({ ajustes: [{ clave: "diasPorVencer", valor: 30 }] }), AHORA);
        esperarQue(ajustes).seaIgualA([{ clave: "diasPorVencer", valor: 30 }, { clave: "semillaCargada", valor: AHORA }]);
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

    describir("armarCsv con la semilla", () => {
      const csv = armarCsv(INSUMOS_SEMILLA, VEREDICTOS);
      const lineas = csv.slice(1).split("\r\n");
      probar("empieza con BOM y termina en \\r\\n", () => {
        esperarQue(csv.charCodeAt(0)).sea(0xFEFF);
        esperarQue(csv.endsWith("\r\n")).seaVerdadero();
      });
      probar("encabezado + 23 filas, separadas por \\r\\n", () => {
        esperarQue(lineas.length).sea(1 + 23 + 1); // la última queda vacía por el \r\n final
        esperarQue(lineas[0].split(";")[0]).sea("Código");
        esperarQue(lineas[0].split(";").length).sea(COLUMNAS_CSV.length);
      });
      probar("los insumos van ordenados por código", () => {
        esperarQue(lineas[1].startsWith("INS-01;")).seaVerdadero();
        esperarQue(lineas[23].startsWith("INS-23;")).seaVerdadero();
      });
      probar("el veredicto sale con su etiqueta, no con la clave", () => {
        esperarQue(lineas.find((l) => l.startsWith("INS-04;"))).contenga(";Último recurso;");
        esperarQue(csv).noContenga(";ultimoRecurso;");
      });
    });
  });
})();

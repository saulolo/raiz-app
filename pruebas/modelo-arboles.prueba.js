/* pruebas/modelo-arboles.prueba.js
   Reglas puras de Árboles con "hoy" fijo en 2026-12-15 (casos de SPEC 03). */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const {
    ESPECIES, PLAGAS, ordenarRecientes, proximaRevisionSugerida, nombresPlagas, estadoBanda, aplicacionDeBanda, advertenciasInsumo, resumirArbol, tieneAlerta, textoTarea,
    insumosAplicados, siguienteCodigo, validarArbol, validarRevision, validarAplicacion, validarBaja, pasaFiltros
  } = Raiz.arboles.modelo;

  const HOY = "2026-12-15";
  const SIN_FILTROS = { texto: "", estado: "todos", especie: "todas", soloAlerta: false };

  const arbol = (cambios = {}) => ({
    codigo: "ARB-05", nombre: "Naranjo", especie: "naranjo", variedad: "Naranja dulce", ubicacion: "Junto a la cerca",
    fechaSiembra: null, alturaCm: 130, diagnostico: null, tratamiento: null, notas: null, baja: null, ...cambios
  });
  const revision = (fecha, cambios = {}) => ({
    codigoArbol: "ARB-05", fecha, estado: "bueno", prioridad: "normal", plagas: [], otraPlaga: null, banda: null,
    nota: null, proximaRevision: null, creado: `${fecha}T08:00:00`, ...cambios
  });
  const resumen = (revisiones, cambiosArbol) => resumirArbol(arbol(cambiosArbol), revisiones, HOY);
  const tipos = (fila) => fila.alertas.map((a) => a.tipo);

  // Los 14 árboles de la semilla, tal como quedan al sembrarlos
  const FILAS_SEMILLA = ARBOLES_SEMILLA.map((semilla) => {
    const [unArbol, unaRevision] = Raiz.datos.partirArbol(semilla, "2026-12-15T10:00:00");
    return resumirArbol(unArbol.registro, [unaRevision.registro], HOY);
  });
  const numeros = (filtros) =>
    FILAS_SEMILLA.filter((fila) => pasaFiltros(fila, { ...SIN_FILTROS, ...filtros })).map((f) => Number(f.arbol.codigo.slice(4)));

  describir("Árboles: semilla (SPEC 03)", () => {
    probar("trae 14 árboles, ARB-01 a ARB-14, con especie y plagas conocidas", () => {
      esperarQue(numeros({})).seaIgualA([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
      esperarQue(ARBOLES_SEMILLA.every((a) => ESPECIES[a.especie] && a.plagasActivas.every((p) => PLAGAS[p]))).seaVerdadero();
    });
    probar("cada árbol empieza con una revisión del inventario, del 2026-12-03 y sin banda", () => {
      esperarQue(FILAS_SEMILLA.every((f) => f.actual.fecha === "2026-12-03" && f.actual.origen === "inventario" && f.banda === null)).seaVerdadero();
    });
    probar("el árbol no guarda estado, prioridad ni plagas", () => {
      esperarQue(["estado", "prioridad", "plagasActivas", "proximaRevision", "numero"].filter((k) => k in FILAS_SEMILLA[0].arbol)).seaIgualA([]);
    });
    probar("los nombres van sin paréntesis y el dato pasa a notas", () => {
      esperarQue(ARBOLES_SEMILLA.some((a) => a.nombre.includes("("))).seaFalso();
      esperarQue(ARBOLES_SEMILLA[4].notas).sea("Inventario del 03/12/2026: ~1,30 m, injertado.");
    });
    probar("filtros por estado: malo, regular y bueno", () => {
      esperarQue(numeros({ estado: "malo" })).seaIgualA([5, 12]);
      esperarQue(numeros({ estado: "regular" })).seaIgualA([2, 3, 4, 8]);
      esperarQue(numeros({ estado: "bueno" }).length).sea(8);
    });
    probar("especie aguacate: 8 y 14", () => {
      esperarQue(numeros({ especie: "aguacate" })).seaIgualA([8, 14]);
    });
    probar('buscar "arriera" muestra 3, 5, 7 y 12; "gallinera", 10 y 11', () => {
      esperarQue(numeros({ texto: "arriera" })).seaIgualA([3, 5, 7, 12]);
      esperarQue(numeros({ texto: "gallinera" })).seaIgualA([10, 11]);
    });
    probar("solo con alerta: 8 árboles el 15/12/2026, con 5, 7 y 12 urgentes", () => {
      esperarQue(numeros({ soloAlerta: true })).seaIgualA([2, 3, 4, 5, 7, 8, 12, 14]);
      esperarQue(FILAS_SEMILLA.filter((f) => f.alertas.some((a) => a.tipo === "urgente")).map((f) => f.arbol.codigo)).seaIgualA(["ARB-05", "ARB-07", "ARB-12"]);
    });
  });

  describir("Árboles: estado según la última revisión", () => {
    probar("la actual es la de fecha mayor, sin importar el orden de registro", () => {
      const vieja = revision("2026-12-01", { estado: "malo", creado: "2026-12-15T09:00:00" });
      const nueva = revision("2026-12-10", { estado: "regular" });
      esperarQue(resumen([nueva, vieja]).actual.estado).sea("regular");
    });
    probar("si dos son del mismo día, gana la creada después", () => {
      const a = revision("2026-12-10", { estado: "malo", creado: "2026-12-10T08:00:00" });
      const b = revision("2026-12-10", { estado: "bueno", creado: "2026-12-10T17:00:00" });
      esperarQue(resumen([b, a]).actual.estado).sea("bueno");
    });
    probar("sin la última revisión, el árbol vuelve al estado de la anterior", () => {
      const lista = [revision("2026-12-03", { estado: "malo" }), revision("2026-12-15", { estado: "bueno" })];
      esperarQue(resumen(lista).actual.estado).sea("bueno");
      esperarQue(resumen(lista.slice(0, 1)).actual.estado).sea("malo");
    });
    probar("ordenarRecientes no cambia el arreglo original", () => {
      const lista = [revision("2026-12-01"), revision("2026-12-10")];
      esperarQue(ordenarRecientes(lista).map((r) => r.fecha)).seaIgualA(["2026-12-10", "2026-12-01"]);
      esperarQue(lista[0].fecha).sea("2026-12-01");
    });
    probar("un árbol sin revisiones no falla", () => {
      const fila = resumen([]);
      esperarQue(fila.actual).seaNulo();
      esperarQue(fila.tarea).seaNulo();
      esperarQue(tieneAlerta(fila)).seaFalso();
    });
    probar("próxima revisión sugerida: urgente 4, alta 7 y normal 14 días", () => {
      esperarQue(proximaRevisionSugerida(HOY, "urgente")).sea("2026-12-19");
      esperarQue(proximaRevisionSugerida(HOY, "alta")).sea("2026-12-22");
      esperarQue(proximaRevisionSugerida(HOY, "normal")).sea("2026-12-29");
    });
    probar("nombresPlagas usa el texto escrito cuando la plaga es otra", () => {
      esperarQue(nombresPlagas({ plagas: ["arriera", "otra"], otraPlaga: "Cochinilla" })).seaIgualA(["Arriera", "Cochinilla"]);
    });
  });

  describir("Árboles: banda de Sáfertac", () => {
    probar("sin registros de banda no hay banda", () => {
      esperarQue(estadoBanda([revision("2026-12-03")])).seaNulo();
    });
    probar("«sigue bien» reinicia solo la revisión", () => {
      const banda = estadoBanda([revision("2026-12-01", { banda: "puesta" }), revision("2026-12-04", { banda: "bien" })]);
      esperarQue(banda).seaIgualA({ puesta: "2026-12-01", revisada: "2026-12-04" });
    });
    probar("una revisión que no toca la banda no la da por revisada", () => {
      const banda = estadoBanda([revision("2026-12-01", { banda: "puesta" }), revision("2026-12-10")]);
      esperarQue(banda).seaIgualA({ puesta: "2026-12-01", revisada: "2026-12-01" });
    });
    probar("«la cambié» reinicia las dos fechas y «la quité» la borra", () => {
      const lista = [revision("2026-11-01", { banda: "puesta" }), revision("2026-12-01", { banda: "cambiada" })];
      esperarQue(estadoBanda(lista)).seaIgualA({ puesta: "2026-12-01", revisada: "2026-12-01" });
      esperarQue(estadoBanda([...lista, revision("2026-12-05", { banda: "quitada" })])).seaNulo();
    });
    probar("una banda puesta hoy se revisa el 18/12/2026 y se cambia el 14/01/2027", () => {
      const fila = resumen([revision(HOY, { banda: "puesta", proximaRevision: "2026-12-19" })]);
      esperarQue(textoTarea(fila.tarea)).sea("Revisar banda · 18/12/2026");
      const tareas = Raiz.arboles.modelo.tareasArbol(fila.actual, fila.banda, HOY);
      esperarQue(tareas.find((t) => t.tipo === "cambiarBanda").fecha).sea("2027-01-14");
    });
  });

  describir("Árboles: la banda como tratamiento", () => {
    const conBanda = (banda) => aplicacionDeBanda({ id: "ARB-05:x", codigoArbol: "ARB-05", fecha: HOY, banda, creado: "2026-12-15T10:00:00" });
    probar("poner o cambiar la banda crea una aplicación de Sáfertac ligada a la revisión, sin dosis", () => {
      for (const banda of ["puesta", "cambiada"]) {
        const a = conBanda(banda);
        esperarQue([a.codigoInsumo, a.arbolOCultivo, a.fecha, a.plagaOMotivo, a.revisionId]).seaIgualA(["FIT-001", "ARB-05", HOY, "Arriera", "ARB-05:x"]);
        esperarQue(a.dosisUsada).seaNulo();
      }
      esperarQue(INSUMOS_SEMILLA.find((i) => i.codigo === conBanda("puesta").codigoInsumo).nombre).sea("Sáfertac");
    });
    probar("revisarla, quitarla o no tocarla no crea nada", () => {
      esperarQue(["bien", "quitada", null].map(conBanda)).seaIgualA([null, null, null]);
    });
  });

  describir("Árboles: advertencias del insumo de un tratamiento", () => {
    const avisos = (veredicto, vencimiento) => advertenciasInsumo({ veredicto, vencimiento }, HOY);
    probar("avisa si está en «No usar», vencido o ambos", () => {
      esperarQue(avisos("noUsar", null)).seaIgualA(["Este insumo está marcado como «No usar»."]);
      esperarQue(avisos("usar", "2026-01-31")).seaIgualA(["Este insumo está vencido."]);
      esperarQue(avisos("noUsar", "2026-01-31").length).sea(2);
    });
    probar("sin aviso si está vigente, vence hoy o no tiene fecha", () => {
      esperarQue([avisos("usar", "2028-08-13"), avisos("ultimoRecurso", HOY), avisos("usar", null)]).seaIgualA([[], [], []]);
    });
  });

  describir("Árboles: alertas y próxima tarea", () => {
    probar("urgente siempre alerta", () => {
      esperarQue(tipos(resumen([revision(HOY, { prioridad: "urgente", proximaRevision: "2026-12-19" })]))).seaIgualA(["urgente"]);
    });
    probar("la revisión alerta si es hoy o ya pasó, no antes", () => {
      esperarQue(tipos(resumen([revision("2026-12-03", { proximaRevision: "2026-12-10" })]))).seaIgualA(["revisarArbol"]);
      esperarQue(tipos(resumen([revision("2026-12-03", { proximaRevision: HOY })]))).seaIgualA(["revisarArbol"]);
      esperarQue(tipos(resumen([revision("2026-12-03", { proximaRevision: "2026-12-16" })]))).seaIgualA([]);
    });
    probar("el texto dice cuántos días lleva atrasada", () => {
      esperarQue(resumen([revision("2026-12-03", { proximaRevision: "2026-12-10" })]).alertas[0].texto).sea("Revisar árbol: atrasada 5 días");
      esperarQue(resumen([revision("2026-12-03", { proximaRevision: "2026-12-14" })]).alertas[0].texto).sea("Revisar árbol: atrasada 1 día");
      esperarQue(resumen([revision("2026-12-03", { proximaRevision: HOY })]).alertas[0].texto).sea("Revisar árbol: es para hoy");
    });
    probar("es grave si es urgente o está atrasada, no si es para hoy", () => {
      esperarQue(resumen([revision("2026-12-03", { prioridad: "urgente", proximaRevision: "2026-12-10" })]).alertas.map((a) => a.grave)).seaIgualA([true, true]);
      esperarQue(resumen([revision("2026-12-03", { proximaRevision: HOY })]).alertas.map((a) => a.grave)).seaIgualA([false]);
    });
    probar("la banda alerta a los 3 días sin mirarla, no a los 2", () => {
      esperarQue(tipos(resumen([revision("2026-12-12", { banda: "puesta" })]))).seaIgualA(["revisarBanda"]);
      esperarQue(tipos(resumen([revision("2026-12-13", { banda: "puesta" })]))).seaIgualA([]);
    });
    probar("a los 30 días pide cambiarla y ya no pide revisarla", () => {
      esperarQue(tipos(resumen([revision("2026-11-15", { banda: "puesta" })]))).seaIgualA(["cambiarBanda"]);
      esperarQue(tipos(resumen([revision("2026-11-16", { banda: "puesta" })]))).seaIgualA(["revisarBanda"]);
    });
    probar("en un empate gana cambiar banda y luego revisar árbol", () => {
      const cambiar = resumen([revision("2026-11-15", { banda: "puesta", proximaRevision: HOY })]);
      esperarQue(cambiar.tarea.tipo).sea("cambiarBanda");
      const revisar = resumen([revision("2026-12-12", { banda: "puesta", proximaRevision: HOY })]);
      esperarQue(revisar.tarea.tipo).sea("revisarArbol");
    });
    probar("un árbol dado de baja no tiene alertas ni tarea", () => {
      const fila = resumen([revision("2026-12-03", { prioridad: "urgente", proximaRevision: "2026-12-07" })], { baja: { fecha: HOY, motivo: "Se secó" } });
      esperarQue(tieneAlerta(fila)).seaFalso();
      esperarQue(fila.tarea).seaNulo();
    });
  });

  describir("Árboles: insumos aplicados", () => {
    probar("cuenta las veces y la última fecha, sin las labores", () => {
      const aplicaciones = [
        { codigoInsumo: "FIT-001", fecha: "2026-12-10" }, { codigoInsumo: null, labor: "Poda", fecha: "2026-12-12" },
        { codigoInsumo: "FIT-004", fecha: "2026-12-11" }, { codigoInsumo: "FIT-001", fecha: "2026-11-10" }
      ];
      esperarQue(insumosAplicados(aplicaciones)).seaIgualA([
        { codigoInsumo: "FIT-004", veces: 1, ultima: "2026-12-11" }, { codigoInsumo: "FIT-001", veces: 2, ultima: "2026-12-10" }
      ]);
    });
  });

  describir("Árboles: código y validación", () => {
    const datosArbol = (cambios = {}) => ({ codigo: "ARB-15", nombre: "Feijoa", especie: "otra", fechaSiembra: null, alturaCm: null, ...cambios });
    const erroresArbol = (cambios, opciones = {}) =>
      Object.keys(validarArbol(datosArbol(cambios), { nuevo: true, codigoExiste: false, hoy: HOY, ...opciones }));
    const datosRevision = (cambios = {}) => ({ estado: "bueno", prioridad: "normal", plagas: [], otraPlaga: null, fecha: HOY, proximaRevision: null, ...cambios });
    const erroresRevision = (cambios) => Object.keys(validarRevision(datosRevision(cambios), { hoy: HOY }));
    const datosAplicacion = (cambios = {}) => ({ fecha: HOY, codigoInsumo: "FIT-004", labor: null, cantidadGastada: null, aguaLitros: null, unidad: null, ...cambios });
    const erroresAplicacion = (cambios, tipo = "insumo") => Object.keys(validarAplicacion(datosAplicacion(cambios), { tipo, hoy: HOY }));

    probar("el código siguiente cuenta los dados de baja", () => {
      esperarQue(siguienteCodigo([])).sea("ARB-01");
      esperarQue(siguienteCodigo([{ codigo: "ARB-14" }, { codigo: "ARB-02" }])).sea("ARB-15");
      esperarQue(siguienteCodigo([{ codigo: "ARB-14" }, { codigo: "ARB-15", baja: { fecha: HOY, motivo: "Error" } }])).sea("ARB-16");
    });
    probar("validarArbol: código, nombre y especie", () => {
      esperarQue(erroresArbol({})).seaIgualA([]);
      esperarQue(erroresArbol({ codigo: "15", nombre: null, especie: "pino" })).seaIgualA(["codigo", "nombre", "especie"]);
      esperarQue(erroresArbol({}, { codigoExiste: true })).seaIgualA(["codigo"]);
    });
    probar("validarArbol: siembra AAAA-MM válida y no futura; altura entera mayor que 0", () => {
      esperarQue(erroresArbol({ fechaSiembra: "2026-06", alturaCm: "130" })).seaIgualA([]);
      esperarQue(erroresArbol({ fechaSiembra: "2027-01" })).seaIgualA(["fechaSiembra"]);
      esperarQue(erroresArbol({ fechaSiembra: "junio", alturaCm: "0" })).seaIgualA(["fechaSiembra", "alturaCm"]);
    });
    probar("validarRevision: fecha no futura, próxima después y «otra» con nombre", () => {
      esperarQue(erroresRevision({})).seaIgualA([]);
      esperarQue(erroresRevision({ fecha: "2026-12-16" })).seaIgualA(["fecha"]);
      esperarQue(erroresRevision({ proximaRevision: HOY })).seaIgualA(["proximaRevision"]);
      esperarQue(erroresRevision({ plagas: ["otra"] })).seaIgualA(["otraPlaga"]);
      esperarQue(erroresRevision({ estado: null, prioridad: null })).seaIgualA(["estado", "prioridad"]);
    });
    probar("validarAplicacion: exige insumo o labor según el tipo, y números ≥ 0", () => {
      esperarQue(erroresAplicacion({})).seaIgualA([]);
      esperarQue(erroresAplicacion({ codigoInsumo: null })).seaIgualA(["codigoInsumo"]);
      esperarQue(erroresAplicacion({ codigoInsumo: null }, "labor")).seaIgualA(["labor"]);
      esperarQue(erroresAplicacion({ codigoInsumo: null, labor: "Poda" }, "labor")).seaIgualA([]);
      esperarQue(erroresAplicacion({ cantidadGastada: "-1", aguaLitros: "dos", unidad: "taza" })).seaIgualA(["cantidadGastada", "aguaLitros", "unidad"]);
    });
    probar("validarBaja: exige motivo y fecha no futura", () => {
      esperarQue(Object.keys(validarBaja({ motivo: null, fecha: HOY }, { hoy: HOY }))).seaIgualA(["motivo"]);
      esperarQue(Object.keys(validarBaja({ motivo: "Se secó", fecha: "2027-01-01" }, { hoy: HOY }))).seaIgualA(["fecha"]);
    });
  });

  describir("Árboles: filtros", () => {
    const pasa = (filtros, cambiosArbol, cambiosRevision) =>
      pasaFiltros(resumen([revision("2026-12-03", cambiosRevision)], cambiosArbol), { ...SIN_FILTROS, ...filtros });

    probar("busca sin tildes ni mayúsculas en código, especie y plagas activas", () => {
      esperarQue(pasa({ texto: "arb-05" })).seaVerdadero();
      esperarQue(pasa({ texto: "PLÁTANO" }, { especie: "platano" })).seaVerdadero();
      esperarQue(pasa({ texto: "pulgon" }, {}, { plagas: ["pulgon"] })).seaVerdadero();
      esperarQue(pasa({ texto: "pulgon" })).seaFalso();
    });
    probar("no busca en el manejo recomendado", () => {
      esperarQue(pasa({ texto: "arriera" }, { tratamiento: "Revisar arrieras" })).seaFalso();
      esperarQue(pasa({ texto: "arriera" }, { diagnostico: "Arriera de noche" })).seaVerdadero();
    });
    probar("combina estado, especie y solo con alerta", () => {
      esperarQue(pasa({ estado: "malo" })).seaFalso();
      esperarQue(pasa({ estado: "bueno", especie: "naranjo" })).seaVerdadero();
      esperarQue(pasa({ especie: "limon" })).seaFalso();
      esperarQue(pasa({ soloAlerta: true })).seaFalso();
      esperarQue(pasa({ soloAlerta: true }, {}, { prioridad: "urgente" })).seaVerdadero();
    });
    probar("los dados de baja solo salen con su filtro", () => {
      const baja = { baja: { fecha: HOY, motivo: "Se secó" } };
      esperarQue(pasa({}, baja)).seaFalso();
      esperarQue(pasa({ estado: "baja" }, baja)).seaVerdadero();
      esperarQue(pasa({ estado: "baja" })).seaFalso();
    });
  });
})();

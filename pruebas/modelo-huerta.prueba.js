/* pruebas/modelo-huerta.prueba.js
   Reglas puras y validaciones de Huerta con "hoy" fijo en 2026-12-15 (casos de SPEC 04). */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const M = Raiz.huerta.modelo;
  const V = Raiz.huerta.validaciones;

  const HOY = "2026-12-15";
  const SIN_FILTROS = { texto: "", estado: "todos", especie: "todas", soloAlerta: false };
  const CIERRE = { fecha: "2026-12-10", motivo: "cosechado", nota: null };

  const cama = (codigo = "CAM-01", cambios = {}) => ({ codigo, nombre: "Cama de arriba", largoM: null, anchoM: null, notas: null, baja: null, ...cambios });
  const cultivo = (cambios = {}) => ({
    codigo: "CUL-01", especie: "lechuga", otraEspecie: null, variedad: "Crespa", codigoCama: "CAM-01", fechaSiembra: "2026-12-01",
    trasplanteEsperado: null, fechaTrasplante: null, plantas: 20, proximaCosecha: null, notas: null, fotoId: null, cierre: null, ...cambios
  });
  const revision = (fecha, cambios = {}) => ({
    codigoCultivo: "CUL-01", fecha, estado: "bueno", prioridad: "normal", plagas: [], otraPlaga: null, nota: null,
    proximaRevision: null, creado: `${fecha}T08:00:00`, ...cambios
  });
  const aplicacion = (fecha, cambios = {}) => ({ arbolOCultivo: "CUL-01", codigoInsumo: "FIT-010", fecha, diasCarencia: null, creado: `${fecha}T08:00:00`, ...cambios });
  const cosecha = (cantidad, unidad) => ({ codigoCultivo: "CUL-01", fecha: HOY, cantidad, unidad, creado: `${HOY}T08:00:00` });
  const tarea = (cambios = {}) => ({ codigo: "TAR-01", texto: "Cambiar trampas", referencia: null, fecha: HOY, repetirCadaDias: null, hechas: [], ...cambios });

  const huerta = (datos) => M.resumirHuerta(
    { camas: [cama()], cultivos: [], revisionesCultivo: [], aplicaciones: [], cosechas: [], tareas: [], ...datos }, HOY);
  const fila = (cambios = {}, datos = {}) => huerta({ cultivos: [cultivo(cambios)], ...datos }).filas[0];
  const tipos = (lista) => lista.map((x) => x.tipo);
  const codigos = (filas) => filas.map((f) => f.cultivo.codigo);

  describir("Huerta: códigos y nombres", () => {
    probar("el código sigue al mayor, por prefijo", () => {
      esperarQue(M.siguienteCodigo("CAM", [])).sea("CAM-01");
      esperarQue(M.siguienteCodigo("CUL", [{ codigo: "CUL-02" }, { codigo: "CUL-10" }, { codigo: "CAM-30" }])).sea("CUL-11");
      esperarQue(M.siguienteCodigo("TAR", [{ codigo: "TAR-99" }])).sea("TAR-100");
    });
    probar('"Otra" muestra el texto escrito, en especies y en plagas', () => {
      esperarQue(M.nombreCultivo({ especie: "cebollaLarga", otraEspecie: null })).sea("Cebolla larga");
      esperarQue(M.nombreCultivo({ especie: "otra", otraEspecie: "Arracacha" })).sea("Arracacha");
      esperarQue(M.nombresPlagas({ plagas: ["babosas", "otra"], otraPlaga: "Pájaros" })).seaIgualA(["Babosas o caracoles", "Pájaros"]);
    });
    probar("medidas de la cama: las dos, una sola o ninguna", () => {
      esperarQue(M.textoMedidas({ largoM: 3.5, anchoM: 1.2 })).sea("3,5 × 1,2 m");
      esperarQue(M.textoMedidas({ largoM: 4, anchoM: null })).sea("4 m de largo");
      esperarQue(M.textoMedidas({ largoM: null, anchoM: 0.8 })).sea("0,8 m de ancho");
      esperarQue(M.textoMedidas({ largoM: null, anchoM: null })).seaNulo();
    });
  });

  describir("Huerta: cultivo y camas", () => {
    probar("etapa: semillero, cama o terminado", () => {
      esperarQue([fila({ codigoCama: null }), fila(), fila({ cierre: CIERRE })].map((f) => f.etapa)).seaIgualA(["semillero", "cama", "terminado"]);
    });
    probar("días desde la siembra: hasta hoy, o hasta el cierre", () => {
      esperarQue(fila().dias).sea(14);
      esperarQue(fila({ cierre: CIERRE }).dias).sea(9);
    });
    probar("el estado sale de la revisión más reciente, aunque se haya guardado antes", () => {
      const revisionesCultivo = [revision("2026-12-10", { estado: "malo" }), revision("2026-12-05", { creado: "2026-12-15T09:00:00" })];
      esperarQue(fila({}, { revisionesCultivo }).actual.estado).sea("malo");
    });
    probar("una cama puede tener varios cultivos; los terminados y los del semillero no la ocupan", () => {
      const cultivos = [cultivo({ codigo: "CUL-02" }), cultivo(), cultivo({ codigo: "CUL-03", cierre: CIERRE }), cultivo({ codigo: "CUL-04", codigoCama: null })];
      const { camas: [una], semillero } = huerta({ cultivos });
      esperarQue([codigos(una.activos), codigos(una.terminados), codigos(semillero)]).seaIgualA([["CUL-01", "CUL-02"], ["CUL-03"], ["CUL-04"]]);
    });
    probar("próxima revisión: normal 22/12, alta 19/12 y urgente 17/12", () => {
      esperarQue(["normal", "alta", "urgente"].map((p) => M.proximaRevisionSugerida(HOY, p))).seaIgualA(["2026-12-22", "2026-12-19", "2026-12-17"]);
    });
  });

  describir("Huerta: aplicaciones y carencia", () => {
    const deCama = (fecha) => aplicacion(fecha, { arbolOCultivo: "CAM-01" });
    const deCamaVistas = (unCultivo, fechas) => M.aplicacionesDeCultivo(unCultivo, fechas.map(deCama)).map((a) => a.fecha);

    probar("lo aplicado a toda la cama cuenta para lo que estaba sembrado ese día", () => {
      esperarQue(deCamaVistas(cultivo(), ["2026-11-30", "2026-12-01", "2026-12-15"])).seaIgualA(["2026-12-15", "2026-12-01"]);
    });
    probar("si vino del semillero cuenta desde el trasplante, y si terminó, hasta el cierre", () => {
      esperarQue(deCamaVistas(cultivo({ fechaTrasplante: "2026-12-08" }), ["2026-12-05", "2026-12-08"])).seaIgualA(["2026-12-08"]);
      esperarQue(deCamaVistas(cultivo({ cierre: CIERRE }), ["2026-12-10", "2026-12-11"])).seaIgualA(["2026-12-10"]);
    });
    probar("en semillero solo cuentan las propias", () => {
      const todas = [deCama(HOY), aplicacion(HOY, { arbolOCultivo: "CUL-02" }), aplicacion(HOY)];
      esperarQue(M.aplicacionesDeCultivo(cultivo({ codigoCama: null }), todas).map((a) => a.arbolOCultivo)).seaIgualA(["CUL-01"]);
    });
    probar("14 días aplicados hoy: no cosechar antes del 29/12/2026, y ese día ya se puede", () => {
      const lista = [aplicacion(HOY, { diasCarencia: 14 }), aplicacion("2026-12-14", { diasCarencia: 3, codigoInsumo: "FIT-005" })];
      esperarQue(M.esperaCosecha(lista, HOY)).seaIgualA({ fecha: "2026-12-29", codigoInsumo: "FIT-010" });
      esperarQue(M.esperaCosecha(lista, "2026-12-28").fecha).sea("2026-12-29");
      esperarQue(M.esperaCosecha(lista, "2026-12-29")).seaNulo();
    });
    probar("sin días anotados no hay espera; lo aplicado después de una cosecha no la afecta", () => {
      const sinDias = [aplicacion(HOY), aplicacion(HOY, { diasCarencia: 0 }), { arbolOCultivo: "CUL-01", fecha: HOY }];
      esperarQue(M.esperaCosecha(sinDias, HOY)).seaNulo();
      esperarQue(M.esperaCosecha([aplicacion(HOY, { diasCarencia: 14 })], "2026-12-14")).seaNulo();
    });
  });

  describir("Huerta: cosechas", () => {
    probar("suma por unidad sin convertir: 3,5 kg · 3 atados en 3 cosechas", () => {
      esperarQue(M.resumenCosechas([cosecha(1.5, "kg"), cosecha(3, "atado"), cosecha(2, "kg")])).sea("3,5 kg · 3 atados en 3 cosechas");
    });
    probar("singular, decimales sin ruido y sin cosechas", () => {
      esperarQue(M.resumenCosechas([cosecha(1, "unidad")])).sea("1 unidad en 1 cosecha");
      esperarQue(M.totalCosechado([cosecha(0.1, "kg"), cosecha(0.2, "kg")])).sea("0,3 kg");
      esperarQue(M.resumenCosechas([])).seaNulo();
    });
  });

  describir("Huerta: recordatorios y alertas", () => {
    probar("cosecha para hoy: alerta y próximo recordatorio", () => {
      const f = fila({ proximaCosecha: HOY });
      esperarQue(f.proximo.tipo).sea("cosechar");
      esperarQue(f.alertas).seaIgualA([{ tipo: "cosechar", texto: "Cosechar: es para hoy", grave: false }]);
    });
    probar("durante la carencia, cosechar se corre al 29/12/2026 y no alerta", () => {
      const f = fila({ proximaCosecha: HOY }, { aplicaciones: [aplicacion(HOY, { diasCarencia: 14 })] });
      esperarQue([f.proximo.fecha, f.alertas.length]).seaIgualA(["2026-12-29", 0]);
    });
    probar("trasplante esperado para ayer sale atrasado; en semillero no se invita a cosechar", () => {
      const f = fila({ codigoCama: null, trasplanteEsperado: "2026-12-14", proximaCosecha: "2026-12-10" });
      esperarQue(f.alertas).seaIgualA([{ tipo: "trasplantar", texto: "Trasplantar: tocaba hace 1 día", grave: true }]);
    });
    probar("si caen el mismo día: cosechar, tarea, revisar", () => {
      const revisionesCultivo = [revision("2026-12-08", { proximaRevision: HOY })];
      const f = fila({ proximaCosecha: HOY }, { revisionesCultivo, tareas: [tarea({ referencia: "CUL-01" })] });
      esperarQue(tipos(f.recordatorios)).seaIgualA(["cosechar", "tarea", "revisar"]);
    });
    probar("un cultivo terminado no tiene alertas, recordatorios ni tareas pendientes", () => {
      const h = huerta({
        cultivos: [cultivo({ proximaCosecha: HOY, cierre: CIERRE })],
        revisionesCultivo: [revision("2026-12-08", { prioridad: "urgente", proximaRevision: HOY })],
        tareas: [tarea({ referencia: "CUL-01" })]
      });
      esperarQue([h.filas[0].alertas.length, h.filas[0].recordatorios.length, M.pendientes(h, HOY).length, M.contarAlertas(h, HOY)]).seaIgualA([0, 0, 0, 0]);
    });
  });

  describir("Huerta: pendientes y contador", () => {
    probar("primero lo atrasado, luego hoy y luego los próximos 7 días", () => {
      const tareas = ["2026-12-22", "2026-12-23", HOY, "2026-12-13"].map((fecha, i) => tarea({ codigo: `TAR-0${i + 1}`, fecha }));
      esperarQue(M.pendientes(huerta({ tareas }), HOY).map((p) => p.fecha)).seaIgualA(["2026-12-13", HOY, "2026-12-22"]);
    });
    probar("un cultivo con dos alertas suma 1; sus tareas no suman aparte", () => {
      const h = huerta({ cultivos: [cultivo({ proximaCosecha: HOY })], tareas: [tarea({ referencia: "CUL-01" })] });
      esperarQue([h.filas[0].alertas.length, M.contarAlertas(h, HOY)]).seaIgualA([2, 1]);
    });
    probar("las tareas de una cama y de toda la huerta suman; las futuras y las hechas, no", () => {
      const tareas = [tarea(), tarea({ referencia: "CAM-01" }), tarea({ fecha: "2026-12-16" }), tarea({ fecha: null, hechas: [HOY] })];
      esperarQue(M.contarAlertas(huerta({ tareas }), HOY)).sea(2);
    });
    probar("lista de tareas: pendientes por fecha y las terminadas al final, la más reciente primero", () => {
      const tareas = [tarea({ codigo: "A", fecha: null, hechas: ["2026-12-01"] }), tarea({ codigo: "B", fecha: "2026-12-30" }),
        tarea({ codigo: "C", fecha: null, hechas: ["2026-11-01", "2026-12-10"] }), tarea({ codigo: "D", fecha: "2026-12-01" })];
      const lista = M.ordenarTareas(tareas, HOY);
      esperarQue(lista.map((r) => r.tarea.codigo)).seaIgualA(["D", "B", "C", "A"]);
      esperarQue(lista.map((r) => r.cuando)).seaIgualA(["atrasada", "futura", null, null]);
    });
    probar("las tareas de un cultivo terminado quedan en pausa, y las que ya se hicieron siguen en terminadas", () => {
      const tareas = [tarea({ codigo: "A", referencia: "CUL-01" }), tarea({ codigo: "B", referencia: "CUL-01", fecha: null, hechas: [HOY] }),
        tarea({ codigo: "C", referencia: "CAM-01" }), tarea({ codigo: "D" })];
      const g = M.agruparTareas(huerta({ cultivos: [cultivo({ cierre: CIERRE })], tareas }), HOY);
      const deGrupo = (renglones) => renglones.map((r) => r.tarea.codigo).sort();
      esperarQue([g.pendientes, g.enPausa, g.terminadas].map(deGrupo)).seaIgualA([["C", "D"], ["A"], ["B"]]);
    });
    probar("las tareas de una cama dada de baja no salen", () => {
      const h = huerta({ camas: [cama("CAM-01", { baja: { fecha: HOY, motivo: "x" } })], tareas: [tarea({ referencia: "CAM-01" })] });
      esperarQue([M.pendientes(h, HOY).length, M.contarAlertas(h, HOY)]).seaIgualA([0, 0]);
    });
    probar("un urgente sin nada para hoy sale de primero; con algo para hoy, no se repite", () => {
      const urgente = (proximaRevision) => huerta({ cultivos: [cultivo()], revisionesCultivo: [revision(HOY, { prioridad: "urgente", proximaRevision })] });
      esperarQue(tipos(M.pendientes(urgente("2026-12-17"), HOY))).seaIgualA(["urgente", "revisar"]);
      esperarQue(tipos(M.pendientes(urgente(HOY), HOY))).seaIgualA(["revisar"]);
    });
    probar("huerta vacía: sin pendientes ni alertas", () => {
      const h = huerta({ camas: [] });
      esperarQue([M.pendientes(h, HOY).length, M.contarAlertas(h, HOY)]).seaIgualA([0, 0]);
    });
    probar("marcar hecha: cada 15 días pasa al 30/12/2026 aunque estuviera atrasada; sin repetición queda terminada", () => {
      const repetida = M.marcarHecha(tarea({ fecha: "2026-12-01", repetirCadaDias: 15, hechas: ["2026-11-16"] }), HOY, "T");
      esperarQue([repetida.fecha, repetida.hechas, repetida.actualizado]).seaIgualA(["2026-12-30", ["2026-11-16", HOY], "T"]);
      esperarQue(M.marcarHecha(tarea(), HOY, "T").fecha).seaNulo();
    });
  });

  describir("Huerta: filtros", () => {
    const pasa = (filtros, cambios, datos) => M.pasaFiltros(fila(cambios, datos), { ...SIN_FILTROS, ...filtros });
    probar('"babosas" encuentra la plaga activa y la nota, no una plaga que ya pasó', () => {
      const conBabosas = (fecha) => revision(fecha, { plagas: ["babosas"] });
      esperarQue(pasa({ texto: "BABOSAS" }, {}, { revisionesCultivo: [conBabosas(HOY)] })).seaVerdadero();
      esperarQue(pasa({ texto: "babosas" }, { notas: "Ojo con las babosas" })).seaVerdadero();
      esperarQue(pasa({ texto: "babosas" }, {}, { revisionesCultivo: [conBabosas("2026-12-01"), revision(HOY)] })).seaFalso();
    });
    probar("busca sin tildes por especie y por cama", () => {
      esperarQue(pasa({ texto: "oregano" }, { especie: "oregano" })).seaVerdadero();
      esperarQue(pasa({ texto: "de arriba" })).seaVerdadero();
    });
    probar("los terminados solo salen con su filtro", () => {
      esperarQue([pasa({}, { cierre: CIERRE }), pasa({ estado: "terminados" }, { cierre: CIERRE }), pasa({ estado: "terminados" })]).seaIgualA([false, true, false]);
    });
    probar("estado, especie y solo con alerta se combinan", () => {
      const malo = { revisionesCultivo: [revision(HOY, { estado: "malo" })] };
      esperarQue(pasa({ estado: "malo", especie: "lechuga" }, {}, malo)).seaVerdadero();
      esperarQue(pasa({ estado: "malo", especie: "tomate" }, {}, malo)).seaFalso();
      esperarQue(pasa({ estado: "malo", soloAlerta: true }, {}, malo)).seaFalso();
    });
  });

  describir("Huerta: validaciones", () => {
    const claves = (errores) => Object.keys(errores).sort();
    const camas = ["CAM-01"];
    const errorCultivo = (cambios, opciones) => claves(V.validarCultivo({
      especie: "lechuga", otraEspecie: null, lugar: "CAM-01", fechaSiembra: HOY, fechaTrasplante: null, trasplanteEsperado: null,
      plantas: null, proximaCosecha: null, ...cambios
    }, { hoy: HOY, camas, ...opciones }));

    probar("cama: solo el nombre es obligatorio; las medidas, mayores que 0", () => {
      esperarQue(V.validarCama({ nombre: "Cama", largoM: null, anchoM: "1.2" })).seaIgualA({});
      esperarQue(claves(V.validarCama({ nombre: null, largoM: "0", anchoM: "-1" }))).seaIgualA(["anchoM", "largoM", "nombre"]);
    });
    probar("cultivo: lo mínimo pasa, en cama y en semillero", () => {
      esperarQue([errorCultivo(), errorCultivo({ lugar: "semillero", trasplanteEsperado: "2027-01-10" })]).seaIgualA([[], []]);
    });
    probar('cultivo: "Otra" sin nombre, siembra futura y lugar sin elegir o que no existe son errores', () => {
      esperarQue(errorCultivo({ especie: "otra", lugar: null, fechaSiembra: "2026-12-16" })).seaIgualA(["fechaSiembra", "lugar", "otraEspecie"]);
      esperarQue(errorCultivo({ lugar: "CAM-09" })).seaIgualA(["lugar"]);
    });
    probar("cultivo: fechas antes de la siembra y plantas con decimales son errores", () => {
      esperarQue(errorCultivo({ lugar: "semillero", trasplanteEsperado: "2026-12-01", proximaCosecha: "2026-12-01", plantas: "2.5" }))
        .seaIgualA(["plantas", "proximaCosecha", "trasplanteEsperado"]);
    });
    probar("cultivo trasplantado: no puede quedar sin fecha de trasplante", () => {
      esperarQue(errorCultivo({}, { trasplantado: true })).seaIgualA(["fechaTrasplante"]);
      esperarQue(errorCultivo({ fechaTrasplante: HOY }, { trasplantado: true })).seaIgualA([]);
    });
    probar("trasplante: ni futuro ni antes de la siembra, y a una cama que exista", () => {
      const errores = (cambios) => claves(V.validarTrasplante({ codigoCama: "CAM-01", fecha: HOY, plantas: null, ...cambios }, { cultivo: cultivo(), hoy: HOY, camas }));
      esperarQue([errores(), errores({ fecha: "2026-11-30" }), errores({ fecha: "2026-12-16", codigoCama: null })]).seaIgualA([[], ["fecha"], ["codigoCama", "fecha"]]);
    });
    probar("aplicación: labores de Huerta, y días de espera enteros desde 0", () => {
      const base = { fecha: HOY, codigoInsumo: "FIT-010", labor: null, cantidadGastada: null, aguaLitros: null, unidad: null, diasCarencia: null };
      const errores = (cambios, tipo = "insumo") => claves(V.validarAplicacion({ ...base, ...cambios }, { tipo, hoy: HOY }));
      esperarQue([errores(), errores({ diasCarencia: "0" }), errores({ diasCarencia: "-1" }), errores({ diasCarencia: "1.5" })])
        .seaIgualA([[], [], ["diasCarencia"], ["diasCarencia"]]);
      esperarQue([errores({ labor: "Deshierbe" }, "labor"), errores({ labor: "Plateo" }, "labor")]).seaIgualA([[], ["labor"]]);
    });
    probar("cosecha: cantidad y unidad obligatorias; la próxima solo se revisa si sigue produciendo", () => {
      const base = { fecha: HOY, cantidad: "1.5", unidad: "kg", despues: "sigue", proximaCosecha: null };
      const errores = (cambios) => claves(V.validarCosecha({ ...base, ...cambios }, { cultivo: cultivo(), hoy: HOY }));
      esperarQue([errores(), errores({ cantidad: "0", unidad: null }), errores({ cantidad: null })]).seaIgualA([[], ["cantidad", "unidad"], ["cantidad"]]);
      esperarQue([errores({ proximaCosecha: "2026-12-01" }), errores({ proximaCosecha: "2026-12-01", despues: "ultima" })]).seaIgualA([["proximaCosecha"], []]);
    });
    probar("cierre: motivo de la lista y fecha desde la siembra", () => {
      const errores = (datos) => claves(V.validarCierre(datos, { cultivo: cultivo(), hoy: HOY }));
      esperarQue([errores({ motivo: null, fecha: "2026-11-01" }), errores({ motivo: "perdido", fecha: HOY })]).seaIgualA([["fecha", "motivo"], []]);
    });
    probar("tarea: texto y fecha obligatorios; una ya terminada puede seguir sin fecha", () => {
      esperarQue(claves(V.validarTarea({ texto: null, fecha: null, repetirCadaDias: "0" }))).seaIgualA(["fecha", "repetirCadaDias", "texto"]);
      esperarQue(V.validarTarea({ texto: "Regar", fecha: null, repetirCadaDias: null }, { terminada: true })).seaIgualA({});
    });
  });
})();

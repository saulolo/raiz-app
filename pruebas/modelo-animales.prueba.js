/* pruebas/modelo-animales.prueba.js
   Reglas puras y validaciones de Animales con "hoy" fijo en 2026-12-16 (casos de SPEC 05). */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const M = Raiz.animales.modelo;
  const V = Raiz.animales.validaciones;

  const HOY = "2026-12-16";
  const CIERRE = { fecha: "2026-12-10", motivo: "acabado", nota: null };

  const lote = (cambios = {}) => ({
    codigo: "LOT-01", nombre: "Gallinas del galpón", especie: "gallina", otraEspecie: null, raza: null, lugar: "Galpón",
    fechaNacimiento: null, anotarHuevos: true, raciones: [], notas: null, fotoId: null, cierre: null, ...cambios
  });
  let consecutivo = 0;
  const movimiento = (fecha, tipo, cantidad, cambios = {}) => ({
    id: `MOV:${++consecutivo}`, codigoLote: "LOT-01", loteDestino: null, fecha, tipo, cantidad, inicial: false, creado: `${fecha}T08:00:00`, ...cambios
  });
  const inicial = (cantidad = 60, cambios = {}) => movimiento("2026-12-01", "yaEstaban", cantidad, { inicial: true, ...cambios });
  const traslado = (fecha, cantidad, de, a) => movimiento(fecha, "traslado", cantidad, { codigoLote: de, loteDestino: a });
  const revision = (fecha, cambios = {}) => ({
    codigoLote: "LOT-01", fecha, estado: "bueno", prioridad: "normal", problemas: [], otroProblema: null, afectados: null,
    proximaRevision: null, creado: `${fecha}T08:00:00`, ...cambios
  });
  const aplicacion = (fecha, cambios = {}) => ({
    arbolOCultivo: "LOT-01", clase: "vacuna", codigoInsumo: null, producto: "Newcastle", fecha,
    diasRetiroHuevos: null, diasRetiroCarne: null, proximaDosis: null, creado: `${fecha}T08:00:00`, ...cambios
  });
  const tarea = (cambios = {}) => ({ codigo: "TAN-01", texto: "Cambiar la cama", referencia: "animales", fecha: HOY, repetirCadaDias: null, hechas: [], ...cambios });
  const postura = (fecha, cantidad = 45) => ({ codigoLote: "LOT-01", fecha, cantidad, rotos: null, creado: `${fecha}T08:00:00` });

  const animales = (datos = {}) => M.resumirAnimales({
    lotes: [lote()], movimientos: [inicial()], revisionesLote: [], aplicaciones: [], tareas: [], posturas: [], alimentos: [], insumos: INSUMOS_SEMILLA, ...datos
  }, HOY);
  const fila = (datos) => animales(datos).filas[0];
  const pendientes = (datos) => M.pendientes(animales(datos), HOY);
  const contar = (datos) => M.contarAlertas(animales(datos), HOY);
  const tipos = (lista) => lista.map((x) => x.tipo);

  describir("Animales: nombres y edad", () => {
    probar("el primer lote es LOT-01 y la primera tarea, TAN-01", () => {
      esperarQue([M.siguienteCodigo("LOT", []), M.siguienteCodigo("TAN", [{ codigo: "TAR-09" }])]).seaIgualA(["LOT-01", "TAN-01"]);
    });
    probar("cantidad con su especie, en singular, en plural y escrita a mano", () => {
      esperarQue(M.textoAnimales(60, lote())).sea("60 gallinas");
      esperarQue(M.textoAnimales(1, { especie: "conejo" })).sea("1 conejo");
      esperarQue(M.textoAnimales(3, { especie: "otra", otraEspecie: "Pavo real" })).sea("Pavo real: 3");
    });
    probar("el encabezado suma por especie y no cuenta los lotes terminados ni los vacíos", () => {
      const lotes = [
        lote({ codigo: "LOT-02", especie: "conejo" }), lote(), lote({ codigo: "LOT-03" }),
        lote({ codigo: "LOT-04", especie: "pato", cierre: CIERRE }), lote({ codigo: "LOT-05", especie: "cabra" })
      ];
      const movimientos = [inicial(58), inicial(1, { codigoLote: "LOT-02" }), inicial(2, { codigoLote: "LOT-03" }), inicial(9, { codigoLote: "LOT-04" })];
      esperarQue(M.textoTotales(animales({ lotes, movimientos }))).sea("60 gallinas · 1 conejo");
    });
    probar("problemas: «Otro» muestra el texto escrito", () => {
      esperarQue(M.nombresProblemas({ problemas: ["respiratorio", "otro"], otroProblema: "Cresta pálida" })).seaIgualA(["Respiratorio", "Cresta pálida"]);
    });
    probar("edad: semanas hasta completar el año, después años y meses", () => {
      const fechas = [null, "2026-12-12", "2026-12-09", "2026-09-16", "2025-12-17", "2025-12-16", "2024-10-16"];
      esperarQue(fechas.map((f) => M.textoEdad(f, HOY)))
        .seaIgualA([null, "Menos de 1 semana", "1 semana", "13 semanas", "52 semanas", "1 año", "2 años y 2 meses"]);
    });
  });

  describir("Animales: cantidades", () => {
    const compra = movimiento("2026-12-05", "compra", 10);
    probar("2 muertes dejan 58, y sin ellas vuelven a ser 60", () => {
      const uno = inicial();
      esperarQue(M.cantidadEn("LOT-01", [uno, movimiento(HOY, "muerte", 2)], HOY)).sea(58);
      esperarQue(M.cantidadEn("LOT-01", [uno], HOY)).sea(60);
    });
    probar("la cantidad de un día no cuenta lo que pasó después", () => {
      const movimientos = [inicial(), movimiento(HOY, "muerte", 2)];
      esperarQue(["2026-11-30", "2026-12-15", HOY].map((d) => M.cantidadEn("LOT-01", movimientos, d))).seaIgualA([0, 60, 58]);
    });
    probar("un traslado resta en el origen y suma en el destino, con un solo registro", () => {
      const lotes = [lote(), lote({ codigo: "LOT-02" })];
      const paso = traslado(HOY, 5, "LOT-01", "LOT-02");
      const { filas } = animales({ lotes, movimientos: [inicial(), inicial(10, { codigoLote: "LOT-02" }), paso] });
      esperarQue(filas.map((f) => f.cantidad)).seaIgualA([55, 15]);
      esperarQue(filas.map((f) => f.movimientos[0].id)).seaIgualA([paso.id, paso.id]);
      esperarQue(filas.map((f) => M.totalesPorTipo(f.lote.codigo, f.movimientos)))
        .seaIgualA([{ trasladoSale: 5, yaEstaban: 60 }, { trasladoEntra: 5, yaEstaban: 10 }]);
    });
    probar("disponibles: descuenta lo que salió en fechas posteriores, y no cuenta lo que entró después", () => {
      const movimientos = [inicial(), movimiento("2026-12-10", "venta", 50)];
      esperarQue(["2026-12-05", HOY].map((f) => M.disponiblesEn("LOT-01", movimientos, f))).seaIgualA([10, 10]);
      esperarQue(M.disponiblesEn("LOT-01", [inicial(5), movimiento(HOY, "compra", 20)], "2026-12-10")).sea(5);
    });
    probar("no se puede quitar una compra cuyos animales ya salieron", () => {
      const movimientos = [inicial(5), compra, movimiento("2026-12-08", "venta", 12)];
      esperarQue(M.saldoSinMovimiento(movimientos, compra)).seaIgualA({ codigo: "LOT-01", fecha: "2026-12-08" });
      esperarQue(M.saldoSinMovimiento([inicial(5), compra], compra)).seaNulo();
    });
    probar("una compra posterior no tapa los días en que faltarían animales", () => {
      const movimientos = [inicial(5), compra, movimiento("2026-12-08", "venta", 12), movimiento("2026-12-12", "compra", 50)];
      esperarQue(M.saldoSinMovimiento(movimientos, compra).fecha).sea("2026-12-08");
    });
    probar("no se puede quitar un traslado si el destino ya los gastó", () => {
      const paso = traslado("2026-12-05", 5, "LOT-01", "LOT-02");
      const movimientos = [inicial(), paso, movimiento("2026-12-06", "consumo", 1, { codigoLote: "LOT-02" })];
      esperarQue(M.saldoSinMovimiento(movimientos, paso)).seaIgualA({ codigo: "LOT-02", fecha: "2026-12-06" });
    });
    probar("el traslado solo ofrece lotes activos de la misma especie", () => {
      const lotes = [lote(), lote({ codigo: "LOT-02" }), lote({ codigo: "LOT-03", especie: "pato" }), lote({ codigo: "LOT-04", cierre: CIERRE })];
      esperarQue(M.lotesDestino(animales({ lotes }), lotes[0]).map((l) => l.codigo)).seaIgualA(["LOT-02"]);
      const otra = (otraEspecie) => ({ especie: "otra", otraEspecie });
      esperarQue([M.mismaEspecie(otra("Búfalo"), otra("bufalo ")), M.mismaEspecie(otra("Búfalo"), otra("Llama"))]).seaIgualA([true, false]);
    });
  });

  describir("Animales: retiros", () => {
    const conRetiro = (fecha, dias, cambios = {}) => aplicacion(fecha, { diasRetiroHuevos: dias, ...cambios });
    const huevos = (codigo, datos, dia = HOY) => {
      const retiro = M.retiroVigente(codigo, "huevos", { movimientos: [], ...datos }, dia);
      return retiro && retiro.hasta;
    };
    probar("10 días aplicados hoy: hasta el 26/12/2026, y ese día ya se puede", () => {
      const aplicaciones = [conRetiro(HOY, 10)];
      esperarQue([HOY, "2026-12-25", "2026-12-26", "2026-12-15"].map((dia) => huevos("LOT-01", { aplicaciones }, dia)))
        .seaIgualA(["2026-12-26", "2026-12-26", null, null]);
    });
    probar("vale la fecha mayor, y huevos y carne van por separado", () => {
      const { retiros } = fila({ aplicaciones: [conRetiro("2026-12-10", 20), conRetiro(HOY, 3, { diasRetiroCarne: 5 })] });
      esperarQue([retiros.huevos.hasta, retiros.carne.hasta]).seaIgualA(["2026-12-30", "2026-12-21"]);
    });
    probar("sin días escritos no hay retiro", () => {
      esperarQue(huevos("LOT-01", { aplicaciones: [aplicacion(HOY), conRetiro(HOY, 0)] })).seaNulo();
    });
    probar("el lote que recibe un traslado hereda el retiro, también si venía heredado", () => {
      const aplicaciones = [conRetiro("2026-12-10", 20)];
      const movimientos = [traslado("2026-12-12", 5, "LOT-01", "LOT-02"), traslado("2026-12-14", 2, "LOT-02", "LOT-03")];
      esperarQue(["LOT-02", "LOT-03", "LOT-04"].map((c) => huevos(c, { aplicaciones, movimientos }))).seaIgualA(["2026-12-30", "2026-12-30", null]);
    });
    probar("un traslado anterior a la aplicación no hereda nada", () => {
      const datos = { aplicaciones: [conRetiro("2026-12-10", 20)], movimientos: [traslado("2026-12-09", 5, "LOT-01", "LOT-02")] };
      esperarQue(huevos("LOT-02", datos)).seaNulo();
    });
    probar("ida y vuelta el mismo día no se queda dando vueltas", () => {
      const datos = { aplicaciones: [conRetiro(HOY, 10)], movimientos: [traslado(HOY, 5, "LOT-01", "LOT-02"), traslado(HOY, 5, "LOT-02", "LOT-01")] };
      esperarQue(["LOT-01", "LOT-02"].map((c) => huevos(c, datos))).seaIgualA(["2026-12-26", "2026-12-26"]);
    });
  });

  describir("Animales: recordatorios y contador", () => {
    const conHuevos = { posturas: [postura(HOY)] };
    const dosis = (cambios = {}) => aplicacion("2026-11-16", { proximaDosis: HOY, ...cambios });

    probar("próxima revisión: normal 23/12, alta 19/12 y urgente 17/12", () => {
      esperarQue(["normal", "alta", "urgente"].map((p) => M.proximaRevisionSugerida(HOY, p))).seaIgualA(["2026-12-23", "2026-12-19", "2026-12-17"]);
    });
    probar("sin huevos de hoy sale «Anotar huevos» y no suma al contador", () => {
      esperarQue(tipos(pendientes())).seaIgualA(["huevos"]);
      esperarQue(contar()).sea(0);
      esperarQue(pendientes(conHuevos)).seaIgualA([]);
    });
    probar("los huevos no se recuerdan si el lote no los anota o está vacío", () => {
      esperarQue(fila({ lotes: [lote({ anotarHuevos: false })] }).faltanHuevos).seaFalso();
      esperarQue(fila({ movimientos: [] }).faltanHuevos).seaFalso();
    });
    probar("una próxima dosis para hoy suma 1, con el nombre del producto", () => {
      const datos = { ...conHuevos, aplicaciones: [dosis()] };
      esperarQue(contar(datos)).sea(1);
      esperarQue(pendientes(datos)[0].texto).sea("Próxima dosis de Newcastle");
      const deInsumo = { ...conHuevos, aplicaciones: [dosis({ codigoInsumo: "FIT-001", producto: null })] };
      esperarQue(pendientes(deInsumo)[0].texto).sea(`Próxima dosis de ${INSUMOS_SEMILLA.find((i) => i.codigo === "FIT-001").nombre}`);
    });
    probar("aplicar de nuevo el mismo producto quita el recordatorio; otro producto, no", () => {
      esperarQue(contar({ aplicaciones: [dosis({ producto: "Gumboró" }), aplicacion(HOY, { producto: "gumboro " })] })).sea(0);
      esperarQue(contar({ aplicaciones: [dosis(), aplicacion(HOY, { producto: "Viruela" })] })).sea(1);
      esperarQue(contar({ aplicaciones: [dosis(), aplicacion(HOY, { producto: null, codigoInsumo: "FIT-001" })] })).sea(1);
    });
    probar("un lote con dos alertas suma 1", () => {
      const datos = { aplicaciones: [dosis()], revisionesLote: [revision("2026-12-01", { proximaRevision: "2026-12-11" })] };
      esperarQue(fila(datos).alertas.map((a) => a.texto)).seaIgualA(["Revisar: tocaba hace 5 días", "Próxima dosis de Newcastle: es para hoy"]);
      esperarQue(contar(datos)).sea(1);
    });
    probar("empate de fecha: dosis, tarea, revisar; y los huevos no son la próxima tarea", () => {
      const datos = {
        aplicaciones: [dosis()], tareas: [tarea({ referencia: "LOT-01" })], revisionesLote: [revision("2026-12-09", { proximaRevision: HOY })]
      };
      esperarQue(tipos(pendientes(datos))).seaIgualA(["dosis", "tarea", "revisar", "huevos"]);
      esperarQue(fila(datos).proximo.tipo).sea("dosis");
      esperarQue(fila().proximo).seaNulo();
    });
    probar("un lote urgente sale de primero aunque falten los huevos, y no se repite si ya tiene algo para hoy", () => {
      const urgente = (proximaRevision) => ({ revisionesLote: [revision("2026-12-15", { prioridad: "urgente", proximaRevision })] });
      esperarQue(tipos(pendientes(urgente("2026-12-17")))).seaIgualA(["urgente", "huevos", "revisar"]);
      esperarQue(tipos(pendientes(urgente(HOY)))).seaIgualA(["revisar", "huevos"]);
      esperarQue(contar(urgente("2026-12-17"))).sea(1);
    });
    probar("los pendientes llegan hasta 7 días", () => {
      const tareas = [tarea({ fecha: "2026-12-23" }), tarea({ codigo: "TAN-02", fecha: "2026-12-24" })];
      esperarQue(pendientes({ ...conHuevos, tareas }).map((p) => p.tarea.codigo)).seaIgualA(["TAN-01"]);
    });
    probar("las tareas de Huerta no salen en Animales, ni las de Animales en Huerta", () => {
      const tareas = [tarea({ codigo: "TAR-01", referencia: null }), tarea({ codigo: "TAR-02", referencia: "CUL-01" }), tarea(), tarea({ codigo: "TAN-02", referencia: "LOT-01" })];
      esperarQue(pendientes({ ...conHuevos, tareas }).map((p) => p.tarea.codigo).sort()).seaIgualA(["TAN-01", "TAN-02"]);
      const H = Raiz.huerta.modelo;
      const huerta = H.resumirHuerta({ camas: [], cultivos: [], revisionesCultivo: [], aplicaciones: [], cosechas: [], tareas }, HOY);
      esperarQue(H.pendientes(huerta, HOY).map((p) => p.tarea.codigo)).seaIgualA(["TAR-01"]);
    });
    probar("un lote terminado no tiene alertas ni pendientes, y sus tareas quedan en pausa", () => {
      const datos = {
        lotes: [lote({ cierre: CIERRE })], aplicaciones: [dosis({ diasRetiroHuevos: 90 })],
        tareas: [tarea({ referencia: "LOT-01" }), tarea({ codigo: "TAN-02" })],
        revisionesLote: [revision("2026-12-01", { prioridad: "urgente", proximaRevision: "2026-12-02" })]
      };
      const { alertas, recordatorios, retiros } = fila(datos);
      esperarQue([alertas, recordatorios, retiros]).seaIgualA([[], [], { huevos: null, carne: null }]);
      esperarQue(contar(datos)).sea(1); // solo la tarea de todos los animales
      const grupos = M.agruparTareas(animales(datos), HOY);
      esperarQue([grupos.pendientes, grupos.enPausa, grupos.terminadas].map((g) => g.map((r) => r.tarea.codigo))).seaIgualA([["TAN-02"], ["TAN-01"], []]);
      esperarQue(grupos.enPausa[0].fila.lote.codigo).sea("LOT-01");
    });
    probar("una tarea cada 7 días hecha hoy queda para el 23/12/2026", () => {
      esperarQue(Raiz.huerta.modelo.marcarHecha(tarea({ repetirCadaDias: 7 }), HOY, `${HOY}T10:00:00`).fecha).sea("2026-12-23");
    });
  });

  describir("Animales: validaciones", () => {
    const campos = (errores) => Object.keys(errores).sort();
    const datosLote = (cambios = {}) => ({
      nombre: "Gallinas", especie: "gallina", otraEspecie: null, fechaNacimiento: null, cantidad: "60", tipo: "yaEstaban", fecha: HOY, valorCop: null,
      estado: "bueno", prioridad: "normal", problemas: [], otroProblema: null, ...cambios
    });
    const validarLote = (cambios, edicion) => campos(V.validarLote(datosLote(cambios), { hoy: HOY, edicion }));

    probar("lote nuevo: completo pasa; vacío señala cada campo", () => {
      esperarQue(validarLote()).seaIgualA([]);
      esperarQue(validarLote({ nombre: null, especie: null, cantidad: null, tipo: null, fecha: null, estado: null }))
        .seaIgualA(["cantidad", "especie", "estado", "fecha", "nombre", "tipo"]);
    });
    probar("«Otra» exige el nombre de la especie, y «Otro» el del problema", () => {
      esperarQue(validarLote({ especie: "otra" })).seaIgualA(["otraEspecie"]);
      esperarQue(validarLote({ problemas: ["otro"] })).seaIgualA(["otroProblema"]);
    });
    probar("cantidad entera mayor que 0, fechas no futuras, valor válido en una compra y solo tipos de entrada", () => {
      esperarQue(["0", "2.5", "-1"].map((cantidad) => validarLote({ cantidad }))).seaIgualA([["cantidad"], ["cantidad"], ["cantidad"]]);
      esperarQue(validarLote({ fecha: "2026-12-17", fechaNacimiento: "2026-12-17" })).seaIgualA(["fecha", "fechaNacimiento"]);
      esperarQue(validarLote({ tipo: "compra", valorCop: "-5" })).seaIgualA(["valorCop"]);
      esperarQue(validarLote({ tipo: "muerte" })).seaIgualA(["tipo"]);
    });
    probar("al editar, la entrada inicial no puede dejar días en negativo, ni cambiar la especie si hay traslados", () => {
      const uno = inicial(60);
      const edicion = { lote: lote(), inicial: uno, movimientos: [uno, movimiento("2026-12-08", "venta", 40)], tieneTraslados: false };
      const desde = { fecha: "2026-12-01" };
      esperarQue(validarLote({ ...desde, cantidad: "40" }, edicion)).seaIgualA([]);
      esperarQue(validarLote({ ...desde, cantidad: "39" }, edicion)).seaIgualA(["cantidad"]);
      esperarQue(validarLote({ fecha: "2026-12-09" }, edicion)).seaIgualA(["cantidad"]);
      esperarQue(validarLote({ ...desde, especie: "pato" }, edicion)).seaIgualA([]);
      esperarQue(validarLote({ ...desde, especie: "pato" }, { ...edicion, tieneTraslados: true })).seaIgualA(["especie"]);
    });

    const movimientos = [inicial(60)];
    probar("al corregir un movimiento no puede faltar ningún animal, en ninguno de los dos lotes (SPEC 07)", () => {
      const m = (id, tipo, cantidad, fecha, codigoLote = "LOT-01", loteDestino = null) => ({ id, tipo, cantidad, fecha, codigoLote, loteDestino });
      const compra = m("a", "compra", 10, "2026-12-01");
      const traslado = m("b", "traslado", 6, "2026-12-05", "LOT-01", "LOT-02");
      const muerte = m("c", "muerte", 5, "2026-12-08", "LOT-02");
      const validar = (original, cambios) => V.validarMovimiento(
        { ...original, sentido: original.tipo === "traslado" ? "traslado" : "entrada", cantidad: String(original.cantidad), valorCop: null, causa: null, ...cambios },
        { codigo: original.codigoLote, hoy: "2026-12-16", movimientos: [compra, traslado, muerte], destinos: ["LOT-02"], original });
      esperarQue(validar(compra, { cantidad: "6" })).seaIgualA({});
      esperarQue(validar(compra, { cantidad: "5" }).cantidad).contenga("LOT-01");
      esperarQue(validar(compra, { fecha: "2026-12-06" }).cantidad).contenga("05/12/2026");
      esperarQue(validar(traslado, { cantidad: "10" })).seaIgualA({});
      esperarQue(validar(traslado, { cantidad: "11" }).cantidad).contenga("Solo hay 10");
      esperarQue(validar(traslado, { cantidad: "4" }).cantidad).contenga("LOT-02");
      esperarQue(validar(traslado, { fecha: "2026-12-09" }).cantidad).contenga("LOT-02");
    });
    const validarMov = (cambios) => V.validarMovimiento(
      { sentido: "salida", tipo: "venta", loteDestino: null, fecha: HOY, cantidad: "2", valorCop: null, ...cambios },
      { codigo: "LOT-01", hoy: HOY, movimientos, destinos: ["LOT-02"] });
    probar("vender 70 de 60 es error, y vender los 60 se puede", () => {
      esperarQue(validarMov({ cantidad: "70" })).seaIgualA({ cantidad: "Solo hay 60 disponibles en esa fecha." });
      esperarQue(validarMov({ cantidad: "60" })).seaIgualA({});
      esperarQue(validarMov({ fecha: "2026-11-30" })).seaIgualA({ cantidad: "Solo hay 0 disponibles en esa fecha." });
      esperarQue(validarMov({ sentido: "entrada", tipo: "compra", cantidad: "70" })).seaIgualA({});
    });
    probar("el tipo corresponde al sentido, y el traslado pide un destino permitido", () => {
      const alLote = (loteDestino, cantidad = "2") => campos(validarMov({ sentido: "traslado", tipo: null, loteDestino, cantidad }));
      esperarQue(campos(validarMov({ tipo: "compra" }))).seaIgualA(["tipo"]);
      esperarQue([alLote(null), alLote("LOT-03"), alLote("LOT-02"), alLote("LOT-02", "61")]).seaIgualA([["loteDestino"], ["loteDestino"], [], ["cantidad"]]);
    });
    probar("revisión: afectados opcional, entero y no mayor que el lote ese día", () => {
      const datos = { estado: "regular", prioridad: "alta", problemas: ["respiratorio"], otroProblema: null, afectados: "3", fecha: HOY, proximaRevision: "2026-12-19" };
      const validar = (cambios) => campos(V.validarRevision({ ...datos, ...cambios }, { codigo: "LOT-01", hoy: HOY, movimientos }));
      esperarQue([{}, { afectados: null }, { afectados: "60" }, { problemas: [], afectados: "99" }].map(validar)).seaIgualA([[], [], [], []]);
      esperarQue([{ afectados: "61" }, { afectados: "0" }, { problemas: ["otro"] }, { proximaRevision: HOY }].map(validar))
        .seaIgualA([["afectados"], ["afectados"], ["otroProblema"], ["proximaRevision"]]);
    });
    probar("aplicación: insumo o nombre escrito, retiros enteros y próxima dosis posterior", () => {
      const datos = { clase: "vacuna", codigoInsumo: null, producto: "Newcastle", labor: null, fecha: HOY, cantidadGastada: null, unidad: null, diasRetiroCarne: null, proximaDosis: null };
      const validar = (cambios, tipo = "producto") => campos(V.validarAplicacion({ ...datos, ...cambios }, { tipo, hoy: HOY }));
      esperarQue([validar(), validar({ codigoInsumo: "FIT-001", producto: null }, "insumo"), validar({ diasRetiroHuevos: "0" })]).seaIgualA([[], [], []]);
      esperarQue([validar({ producto: null }), validar({}, "insumo"), validar({ clase: null })]).seaIgualA([["producto"], ["codigoInsumo"], ["clase"]]);
      esperarQue([validar({ diasRetiroHuevos: "1.5", diasRetiroCarne: "-1" }), validar({ proximaDosis: HOY })])
        .seaIgualA([["diasRetiroCarne", "diasRetiroHuevos"], ["proximaDosis"]]);
    });
    probar("huevos: cero es válido y los rotos no pasan de los recogidos", () => {
      const validar = (cantidad, rotos = null) => campos(V.validarPostura({ fecha: HOY, cantidad, rotos }, { hoy: HOY }));
      esperarQue([validar("0"), validar("45", "45"), validar(null), validar("45", "46"), validar("4.5")]).seaIgualA([[], [], ["cantidad"], ["rotos"], ["cantidad"]]);
    });
    probar("alimento: entrada, conteo en cero y ración", () => {
      const validar = (opcion, datos) => campos(V.validarAlimento({ fecha: HOY, valorCop: null, ...datos }, { opcion, hoy: HOY }));
      esperarQue([validar("entrada", { kg: "40", de: "producto", producto: "Concentrado" }), validar("conteo", { kg: "0" }), validar("racion", { kgDia: "6.5", desde: HOY })])
        .seaIgualA([[], [], []]);
      esperarQue([validar("entrada", { kg: "0", de: "insumo" }), validar("conteo", { kg: null }), validar("racion", { kgDia: "0", desde: "2026-12-17" })])
        .seaIgualA([["codigoInsumo", "kg"], ["kg"], ["desde", "kgDia"]]);
    });
    probar("terminar con animales solo se acepta si fue un error de registro", () => {
      const validar = (motivo, cantidad) => campos(V.validarCierre({ motivo, fecha: HOY }, { cantidad, hoy: HOY }));
      esperarQue([validar("acabado", 5), validar("otro", 5), validar("error", 5), validar("acabado", 0), validar(null, 0)])
        .seaIgualA([["motivo"], ["motivo"], [], [], ["motivo"]]);
    });
  });
})();

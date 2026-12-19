/* pruebas/modelo-arboles.prueba.js
   Reglas puras de Árboles con "hoy" fijo en 2026-12-15 (casos de SPEC 03). */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const {
    ESPECIES, PLAGAS, ordenarRecientes, nombresPlagas, estadoBanda, aplicacionDeBanda, cambiosDeBanda, advertenciasInsumo, resumirArbol, tieneAlerta,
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
  const R = Raiz.arboles.rutina;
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
    probar("las especies van en el orden pedido y conservan las claves de antes (SPEC 07)", () => {
      esperarQue(Object.values(ESPECIES).join(", ")).sea("Aguacate, Arándano, Breva, Chirimoya, Ciruelo, Curuba, Durazno, Feijoa, Fresa, Granadilla, Guayabo, Gulupa, Limón, Lulo, Macadamia, Mandarina, Manzano, Mora, Naranjo, Níspero, Papayo, Papayuela, Pero, Pitahaya, Plátano, Tomate de árbol, Uchuva, Otra");
      esperarQue(["limon", "naranjo", "mandarina", "guayabo", "aguacate", "lulo", "tomateDeArbol", "papayo", "platano", "otra"].every((clave) => ESPECIES[clave])).seaVerdadero();
    });
    probar("cada árbol empieza con una revisión del inventario, del 2026-12-03 y sin banda", () => {
      esperarQue(FILAS_SEMILLA.every((f) => f.actual.fecha === "2026-12-03" && f.actual.origen === "inventario" && f.banda === null)).seaVerdadero();
    });
    probar("el árbol no guarda estado, prioridad ni plagas", () => {
      esperarQue(["estado", "prioridad", "plagasActivas", "proximaRevision", "numero"].filter((k) => k in FILAS_SEMILLA[0].arbol)).seaIgualA([]);
    });
    probar("cada árbol se siembra con su nombre científico, y el buscador lo encuentra (SPEC 07)", () => {
      esperarQue(FILAS_SEMILLA.every((f) => /^[A-Z][a-z]+ (× )?[a-z]+$/.test(f.arbol.nombreCientifico))).seaVerdadero();
      esperarQue(numeros({ texto: "persea" })).seaIgualA([8, 14]);
    });
    probar("el nombre científico se completa solo en los árboles del inventario que no tienen el campo (SPEC 07)", () => {
      const viejo = (codigo, especie, extra = {}) => ({ codigo, especie, nombre: "Editado", ...extra });
      const completos = Raiz.datos.completarNombresCientificos([
        viejo("ARB-08", "aguacate"),
        viejo("ARB-14", "aguacate", { nombreCientifico: null }),            // lo dejó vacío
        viejo("ARB-13", "papayo", { nombreCientifico: "Otro nombre" }),     // lo editó
        viejo("ARB-05", "limon"),                                           // ya es de otra especie
        viejo("ARB-15", "aguacate")                                         // no es del inventario
      ], ARBOLES_SEMILLA);
      esperarQue(completos).seaIgualA([viejo("ARB-08", "aguacate", { nombreCientifico: "Persea americana" })]);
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
    probar("solo con alerta: los 14 el 15/12/2026, porque se revisan cada semana; 5, 7 y 12 son urgentes (SPEC 07)", () => {
      esperarQue(numeros({ soloAlerta: true })).seaIgualA([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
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
    probar("una banda puesta el martes 15/12/2026 se cambia el lunes 11/01/2027, y se revisa el 28/12/2026 (SPEC 07)", () => {
      const fila = resumen([revision(HOY, { banda: "puesta", proximaRevision: "2026-12-19" })]);
      esperarQue(R.textoTarea(fila.tarea)).sea("Revisar árbol · 19/12/2026");
      esperarQue(fila.tareas.find((t) => t.tipo === "cambiarBanda").fecha).sea("2027-01-11");
      esperarQue(fila.tareas.find((t) => t.tipo === "revisarBanda").fecha).sea("2026-12-28");
    });
  });

  describir("Árboles: rutina semanal (SPEC 07)", () => {
    const bueno = { estado: "bueno", prioridad: "normal" };
    const aplicacion = (fecha, cambios = {}) => ({ fecha, codigoInsumo: null, labor: null, revisionId: null, ...cambios });
    const conPlaga = (cambios = {}) => revision("2026-12-14", { plagas: ["arriera"], ...cambios });
    const resumirCon = (revisiones, aplicaciones, cambios) => resumirArbol(arbol(cambios), revisiones, HOY, aplicaciones);

    probar("la revisión general es siempre el lunes siguiente", () => {
      for (const fecha of ["2026-12-14", "2026-12-15", "2026-12-18", "2026-12-20"]) esperarQue(R.proximaRevisionSugerida(fecha)).sea("2026-12-21");
    });
    probar("ritmo de las plagas: malo o urgente 3 o 4 días, regular o con plagas 8, bueno 15", () => {
      const cada = (cambios) => R.ritmoDePlagas(revision(HOY, cambios)).texto;
      esperarQue([cada({ estado: "malo" }), cada({ prioridad: "urgente" }), cada({ estado: "regular" }), cada({ plagas: ["pulgon"] }), cada({}), R.ritmoDePlagas(null).texto])
        .seaIgualA(["Cada 3 o 4 días", "Cada 3 o 4 días", "Cada 8 días", "Cada 8 días", "Cada 15 días", "Cada 15 días"]);
    });
    probar("ritmo de la banda: con hormigas, malo o urgente 3 o 4 días, regular 8, bueno 15", () => {
      const cada = (cambios) => R.ritmoDeBanda(revision(HOY, cambios)).texto;
      esperarQue([cada({ plagas: ["arriera"] }), cada({ plagas: ["otrasHormigas"] }), cada({ estado: "malo" }), cada({ estado: "regular" }), cada({ plagas: ["pulgon"] }), cada({})])
        .seaIgualA(["Cada 3 o 4 días", "Cada 3 o 4 días", "Cada 3 o 4 días", "Cada 8 días", "Cada 15 días", "Cada 15 días"]);
    });
    probar("próxima fecha de cada ritmo", () => {
      const proxima = (fecha, cambios) => R.ritmoDePlagas(revision(HOY, cambios)).proxima(fecha);
      esperarQue([proxima("2026-12-14", { estado: "malo" }), proxima("2026-12-18", { estado: "malo" })]).seaIgualA(["2026-12-18", "2026-12-21"]);
      esperarQue([proxima("2026-12-14", { estado: "regular" }), proxima("2026-12-16", { estado: "regular" })]).seaIgualA(["2026-12-21", "2026-12-21"]);
      esperarQue([proxima("2026-12-14", {}), proxima("2026-12-16", {}), proxima("2026-12-18", {})]).seaIgualA(["2026-12-28", "2026-12-28", "2027-01-04"]);
    });
    probar("una fecha que puso la app antes de la rutina pasa a la nueva; la que eligió la persona se respeta", () => {
      const vieja = { ...bueno, fecha: "2026-12-14", proximaRevision: "2026-12-28" };
      esperarQue(R.proximaRevisionDe(vieja)).sea("2026-12-21");
      esperarQue(R.proximaRevisionDe({ ...vieja, proximaRevision: "2026-12-18", proximaElegida: false })).sea("2026-12-21");
      esperarQue(R.proximaRevisionDe({ ...vieja, proximaElegida: true })).sea("2026-12-28");
      esperarQue(R.proximaRevisionDe({ ...vieja, proximaRevision: "2026-12-30" })).sea("2026-12-30");
      esperarQue(R.proximaRevisionDe({ ...vieja, proximaRevision: null })).seaNulo();
    });
    probar("lunesCercano, también al cambiar de año", () => {
      esperarQue(["2026-12-28", "2026-12-31", "2027-01-01", "2027-01-03"].map(R.lunesCercano)).seaIgualA(["2026-12-28", "2026-12-28", "2027-01-04", "2027-01-04"]);
      esperarQue(R.fechaConDia("2026-12-21")).sea("lunes 21/12/2026");
    });
    probar("fertilización: al mes de la última con un insumo FER o la labor Abono", () => {
      const lista = [aplicacion("2026-11-16", { codigoInsumo: "FER-002" }), aplicacion("2026-11-09", { labor: "Abono" }), aplicacion("2026-12-14", { codigoInsumo: "FIT-003" })];
      esperarQue(R.fertilizacionDe({}, lista)).seaIgualA({ ultima: "2026-11-16", proxima: "2026-12-14" });
      esperarQue(tipos(resumirCon([], lista))).seaIgualA(["fertilizar"]);
    });
    probar("sin fertilización registrada, el mes corre desde que se agregó el árbol", () => {
      esperarQue(R.fertilizacionDe({ creado: "2026-12-14T10:00:00" }, [])).seaIgualA({ ultima: null, proxima: "2027-01-11" });
    });
    probar("plagas: cuenta un fitosanitario o el control manual, no el fertilizante ni la banda", () => {
      const ultima = (...aplicaciones) => resumirCon([conPlaga()], aplicaciones).manejo.ultima;
      esperarQue(ultima(aplicacion("2026-12-12", { codigoInsumo: "FIT-003" }), aplicacion("2026-12-13", { labor: "Control manual" }))).sea("2026-12-13");
      esperarQue(ultima(aplicacion("2026-12-12", { codigoInsumo: "FER-001" }), aplicacion("2026-12-13", { codigoInsumo: "FIT-001", revisionId: "x" }))).seaNulo();
    });
    probar("sin manejo registrado, el plazo corre desde que se agregó el árbol", () => {
      const proxima = (cambios) => resumirCon([conPlaga({ plagas: [], ...cambios })], [], { creado: "2026-12-11T10:00:00" }).manejo.proxima;
      esperarQue([proxima({ estado: "malo" }), proxima({ estado: "regular" }), proxima({})]).seaIgualA(["2026-12-14", "2026-12-14", "2026-12-28"]);
    });
    probar("el control químico solo se menciona en árboles malos o urgentes", () => {
      const quimico = (cambios) => resumirCon([conPlaga(cambios)], []).manejo.quimico;
      esperarQue([quimico({ estado: "bueno" }), quimico({ estado: "regular", prioridad: "alta" }), quimico({ estado: "malo" }), quimico({ prioridad: "urgente" })]).seaIgualA([false, false, true, true]);
    });
    probar("loQueSigue: primero lo que ya toca y, si no, la tarea siguiente", () => {
      const tarea = (tipo, fecha, cuando) => ({ tipo, fecha, cuando });
      const primera = tarea("revisarArbol", "2026-12-14", "atrasada");
      const futura = tarea("revisarBanda", "2026-12-28", "futura");
      esperarQue(R.loQueSigue({ tareas: [primera, tarea("manejarPlagas", HOY, "hoy"), futura] })).sea("También toca: manejar plagas");
      esperarQue(R.loQueSigue({ tareas: [primera, futura] })).sea("Después: revisar banda, 28/12/2026");
      esperarQue(R.loQueSigue({ tareas: [primera] })).sea("");
    });
  });

  describir("Árboles: cuántos hay de cada especie (SPEC 07)", () => {
    const { contarPorEspecie } = Raiz.arboles.modelo;
    const fila = (especie, baja = null) => ({ arbol: arbol({ especie, baja }) });
    probar("en el orden de la lista, sin las que no hay ni los dados de baja", () => {
      const filas = [fila("limon"), fila("aguacate"), fila("limon"), fila("lulo", { fecha: HOY, motivo: "Murió" })];
      esperarQue(contarPorEspecie(filas)).seaIgualA([{ especie: "aguacate", etiqueta: "Aguacate", total: 1 }, { especie: "limon", etiqueta: "Limón", total: 2 }]);
    });
    probar("suman los 14 del inventario", () => {
      const filas = ARBOLES_SEMILLA.map((a) => ({ arbol: a }));
      esperarQue(contarPorEspecie(filas).reduce((n, e) => n + e.total, 0)).sea(14);
    });
  });

  describir("Árboles: lo hecho en un día (SPEC 07)", () => {
    const { actividadDe, agruparPorDia, borrablesDeDia, planearDia } = Raiz.arboles.dia;
    const AHORA = "2026-12-15T10:00:00";
    const app = (id, fecha, cambios = {}) => ({ id, fecha, arbolOCultivo: "ARB-05", codigoInsumo: null, labor: null, plagaOMotivo: null, observaciones: null, revisionId: null, creado: `${fecha}T09:00:00`, ...cambios });
    const deApp = (fecha, cambios = {}) => revision(fecha, { origen: "app", fotoId: null, ...cambios });
    const datos = (cambios = {}) => ({ estado: "bueno", prioridad: "normal", plagas: [], otraPlaga: null, banda: null, nota: null, proximaRevision: "2026-12-21", ...cambios });
    const planFoto = (id, fotoId) => ({ fotoId, guardar: [], eliminar: [] });
    function planear(revisiones, aplicaciones, dia, leido) {
      const fila = { arbol: arbol({ codigo: "ARB-05" }), revisiones: ordenarRecientes(revisiones) };
      return planearDia(fila, dia, { fecha: HOY, revision: null, tratamientos: [], ...leido }, { aplicaciones, ahora: AHORA, planFoto });
    }
    const resumenPlan = ({ guardar, eliminar }) => [guardar.map((g) => `${g.almacen}:${g.registro.id}`), eliminar.map((e) => `${e.almacen}:${e.clave}`)];

    probar("cada tratamiento va a su actividad", () => {
      const casos = [{ codigoInsumo: "FIT-003" }, { labor: "Control manual" }, { codigoInsumo: "FER-001" }, { labor: "Abono" }, { labor: "Poda" }, { codigoInsumo: "DES-001" }];
      esperarQue(casos.map(actividadDe)).seaIgualA(["plagas", "plagas", "fertilizar", "fertilizar", "labor", "labor"]);
    });
    probar("junta por día y la banda va con su revisión, sin repetirse", () => {
      const r = deApp("2026-12-14", { banda: "puesta" });
      const dias = agruparPorDia([revision("2026-12-03"), r], [app("a", "2026-12-14", { codigoInsumo: "FIT-001", revisionId: r.id }), app("b", "2026-12-14", { labor: "Control manual" }), app("c", "2026-12-10", { labor: "Poda" })]);
      esperarQue(dias.map((d) => [d.fecha, Boolean(d.revision), d.deBanda.length, d.tratamientos.length])).seaIgualA([["2026-12-14", true, 1, 1], ["2026-12-10", false, 0, 1], ["2026-12-03", true, 0, 0]]);
    });
    probar("dos revisiones del mismo día: vale la última y la otra no se pierde", () => {
      const [dia] = agruparPorDia([deApp(HOY, { id: "1", creado: `${HOY}T08:00:00` }), deApp(HOY, { id: "2", creado: `${HOY}T09:00:00` })], []);
      esperarQue([dia.revision.id, dia.otras.map((r) => r.id)]).seaIgualA(["2", ["1"]]);
    });
    probar("la revisión del inventario no se borra con el día", () => {
      const [dia] = agruparPorDia([revision("2026-12-03", { origen: "inventario" })], [app("a", "2026-12-03", { labor: "Poda" })]);
      const { revisiones, aplicaciones } = borrablesDeDia(dia);
      esperarQue([revisiones.length, aplicaciones.length]).seaIgualA([0, 1]);
    });
    probar("registrar crea la revisión, el Sáfertac de la banda y los tratamientos, cada uno con su código", () => {
      const plan = planear([], [], null, { revision: datos({ banda: "puesta" }), tratamientos: [
        { clave: "plagas", original: null, marcado: true, datos: { labor: "Control manual" } }, { clave: "fertilizar", original: null, marcado: true, datos: { labor: "Abono" } }, { clave: "labor", original: null, marcado: false }] });
      esperarQue(plan.guardar.map((g) => g.almacen)).seaIgualA(["revisiones", "aplicaciones", "aplicaciones", "aplicaciones"]);
      esperarQue(new Set(plan.guardar.map((g) => g.registro.id)).size).sea(4);
      esperarQue([plan.guardar[0].registro.proximaElegida, plan.guardar[1].registro.codigoInsumo, plan.eliminar.length]).seaIgualA([false, "FIT-001", 0]);
    });
    probar("registrar otra vez el mismo día completa esa revisión, sin perder la nota ni la banda puesta", () => {
      const r = deApp(HOY, { id: "r", banda: "puesta", nota: "uno" });
      const ligada = app("a", HOY, { codigoInsumo: "FIT-001", revisionId: "r", observaciones: "Banda puesta" });
      const plan = planear([r], [ligada], null, { revision: datos({ estado: "regular", banda: "bien" }) });
      esperarQue(resumenPlan(plan)).seaIgualA([["revisiones:r", "aplicaciones:a"], []]);
      const { estado, nota, banda } = plan.guardar[0].registro;
      esperarQue([estado, nota, banda]).seaIgualA(["regular", "uno", "puesta"]);
    });
    probar("corregir un día: lo desmarcado se borra y la fecha nueva vale para todo", () => {
      const r = deApp("2026-12-14", { id: "r", banda: "puesta", fotoId: "revision:r" });
      const aplicaciones = [app("a", "2026-12-14", { codigoInsumo: "FIT-001", revisionId: "r", observaciones: "Banda puesta" }), app("b", "2026-12-14", { labor: "Abono" }), app("c", "2026-12-14", { labor: "Poda" })];
      const [dia] = agruparPorDia([r], aplicaciones);
      const tratamiento = (original, marcado) => ({ clave: actividadDe(original), original, marcado, datos: { labor: original.labor } });
      const movido = planear([r], aplicaciones, dia, { revision: datos({ banda: "puesta" }), tratamientos: [tratamiento(aplicaciones[1], true), tratamiento(aplicaciones[2], false)] });
      esperarQue(resumenPlan(movido)).seaIgualA([["revisiones:r", "aplicaciones:a", "aplicaciones:b"], ["aplicaciones:c"]]);
      esperarQue(movido.guardar.every((g) => g.registro.fecha === HOY)).seaVerdadero();
      const sinRevision = planear([r], aplicaciones, dia, { tratamientos: [tratamiento(aplicaciones[1], true), tratamiento(aplicaciones[2], true)] });
      esperarQue(resumenPlan(sinRevision)[1]).seaIgualA(["revisiones:r", "aplicaciones:a", "fotos:revision:r"]);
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
    probar("al editar la revisión, su tratamiento la sigue (SPEC 07)", () => {
      const r = (banda, fecha = HOY) => ({ id: "ARB-05:x", codigoArbol: "ARB-05", fecha, banda, creado: "2026-12-15T10:00:00" });
      const ligada = { ...conBanda("puesta"), dosisUsada: "20 cm" };
      const { guardar, eliminar } = cambiosDeBanda(r("puesta"), r("cambiada", "2026-12-10"), [ligada]);
      esperarQue(guardar).seaIgualA([{ ...ligada, fecha: "2026-12-10", observaciones: "Banda cambiada" }]);
      esperarQue(eliminar).seaIgualA([]);
      const corregida = { ...ligada, fecha: "2026-12-12", observaciones: "Con brocha" };
      esperarQue(cambiosDeBanda(r("puesta"), r("cambiada", "2026-12-10"), [corregida]).guardar).seaIgualA([corregida]);
      esperarQue(cambiosDeBanda(r("puesta"), r(null), [ligada])).seaIgualA({ guardar: [], eliminar: [ligada] });
      esperarQue(cambiosDeBanda(r(null), r("puesta"), [])).seaIgualA({ guardar: [conBanda("puesta")], eliminar: [] });
      // El tratamiento ya se había borrado a mano: corregir otra cosa no lo revive
      esperarQue(cambiosDeBanda(r("puesta"), r("puesta"), [])).seaIgualA({ guardar: [], eliminar: [] });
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
    probar("pide cambiar la banda el lunes más cercano a los 30 días, y entonces ya no pide revisarla", () => {
      esperarQue(tipos(resumen([revision("2026-11-15", { banda: "puesta" })]))).seaIgualA(["cambiarBanda"]);
      esperarQue(tipos(resumen([revision("2026-11-19", { banda: "puesta" })]))).seaIgualA(["revisarBanda"]);
    });
    probar("en un empate gana cambiar banda, luego revisar árbol y luego fertilizar", () => {
      const cambiar = resumen([revision("2026-11-15", { banda: "puesta", proximaRevision: "2026-12-14" })]);
      esperarQue(cambiar.tarea.tipo).sea("cambiarBanda");
      const revisar = resumirArbol(arbol(), [revision("2026-12-01", { proximaRevision: "2026-12-14" })], HOY, [{ fecha: "2026-11-16", labor: "Abono", codigoInsumo: null }]);
      esperarQue(revisar.tareas.map((t) => t.tipo)).seaIgualA(["revisarArbol", "fertilizar"]);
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

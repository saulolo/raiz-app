/* js/modulos/arboles/rutina.js
   PURO: la rutina de los árboles. Cada cuánto y cuándo toca la revisión general, el manejo de plagas, la banda y la fertilización
   según el estado del árbol, y las alertas que salen de ahí. Sin DOM ni base de datos: "hoy" llega por parámetro como "AAAA-MM-DD". */
(function (Raiz) {
  "use strict";
  const { formatearFecha, sumarDias, diasEntre } = Raiz.fechas;

  const DIAS_CERCA = 4; // 3 si así cae lunes
  const DIAS_QUINCENA = 14;
  const DIAS_CAMBIAR_BANDA = 30;
  const DIAS_FERTILIZAR = 30;

  // Lo que se proponía antes de la rutina semanal (SPEC 03), para reconocer las fechas que puso la app
  const DIAS_REVISION_ANTERIORES = { urgente: 4, alta: 7, normal: 14 };

  // En orden de importancia: si dos tareas caen el mismo día, gana la primera
  const TAREAS = {
    cambiarBanda: "Cambiar banda", revisarArbol: "Revisar árbol", manejarPlagas: "Manejar plagas", revisarBanda: "Revisar banda", fertilizar: "Fertilizar"
  };

  const DIAS_SEMANA = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

  /* ---------- Fechas ---------- */

  // 0 = lunes … 6 = domingo. El 01/01/2024 fue lunes
  const diaSemana = (fecha) => ((diasEntre("2024-01-01", fecha) % 7) + 7) % 7;

  // "lunes 21/12/2026"
  const fechaConDia = (fecha) => `${DIAS_SEMANA[diaSemana(fecha)]} ${formatearFecha(fecha)}`;

  const lunesSiguiente = (fecha) => sumarDias(fecha, 7 - diaSemana(fecha));

  // El lunes más cercano, antes o después
  function lunesCercano(fecha) {
    const dia = diaSemana(fecha);
    return sumarDias(fecha, dia <= 3 ? -dia : 7 - dia);
  }

  function pocosDiasDespues(fecha) {
    const antes = sumarDias(fecha, DIAS_CERCA - 1);
    return diaSemana(antes) === 0 ? antes : sumarDias(fecha, DIAS_CERCA);
  }

  /* ---------- Ritmo según el estado ---------- */

  const RITMOS = {
    cerca: { texto: "Cada 3 o 4 días", proxima: pocosDiasDespues },
    semana: { texto: "Cada 8 días", proxima: lunesSiguiente },
    quincena: { texto: "Cada 15 días", proxima: (fecha) => lunesCercano(sumarDias(fecha, DIAS_QUINCENA)) }
  };

  // Malo o urgente: se sigue de cerca, y es el único caso en que puede hacer falta control químico
  const seguimientoCercano = (actual) => Boolean(actual) && (actual.estado === "malo" || actual.prioridad === "urgente");
  const conHormigas = (actual) => Boolean(actual) && actual.plagas.some((p) => p === "arriera" || p === "otrasHormigas");

  // Un árbol bueno con plagas marcadas se maneja como uno regular
  function ritmoDePlagas(actual) {
    if (seguimientoCercano(actual)) return RITMOS.cerca;
    return actual && (actual.estado === "regular" || actual.plagas.length) ? RITMOS.semana : RITMOS.quincena;
  }

  function ritmoDeBanda(actual) {
    if (seguimientoCercano(actual) || conHormigas(actual)) return RITMOS.cerca;
    return actual && actual.estado === "regular" ? RITMOS.semana : RITMOS.quincena;
  }

  /* ---------- Próxima fecha de cada actividad ---------- */

  // Todos los lunes, sin importar el estado
  const proximaRevisionSugerida = lunesSiguiente;

  // Fecha que vale para una revisión guardada, o null. Si la puso la persona (proximaElegida), se respeta; si la puso la app, se calcula.
  // Las de antes de la rutina no traen el campo: es de la app si coincide con lo que se proponía entonces
  function proximaRevisionDe({ fecha, prioridad, proximaRevision, proximaElegida }) {
    if (!proximaRevision) return null;
    const automatica = proximaElegida === false
      || (proximaElegida === undefined && proximaRevision === sumarDias(fecha, DIAS_REVISION_ANTERIORES[prioridad]));
    return automatica ? proximaRevisionSugerida(fecha) : proximaRevision;
  }

  const cambioDeBanda = (banda) => lunesCercano(sumarDias(banda.puesta, DIAS_CAMBIAR_BANDA));

  const ultimaFecha = (registros) => registros.reduce((mayor, { fecha }) => (!mayor || fecha > mayor ? fecha : mayor), null);
  const deCategoria = (aplicacion, prefijo) => Boolean(aplicacion.codigoInsumo) && aplicacion.codigoInsumo.startsWith(`${prefijo}-`);

  // Sin ningún registro, el plazo corre desde que el árbol se agregó a la app
  const desdeCuando = (arbol, ultima) => ultima || (arbol.creado ? arbol.creado.slice(0, 10) : null);

  // aplicaciones: las del árbol. Cuenta un insumo de Fertilizantes o la labor Abono → { ultima, proxima }
  function fertilizacionDe(arbol, aplicaciones) {
    const ultima = ultimaFecha(aplicaciones.filter((a) => deCategoria(a, "FER") || a.labor === "Abono"));
    const desde = desdeCuando(arbol, ultima);
    return { ultima, proxima: desde && lunesCercano(sumarDias(desde, DIAS_FERTILIZAR)) };
  }

  // Cuenta un insumo Fitosanitario o la labor Control manual → { ultima, proxima, cada (texto), quimico }.
  // El tratamiento que crea la banda no cuenta: la banda va aparte
  function manejoDePlagas(arbol, actual, aplicaciones) {
    const ultima = ultimaFecha(aplicaciones.filter((a) => a.labor === "Control manual" || (deCategoria(a, "FIT") && !a.revisionId)));
    const desde = desdeCuando(arbol, ultima);
    const ritmo = ritmoDePlagas(actual);
    return { ultima, proxima: desde && ritmo.proxima(desde), cada: ritmo.texto, quimico: seguimientoCercano(actual) };
  }

  /* ---------- Tareas y alertas ---------- */

  const cuandoEs = (fecha, hoy) => (fecha < hoy ? "atrasada" : fecha === hoy ? "hoy" : "futura");

  // Tareas con fecha, de la más próxima a la más lejana: [{ tipo, fecha, cuando: "atrasada" | "hoy" | "futura" }]
  function tareasArbol({ actual, banda, fertilizacion, manejo }, hoy) {
    const cambio = banda && cambioDeBanda(banda);
    const fechas = {
      cambiarBanda: cambio,
      revisarArbol: actual && proximaRevisionDe(actual),
      manejarPlagas: manejo.proxima,
      // Si ya toca cambiarla, no hace falta revisarla
      revisarBanda: banda && cambio > hoy ? ritmoDeBanda(actual).proxima(banda.revisada) : null,
      fertilizar: fertilizacion.proxima
    };
    return Object.keys(TAREAS)
      .filter((tipo) => fechas[tipo])
      .map((tipo) => ({ tipo, fecha: fechas[tipo], cuando: cuandoEs(fechas[tipo], hoy) }))
      .sort((a, b) => a.fecha.localeCompare(b.fecha)); // sort es estable: conserva el orden de TAREAS en los empates
  }

  // "Revisar árbol: atrasada 5 días", "Cambiar banda: es para hoy"
  function textoAlerta(tarea, hoy) {
    if (tarea.cuando === "hoy") return `${TAREAS[tarea.tipo]}: es para hoy`;
    const dias = diasEntre(tarea.fecha, hoy);
    return `${TAREAS[tarea.tipo]}: atrasada ${dias} ${dias === 1 ? "día" : "días"}`;
  }

  // "Revisar árbol · 21/12/2026"
  const textoTarea = (tarea) => `${TAREAS[tarea.tipo]} · ${formatearFecha(tarea.fecha)}`;

  const tareaDe = (fila, tipo) => fila.tareas.find((t) => t.tipo === tipo) || null;

  // Lo que va debajo de la próxima tarea: "También toca: fertilizar" o "Después: revisar banda, 04/01/2027"
  function loQueSigue({ tareas }) {
    const otras = tareas.slice(1);
    const nombre = ({ tipo }) => TAREAS[tipo].toLowerCase();
    const tocan = otras.filter((t) => t.cuando !== "futura");
    if (tocan.length) return `También toca: ${tocan.map(nombre).join(", ")}`;
    return otras.length ? `Después: ${nombre(otras[0])}, ${formatearFecha(otras[0].fecha)}` : "";
  }

  Raiz.arboles = Raiz.arboles || {};
  Raiz.arboles.rutina = {
    TAREAS, fechaConDia, lunesCercano, conHormigas, ritmoDePlagas, ritmoDeBanda, proximaRevisionSugerida, proximaRevisionDe, cambioDeBanda,
    fertilizacionDe, manejoDePlagas, tareasArbol, textoAlerta, textoTarea, tareaDe, loQueSigue
  };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

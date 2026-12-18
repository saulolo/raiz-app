/* js/modulos/huerta/modelo.js
   PURO: reglas de Huerta (resumen de cada cultivo, carencia, totales de cosecha, recordatorios, pendientes y filtros).
   Sin DOM, sin base de datos y sin la fecha del sistema: "hoy" llega por parámetro como "AAAA-MM-DD". */
(function (Raiz) {
  "use strict";
  const { normalizar, dosDigitos } = Raiz.utilidades;
  const { sumarDias, diasEntre } = Raiz.fechas;
  const { ordenarRecientes } = Raiz.arboles.modelo;

  const ESPECIES_HUERTA = {
    acelga: "Acelga", ahuyama: "Ahuyama", ajo: "Ajo", apio: "Apio", arveja: "Arveja", brocoli: "Brócoli",
    calabacin: "Calabacín", cebollaCabezona: "Cebolla cabezona", cebollaLarga: "Cebolla larga", cilantro: "Cilantro",
    coliflor: "Coliflor", espinaca: "Espinaca", fresa: "Fresa", frijol: "Fríjol", hierbabuena: "Hierbabuena",
    lechuga: "Lechuga", manzanilla: "Manzanilla", oregano: "Orégano", papa: "Papa", pepino: "Pepino", perejil: "Perejil",
    rabano: "Rábano", remolacha: "Remolacha", repollo: "Repollo", romero: "Romero", tomate: "Tomate", tomillo: "Tomillo",
    zanahoria: "Zanahoria", otra: "Otra"
  };

  const PLAGAS_HUERTA = {
    babosas:       "Babosas o caracoles",
    arriera:       "Arriera",
    otrasHormigas: "Otras hormigas",
    pulgon:        "Pulgón",
    moscaBlanca:   "Mosca blanca",
    trips:         "Trips",
    minador:       "Minador",
    gusanos:       "Gusanos u orugas",
    trozador:      "Trozador",
    acaros:        "Ácaros",
    hongos:        "Manchas u hongos",
    pudricion:     "Pudrición",
    otra:          "Otra"
  };

  const LABORES_HUERTA = ["Riego", "Deshierbe", "Aporque", "Abono", "Raleo", "Tutorado", "Poda", "Cobertura", "Control manual", "Otra"];

  // clave: [singular, plural]
  const UNIDADES_COSECHA = {
    kg: ["kg", "kg"], g: ["g", "g"], lb: ["lb", "lb"],
    unidad: ["unidad", "unidades"], atado: ["atado", "atados"], manojo: ["manojo", "manojos"]
  };

  const MOTIVOS_CIERRE = { cosechado: "Cosechado", perdido: "Perdido", error: "Registrado por error", otro: "Otro" };

  const ETAPAS = { semillero: "En semillero", cama: "En cama", terminado: "Terminado" };

  const DIAS_REVISION_HUERTA = { urgente: 2, alta: 4, normal: 7 };
  const DIAS_PROXIMOS = 7; // hasta cuándo mira "Lo que toca hacer"

  // En orden de importancia: si dos caen el mismo día, gana el primero. Los de tipo "tarea" muestran su propio texto
  const RECORDATORIOS = { cosechar: "Cosechar", trasplantar: "Trasplantar", tarea: "Tarea", revisar: "Revisar" };
  const ORDEN_RECORDATORIOS = Object.keys(RECORDATORIOS);

  /* ---------- Nombres y códigos ---------- */

  const nombreCultivo = ({ especie, otraEspecie }) => (especie === "otra" && otraEspecie) || ESPECIES_HUERTA[especie] || especie;

  const nombresPlagas = ({ plagas, otraPlaga }) =>
    plagas.map((clave) => (clave === "otra" && otraPlaga) || PLAGAS_HUERTA[clave] || clave);

  // Siguiente al mayor número existente: ("CUL", [{ codigo: "CUL-07" }]) → "CUL-08"
  function siguienteCodigo(prefijo, registros) {
    const formato = new RegExp(`^${prefijo}-(\\d+)$`);
    const numeros = registros.map((r) => formato.exec(r.codigo)).filter(Boolean).map((m) => Number(m[1]));
    return `${prefijo}-${dosDigitos(Math.max(0, ...numeros) + 1)}`;
  }

  const porCodigo = (a, b) => a.codigo.localeCompare(b.codigo, "es", { numeric: true });

  const proximaRevisionSugerida = (fecha, prioridad) => sumarDias(fecha, DIAS_REVISION_HUERTA[prioridad]);

  // "3,5 × 1,2 m"; con una sola medida, "3,5 m de largo"; null sin medidas
  function textoMedidas({ largoM, anchoM }) {
    const metros = (n) => n.toLocaleString("es-CO", { maximumFractionDigits: 2 });
    if (largoM !== null && anchoM !== null) return `${metros(largoM)} × ${metros(anchoM)} m`;
    if (largoM !== null) return `${metros(largoM)} m de largo`;
    return anchoM !== null ? `${metros(anchoM)} m de ancho` : null;
  }

  /* ---------- Cultivo ---------- */

  // "semillero" | "cama" | "terminado"
  const etapaCultivo = ({ cierre, codigoCama }) => (cierre ? "terminado" : codigoCama ? "cama" : "semillero");

  // Días desde la siembra hasta hoy, o hasta que terminó
  const diasDeCultivo = ({ fechaSiembra, cierre }, hoy) => diasEntre(fechaSiembra, cierre ? cierre.fecha : hoy);

  // Las propias y las de toda su cama hechas mientras estuvo en ella, de la más reciente a la más antigua
  function aplicacionesDeCultivo(cultivo, aplicaciones) {
    const { codigo, codigoCama, fechaTrasplante, fechaSiembra, cierre } = cultivo;
    const entrada = fechaTrasplante || fechaSiembra;
    return ordenarRecientes(aplicaciones.filter(({ arbolOCultivo, fecha }) => arbolOCultivo === codigo
      || (codigoCama !== null && arbolOCultivo === codigoCama && fecha >= entrada && (!cierre || fecha <= cierre.fecha))));
  }

  // Carencia vigente en un día, según lo aplicado hasta entonces → { fecha, codigoInsumo }: no cosechar antes de esa fecha.
  // null si ese día no queda espera por cumplir, o si nadie anotó días de espera
  function esperaCosecha(aplicaciones, dia) {
    return aplicaciones
      .filter((a) => a.diasCarencia && a.fecha <= dia)
      .map((a) => ({ fecha: sumarDias(a.fecha, a.diasCarencia), codigoInsumo: a.codigoInsumo }))
      .filter((espera) => espera.fecha > dia)
      .reduce((mayor, espera) => (!mayor || espera.fecha > mayor.fecha ? espera : mayor), null);
  }

  /* ---------- Cosechas ---------- */

  // (1.5, "kg") → "1,5 kg"; (3, "atado") → "3 atados"
  function textoCantidad(cantidad, unidad) {
    const [singular, plural] = UNIDADES_COSECHA[unidad] || [unidad, unidad];
    return `${cantidad.toLocaleString("es-CO", { maximumFractionDigits: 3 })} ${cantidad === 1 ? singular : plural}`;
  }

  // Suma por unidad, sin convertir: "3,5 kg · 3 atados". "" si no hay cosechas
  function totalCosechado(cosechas) {
    const sumas = {};
    for (const { cantidad, unidad } of cosechas) sumas[unidad] = (sumas[unidad] || 0) + cantidad;
    return Object.keys(UNIDADES_COSECHA).filter((u) => sumas[u]).map((u) => textoCantidad(sumas[u], u)).join(" · ");
  }

  // "3,5 kg · 3 atados en 3 cosechas", o null
  const resumenCosechas = (cosechas) =>
    (cosechas.length ? `${totalCosechado(cosechas)} en ${cosechas.length} ${cosechas.length === 1 ? "cosecha" : "cosechas"}` : null);

  /* ---------- Recordatorios ---------- */

  const cuandoEs = (fecha, hoy) => (fecha < hoy ? "atrasada" : fecha === hoy ? "hoy" : "futura");

  const porFecha = (a, b) => a.fecha.localeCompare(b.fecha)
    || ORDEN_RECORDATORIOS.indexOf(a.tipo) - ORDEN_RECORDATORIOS.indexOf(b.tipo);

  // → { tipo, texto, fecha, cuando: "atrasada" | "hoy" | "futura", tarea (solo en las escritas) }
  const recordatorio = (tipo, fecha, hoy, tarea = null) =>
    ({ tipo, texto: tarea ? tarea.texto : RECORDATORIOS[tipo], fecha, cuando: cuandoEs(fecha, hoy), tarea });

  // "Cosechar: es para hoy", "Revisar: tocaba hace 5 días"
  function textoAlerta({ texto, fecha, cuando }, hoy) {
    if (cuando === "hoy") return `${texto}: es para hoy`;
    const dias = diasEntre(fecha, hoy);
    return `${texto}: tocaba hace ${dias} ${dias === 1 ? "día" : "días"}`;
  }

  const recordatoriosDeTareas = (tareas, hoy) => tareas.filter((t) => t.fecha).map((t) => recordatorio("tarea", t.fecha, hoy, t));

  function recordatoriosCultivo(cultivo, { actual, espera, tareas }, hoy) {
    const { proximaCosecha, trasplanteEsperado } = cultivo;
    const etapa = etapaCultivo(cultivo);
    const lista = recordatoriosDeTareas(tareas, hoy);
    // No se invita a cosechar durante la carencia
    if (etapa === "cama" && proximaCosecha) {
      lista.push(recordatorio("cosechar", espera && espera.fecha > proximaCosecha ? espera.fecha : proximaCosecha, hoy));
    }
    if (etapa === "semillero" && trasplanteEsperado) lista.push(recordatorio("trasplantar", trasplanteEsperado, hoy));
    if (actual && actual.proximaRevision) lista.push(recordatorio("revisar", actual.proximaRevision, hoy));
    return lista.sort(porFecha);
  }

  // Marca la tarea como hecha hoy. Con repetición, la próxima cuenta desde hoy; sin ella, queda terminada (fecha null)
  const marcarHecha = (tarea, hoy, ahora) => ({
    ...tarea,
    fecha: tarea.repetirCadaDias ? sumarDias(hoy, tarea.repetirCadaDias) : null,
    hechas: [...tarea.hechas, hoy],
    actualizado: ahora
  });

  // Renglones para las listas de tareas: las pendientes por fecha y después las terminadas, de la más reciente a la más antigua.
  // Las terminadas van con fecha y cuando en null
  const ultimaVez = ({ tarea }) => tarea.hechas[tarea.hechas.length - 1] || "";
  const porUltimaVez = (a, b) => ultimaVez(b).localeCompare(ultimaVez(a));
  const ordenarTareas = (tareas, hoy) => [
    ...recordatoriosDeTareas(tareas, hoy).sort(porFecha),
    ...tareas.filter((t) => !t.fecha).map((tarea) => ({ tipo: "tarea", texto: tarea.texto, fecha: null, cuando: null, tarea })).sort(porUltimaVez)
  ];

  // Todas las tareas → { pendientes, enPausa, terminadas }, cada renglón con su fila y su cama.
  // En pausa: las pendientes de un cultivo terminado o de una cama dada de baja
  function agruparTareas({ filas, camas, tareasGenerales }, hoy) {
    const con = (tareas, fila, cama) => ordenarTareas(tareas, hoy).map((r) => ({ ...r, fila, cama }));
    const todas = [
      ...con(tareasGenerales, null, null),
      ...camas.flatMap(({ cama, tareas }) => con(tareas, null, cama)),
      ...filas.flatMap((fila) => con(fila.tareas, fila, fila.cama))
    ];
    const pausada = ({ fila, cama }) => Boolean(fila ? fila.cultivo.cierre : cama && cama.baja);
    const conFecha = todas.filter((r) => r.fecha).sort(porFecha);
    return {
      pendientes: conFecha.filter((r) => !pausada(r)),
      enPausa: conFecha.filter(pausada),
      terminadas: todas.filter((r) => !r.fecha).sort(porUltimaVez)
    };
  }

  /* ---------- Resumen de la huerta ---------- */

  // Cultivo + lo suyo → todo lo que se calcula y no se guarda. cama: la suya, o null en semillero.
  // alertas: [{ tipo: "urgente" | tipo de recordatorio, texto, grave }]. Un cultivo terminado no tiene alertas ni recordatorios
  function resumirCultivo(cultivo, { cama = null, revisiones, aplicaciones, cosechas, tareas }, hoy) {
    const ordenadas = ordenarRecientes(revisiones);
    const actual = ordenadas[0] || null;
    const activo = !cultivo.cierre;
    const espera = activo ? esperaCosecha(aplicaciones, hoy) : null;
    const recordatorios = activo ? recordatoriosCultivo(cultivo, { actual, espera, tareas }, hoy) : [];
    const alertas = recordatorios
      .filter((r) => r.cuando !== "futura")
      .map((r) => ({ tipo: r.tipo, texto: textoAlerta(r, hoy), grave: r.cuando === "atrasada" }));
    if (activo && actual && actual.prioridad === "urgente") alertas.unshift({ tipo: "urgente", texto: "Cultivo urgente", grave: true });
    return {
      cultivo, cama, etapa: etapaCultivo(cultivo), dias: diasDeCultivo(cultivo, hoy), revisiones: ordenadas, actual,
      aplicaciones, cosechas: ordenarRecientes(cosechas), tareas, espera, recordatorios, proximo: recordatorios[0] || null, alertas
    };
  }

  const tieneAlerta = (fila) => fila.alertas.length > 0;

  // Todo lo guardado → { camas: [{ cama, activos, terminados, aplicaciones, tareas }], semillero, filas, tareasGenerales }.
  // activos, terminados, semillero y filas son resultados de resumirCultivo, por código. tareasGenerales: las de toda la huerta
  function resumirHuerta({ camas, cultivos, revisionesCultivo, aplicaciones, cosechas, tareas }, hoy) {
    const porCama = new Map(camas.map((c) => [c.codigo, c]));
    const filas = [...cultivos].sort(porCodigo).map((cultivo) => resumirCultivo(cultivo, {
      cama: porCama.get(cultivo.codigoCama) || null,
      revisiones: revisionesCultivo.filter((r) => r.codigoCultivo === cultivo.codigo),
      aplicaciones: aplicacionesDeCultivo(cultivo, aplicaciones),
      cosechas: cosechas.filter((c) => c.codigoCultivo === cultivo.codigo),
      tareas: tareas.filter((t) => t.referencia === cultivo.codigo)
    }, hoy));
    return {
      filas,
      semillero: filas.filter((f) => f.etapa === "semillero"),
      camas: [...camas].sort(porCodigo).map((cama) => {
        const suyos = filas.filter((f) => f.cultivo.codigoCama === cama.codigo);
        return {
          cama,
          activos: suyos.filter((f) => !f.cultivo.cierre),
          terminados: suyos.filter((f) => f.cultivo.cierre).sort((a, b) => b.cultivo.cierre.fecha.localeCompare(a.cultivo.cierre.fecha)),
          aplicaciones: ordenarRecientes(aplicaciones.filter((a) => a.arbolOCultivo === cama.codigo)),
          tareas: tareas.filter((t) => t.referencia === cama.codigo)
        };
      }),
      tareasGenerales: tareas.filter((t) => t.referencia === null)
    };
  }

  // Recordatorios de las tareas que no son de un cultivo: [{ …recordatorio, cama }]. Las de una cama dada de baja no salen
  const recordatoriosSinCultivo = ({ camas, tareasGenerales }, hoy) => [
    ...recordatoriosDeTareas(tareasGenerales, hoy).map((r) => ({ ...r, cama: null })),
    ...camas.filter(({ cama }) => !cama.baja).flatMap(({ cama, tareas }) => recordatoriosDeTareas(tareas, hoy).map((r) => ({ ...r, cama })))
  ];

  // "Lo que toca hacer": atrasado, de hoy y de los próximos días → [{ …recordatorio, fila, cama }] (fila: null si no es de un cultivo).
  // Un cultivo urgente sin nada para hoy ni atrasado sale de primero, con tipo "urgente" y sin fecha
  function pendientes(huerta, hoy) {
    const hasta = sumarDias(hoy, DIAS_PROXIMOS);
    const urgentes = huerta.filas
      .filter((f) => f.alertas.length === 1 && f.alertas[0].tipo === "urgente")
      .map((fila) => ({ tipo: "urgente", texto: "Cultivo urgente", fecha: null, cuando: "hoy", tarea: null, fila, cama: fila.cama }));
    const conFecha = [
      ...huerta.filas.flatMap((fila) => fila.recordatorios.map((r) => ({ ...r, fila, cama: fila.cama }))),
      ...recordatoriosSinCultivo(huerta, hoy).map((r) => ({ ...r, fila: null }))
    ];
    return [...urgentes, ...conFecha.filter((r) => r.fecha <= hasta).sort(porFecha)];
  }

  // Contador del menú: cultivos con alerta + tareas de una cama o de toda la huerta que ya tocan
  const contarAlertas = (huerta, hoy) =>
    huerta.filas.filter(tieneAlerta).length + recordatoriosSinCultivo(huerta, hoy).filter((r) => r.cuando !== "futura").length;

  /* ---------- Filtros ---------- */

  // fila: resultado de resumirCultivo. filtros: { texto, estado ("todos", "terminados" o clave), especie ("todas" o clave), soloAlerta }
  function pasaFiltros(fila, { texto, estado, especie, soloAlerta }) {
    const { cultivo, cama, actual } = fila;
    if (Boolean(cultivo.cierre) !== (estado === "terminados")) return false;
    if (estado !== "todos" && estado !== "terminados" && (!actual || actual.estado !== estado)) return false;
    if (especie !== "todas" && cultivo.especie !== especie) return false;
    if (soloAlerta && !tieneAlerta(fila)) return false;
    const buscado = normalizar(texto).trim();
    if (!buscado) return true;
    const textos = [cultivo.codigo, nombreCultivo(cultivo), cultivo.variedad, cultivo.notas,
      ...(cama ? [cama.codigo, cama.nombre] : []), ...(actual ? nombresPlagas(actual) : [])];
    return textos.some((t) => normalizar(t).includes(buscado));
  }

  Raiz.huerta = Raiz.huerta || {};
  Raiz.huerta.modelo = {
    ESPECIES_HUERTA, PLAGAS_HUERTA, LABORES_HUERTA, UNIDADES_COSECHA, MOTIVOS_CIERRE, ETAPAS, RECORDATORIOS, DIAS_REVISION_HUERTA, DIAS_PROXIMOS,
    nombreCultivo, nombresPlagas, siguienteCodigo, proximaRevisionSugerida, textoMedidas, etapaCultivo, aplicacionesDeCultivo, esperaCosecha,
    textoCantidad, totalCosechado, resumenCosechas, cuandoEs, textoAlerta, marcarHecha, ordenarTareas, agruparTareas, resumirCultivo, tieneAlerta, resumirHuerta, pendientes, contarAlertas, pasaFiltros
  };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

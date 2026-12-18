/* js/modulos/animales/modelo.js
   PURO: reglas de Animales (cantidades según los movimientos, retiros, resumen de cada lote, recordatorios, alertas y pendientes).
   Sin DOM, sin base de datos y sin la fecha del sistema: "hoy" llega por parámetro como "AAAA-MM-DD". */
(function (Raiz) {
  "use strict";
  const { normalizar } = Raiz.utilidades;
  const { sumarDias, diasEntre } = Raiz.fechas;
  const { ordenarRecientes } = Raiz.arboles.modelo;
  const { DIAS_PROXIMOS, siguienteCodigo, cuandoEs, textoAlerta, ordenarTareas, agruparTareas: agruparTareasDe } = Raiz.huerta.modelo;

  // Agregar una especie es agregar un renglón. "ave" solo decide si "Anotar huevos" viene marcado y el ícono sin foto
  const ESPECIES_ANIMALES = {
    gallina: { singular: "gallina", plural: "gallinas", ave: true },
    pollo: { singular: "pollo", plural: "pollos", ave: true },
    codorniz: { singular: "codorniz", plural: "codornices", ave: true },
    pato: { singular: "pato", plural: "patos", ave: true },
    pavo: { singular: "pavo", plural: "pavos", ave: true },
    conejo: { singular: "conejo", plural: "conejos", ave: false },
    curi: { singular: "curí", plural: "curíes", ave: false },
    cerdo: { singular: "cerdo", plural: "cerdos", ave: false },
    cabra: { singular: "cabra", plural: "cabras", ave: false },
    oveja: { singular: "oveja", plural: "ovejas", ave: false },
    vaca: { singular: "vaca", plural: "vacas", ave: false },
    caballo: { singular: "caballo", plural: "caballos", ave: false },
    otra: { singular: "otra", plural: "otras", ave: false }
  };

  // sentido: "entrada" | "salida" | "traslado". avisaRetiro: alguien se puede comer esos animales
  const TIPOS_MOVIMIENTO = {
    yaEstaban: { nombre: "Ya estaban", sentido: "entrada" },
    compra: { nombre: "Compra", sentido: "entrada", conValor: true },
    nacimiento: { nombre: "Nacimiento", sentido: "entrada" },
    regaloRecibido: { nombre: "Regalo recibido", sentido: "entrada" },
    otraEntrada: { nombre: "Otra entrada", sentido: "entrada" },
    muerte: { nombre: "Muerte", sentido: "salida", conCausa: true },
    venta: { nombre: "Venta", sentido: "salida", conValor: true, avisaRetiro: true },
    consumo: { nombre: "Consumo en casa", sentido: "salida", avisaRetiro: true },
    perdida: { nombre: "Pérdida o robo", sentido: "salida", conCausa: true },
    regaloEntregado: { nombre: "Regalo entregado", sentido: "salida", avisaRetiro: true },
    otraSalida: { nombre: "Otra salida", sentido: "salida" },
    traslado: { nombre: "Traslado", sentido: "traslado" }
  };

  const PROBLEMAS_ANIMALES = {
    decaimiento: "Decaimiento", respiratorio: "Respiratorio", diarrea: "Diarrea", acaros: "Ácaros o piojos",
    parasitos: "Parásitos internos", picaje: "Picaje", perdidaPlumas: "Pérdida de plumas o pelo", heridas: "Heridas o cojera",
    huevosBlandos: "Huevos blandos o sin cáscara", bajaPostura: "Baja de postura", noCome: "No come", otro: "Otro"
  };

  const CLASES_APLICACION = {
    vacuna: "Vacuna", medicamento: "Medicamento", desparasitante: "Desparasitante", vitaminas: "Vitaminas", desinfeccion: "Desinfección", otro: "Otro"
  };

  const MOTIVOS_CIERRE_LOTE = { acabado: "Se acabó el lote", error: "Registrado por error", otro: "Otro" };

  const DIAS_REVISION_ANIMALES = { urgente: 1, alta: 3, normal: 7 };

  // referencia de las tareas que son de todos los animales (null es de Huerta)
  const TODOS_LOS_ANIMALES = "animales";

  // En orden de importancia: si dos caen el mismo día, gana el primero. Los huevos no cuentan como próxima tarea
  const ORDEN_RECORDATORIOS = ["dosis", "tarea", "revisar", "huevos"];

  /* ---------- Nombres ---------- */

  const conMayuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);

  // { especie: "gallina" } → "Gallina"; { especie: "otra", otraEspecie: "Pavo real" } → "Pavo real"
  const nombreEspecie = ({ especie, otraEspecie }) =>
    (especie === "otra" && otraEspecie) || conMayuscula(ESPECIES_ANIMALES[especie] ? ESPECIES_ANIMALES[especie].singular : especie);

  // (58, lote) → "58 gallinas". Una especie escrita no tiene plural conocido: "Pavo real: 3"
  function textoAnimales(cantidad, lote) {
    const numero = cantidad.toLocaleString("es-CO");
    const especie = ESPECIES_ANIMALES[lote.especie];
    if (lote.especie === "otra" || !especie) return `${nombreEspecie(lote)}: ${numero}`;
    return `${numero} ${cantidad === 1 ? especie.singular : especie.plural}`;
  }

  const claveEspecie = ({ especie, otraEspecie }) => (especie === "otra" ? `otra:${normalizar(otraEspecie).trim()}` : especie);
  const mismaEspecie = (a, b) => claveEspecie(a) === claveEspecie(b);

  const nombresProblemas = ({ problemas, otroProblema }) =>
    problemas.map((clave) => (clave === "otro" && otroProblema) || PROBLEMAS_ANIMALES[clave] || clave);

  const proximaRevisionSugerida = (fecha, prioridad) => sumarDias(fecha, DIAS_REVISION_ANIMALES[prioridad]);

  // En semanas hasta completar un año; después, en años y meses. null sin fecha de nacimiento
  function textoEdad(fechaNacimiento, dia) {
    if (!fechaNacimiento) return null;
    const [a1, m1, d1] = fechaNacimiento.split("-").map(Number);
    const [a2, m2, d2] = dia.split("-").map(Number);
    const contar = (n, singular, plural) => `${n} ${n === 1 ? singular : plural}`;
    const meses = (a2 - a1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0);
    if (meses < 12) {
      const semanas = Math.floor(diasEntre(fechaNacimiento, dia) / 7);
      return semanas < 1 ? "Menos de 1 semana" : contar(semanas, "semana", "semanas");
    }
    const sobran = meses % 12;
    return `${contar(Math.floor(meses / 12), "año", "años")}${sobran ? ` y ${contar(sobran, "mes", "meses")}` : ""}`;
  }

  /* ---------- Cantidades ---------- */

  const movimientosDe = (codigo, movimientos) => movimientos.filter((m) => m.codigoLote === codigo || m.loteDestino === codigo);

  // Lo que un movimiento suma o resta en un lote. Un traslado resta en el origen y suma en el destino
  function efecto({ codigoLote, loteDestino, tipo, cantidad }, codigo) {
    if (loteDestino === codigo) return cantidad;
    if (codigoLote !== codigo) return 0;
    return TIPOS_MOVIMIENTO[tipo].sentido === "entrada" ? cantidad : -cantidad;
  }

  // Animales al terminar ese día
  const cantidadEn = (codigo, movimientos, dia) =>
    movimientos.filter((m) => m.fecha <= dia).reduce((suma, m) => suma + efecto(m, codigo), 0);

  // Los que pueden salir en una fecha sin que falten ese día ni después
  function disponiblesEn(codigo, movimientos, fecha) {
    const dias = [fecha, ...movimientosDe(codigo, movimientos).map((m) => m.fecha).filter((f) => f > fecha)];
    return Math.max(0, Math.min(...dias.map((dia) => cantidadEn(codigo, movimientos, dia))));
  }

  // Primer día en que alguno de esos lotes quedaría con menos de cero → { codigo, fecha }, o null si todo cuadra.
  // Sirve para comprobar los movimientos como quedarían al registrar, corregir o eliminar uno
  function saldoNegativo(movimientos, codigos) {
    for (const codigo of codigos) {
      const fechas = movimientosDe(codigo, movimientos).map((m) => m.fecha).sort();
      const fecha = fechas.find((dia) => cantidadEn(codigo, movimientos, dia) < 0);
      if (fecha) return { codigo, fecha };
    }
    return null;
  }

  // Al eliminar un movimiento, en los dos lotes si es un traslado
  const saldoSinMovimiento = (movimientos, { id, codigoLote, loteDestino }) =>
    saldoNegativo(movimientos.filter((m) => m.id !== id), [codigoLote, loteDestino].filter(Boolean));

  // → { muerte: 2, trasladoEntra: 5, trasladoSale: 3, … }, solo los tipos que hubo
  function totalesPorTipo(codigo, movimientos) {
    const totales = {};
    for (const m of movimientosDe(codigo, movimientos)) {
      const clave = m.tipo !== "traslado" ? m.tipo : m.loteDestino === codigo ? "trasladoEntra" : "trasladoSale";
      totales[clave] = (totales[clave] || 0) + m.cantidad;
    }
    return totales;
  }

  /* ---------- Aplicaciones: retiros y próxima dosis ---------- */

  const CAMPOS_RETIRO = { huevos: "diasRetiroHuevos", carne: "diasRetiroCarne" };

  // Retiro vigente ese día → { hasta, aplicacion }, o null. En la fecha "hasta" ya se puede consumir. tipo: "huevos" | "carne".
  // Un traslado trae el retiro que el lote de origen tenía ese día, propio o heredado. vistos: traslados ya recorridos (A → B → A)
  function retiroVigente(codigo, tipo, { aplicaciones, movimientos }, dia, vistos = []) {
    const campo = CAMPOS_RETIRO[tipo];
    const propios = aplicaciones
      .filter((a) => a.arbolOCultivo === codigo && a[campo] && a.fecha <= dia)
      .map((aplicacion) => ({ hasta: sumarDias(aplicacion.fecha, aplicacion[campo]), aplicacion }));
    const heredados = movimientos
      .filter((m) => m.loteDestino === codigo && m.fecha <= dia && !vistos.includes(m.id))
      .map((m) => retiroVigente(m.codigoLote, tipo, { aplicaciones, movimientos }, m.fecha, [...vistos, m.id]));
    return [...propios, ...heredados]
      .filter((r) => r && r.hasta > dia)
      .reduce((mayor, r) => (!mayor || r.hasta > mayor.hasta ? r : mayor), null);
  }

  // El mismo insumo, o el mismo nombre escrito sin distinguir tildes ni mayúsculas
  const claveProducto = ({ codigoInsumo, producto }) => (codigoInsumo ? `insumo:${codigoInsumo}` : `producto:${normalizar(producto).trim()}`);

  // insumos: Map código → insumo
  const nombreProducto = ({ codigoInsumo, producto }, insumos) =>
    (codigoInsumo ? (insumos.get(codigoInsumo) || { nombre: codigoInsumo }).nombre : producto);

  // Por cada producto vale su aplicación más reciente: si esa no trae próxima dosis, ya no hay nada que recordar
  function dosisPendientes(aplicaciones) {
    const ultimas = new Map();
    for (const a of ordenarRecientes(aplicaciones)) if (!ultimas.has(claveProducto(a))) ultimas.set(claveProducto(a), a);
    return [...ultimas.values()].filter((a) => a.proximaDosis);
  }

  /* ---------- Resumen de un lote ---------- */

  const porFecha = (a, b) => a.fecha.localeCompare(b.fecha)
    || ORDEN_RECORDATORIOS.indexOf(a.tipo) - ORDEN_RECORDATORIOS.indexOf(b.tipo);

  // → { tipo, texto, fecha, cuando: "atrasada" | "hoy" | "futura", tarea, aplicacion }
  const recordatorio = (tipo, texto, fecha, hoy, aplicacion = null) => ({ tipo, texto, fecha, cuando: cuandoEs(fecha, hoy), tarea: null, aplicacion });

  const recordatoriosDeTareas = (tareas, hoy) =>
    ordenarTareas(tareas, hoy).filter((r) => r.fecha).map((r) => ({ ...r, aplicacion: null }));

  // Todo lo que se calcula y no se guarda. datos: lo guardado de todos los lotes (los traslados y los retiros los relacionan), con porInsumo.
  // alertas: [{ tipo, texto, grave }], solo las que suman al contador. faltanHuevos: hoy no se han anotado, y no suma.
  // Un lote terminado no tiene alertas, recordatorios ni retiros
  function resumirLote(lote, datos, hoy) {
    const { codigo, cierre } = lote;
    const propios = (lista) => ordenarRecientes(lista.filter((r) => r.codigoLote === codigo));
    const movimientos = ordenarRecientes(movimientosDe(codigo, datos.movimientos));
    const revisiones = propios(datos.revisionesLote);
    const posturas = propios(datos.posturas);
    const aplicaciones = ordenarRecientes(datos.aplicaciones.filter((a) => a.arbolOCultivo === codigo));
    const tareas = datos.tareas.filter((t) => t.referencia === codigo);
    const actual = revisiones[0] || null;
    const cantidad = cantidadEn(codigo, movimientos, hoy);

    const recordatorios = cierre ? [] : [
      ...dosisPendientes(aplicaciones).map((a) =>
        recordatorio("dosis", `Próxima dosis de ${nombreProducto(a, datos.porInsumo)}`, a.proximaDosis, hoy, a)),
      ...recordatoriosDeTareas(tareas, hoy),
      ...(actual && actual.proximaRevision ? [recordatorio("revisar", "Revisar", actual.proximaRevision, hoy)] : [])
    ].sort(porFecha);
    const alertas = recordatorios
      .filter((r) => r.cuando !== "futura")
      .map((r) => ({ tipo: r.tipo, texto: textoAlerta(r, hoy), grave: r.cuando === "atrasada" }));
    if (!cierre && actual && actual.prioridad === "urgente") alertas.unshift({ tipo: "urgente", texto: "Lote urgente", grave: true });

    return {
      lote, cantidad, edad: textoEdad(lote.fechaNacimiento, cierre ? cierre.fecha : hoy),
      movimientos, revisiones, actual, aplicaciones, tareas, posturas, alimentos: propios(datos.alimentos),
      retiros: {
        huevos: cierre ? null : retiroVigente(codigo, "huevos", datos, hoy),
        carne: cierre ? null : retiroVigente(codigo, "carne", datos, hoy)
      },
      recordatorios, proximo: recordatorios[0] || null, alertas,
      faltanHuevos: !cierre && lote.anotarHuevos && cantidad > 0 && !posturas.some((p) => p.fecha === hoy)
    };
  }

  const tieneAlerta = (fila) => fila.alertas.length > 0;

  /* ---------- Todos los animales ---------- */

  const porCodigo = (a, b) => a.codigo.localeCompare(b.codigo, "es", { numeric: true });

  // Todo lo guardado → { filas, activos, terminados, tareasGenerales }. filas: resultados de resumirLote, por código.
  // terminados: del más reciente al más antiguo. tareasGenerales: las de todos los animales
  function resumirAnimales({ lotes, insumos = [], ...datos }, hoy) {
    const todo = { ...datos, porInsumo: new Map(insumos.map((i) => [i.codigo, i])) };
    const filas = [...lotes].sort(porCodigo).map((lote) => resumirLote(lote, todo, hoy));
    return {
      filas,
      activos: filas.filter((f) => !f.lote.cierre),
      terminados: filas.filter((f) => f.lote.cierre).sort((a, b) => b.lote.cierre.fecha.localeCompare(a.lote.cierre.fecha)),
      tareasGenerales: datos.tareas.filter((t) => t.referencia === TODOS_LOS_ANIMALES)
    };
  }

  // Encabezado: "58 gallinas · 1 conejo", con los lotes activos que tienen animales
  function textoTotales({ activos }) {
    const porEspecie = new Map();
    for (const { lote, cantidad } of activos) {
      const previo = porEspecie.get(claveEspecie(lote)) || { lote, cantidad: 0 };
      porEspecie.set(claveEspecie(lote), { lote: previo.lote, cantidad: previo.cantidad + cantidad });
    }
    const orden = Object.keys(ESPECIES_ANIMALES);
    return [...porEspecie.values()]
      .filter((t) => t.cantidad > 0)
      .sort((a, b) => orden.indexOf(a.lote.especie) - orden.indexOf(b.lote.especie))
      .map((t) => textoAnimales(t.cantidad, t.lote)).join(" · ");
  }

  // Lotes a los que se puede trasladar: activos, de la misma especie y distintos del de origen
  const lotesDestino = ({ activos }, lote) =>
    activos.map((f) => f.lote).filter((otro) => otro.codigo !== lote.codigo && mismaEspecie(otro, lote));

  // "Lo que toca hacer": atrasado, de hoy y de los próximos días → [{ …recordatorio, fila }] (fila: null si es de todos los animales).
  // Un lote urgente sin nada atrasado ni para hoy sale de primero, con tipo "urgente" y sin fecha; los huevos no lo quitan
  function pendientes({ activos, tareasGenerales }, hoy) {
    const hasta = sumarDias(hoy, DIAS_PROXIMOS);
    const urgentes = activos
      .filter((f) => f.alertas.length === 1 && f.alertas[0].tipo === "urgente")
      .map((fila) => ({ tipo: "urgente", texto: "Lote urgente", fecha: null, cuando: "hoy", tarea: null, aplicacion: null, fila }));
    const conFecha = [
      ...activos.flatMap((fila) => [
        ...fila.recordatorios,
        ...(fila.faltanHuevos ? [recordatorio("huevos", "Anotar huevos", hoy, hoy)] : [])
      ].map((r) => ({ ...r, fila }))),
      ...recordatoriosDeTareas(tareasGenerales, hoy).map((r) => ({ ...r, fila: null }))
    ];
    return [...urgentes, ...conFecha.filter((r) => r.fecha <= hasta).sort(porFecha)];
  }

  // Contador del menú: lotes activos con alerta + tareas de todos los animales que ya tocan
  const contarAlertas = ({ activos, tareasGenerales }, hoy) =>
    activos.filter(tieneAlerta).length + recordatoriosDeTareas(tareasGenerales, hoy).filter((r) => r.cuando !== "futura").length;

  // → { pendientes, enPausa, terminadas }, cada renglón con su fila. En pausa: las de un lote terminado. Misma regla de Huerta
  const agruparTareas = ({ filas, tareasGenerales }, hoy) =>
    agruparTareasDe({ filas: filas.map((f) => ({ ...f, cultivo: f.lote, cama: null })), camas: [], tareasGenerales }, hoy);

  Raiz.animales = Raiz.animales || {};
  Raiz.animales.modelo = {
    ESPECIES_ANIMALES, TIPOS_MOVIMIENTO, PROBLEMAS_ANIMALES, CLASES_APLICACION, MOTIVOS_CIERRE_LOTE, DIAS_REVISION_ANIMALES, DIAS_PROXIMOS, TODOS_LOS_ANIMALES,
    siguienteCodigo, nombreEspecie, textoAnimales, mismaEspecie, nombresProblemas, proximaRevisionSugerida, textoEdad,
    cantidadEn, disponiblesEn, saldoNegativo, saldoSinMovimiento, totalesPorTipo, retiroVigente, nombreProducto,
    tieneAlerta, resumirAnimales, textoTotales, lotesDestino, pendientes, contarAlertas, agruparTareas
  };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

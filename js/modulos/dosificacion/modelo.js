/* js/modulos/dosificacion/modelo.js
   PURO: los lugares donde se puede registrar una aplicación, y el historial: filas con su insumo y su lugar, filtros,
   meses, totales por insumo y lo que descontó de la bodega. Sin DOM ni base; "hoy" llega por parámetro. */
(function (Raiz) {
  "use strict";
  const { normalizar } = Raiz.utilidades;
  const { sumarDias } = Raiz.fechas;
  const { convertir, redondear, textoCantidad, salidasDe, efectoSalida } = Raiz.insumos.bodega;
  const { ordenarRecientes } = Raiz.arboles.modelo;
  const { actividadDe } = Raiz.arboles.dia;
  const { nombreCultivo } = Raiz.huerta.modelo;

  /* ---------- Lugares ---------- */

  // → [{ titulo, lugares: [{ codigo, nombre, detalle }] }], solo los activos y sin los grupos vacíos
  function lugaresActivos({ arboles, cultivos, camas, lotes }) {
    const porCodigo = (a, b) => a.codigo.localeCompare(b.codigo, "es", { numeric: true });
    const nombreCama = (codigo) => (camas.find((c) => c.codigo === codigo) || { nombre: codigo }).nombre;
    const grupo = (titulo, registros, activo, datos) =>
      ({ titulo, lugares: registros.filter(activo).sort(porCodigo).map((r) => ({ codigo: r.codigo, ...datos(r) })) });
    return [
      grupo("Árboles", arboles, (a) => !a.baja, (a) => ({ nombre: a.nombre, detalle: a.ubicacion || null })),
      grupo("Cultivos", cultivos, (c) => !c.cierre, (c) => ({ nombre: nombreCultivo(c), detalle: c.codigoCama ? nombreCama(c.codigoCama) : "En semillero" })),
      grupo("Camas completas", camas, (c) => !c.baja, (c) => ({ nombre: c.nombre, detalle: null })),
      grupo("Lotes de animales", lotes, (l) => !l.cierre, (l) => ({ nombre: l.nombre, detalle: null }))
    ].filter((g) => g.lugares.length);
  }

  const coincideLugar = ({ codigo, nombre, detalle }, texto) =>
    normalizar([codigo, nombre, detalle].filter(Boolean).join(" ")).includes(normalizar(texto));

  // Formulario del lugar que toma la mezcla en curso
  function rutaConMezcla(codigo) {
    if (codigo.startsWith("ARB-")) return `#/arboles/${codigo}/registrar/mezcla`;
    return `#/${codigo.startsWith("LOT-") ? "animales" : "huerta"}/${codigo}/aplicar/mezcla`;
  }

  /* ---------- Historial ---------- */

  const MODULOS_LUGAR = { arboles: "Árboles", huerta: "Huerta", animales: "Animales" };
  const ACTIVIDADES_HISTORIAL = { plagas: "Manejo de plagas", fertilizar: "Fertilización", labor: "Otra labor", salud: "Salud animal" };
  const FECHAS_HISTORIAL = { todo: "Todo", mes: "Este mes", dias30: "Últimos 30 días", anio: "Este año", rango: "Desde y hasta…" };

  const moduloDe = (codigo) => (codigo.startsWith("ARB-") ? "arboles" : codigo.startsWith("LOT-") ? "animales" : "huerta");
  const rutaLugar = (codigo) => `#/${moduloDe(codigo)}/${encodeURIComponent(codigo)}`;

  // datos: { aplicaciones, insumos, arboles, cultivos, camas, lotes } → de la más reciente a la más antigua:
  // [{ aplicacion, insumo (null si no lleva o lo borraron), nombre (insumo, labor o producto), borrado, lugar: { codigo, nombre }, modulo, actividad }]
  function filasHistorial({ aplicaciones, insumos, arboles, cultivos, camas, lotes }) {
    const porCodigo = new Map(insumos.map((i) => [i.codigo, i]));
    const lugares = new Map([...[...arboles, ...camas, ...lotes].map((r) => [r.codigo, r.nombre]), ...cultivos.map((c) => [c.codigo, nombreCultivo(c)])]);
    return ordenarRecientes(aplicaciones).map((aplicacion) => {
      const { codigoInsumo, labor, producto, arbolOCultivo: codigo } = aplicacion;
      const insumo = porCodigo.get(codigoInsumo) || null;
      const modulo = moduloDe(codigo);
      return {
        aplicacion, insumo,
        nombre: codigoInsumo ? (insumo ? insumo.nombre : codigoInsumo) : producto || labor || "Sin producto",
        borrado: Boolean(codigoInsumo) && !insumo,
        lugar: { codigo, nombre: lugares.get(codigo) || codigo },
        modulo,
        actividad: modulo === "animales" ? "salud" : actividadDe(aplicacion)
      };
    });
  }

  // filtros.fecha: una de FECHAS_HISTORIAL. → { desde, hasta } en "AAAA-MM-DD", con null donde no hay límite
  function rangoDe({ fecha, desde, hasta }, hoy) {
    if (fecha === "rango") return { desde: desde || null, hasta: hasta || null };
    const desdeDe = { mes: `${hoy.slice(0, 7)}-01`, dias30: sumarDias(hoy, -29), anio: `${hoy.slice(0, 4)}-01-01` };
    return { desde: desdeDe[fecha] || null, hasta: null };
  }

  const errorDeRango = ({ fecha, desde, hasta }) =>
    (fecha === "rango" && desde && hasta && desde > hasta ? "La fecha «desde» es posterior a «hasta»." : null);

  // filtros: { texto, fecha, desde, hasta, insumo, modulo, lugar, actividad }, con "todos" donde no se filtra
  function filtrarHistorial(filas, filtros, hoy) {
    const { desde, hasta } = rangoDe(filtros, hoy);
    const busca = normalizar(filtros.texto);
    const cumple = (elegido, valor) => elegido === "todos" || elegido === valor;
    return filas.filter(({ aplicacion: a, nombre, lugar, modulo, actividad }) =>
      (!desde || a.fecha >= desde) && (!hasta || a.fecha <= hasta)
      && cumple(filtros.insumo, a.codigoInsumo) && cumple(filtros.modulo, modulo) && cumple(filtros.lugar, lugar.codigo) && cumple(filtros.actividad, actividad)
      && normalizar([nombre, a.codigoInsumo, lugar.codigo, lugar.nombre, a.plagaOMotivo, a.quienAplico, a.observaciones].filter(Boolean).join(" ")).includes(busca));
  }

  const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

  // filas ya ordenadas → [{ mes: "2026-12", titulo: "Diciembre de 2026", filas }]
  function agruparPorMes(filas) {
    const meses = new Map();
    for (const fila of filas) {
      const mes = fila.aplicacion.fecha.slice(0, 7);
      if (!meses.has(mes)) meses.set(mes, { mes, titulo: `${MESES[Number(mes.slice(5)) - 1]} de ${mes.slice(0, 4)}`, filas: [] });
      meses.get(mes).filas.push(fila);
    }
    return [...meses.values()];
  }

  // Suma ml con L y g con kg. De 1.000 en adelante, en la unidad grande. Lo que no se puede sumar va aparte
  function sumarCantidades(cantidades) {
    const GRANDE = { ml: "L", g: "kg" };
    const sumas = new Map();
    for (const { cantidad, unidad } of cantidades) {
      const base = { L: "ml", kg: "g" }[unidad] || unidad || null;
      sumas.set(base, (sumas.get(base) || 0) + (GRANDE[base] ? convertir(cantidad, unidad, base) : cantidad));
    }
    return [...sumas].map(([base, suma]) => (GRANDE[base] && suma >= 1000
      ? { cantidad: redondear(convertir(suma, base, GRANDE[base])), unidad: GRANDE[base] } : { cantidad: redondear(suma), unidad: base }));
  }

  // Solo lo que lleva insumo → [{ codigo, nombre, borrado, veces, cantidades: [{ cantidad, unidad }], sinCantidad }], del más usado al menos
  function totalesPorInsumo(filas) {
    const porInsumo = new Map();
    for (const { aplicacion: a, nombre, borrado } of filas) {
      if (!a.codigoInsumo) continue;
      if (!porInsumo.has(a.codigoInsumo)) porInsumo.set(a.codigoInsumo, { codigo: a.codigoInsumo, nombre, borrado, gastos: [] });
      porInsumo.get(a.codigoInsumo).gastos.push({ cantidad: a.cantidadGastada ?? null, unidad: a.unidad });
    }
    return [...porInsumo.values()].map(({ gastos, ...insumo }) => {
      const conCantidad = gastos.filter((g) => g.cantidad !== null);
      return { ...insumo, veces: gastos.length, cantidades: sumarCantidades(conCantidad), sinCantidad: gastos.length - conCantidad.length };
    }).sort((a, b) => b.veces - a.veces || a.nombre.localeCompare(b.nombre, "es"));
  }

  const POR_QUE_NO = {
    sinCuenta: "No descontó de la bodega: no llevas la cuenta de este insumo.",
    anterior: "No descontó de la bodega: es anterior al último conteo.",
    sinCantidad: "No descontó de la bodega: no tiene cantidad gastada.",
    sinUnidad: "No descontó de la bodega: la cantidad no tiene unidad.",
    otraUnidad: "No descontó de la bodega: su unidad no se puede convertir a la del insumo."
  };

  // Si una aplicación descontó de la bodega, o por qué no. null si no lleva insumo o ya lo borraron
  function textoDescuento({ aplicacion, insumo }) {
    if (!insumo) return null;
    const [salida] = salidasDe(insumo.codigo, [aplicacion], []);
    const { descuenta, motivo } = efectoSalida(insumo, salida);
    return motivo ? POR_QUE_NO[motivo] : `Descontó ${textoCantidad(redondear(descuenta), insumo.unidad)} de la bodega.`;
  }

  Raiz.dosificacion = Raiz.dosificacion || {};
  Raiz.dosificacion.modelo = {
    lugaresActivos, coincideLugar, rutaConMezcla, rutaLugar,
    MODULOS_LUGAR, ACTIVIDADES_HISTORIAL, FECHAS_HISTORIAL,
    filasHistorial, errorDeRango, filtrarHistorial, agruparPorMes, totalesPorInsumo, textoDescuento
  };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

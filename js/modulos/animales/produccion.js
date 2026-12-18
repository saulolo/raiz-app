/* js/modulos/animales/produccion.js
   PURO: huevos (porcentaje de postura, promedio y totales) y alimento (ración, lo que queda y hasta cuándo alcanza).
   Sin DOM, sin base de datos y sin la fecha del sistema: "hoy" llega por parámetro como "AAAA-MM-DD". */
(function (Raiz) {
  "use strict";
  const { sumarDias } = Raiz.fechas;
  const { cantidadEn } = Raiz.animales.modelo;

  /* ---------- Huevos ---------- */

  const entreFechas = (posturas, desde, hasta) => posturas.filter((p) => p.fecha >= desde && p.fecha <= hasta);
  const sumarHuevos = (posturas) => posturas.reduce((suma, p) => suma + p.cantidad, 0);

  // Huevos de los últimos días, contando hoy
  const huevosUltimosDias = (posturas, dias, hoy) => sumarHuevos(entreFechas(posturas, sumarDias(hoy, 1 - dias), hoy));

  // Huevos del día entre los animales de ese mismo día, en % entero. null si ese día no había animales
  function porcentajePostura({ codigoLote, fecha, cantidad }, movimientos) {
    const animales = cantidadEn(codigoLote, movimientos, fecha);
    return animales > 0 ? Math.round((cantidad / animales) * 100) : null;
  }

  // De los días anotados entre hoy y los 6 anteriores. Un día sin anotar no cuenta como cero; null si no hay ninguno
  function promedioSemana(posturas, hoy) {
    const semana = entreFechas(posturas, sumarDias(hoy, -6), hoy);
    return semana.length ? sumarHuevos(semana) / semana.length : null;
  }

  // fila: resultado de resumirAnimales → { deHoy: postura | null, porcentaje, promedio, totalMes }
  function resumirHuevos({ posturas, movimientos }, hoy) {
    const deHoy = posturas.find((p) => p.fecha === hoy) || null;
    return {
      deHoy,
      porcentaje: deHoy && porcentajePostura(deHoy, movimientos),
      promedio: promedioSemana(posturas, hoy),
      totalMes: sumarHuevos(entreFechas(posturas, `${hoy.slice(0, 7)}-01`, hoy))
    };
  }

  /* ---------- Ración ---------- */

  // La última que empezó a más tardar ese día → { desde, kgDia }, o null
  const racionVigente = (raciones, dia) =>
    raciones.filter((r) => r.desde <= dia).reduce((ultima, r) => (!ultima || r.desde > ultima.desde ? r : ultima), null);

  // Raciones con la nueva, ordenadas por fecha. Si ya había una de esa fecha, la reemplaza; las demás no cambian
  const cambiarRacion = (raciones, { desde, kgDia }) =>
    [...raciones.filter((r) => r.desde !== desde), { desde, kgDia }].sort((a, b) => a.desde.localeCompare(b.desde));

  /* ---------- Cuenta del alimento ---------- */

  // La cuenta va en gramos enteros: con decimales, 0,1 + 0,2 kg no da 0,3 y se perdería un día
  const aGramos = (kg) => Math.round(kg * 1000);
  const sumarGramos = (entradas) => entradas.reduce((suma, e) => suma + aGramos(e.kg), 0);

  const racionEnGramos = (raciones, dia) => {
    const racion = racionVigente(raciones, dia);
    return racion ? aGramos(racion.kgDia) : 0;
  };

  // Un día de la cuenta: los gramos que quedan al terminarlo y si la ración alcanzó completa.
  // Un conteo reemplaza la cuenta; encima solo suman las entradas de ese día registradas después
  function cerrarDia(saldo, registros, gasto) {
    const entradas = registros.filter((r) => r.tipo === "entrada");
    const conteo = registros.filter((r) => r.tipo === "conteo")
      .reduce((ultimo, r) => (!ultimo || r.creado >= ultimo.creado ? r : ultimo), null);
    if (conteo) return { saldo: aGramos(conteo.kg) + sumarGramos(entradas.filter((e) => e.creado > conteo.creado)), completo: true };
    const disponible = saldo + sumarGramos(entradas);
    return { saldo: Math.max(0, disponible - gasto), completo: disponible >= gasto };
  }

  // → { quedan, alcanzaHasta } al terminar ese día. quedan: kilos, o null sin registros.
  // alcanzaHasta: último día con la ración completa (ya pasó si el alimento se acabó), o null sin ración o sin entradas
  function cuentaAlimento({ raciones, alimentos }, hoy) {
    const registros = alimentos.filter((a) => a.fecha <= hoy);
    if (!registros.length) return { quedan: null, alcanzaHasta: null };

    const porDia = new Map();
    for (const r of registros) porDia.set(r.fecha, [...(porDia.get(r.fecha) || []), r]);

    let saldo = 0;
    let ultimoCompleto = null;
    for (let dia = [...porDia.keys()].sort()[0]; dia <= hoy; dia = sumarDias(dia, 1)) {
      const cierre = cerrarDia(saldo, porDia.get(dia) || [], racionEnGramos(raciones, dia));
      saldo = cierre.saldo;
      if (cierre.completo) ultimoCompleto = dia;
    }

    const gasto = racionEnGramos(raciones, hoy);
    const diasCompletos = gasto > 0 ? Math.floor(saldo / gasto) : 0;
    const seSabe = gasto > 0 && registros.some((r) => r.tipo === "entrada");
    return {
      quedan: saldo / 1000,
      alcanzaHasta: !seSabe ? null : diasCompletos > 0 ? sumarDias(hoy, diasCompletos) : ultimoCompleto
    };
  }

  // fila: resultado de resumirAnimales → { racion, gramosPorAnimal, gasto30Dias, quedan, alcanzaHasta }
  function resumirAlimento({ lote, cantidad, alimentos }, hoy) {
    const racion = racionVigente(lote.raciones, hoy);
    return {
      racion,
      gramosPorAnimal: racion && cantidad > 0 ? Math.round(aGramos(racion.kgDia) / cantidad) : null,
      gasto30Dias: racion ? (aGramos(racion.kgDia) * 30) / 1000 : null,
      ...cuentaAlimento({ raciones: lote.raciones, alimentos }, hoy)
    };
  }

  Raiz.animales.produccion = {
    huevosUltimosDias, porcentajePostura, promedioSemana, resumirHuevos, racionVigente, cambiarRacion, cuentaAlimento, resumirAlimento
  };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

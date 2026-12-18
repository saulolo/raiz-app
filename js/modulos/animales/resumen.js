/* js/modulos/animales/resumen.js
   Franja de resumen de Animales, solo para leer: animales activos, huevos de los últimos 7 días, para cuántos días
   alcanza el alimento (el lote que se acaba primero) y lotes con alerta. */
(function (Raiz) {
  "use strict";
  const { formatearFecha, diasEntre } = Raiz.fechas;
  const { htmlTarjetasResumen, montarResumen, vieneDelModulo } = Raiz.componentes;
  const { huevosUltimosDias, resumirAlimento } = Raiz.animales.produccion;

  // El lote cuyo alimento se acaba primero, entre los que tienen ración y alguna entrada: { dias, fecha, lote } | null
  function alimentoMasCorto(activos, hoy) {
    return activos
      .map((fila) => ({ lote: fila.lote, fecha: resumirAlimento(fila, hoy).alcanzaHasta }))
      .filter((a) => a.fecha)
      .map((a) => ({ ...a, dias: Math.max(0, diasEntre(hoy, a.fecha)) }))
      .reduce((menor, a) => (!menor || a.dias < menor.dias ? a : menor), null);
  }

  // animales: lo que devuelve leerAnimales. hoy: "AAAA-MM-DD"
  function htmlResumen(animales, hoy) {
    const activos = animales.activos;
    if (!activos.length) return "";
    const total = activos.reduce((suma, f) => suma + f.cantidad, 0);
    const ponedoras = activos.filter((f) => f.lote.anotarHuevos);
    const alimento = alimentoMasCorto(activos, hoy);
    const conAlerta = activos.filter((f) => f.alertas.length).length;
    const tarjetas = [
      { clave: "animales", etiqueta: total === 1 ? "Animal" : "Animales", valor: total, tono: "bien", filtra: false,
        ayuda: `En ${activos.length} ${activos.length === 1 ? "lote activo" : "lotes activos"}` },
      ...(ponedoras.length ? [{
        clave: "huevos", etiqueta: "Huevos en 7 días", filtra: false, tono: "neutro",
        valor: ponedoras.reduce((suma, f) => suma + huevosUltimosDias(f.posturas, 7, hoy), 0),
        ayuda: "Los anotados entre hoy y los 6 días anteriores"
      }] : []),
      ...(alimento ? [{
        clave: "alimento", etiqueta: alimento.dias === 1 ? "Día de alimento" : "Días de alimento", valor: alimento.dias, filtra: false,
        tono: alimento.dias <= 3 ? "alerta" : alimento.dias <= 7 ? "aviso" : "bien",
        ayuda: `El primero que se acaba: ${alimento.lote.nombre}, alcanza hasta el ${formatearFecha(alimento.fecha)}`
      }] : []),
      { clave: "alerta", etiqueta: conAlerta === 1 ? "Lote con alerta" : "Lotes con alerta", valor: conAlerta, filtra: false,
        tono: conAlerta ? "alerta" : "bien", ayuda: "Urgentes, o con algo atrasado o para hoy" }
    ];
    return `<section class="resumen" aria-label="Resumen de Animales">${htmlTarjetasResumen(tarjetas)}</section>`;
  }

  const montar = (contenedor) => montarResumen(contenedor, { animar: !vieneDelModulo("animales") });

  Raiz.animales.resumen = { htmlResumen, montar };
})(window.Raiz = window.Raiz || {});

/* pruebas/produccion-animales.prueba.js
   Huevos y alimento de Animales con "hoy" fijo en 2026-12-16 (casos de SPEC 05). */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const P = Raiz.animales.produccion;

  const HOY = "2026-12-16";
  const AYER = "2026-12-15";

  describir("Animales: huevos", () => {
    const postura = (fecha, cantidad) => ({ codigoLote: "LOT-01", fecha, cantidad, rotos: null });
    const movimiento = (fecha, tipo, cantidad) => ({ codigoLote: "LOT-01", loteDestino: null, fecha, tipo, cantidad });
    const sesenta = movimiento("2026-12-01", "yaEstaban", 60);

    probar("45 huevos con 60 gallinas son 75 %", () => {
      esperarQue(P.porcentajePostura(postura(HOY, 45), [sesenta])).sea(75);
    });
    probar("2 muertes de hoy no cambian el porcentaje de ayer", () => {
      const movimientos = [sesenta, movimiento(HOY, "muerte", 2)];
      esperarQue([AYER, HOY].map((dia) => P.porcentajePostura(postura(dia, 45), movimientos))).seaIgualA([75, 78]);
    });
    probar("sin animales ese día no hay porcentaje", () => {
      esperarQue(P.porcentajePostura(postura("2026-11-30", 5), [sesenta])).seaNulo();
    });
    probar("40 y 50 en los únicos dos días anotados promedian 45", () => {
      esperarQue(P.promedioSemana([postura(HOY, 40), postura("2026-12-12", 50)], HOY)).sea(45);
    });
    probar("el promedio cuenta los ceros anotados y llega hasta 6 días atrás", () => {
      esperarQue(P.promedioSemana([postura(HOY, 40), postura(AYER, 0)], HOY)).sea(20);
      esperarQue(P.promedioSemana([postura("2026-12-10", 30), postura("2026-12-09", 90)], HOY)).sea(30);
      esperarQue(P.promedioSemana([postura("2026-12-09", 90)], HOY)).seaNulo();
    });
    probar("huevos de los últimos 7 y 30 días", () => {
      const posturas = [postura(HOY, 1), postura("2026-12-10", 2), postura("2026-12-09", 4), postura("2026-11-17", 8), postura("2026-11-16", 16)];
      esperarQue([7, 30].map((dias) => P.huevosUltimosDias(posturas, dias, HOY))).seaIgualA([3, 15]);
    });
    probar("resumen: lo de hoy, porcentaje, promedio y total del mes", () => {
      const posturas = [postura(HOY, 45), postura("2026-12-01", 30), postura("2026-11-30", 99)];
      esperarQue(P.resumirHuevos({ posturas, movimientos: [sesenta] }, HOY))
        .seaIgualA({ deHoy: posturas[0], porcentaje: 75, promedio: 45, totalMes: 75 });
      esperarQue(P.resumirHuevos({ posturas: [], movimientos: [sesenta] }, HOY))
        .seaIgualA({ deHoy: null, porcentaje: null, promedio: null, totalMes: 0 });
    });
  });

  describir("Animales: alimento", () => {
    const registro = (tipo) => (fecha, kg, hora = "08:00:00") => ({ codigoLote: "LOT-01", tipo, fecha, kg, creado: `${fecha}T${hora}` });
    const entrada = registro("entrada");
    const conteo = registro("conteo");
    const racion = (kgDia, desde = "2026-12-01") => ({ desde, kgDia });
    const cuenta = (alimentos, raciones = [racion(6)], dia = HOY) => {
      const { quedan, alcanzaHasta } = P.cuentaAlimento({ raciones, alimentos }, dia);
      return [quedan, alcanzaHasta];
    };

    probar("40 kg hoy con ración de 6: quedan 34 y alcanza hasta el 21/12/2026", () => {
      esperarQue(cuenta([entrada(HOY, 40)])).seaIgualA([34, "2026-12-21"]);
    });
    probar("«Quedan 24 kg» hoy lo cambia al 20/12/2026", () => {
      esperarQue(cuenta([entrada(HOY, 40), conteo(HOY, 24, "18:00:00")])).seaIgualA([24, "2026-12-20"]);
    });
    probar("el conteo no gasta la ración de ese día, y sí la de los siguientes", () => {
      esperarQue(cuenta([entrada("2026-12-10", 40), conteo("2026-12-14", 20)])).seaIgualA([8, "2026-12-17"]);
    });
    probar("el mismo día del conteo solo suma lo que se registró después, y vale el último conteo", () => {
      const tarde = conteo(HOY, 10, "12:00:00");
      esperarQue(cuenta([entrada(HOY, 40, "08:00:00"), tarde])[0]).sea(10);
      esperarQue(cuenta([tarde, entrada(HOY, 40, "15:00:00")])[0]).sea(50);
      esperarQue(cuenta([conteo(HOY, 5, "16:00:00"), tarde])[0]).sea(5);
    });
    probar("cambiar hoy la ración no toca el gasto de los días anteriores", () => {
      const entradas = [entrada("2026-12-14", 40)];
      const raciones = P.cambiarRacion([racion(6)], { desde: HOY, kgDia: 8 });
      esperarQue(cuenta(entradas, raciones, AYER)).seaIgualA([28, "2026-12-19"]);
      esperarQue(cuenta(entradas, raciones)).seaIgualA([20, "2026-12-18"]);
    });
    probar("cambiar la ración reemplaza la de la misma fecha y deja la lista ordenada", () => {
      const previas = [racion(6), racion(7, HOY)];
      esperarQue(P.cambiarRacion(previas, { desde: HOY, kgDia: 8 })).seaIgualA([racion(6), racion(8, HOY)]);
      esperarQue(P.cambiarRacion(previas, { desde: "2026-12-10", kgDia: 5 }).map((r) => r.kgDia)).seaIgualA([6, 5, 7]);
      esperarQue(previas.length).sea(2);
    });
    probar("una entrada después de acabarse empieza desde cero, no en negativo", () => {
      esperarQue(cuenta([entrada("2026-12-05", 12), entrada(HOY, 40)])).seaIgualA([34, "2026-12-21"]);
    });
    probar("si ya se acabó, la fecha es el último día con la ración completa", () => {
      esperarQue(cuenta([entrada("2026-12-10", 15)])).seaIgualA([0, "2026-12-11"]);
      esperarQue(cuenta([entrada(HOY, 6)])).seaIgualA([0, HOY]);
      esperarQue(cuenta([entrada(HOY, 4)])).seaIgualA([0, null]);
    });
    probar("sin ración o sin entradas no hay fecha", () => {
      esperarQue(cuenta([entrada(HOY, 40)], [])).seaIgualA([40, null]);
      esperarQue(cuenta([])).seaIgualA([null, null]);
      esperarQue(cuenta([conteo(HOY, 24)])).seaIgualA([24, null]);
    });
    probar("los decimales no hacen perder un día", () => {
      esperarQue(cuenta([entrada(HOY, 0.4)], [racion(0.1)])).seaIgualA([0.3, "2026-12-19"]);
    });
    probar("resumen: 6 kg entre 60 gallinas son 100 g por animal y 180 kg en 30 días", () => {
      const resumir = (cantidad, raciones = [racion(6)]) =>
        P.resumirAlimento({ lote: { raciones }, cantidad, alimentos: [entrada(HOY, 40)] }, HOY);
      esperarQue(resumir(60)).seaIgualA({ racion: racion(6), gramosPorAnimal: 100, gasto30Dias: 180, quedan: 34, alcanzaHasta: "2026-12-21" });
      esperarQue(resumir(0).gramosPorAnimal).seaNulo();
      esperarQue(resumir(60, [])).seaIgualA({ racion: null, gramosPorAnimal: null, gasto30Dias: null, quedan: 40, alcanzaHasta: null });
    });
  });
})();

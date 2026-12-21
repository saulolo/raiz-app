/* pruebas/fechas.prueba.js
   Fechas del núcleo (ISO local, formato colombiano y validación) y utilidades de texto. */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const { ahoraIso, formatearFecha, formatearFechaHora, fechaValida } = Raiz.fechas;
  const { escaparHtml, normalizar, dosDigitos } = Raiz.utilidades;

  describir("Fechas", () => {
    probar("ahoraIso da hora local en ISO, sin zona", () => {
      esperarQue(ahoraIso(new Date(2026, 11, 14, 10, 5, 3))).sea("2026-12-14T10:05:03");
    });

    probar("formatearFecha: AAAA-MM-DD → DD/MM/AAAA", () => {
      esperarQue(formatearFecha("2028-08-13")).sea("13/08/2028");
    });
    probar("formatearFecha: AAAA-MM → MM/AAAA", () => {
      esperarQue(formatearFecha("2028-02")).sea("02/2028");
    });
    probar("formatearFecha: sin fecha → texto vacío", () => {
      esperarQue(formatearFecha(null)).sea("");
    });
    probar("formatearFechaHora: fecha y hora en formato colombiano", () => {
      esperarQue(formatearFechaHora("2026-12-14T10:05:00")).sea("14/12/2026 10:05");
      esperarQue(formatearFechaHora(null)).sea("—");
    });

    probar("fechaValida acepta una fecha que existe", () => {
      esperarQue(fechaValida("2028-08-13")).seaVerdadero();
      esperarQue(fechaValida("2028-02-29")).seaVerdadero(); // 2028 es bisiesto
    });
    probar("fechaValida rechaza fechas que no existen", () => {
      esperarQue(fechaValida("2027-02-29")).seaFalso();
      esperarQue(fechaValida("2028-04-31")).seaFalso();
      esperarQue(fechaValida("2028-13-01")).seaFalso();
    });
    probar("fechaValida rechaza el formato colombiano", () => {
      esperarQue(fechaValida("13/08/2028")).seaFalso();
    });
    probar("fechaValida acepta AAAA-MM solo con permitirMes", () => {
      esperarQue(fechaValida("2028-12")).seaFalso();
      esperarQue(fechaValida("2028-12", { permitirMes: true })).seaVerdadero();
      esperarQue(fechaValida("2028-13", { permitirMes: true })).seaFalso();
    });
  });

  describir("Suma y resta de días", () => {
    const { sumarDias, diasEntre } = Raiz.fechas;
    probar("sumarDias cruza mes, año y febrero bisiesto", () => {
      esperarQue(sumarDias("2026-12-15", 30)).sea("2027-01-14");
      esperarQue(sumarDias("2028-02-28", 1)).sea("2028-02-29");
      esperarQue(sumarDias("2026-12-01", -1)).sea("2026-11-30");
    });
    probar("diasEntre cuenta días de calendario", () => {
      esperarQue(diasEntre("2026-12-10", "2026-12-15")).sea(5);
      esperarQue(diasEntre("2026-12-15", "2026-12-15")).sea(0);
      esperarQue(diasEntre("2026-12-15", "2026-12-10")).sea(-5);
    });
  });

  describir("Utilidades de texto", () => {
    probar("normalizar quita tildes y mayúsculas", () => {
      esperarQue(normalizar("Árboles CÍTRICOS ñame")).sea("arboles citricos name");
      esperarQue(normalizar(null)).sea("");
    });
    probar("escaparHtml escapa los caracteres de HTML", () => {
      esperarQue(escaparHtml(`<a href="x">&'`)).sea("&lt;a href=&quot;x&quot;&gt;&amp;&#39;");
      esperarQue(escaparHtml(null)).sea("");
    });
    probar("dosDigitos rellena con cero", () => {
      esperarQue(dosDigitos(4)).sea("04");
      esperarQue(dosDigitos(123)).sea("123");
    });
  });
})();

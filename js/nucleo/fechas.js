/* js/nucleo/fechas.js
   Fechas en hora local: ISO sin zona, fecha de hoy sin hora, formato colombiano, validación y suma de días. */
(function (Raiz) {
  "use strict";
  const { dosDigitos } = Raiz.utilidades;

  // Fecha y hora local en ISO sin zona: "2026-12-14T10:00:00"
  function ahoraIso(fecha = new Date()) {
    return `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}` +
      `T${dosDigitos(fecha.getHours())}:${dosDigitos(fecha.getMinutes())}:${dosDigitos(fecha.getSeconds())}`;
  }

  function hoySinHora() {
    const h = new Date();
    return new Date(h.getFullYear(), h.getMonth(), h.getDate());
  }

  // Formato colombiano: "2028-08-13" → "13/08/2028"; "2028-02" → "02/2028"
  function formatearFecha(valor) {
    if (!valor) return "";
    const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(valor);
    if (!m) return valor;
    return m[3] ? `${m[3]}/${m[2]}/${m[1]}` : `${m[2]}/${m[1]}`;
  }

  // "2026-12-14T10:05:00" → "14/12/2026 10:05"
  function formatearFechaHora(valor) {
    if (!valor) return "—";
    const [fecha, hora = ""] = valor.split("T");
    return `${formatearFecha(fecha)} ${hora.slice(0, 5)}`.trim();
  }

  // "AAAA-MM-DD" o "AAAA-MM", y que la fecha exista
  function fechaValida(valor, { permitirMes = false } = {}) {
    const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(valor);
    if (!m || (!m[3] && !permitirMes)) return false;
    const anio = Number(m[1]);
    const mes = Number(m[2]);
    if (mes < 1 || mes > 12) return false;
    if (!m[3]) return true;
    const dia = Number(m[3]);
    const fecha = new Date(anio, mes - 1, dia);
    return fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia;
  }

  // "AAAA-MM-DD" → Date local a medianoche
  function aFecha(iso) {
    const [anio, mes, dia] = iso.split("-").map(Number);
    return new Date(anio, mes - 1, dia);
  }

  // "2026-12-15" + 30 → "2027-01-14"
  function sumarDias(iso, dias) {
    const fecha = aFecha(iso);
    return ahoraIso(new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + dias)).slice(0, 10);
  }

  // Días de calendario entre dos "AAAA-MM-DD" (negativo si hasta es anterior). Se redondea por los cambios de hora
  const diasEntre = (desde, hasta) => Math.round((aFecha(hasta) - aFecha(desde)) / 86400000);

  // "AAAA-MM-DD" de hoy, en hora local
  const hoyIso = () => ahoraIso().slice(0, 10);

  // La misma, para nombres de archivo
  const fechaArchivo = hoyIso;

  Raiz.fechas = { ahoraIso, hoySinHora, formatearFecha, formatearFechaHora, fechaValida, sumarDias, diasEntre, hoyIso, fechaArchivo };
})(window.Raiz = window.Raiz || {});

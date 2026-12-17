/* js/modulos/huerta/validaciones.js
   PURO: validación de los formularios de Huerta. Reciben los valores del formulario (vacíos ya en null)
   → { campo: "mensaje" }, vacío si todo está bien. La revisión y la baja de una cama se validan como en Árboles. */
(function (Raiz) {
  "use strict";
  const { fechaValida } = Raiz.fechas;
  const { validarAplicacion: validarAplicacionComun, validarRevision, validarBaja } = Raiz.arboles.modelo;
  const { ESPECIES_HUERTA, LABORES_HUERTA, UNIDADES_COSECHA, MOTIVOS_CIERRE } = Raiz.huerta.modelo;

  // Quita los campos sin error
  const soloErrores = (errores) => Object.fromEntries(Object.entries(errores).filter(([, mensaje]) => mensaje));

  // Fecha de algo que ya pasó. desde: no puede ser anterior (la siembra)
  function errorFechaPasada(fecha, hoy, desde = null) {
    if (!fecha || !fechaValida(fecha)) return "Escribe una fecha válida.";
    if (fecha > hoy) return "La fecha no puede ser futura.";
    return desde && fecha < desde ? "No puede ser anterior a la siembra." : null;
  }

  // Fecha opcional que no puede ser anterior a otra (desde: null si esa otra no es válida)
  function errorFechaEsperada(fecha, desde, mensaje) {
    if (!fecha) return null;
    if (!fechaValida(fecha)) return "Fecha no válida.";
    return desde && fecha < desde ? mensaje : null;
  }

  // Números opcionales
  function errorPositivo(valor) {
    if (valor === null) return null;
    const n = Number(valor);
    return Number.isFinite(n) && n > 0 ? null : "Debe ser un número mayor que 0.";
  }

  function errorEntero(valor, minimo) {
    if (valor === null) return null;
    const n = Number(valor);
    return Number.isInteger(n) && n >= minimo ? null : `Debe ser un número entero, ${minimo === 0 ? "0 o mayor" : "mayor que 0"}.`;
  }

  const validarCama = (datos) => soloErrores({
    nombre: datos.nombre ? null : "El nombre es obligatorio.",
    largoM: errorPositivo(datos.largoM),
    anchoM: errorPositivo(datos.anchoM)
  });

  // datos.lugar: "semillero" | "CAM-NN". camas: códigos que se pueden elegir. trasplantado: ya pasó del semillero a una cama
  function validarCultivo(datos, { hoy, camas, trasplantado = false }) {
    const errorSiembra = errorFechaPasada(datos.fechaSiembra, hoy);
    const siembra = errorSiembra ? null : datos.fechaSiembra;
    const antesDeSiembra = "No puede ser anterior a la siembra.";
    return soloErrores({
      especie: ESPECIES_HUERTA[datos.especie] ? null : "Elige un cultivo.",
      otraEspecie: datos.especie === "otra" && !datos.otraEspecie ? "Escribe qué sembraste." : null,
      lugar: datos.lugar === "semillero" || camas.includes(datos.lugar) ? null : "Elige dónde está.",
      fechaSiembra: errorSiembra,
      fechaTrasplante: trasplantado ? errorFechaPasada(datos.fechaTrasplante, hoy, siembra) : null,
      trasplanteEsperado: datos.lugar === "semillero" ? errorFechaEsperada(datos.trasplanteEsperado, siembra, antesDeSiembra) : null,
      plantas: errorEntero(datos.plantas, 1),
      proximaCosecha: errorFechaEsperada(datos.proximaCosecha, siembra, antesDeSiembra)
    });
  }

  const validarTrasplante = (datos, { cultivo, hoy, camas }) => soloErrores({
    codigoCama: camas.includes(datos.codigoCama) ? null : "Elige una cama.",
    fecha: errorFechaPasada(datos.fecha, hoy, cultivo.fechaSiembra),
    plantas: errorEntero(datos.plantas, 1)
  });

  // tipo: "insumo" | "labor". Los días de espera solo cuentan con insumo
  const validarAplicacion = (datos, { tipo, hoy }) => ({
    ...validarAplicacionComun(datos, { tipo, hoy, labores: LABORES_HUERTA }),
    ...soloErrores({ diasCarencia: tipo === "insumo" ? errorEntero(datos.diasCarencia, 0) : null })
  });

  // datos.despues: "sigue" | "ultima". La próxima cosecha solo cuenta si sigue produciendo
  function validarCosecha(datos, { cultivo, hoy }) {
    const errorFecha = errorFechaPasada(datos.fecha, hoy, cultivo.fechaSiembra);
    const proxima = datos.despues === "sigue" ? datos.proximaCosecha : null;
    return soloErrores({
      fecha: errorFecha,
      cantidad: datos.cantidad === null ? "Escribe cuánto cosechaste." : errorPositivo(datos.cantidad),
      unidad: UNIDADES_COSECHA[datos.unidad] ? null : "Elige una unidad.",
      despues: ["sigue", "ultima"].includes(datos.despues) ? null : "Elige una opción.",
      proximaCosecha: errorFechaEsperada(proxima, errorFecha ? null : datos.fecha, "No puede ser anterior a esta cosecha.")
    });
  }

  const validarCierre = (datos, { cultivo, hoy }) => soloErrores({
    motivo: MOTIVOS_CIERRE[datos.motivo] ? null : "Elige un motivo.",
    fecha: errorFechaPasada(datos.fecha, hoy, cultivo.fechaSiembra)
  });

  // terminada: ya se hizo y no se repite; puede quedar sin fecha. Con fecha, vuelve a estar pendiente
  function validarTarea(datos, { terminada = false } = {}) {
    const sinFecha = terminada ? null : "Escribe una fecha válida.";
    return soloErrores({
      texto: datos.texto ? null : "Escribe qué hay que hacer.",
      fecha: datos.fecha ? errorFechaEsperada(datos.fecha, null) : sinFecha,
      repetirCadaDias: errorEntero(datos.repetirCadaDias, 1)
    });
  }

  Raiz.huerta.validaciones = {
    validarCama, validarCultivo, validarTrasplante, validarRevision, validarAplicacion, validarCosecha, validarCierre, validarBaja, validarTarea
  };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

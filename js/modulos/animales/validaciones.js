/* js/modulos/animales/validaciones.js
   PURO: validación de los formularios de Animales. Reciben los valores del formulario (vacíos ya en null)
   → { campo: "mensaje" }, vacío si todo está bien. Las tareas se validan como en Huerta. */
(function (Raiz) {
  "use strict";
  const { fechaValida, formatearFecha } = Raiz.fechas;
  const { validarRevision: validarRevisionComun, validarAplicacion: validarAplicacionComun } = Raiz.arboles.modelo;
  const { validarTarea } = Raiz.huerta.validaciones;
  const {
    ESPECIES_ANIMALES, TIPOS_MOVIMIENTO, CLASES_APLICACION, MOTIVOS_CIERRE_LOTE, cantidadEn, disponiblesEn, saldoNegativo
  } = Raiz.animales.modelo;

  // Quita los campos sin error
  const soloErrores = (errores) => Object.fromEntries(Object.entries(errores).filter(([, mensaje]) => mensaje));

  // Fecha de algo que ya pasó
  function errorFechaPasada(fecha, hoy) {
    if (!fecha || !fechaValida(fecha)) return "Escribe una fecha válida.";
    return fecha > hoy ? "La fecha no puede ser futura." : null;
  }

  // Números opcionales: null (o un campo que no está en el formulario) no es error
  const estaVacio = (valor) => valor === null || valor === undefined;

  function errorEntero(valor, minimo) {
    if (estaVacio(valor)) return null;
    const n = Number(valor);
    return Number.isInteger(n) && n >= minimo ? null : `Debe ser un número entero, ${minimo === 0 ? "0 o mayor" : "mayor que 0"}.`;
  }

  function errorNumero(valor, { permitirCero }) {
    if (estaVacio(valor)) return null;
    const n = Number(valor);
    return Number.isFinite(n) && (n > 0 || (permitirCero && n === 0)) ? null : `Debe ser un número ${permitirCero ? "mayor o igual a" : "mayor que"} 0.`;
  }

  const errorValor = (tipo, valorCop) => (tipo && tipo.conValor ? errorNumero(valorCop, { permitirCero: true }) : null);
  const errorCantidad = (cantidad) => (estaVacio(cantidad) ? "Escribe cuántos animales son." : errorEntero(cantidad, 1));
  const errorOtroProblema = ({ problemas, otroProblema }) => (problemas.includes("otro") && !otroProblema ? "Escribe cuál problema viste." : null);

  // El lote y su movimiento inicial (cantidad, tipo, fecha, valorCop); al crear, también su primera revisión.
  // edicion: null al crear, o { lote, inicial, movimientos, tieneTraslados }. movimientos: todos, para comprobar que nunca falten animales
  function validarLote(datos, { hoy, edicion = null }) {
    const tipo = TIPOS_MOVIMIENTO[datos.tipo];
    const errores = soloErrores({
      nombre: datos.nombre ? null : "El nombre es obligatorio.",
      especie: ESPECIES_ANIMALES[datos.especie] ? null : "Elige una especie.",
      otraEspecie: datos.especie === "otra" && !datos.otraEspecie ? "Escribe qué animales son." : null,
      fechaNacimiento: datos.fechaNacimiento ? errorFechaPasada(datos.fechaNacimiento, hoy) : null,
      cantidad: errorCantidad(datos.cantidad),
      tipo: tipo && tipo.sentido === "entrada" ? null : "Elige cómo llegaron.",
      fecha: errorFechaPasada(datos.fecha, hoy),
      valorCop: errorValor(tipo, datos.valorCop)
    });
    if (!edicion) {
      // La primera revisión lleva la fecha de hoy y la próxima la pone la app
      const { estado, prioridad } = validarRevisionComun({ ...datos, plagas: [], fecha: hoy, proximaRevision: null }, { hoy });
      return { ...errores, ...soloErrores({ estado, prioridad, otroProblema: errorOtroProblema(datos) }) };
    }
    const { lote, inicial, movimientos, tieneTraslados } = edicion;
    if (tieneTraslados && (datos.especie !== lote.especie || (datos.otraEspecie || null) !== lote.otraEspecie)) {
      errores.especie = "No se puede cambiar: el lote tiene traslados con otros de la misma especie.";
    }
    if (!errores.cantidad && !errores.fecha) {
      const corregido = { ...inicial, cantidad: Number(datos.cantidad), fecha: datos.fecha };
      const negativo = saldoNegativo([...movimientos.filter((m) => m.id !== inicial.id), corregido], [lote.codigo]);
      if (negativo) errores.cantidad = `Con esa cantidad y esa fecha faltarían animales el ${formatearFecha(negativo.fecha)}, por las salidas ya registradas.`;
    }
    return errores;
  }

  // datos.sentido: "entrada" | "salida" | "traslado". destinos: códigos a los que se puede trasladar. movimientos: todos.
  // original: el movimiento que se corrige, o null. Los días se cuentan como si no estuviera
  function validarMovimiento(datos, { codigo, hoy, movimientos: todos, destinos = [], original = null }) {
    const movimientos = original ? todos.filter((m) => m.id !== original.id) : todos;
    const { sentido } = datos;
    const tipo = TIPOS_MOVIMIENTO[datos.tipo];
    const errores = soloErrores({
      sentido: ["entrada", "salida", "traslado"].includes(sentido) ? null : "Elige una opción.",
      tipo: sentido === "traslado" || (tipo && tipo.sentido === sentido) ? null : "Elige qué pasó.",
      loteDestino: sentido === "traslado" && !destinos.includes(datos.loteDestino) ? "Elige el lote que los recibe." : null,
      fecha: errorFechaPasada(datos.fecha, hoy),
      cantidad: errorCantidad(datos.cantidad),
      valorCop: sentido === "traslado" ? null : errorValor(tipo, datos.valorCop)
    });
    if (!errores.sentido && sentido !== "entrada" && !errores.fecha && !errores.cantidad) {
      const disponibles = disponiblesEn(codigo, movimientos, datos.fecha);
      if (Number(datos.cantidad) > disponibles) {
        const salieronDespues = disponibles < cantidadEn(codigo, movimientos, datos.fecha);
        errores.cantidad = `${disponibles === 1 ? "Solo hay 1 disponible" : `Solo hay ${disponibles} disponibles`} en esa fecha${salieronDespues ? ", por lo que salió después" : ""}.`;
      }
    }
    // Una entrada (o un traslado, en el lote que recibe) corregida no puede dejar sin animales las salidas que ya se registraron
    if (original && !errores.tipo && !errores.fecha && !errores.cantidad) {
      const corregido = { ...original, tipo: datos.tipo, fecha: datos.fecha, cantidad: Number(datos.cantidad) };
      const negativo = saldoNegativo([...movimientos, corregido], [original.codigoLote, original.loteDestino].filter(Boolean));
      if (negativo) errores.cantidad = `Con esa cantidad y esa fecha faltarían animales en ${negativo.codigo} el ${formatearFecha(negativo.fecha)}, por las salidas ya registradas.`;
    }
    return errores;
  }

  // afectados solo cuenta si se marcó algún problema. movimientos: todos
  function validarRevision(datos, { codigo, hoy, movimientos }) {
    const errores = {
      ...validarRevisionComun({ ...datos, plagas: [] }, { hoy }),
      ...soloErrores({
        otroProblema: errorOtroProblema(datos),
        afectados: datos.problemas.length ? errorEntero(datos.afectados, 1) : null
      })
    };
    if (datos.problemas.length && !estaVacio(datos.afectados) && !errores.afectados && !errores.fecha) {
      const cantidad = cantidadEn(codigo, movimientos, datos.fecha);
      if (Number(datos.afectados) > cantidad) errores.afectados = `No puede ser mayor que los animales de ese día (${cantidad}).`;
    }
    return errores;
  }

  // tipo: "insumo" | "producto"
  function validarAplicacion(datos, { tipo, hoy }) {
    const { codigoInsumo, ...comunes } = validarAplicacionComun({ ...datos, aguaLitros: null }, { tipo: "insumo", hoy });
    const { proximaDosis } = datos;
    let errorDosis = null;
    if (proximaDosis && !fechaValida(proximaDosis)) errorDosis = "Fecha no válida.";
    else if (proximaDosis && !comunes.fecha && proximaDosis <= datos.fecha) errorDosis = "Debe ser después de la fecha de esta aplicación.";
    return {
      ...comunes,
      ...soloErrores({
        clase: CLASES_APLICACION[datos.clase] ? null : "Elige una clase.",
        codigoInsumo: tipo === "insumo" ? codigoInsumo : null,
        producto: tipo === "producto" && !datos.producto ? "Escribe el nombre del producto." : null,
        diasRetiroHuevos: errorEntero(datos.diasRetiroHuevos, 0),
        diasRetiroCarne: errorEntero(datos.diasRetiroCarne, 0),
        proximaDosis: errorDosis
      })
    };
  }

  // Los rotos van incluidos en la cantidad
  function validarPostura(datos, { hoy }) {
    const errorHuevos = estaVacio(datos.cantidad) ? "Escribe cuántos huevos recogiste. Puede ser 0." : errorEntero(datos.cantidad, 0);
    const demasiados = !errorHuevos && !estaVacio(datos.rotos) && Number(datos.rotos) > Number(datos.cantidad);
    return soloErrores({
      fecha: errorFechaPasada(datos.fecha, hoy),
      cantidad: errorHuevos,
      rotos: errorEntero(datos.rotos, 0) || (demasiados ? "No pueden ser más que los recogidos." : null)
    });
  }

  // opcion: "entrada" (fecha, kg, de: "insumo" | "producto", valorCop), "conteo" (fecha, kg) o "racion" (desde, kgDia)
  function validarAlimento(datos, { opcion, hoy }) {
    if (opcion === "racion") {
      return soloErrores({
        kgDia: estaVacio(datos.kgDia) ? "Escribe los kilos al día." : errorNumero(datos.kgDia, { permitirCero: false }),
        desde: errorFechaPasada(datos.desde, hoy)
      });
    }
    const esEntrada = opcion === "entrada";
    return soloErrores({
      fecha: errorFechaPasada(datos.fecha, hoy),
      kg: estaVacio(datos.kg) ? "Escribe los kilos." : errorNumero(datos.kg, { permitirCero: !esEntrada }),
      codigoInsumo: esEntrada && datos.de === "insumo" && !datos.codigoInsumo ? "Elige un insumo." : null,
      producto: esEntrada && datos.de !== "insumo" && !datos.producto ? "Escribe qué alimento es." : null,
      valorCop: esEntrada ? errorNumero(datos.valorCop, { permitirCero: true }) : null
    });
  }

  function errorMotivoCierre(motivo, cantidad) {
    if (!MOTIVOS_CIERRE_LOTE[motivo]) return "Elige un motivo.";
    return cantidad > 0 && motivo !== "error" ? "Todavía hay animales en el lote. Registra antes la salida." : null;
  }

  // cantidad: los animales que quedan. Con animales solo se acepta "Registrado por error"
  const validarCierre = (datos, { cantidad, hoy }) => soloErrores({
    motivo: errorMotivoCierre(datos.motivo, cantidad),
    fecha: errorFechaPasada(datos.fecha, hoy)
  });

  Raiz.animales.validaciones = {
    validarLote, validarMovimiento, validarRevision, validarAplicacion, validarPostura, validarAlimento, validarCierre, validarTarea
  };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

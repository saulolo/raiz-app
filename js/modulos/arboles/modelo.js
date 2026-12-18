/* js/modulos/arboles/modelo.js
   PURO: reglas de Árboles (estado según la última revisión, banda, alertas, próxima tarea, código, validación y filtros).
   Sin DOM, sin base de datos y sin la fecha del sistema: "hoy" llega por parámetro como "AAAA-MM-DD". */
(function (Raiz) {
  "use strict";
  const { normalizar, dosDigitos } = Raiz.utilidades;
  const { fechaValida, formatearFecha, sumarDias, diasEntre } = Raiz.fechas;
  const { UNIDADES, estadoVencimiento } = Raiz.insumos.modelo;

  const ESTADOS = { bueno: "Bueno", regular: "Regular", malo: "Malo" };

  const PRIORIDADES = { normal: "Normal", alta: "Alta", urgente: "Urgente" };

  const ESPECIES = {
    limon:         "Limón",
    naranjo:       "Naranjo",
    mandarina:     "Mandarina",
    guayabo:       "Guayabo",
    aguacate:      "Aguacate",
    lulo:          "Lulo",
    tomateDeArbol: "Tomate de árbol",
    papayo:        "Papayo",
    platano:       "Plátano",
    otra:          "Otra"
  };

  const PLAGAS = {
    arriera:       "Arriera",
    otrasHormigas: "Otras hormigas",
    pulgon:        "Pulgón",
    minador:       "Minador",
    picudo:        "Picudo",
    cucarroncito:  "Cucarroncito",
    acaros:        "Ácaros",
    escamas:       "Escamas",
    moscaBlanca:   "Mosca blanca",
    barrenador:    "Barrenador",
    hongos:        "Manchas u hongos",
    otra:          "Otra"
  };

  const LABORES = ["Poda", "Plateo", "Abono", "Tutor", "Limpieza", "Control manual", "Otra"];

  const BANDA = { puesta: "Banda puesta", bien: "Banda revisada: sigue bien", cambiada: "Banda cambiada", quitada: "Banda quitada" };

  const DIAS_REVISION = { urgente: 4, alta: 7, normal: 14 };
  const DIAS_REVISAR_BANDA = 3;
  const DIAS_CAMBIAR_BANDA = 30;

  const INSUMO_BANDA = "FIT-001"; // Sáfertac

  // En orden de importancia: si dos tareas caen el mismo día, gana la primera
  const TAREAS = { cambiarBanda: "Cambiar banda", revisarArbol: "Revisar árbol", revisarBanda: "Revisar banda" };

  const CAMPOS_BUSQUEDA = ["codigo", "nombre", "variedad", "ubicacion", "diagnostico", "notas"];

  /* ---------- Revisiones ---------- */

  // De la más reciente a la más antigua: por fecha y, si empatan, por momento de creación
  function ordenarRecientes(registros) {
    return [...registros].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado));
  }

  const proximaRevisionSugerida = (fecha, prioridad) => sumarDias(fecha, DIAS_REVISION[prioridad]);

  // ["arriera", "otra"] + otraPlaga → ["Arriera", "Cochinilla"]
  function nombresPlagas({ plagas, otraPlaga }) {
    return plagas.map((clave) => (clave === "otra" && otraPlaga ? otraPlaga : PLAGAS[clave] || clave));
  }

  // Recorre las revisiones en orden → { puesta, revisada } (fechas) o null si el árbol no tiene banda
  function estadoBanda(revisiones) {
    return ordenarRecientes(revisiones).reverse().reduce((banda, { banda: cambio, fecha }) => {
      if (cambio === "puesta" || cambio === "cambiada") return { puesta: fecha, revisada: fecha };
      if (cambio === "bien" && banda) return { ...banda, revisada: fecha };
      if (cambio === "quitada") return null;
      return banda;
    }, null);
  }

  // Poner o cambiar la banda gasta Sáfertac: queda también como tratamiento. → aplicación, o null si no aplica
  function aplicacionDeBanda({ id, codigoArbol, fecha, banda, creado }) {
    if (banda !== "puesta" && banda !== "cambiada") return null;
    return {
      id: `APL:${creado}:${codigoArbol}`, fecha, arbolOCultivo: codigoArbol, codigoInsumo: INSUMO_BANDA, labor: null,
      plagaOMotivo: PLAGAS.arriera, dosisUsada: null, cantidadGastada: null, unidad: null, aguaLitros: null,
      quienAplico: null, observaciones: BANDA[banda], revisionId: id, creado
    };
  }

  /* ---------- Tareas y alertas ---------- */

  // Tareas con fecha, de la más próxima a la más lejana: [{ tipo, fecha, cuando: "atrasada" | "hoy" | "futura" }]
  function tareasArbol(actual, banda, hoy) {
    const fechas = {};
    if (actual && actual.proximaRevision) fechas.revisarArbol = actual.proximaRevision;
    if (banda) {
      fechas.cambiarBanda = sumarDias(banda.puesta, DIAS_CAMBIAR_BANDA);
      // Si ya toca cambiarla, no hace falta revisarla
      if (fechas.cambiarBanda > hoy) fechas.revisarBanda = sumarDias(banda.revisada, DIAS_REVISAR_BANDA);
    }
    return Object.keys(TAREAS)
      .filter((tipo) => fechas[tipo])
      .map((tipo) => {
        const fecha = fechas[tipo];
        return { tipo, fecha, cuando: fecha < hoy ? "atrasada" : fecha === hoy ? "hoy" : "futura" };
      })
      .sort((a, b) => a.fecha.localeCompare(b.fecha)); // sort es estable: conserva el orden de TAREAS en los empates
  }

  // "Revisar árbol: atrasada 5 días", "Cambiar banda: es para hoy"
  function textoAlerta(tarea, hoy) {
    if (tarea.cuando === "hoy") return `${TAREAS[tarea.tipo]}: es para hoy`;
    const dias = diasEntre(tarea.fecha, hoy);
    return `${TAREAS[tarea.tipo]}: atrasada ${dias} ${dias === 1 ? "día" : "días"}`;
  }

  // Árbol + sus revisiones → todo lo que se calcula y no se guarda.
  // alertas: [{ tipo: "urgente" | tipo de tarea, texto, grave (urgente o atrasada; false si es para hoy) }]. Un árbol dado de baja no tiene alertas ni tarea
  function resumirArbol(arbol, revisiones, hoy) {
    const ordenadas = ordenarRecientes(revisiones);
    const actual = ordenadas[0] || null;
    const banda = estadoBanda(revisiones);
    const tareas = arbol.baja ? [] : tareasArbol(actual, banda, hoy);
    const alertas = tareas
      .filter((t) => t.cuando !== "futura")
      .map((t) => ({ tipo: t.tipo, texto: textoAlerta(t, hoy), grave: t.cuando === "atrasada" }));
    if (!arbol.baja && actual && actual.prioridad === "urgente") alertas.unshift({ tipo: "urgente", texto: "Árbol urgente", grave: true });
    return { arbol, revisiones: ordenadas, actual, banda, tarea: tareas[0] || null, alertas };
  }

  const tieneAlerta = (fila) => fila.alertas.length > 0;

  /* ---------- Insumos aplicados ---------- */

  // → [{ codigoInsumo, veces, ultima }], del usado más recientemente al más antiguo
  function insumosAplicados(aplicaciones) {
    const porInsumo = new Map();
    for (const { codigoInsumo, fecha } of aplicaciones) {
      if (!codigoInsumo) continue;
      const previo = porInsumo.get(codigoInsumo) || { codigoInsumo, veces: 0, ultima: fecha };
      porInsumo.set(codigoInsumo, { codigoInsumo, veces: previo.veces + 1, ultima: fecha > previo.ultima ? fecha : previo.ultima });
    }
    return [...porInsumo.values()].sort((a, b) => b.ultima.localeCompare(a.ultima) || a.codigoInsumo.localeCompare(b.codigoInsumo));
  }

  /* ---------- Código y validación ---------- */

  // Siguiente al mayor número existente, contando los dados de baja: ARB-14 → ARB-15
  function siguienteCodigo(arboles) {
    const mayor = arboles.reduce((max, a) => {
      const m = /^ARB-(\d+)$/.exec(a.codigo);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0);
    return `ARB-${dosDigitos(mayor + 1)}`;
  }

  // Las validaciones reciben los valores del formulario (vacíos ya en null) → { campo: "mensaje" }, vacío si todo está bien

  function errorFechaPasada(fecha, hoy) {
    if (!fecha || !fechaValida(fecha)) return "Escribe una fecha válida.";
    return fecha > hoy ? "La fecha no puede ser futura." : null;
  }

  function validarArbol(datos, { nuevo, codigoExiste, hoy }) {
    const errores = {};
    if (nuevo) {
      if (!datos.codigo) errores.codigo = "Escribe un código.";
      else if (!/^ARB-\d{2,}$/.test(datos.codigo)) errores.codigo = "Usa el formato ARB-NN, por ejemplo ARB-15.";
      else if (codigoExiste) errores.codigo = `Ya existe un árbol con el código ${datos.codigo}.`;
    }
    if (!datos.nombre) errores.nombre = "El nombre es obligatorio.";
    if (!ESPECIES[datos.especie]) errores.especie = "Elige una especie.";
    if (datos.fechaSiembra) {
      if (!fechaValida(datos.fechaSiembra, { permitirMes: true })) errores.fechaSiembra = "Fecha no válida. Usa AAAA-MM-DD o AAAA-MM.";
      else if (datos.fechaSiembra > hoy) errores.fechaSiembra = "La fecha no puede ser futura.";
    }
    if (datos.alturaCm !== null) {
      const n = Number(datos.alturaCm);
      if (!Number.isInteger(n) || n <= 0) errores.alturaCm = "Debe ser un número entero de centímetros, mayor que 0.";
    }
    return errores;
  }

  function validarRevision(datos, { hoy }) {
    const errores = {};
    if (!ESTADOS[datos.estado]) errores.estado = "Elige un estado.";
    if (!PRIORIDADES[datos.prioridad]) errores.prioridad = "Elige una prioridad.";
    if (datos.plagas.includes("otra") && !datos.otraPlaga) errores.otraPlaga = "Escribe cuál plaga viste.";
    const errorFecha = errorFechaPasada(datos.fecha, hoy);
    if (errorFecha) errores.fecha = errorFecha;
    if (datos.proximaRevision) {
      if (!fechaValida(datos.proximaRevision)) errores.proximaRevision = "Fecha no válida.";
      else if (!errorFecha && datos.proximaRevision <= datos.fecha) errores.proximaRevision = "Debe ser después de la fecha de esta revisión.";
    }
    return errores;
  }

  // Avisos al elegir un insumo para un tratamiento. No impiden guardar: el registro refleja lo que pasó
  function advertenciasInsumo(insumo, hoy) {
    const [anio, mes, dia] = hoy.split("-").map(Number);
    const avisos = [];
    if (insumo.veredicto === "noUsar") avisos.push("Este insumo está marcado como «No usar».");
    if (estadoVencimiento(insumo, 0, new Date(anio, mes - 1, dia)) === "vencido") avisos.push("Este insumo está vencido.");
    return avisos;
  }

  // tipo: "insumo" | "labor". labores: las que acepta el módulo (Huerta usa las suyas)
  function validarAplicacion(datos, { tipo, hoy, labores = LABORES }) {
    const errores = {};
    const errorFecha = errorFechaPasada(datos.fecha, hoy);
    if (errorFecha) errores.fecha = errorFecha;
    if (tipo === "labor") {
      if (!labores.includes(datos.labor)) errores.labor = "Elige una labor.";
    } else if (!datos.codigoInsumo) {
      errores.codigoInsumo = "Elige un insumo.";
    }
    for (const campo of ["cantidadGastada", "aguaLitros"]) {
      if (datos[campo] === null) continue;
      const n = Number(datos[campo]);
      if (!Number.isFinite(n) || n < 0) errores[campo] = "Debe ser un número mayor o igual a 0.";
    }
    if (datos.unidad && !UNIDADES.includes(datos.unidad)) errores.unidad = "Unidad no válida.";
    return errores;
  }

  function validarBaja(datos, { hoy }) {
    const errores = {};
    if (!datos.motivo) errores.motivo = "Escribe el motivo.";
    const errorFecha = errorFechaPasada(datos.fecha, hoy);
    if (errorFecha) errores.fecha = errorFecha;
    return errores;
  }

  /* ---------- Filtros ---------- */

  // fila: resultado de resumirArbol. filtros: { texto, estado ("todos", "baja" o clave), especie ("todas" o clave), soloAlerta }
  function pasaFiltros(fila, { texto, estado, especie, soloAlerta }) {
    const { arbol, actual } = fila;
    if (Boolean(arbol.baja) !== (estado === "baja")) return false;
    if (estado !== "todos" && estado !== "baja" && (!actual || actual.estado !== estado)) return false;
    if (especie !== "todas" && arbol.especie !== especie) return false;
    if (soloAlerta && !tieneAlerta(fila)) return false;
    const buscado = normalizar(texto).trim();
    if (!buscado) return true;
    const textos = [...CAMPOS_BUSQUEDA.map((campo) => arbol[campo]), ESPECIES[arbol.especie], ...(actual ? nombresPlagas(actual) : [])];
    return textos.some((t) => normalizar(t).includes(buscado));
  }

  // "Revisar árbol · 17/12/2026"
  const textoTarea = (tarea) => `${TAREAS[tarea.tipo]} · ${formatearFecha(tarea.fecha)}`;

  Raiz.arboles = Raiz.arboles || {};
  Raiz.arboles.modelo = {
    ESTADOS, PRIORIDADES, ESPECIES, PLAGAS, LABORES, BANDA, TAREAS, CAMPOS_BUSQUEDA,
    DIAS_REVISION, DIAS_REVISAR_BANDA, DIAS_CAMBIAR_BANDA,
    ordenarRecientes, proximaRevisionSugerida, nombresPlagas, estadoBanda, aplicacionDeBanda, tareasArbol, resumirArbol, tieneAlerta, textoTarea,
    insumosAplicados, siguienteCodigo, validarArbol, validarRevision, advertenciasInsumo, validarAplicacion, validarBaja, pasaFiltros
  };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

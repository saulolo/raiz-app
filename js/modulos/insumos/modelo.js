/* js/modulos/insumos/modelo.js
   PURO: reglas de Insumos (veredictos, unidades, vencimiento, código siguiente, validación y filtros).
   Sin DOM, sin base de datos y sin la fecha del sistema: "hoy" llega por parámetro. */
(function (Raiz) {
  "use strict";
  const { normalizar, dosDigitos } = Raiz.utilidades;
  const { fechaValida } = Raiz.fechas;

  const VEREDICTOS = {
    usar:          "Usar",
    ultimoRecurso: "Último recurso",
    soloCasa:      "Solo casa",
    soloPotreros:  "Solo potreros",
    noUsar:        "No usar"
  };

  const UNIDADES = ["ml", "L", "g", "kg", "unidad"];

  const DIAS_POR_VENCER_DEFECTO = 30;

  const CAMPOS_BUSQUEDA = ["nombre", "tipo", "composicion", "controlaPreviene", "dondeSeUsa", "paraQueSirve"];

  // "AAAA-MM-DD" → Date local; "AAAA-MM" → último día de ese mes
  function fechaVencimiento(valor) {
    if (!valor) return null;
    const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(valor);
    if (!m) return null;
    const anio = Number(m[1]);
    const mes = Number(m[2]);
    return m[3] ? new Date(anio, mes - 1, Number(m[3])) : new Date(anio, mes, 0);
  }

  // "vencido" | "porVencer" | "vigente" | "sinFecha" (se calcula, no se guarda). hoy: Date sin hora
  function estadoVencimiento(insumo, diasPorVencer, hoy) {
    const fecha = fechaVencimiento(insumo.vencimiento);
    if (!fecha) return "sinFecha";
    if (fecha < hoy) return "vencido";
    const limite = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + diasPorVencer);
    return fecha <= limite ? "porVencer" : "vigente";
  }

  // Vencido o por vencer: cuenta para la insignia del menú y para "Solo con alerta"
  const tieneAlerta = (estado) => estado === "vencido" || estado === "porVencer";

  // Siguiente al mayor número existente: INS-23 → INS-24
  function siguienteCodigo(insumos) {
    const mayor = insumos.reduce((max, i) => {
      const m = /^INS-(\d+)$/.exec(i.codigo);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0);
    return `INS-${dosDigitos(mayor + 1)}`;
  }

  // datos: valores del formulario (vacíos ya en null). → { campo: "mensaje" }, vacío si todo está bien
  function validarInsumo(datos, { nuevo, codigoExiste }) {
    const errores = {};
    if (nuevo) {
      if (!datos.codigo) errores.codigo = "Escribe un código.";
      else if (!/^INS-\d{2,}$/.test(datos.codigo)) errores.codigo = "Usa el formato INS-NN, por ejemplo INS-24.";
      else if (codigoExiste) errores.codigo = `Ya existe un insumo con el código ${datos.codigo}.`;
    }
    if (!datos.nombre) errores.nombre = "El nombre es obligatorio.";
    if (!VEREDICTOS[datos.veredicto]) errores.veredicto = "Elige un veredicto.";
    if (datos.vencimiento && !fechaValida(datos.vencimiento, { permitirMes: true })) {
      errores.vencimiento = "Fecha no válida. Usa AAAA-MM-DD o AAAA-MM.";
    }
    if (datos.fechaCompra && !fechaValida(datos.fechaCompra)) errores.fechaCompra = "Fecha no válida.";
    if (datos.cantidadEnBodega !== null) {
      const n = Number(datos.cantidadEnBodega);
      if (!Number.isFinite(n) || n < 0) errores.cantidadEnBodega = "Debe ser un número mayor o igual a 0.";
    }
    if (datos.precioCop !== null) {
      const n = Number(datos.precioCop);
      if (!Number.isInteger(n) || n < 0) errores.precioCop = "Debe ser un número entero mayor o igual a 0, sin puntos.";
    }
    if (datos.unidad && !UNIDADES.includes(datos.unidad)) errores.unidad = "Unidad no válida.";
    return errores;
  }

  // fila: { insumo, estado }. filtros: { texto, veredicto ("todos" o clave), soloAlerta }
  function pasaFiltros({ insumo, estado }, { texto, veredicto, soloAlerta }) {
    if (veredicto !== "todos" && insumo.veredicto !== veredicto) return false;
    if (soloAlerta && !tieneAlerta(estado)) return false;
    const buscado = normalizar(texto).trim();
    if (!buscado) return true;
    return CAMPOS_BUSQUEDA.some((campo) => normalizar(insumo[campo]).includes(buscado));
  }

  Raiz.insumos = Raiz.insumos || {};
  Raiz.insumos.modelo = {
    VEREDICTOS, UNIDADES, DIAS_POR_VENCER_DEFECTO, CAMPOS_BUSQUEDA,
    fechaVencimiento, estadoVencimiento, tieneAlerta, siguienteCodigo, validarInsumo, pasaFiltros
  };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

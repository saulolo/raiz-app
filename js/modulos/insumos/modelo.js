/* js/modulos/insumos/modelo.js
   PURO: reglas de Insumos (categorías, subtipos, estados, tipos, veredictos, unidades, vencimiento, código
   siguiente, validación y filtros).
   Sin DOM, sin base de datos y sin la fecha del sistema: "hoy" llega por parámetro. */
(function (Raiz) {
  "use strict";
  const { normalizar } = Raiz.utilidades;
  const { fechaValida } = Raiz.fechas;

  const VEREDICTOS = {
    usar:          "Usar",
    ultimoRecurso: "Último recurso",
    soloCasa:      "Solo casa",
    soloPotreros:  "Solo potreros",
    noUsar:        "No usar"
  };

  // En este orden se muestran en la lista y en los filtros
  const CATEGORIAS = {
    FER: { nombre: "Fertilizantes y abonos", icono: "saco" },
    FIT: { nombre: "Fitosanitarios", icono: "gota" },
    ALI: { nombre: "Alimento animal", icono: "gallina" },
    VET: { nombre: "Salud animal", icono: "huella" },
    DES: { nombre: "Desinfección y control en casa", icono: "casa" },
    SEM: { nombre: "Semillas y material vegetal", icono: "brote" }
  };

  const SUBTIPOS = {
    FER: { quimico: "Químico", organico: "Orgánico", enmienda: "Enmienda" },
    FIT: { insecticida: "Insecticida", hormiguicida: "Hormiguicida", fungicida: "Fungicida", herbicida: "Herbicida", coadyuvante: "Coadyuvante" },
    ALI: { concentrado: "Concentrado", grano: "Grano", suplemento: "Suplemento", salMineral: "Sal mineral" },
    VET: { vacuna: "Vacuna", medicamento: "Medicamento", vitamina: "Vitamina", desparasitante: "Desparasitante" },
    DES: { desinfectante: "Desinfectante", insecticidaDomestico: "Insecticida doméstico", otro: "Otro" },
    SEM: { semilla: "Semilla", plantula: "Plántula", esqueje: "Esqueje" }
  };

  // Forma física del producto
  const TIPOS_INSUMO = {
    liquido: "Líquido", polvo: "Polvo", granulado: "Granulado", cebo: "Cebo",
    adhesivo: "Adhesivo, atrapa insectos", gelPasta: "Gel o pasta", aerosol: "Aerosol",
    tabletaBloque: "Tableta o bloque", inyectable: "Inyectable", pelletHarina: "Pellet o harina",
    abonoSolido: "Abono sólido", materialVivo: "Material vivo", otro: "Otro"
  };

  const UNIDADES = ["ml", "L", "g", "kg", "unidad"];

  const DIAS_POR_VENCER_DEFECTO = 30;

  // Campos de texto en los que busca, más las etiquetas (no las claves) de categoría, subtipo y tipo
  const CAMPOS_BUSQUEDA = ["nombre", "composicion", "controlaPreviene", "dondeSeUsa", "paraQueSirve"];

  // Etiquetas visibles de las claves de un insumo; null si la clave no existe
  const nombreCategoria = (categoria) => (CATEGORIAS[categoria] ? CATEGORIAS[categoria].nombre : null);
  const nombreSubtipo = (categoria, subtipo) => (SUBTIPOS[categoria] && SUBTIPOS[categoria][subtipo]) || null;
  const nombreTipo = (tipo) => TIPOS_INSUMO[tipo] || null;

  // "AAAA-MM-DD" → Date local; otro formato → null (los "AAAA-MM" viejos los convierte la migración)
  function fechaVencimiento(valor) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor || "");
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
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

  // Número de un código de la categoría ("FIT-011" → 11); null si es de otra categoría o de otro formato
  function numeroCodigo(categoria, codigo) {
    const m = /^([A-Z]{3})-(\d{3,})$/.exec(codigo || "");
    return m && m[1] === categoria ? Number(m[2]) : null;
  }

  // Siguiente al mayor entre los insumos de la categoría y el último usado (ultimosCodigos), con 3 dígitos:
  // FIT-011 → FIT-012. Así un código borrado no se vuelve a dar
  function siguienteCodigo(categoria, insumos, ultimosCodigos = {}) {
    const mayor = insumos.reduce((max, i) => Math.max(max, numeroCodigo(categoria, i.codigo) || 0),
      Number((ultimosCodigos || {})[categoria]) || 0);
    return `${categoria}-${String(mayor + 1).padStart(3, "0")}`;
  }

  // datos: valores del formulario (vacíos ya en null). → { campo: "mensaje" }, vacío si todo está bien
  function validarInsumo(datos, { nuevo, codigoExiste }) {
    const errores = {};
    // El código lo asigna la app; solo se revisa que no choque con uno existente
    if (nuevo && codigoExiste) errores.codigo = `Ya existe un insumo con el código ${datos.codigo}.`;
    if (!CATEGORIAS[datos.categoria]) errores.categoria = "Elige una categoría.";
    if (!datos.subtipo) errores.subtipo = "Elige un subtipo.";
    else if (CATEGORIAS[datos.categoria] && !nombreSubtipo(datos.categoria, datos.subtipo)) {
      errores.subtipo = "Ese subtipo no es de la categoría elegida.";
    }
    if (!datos.nombre) errores.nombre = "El nombre es obligatorio.";
    if (datos.tipo && !TIPOS_INSUMO[datos.tipo]) errores.tipo = "Tipo no válido.";
    if (!VEREDICTOS[datos.veredicto]) errores.veredicto = "Elige un veredicto.";
    if (datos.vencimiento && !fechaValida(datos.vencimiento)) errores.vencimiento = "Fecha no válida.";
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

  // Textos en los que busca el buscador de la lista
  const textosBusqueda = (insumo) => [
    ...CAMPOS_BUSQUEDA.map((campo) => insumo[campo]),
    nombreCategoria(insumo.categoria), nombreSubtipo(insumo.categoria, insumo.subtipo), nombreTipo(insumo.tipo)
  ];

  // fila: { insumo, estado } (estado de vencimiento). filtros: { texto, categoria ("todas" o clave),
  // subtipo y veredicto ("todos" o clave), soloAlerta, vencimiento ("todos" | "vencido" | "porVencer") }
  function pasaFiltros({ insumo, estado }, filtros) {
    const { texto = "", categoria = "todas", subtipo = "todos", veredicto = "todos", soloAlerta = false,
      vencimiento = "todos" } = filtros;
    if (categoria !== "todas" && insumo.categoria !== categoria) return false;
    if (subtipo !== "todos" && insumo.subtipo !== subtipo) return false;
    if (veredicto !== "todos" && insumo.veredicto !== veredicto) return false;
    if (soloAlerta && !tieneAlerta(estado)) return false;
    if (vencimiento !== "todos" && estado !== vencimiento) return false;
    const buscado = normalizar(texto).trim();
    if (!buscado) return true;
    return textosBusqueda(insumo).some((valor) => normalizar(valor).includes(buscado));
  }

  // Cuentas del resumen del encabezado, de todas las filas (sin filtros). porCategoria: en el orden de CATEGORIAS
  function resumirInsumos(filas) {
    const cuenta = (condicion) => filas.filter(condicion).length;
    return {
      total: filas.length,
      vencidos: cuenta((f) => f.estado === "vencido"),
      porVencer: cuenta((f) => f.estado === "porVencer"),
      ultimoRecurso: cuenta((f) => f.insumo.veredicto === "ultimoRecurso"),
      // Suma del precio de compra de los que lo tienen, en pesos enteros
      valorCompra: filas.reduce((suma, f) => suma + (Number.isFinite(f.insumo.precioCop) ? f.insumo.precioCop : 0), 0),
      conPrecio: cuenta((f) => Number.isFinite(f.insumo.precioCop)),
      porCategoria: Object.keys(CATEGORIAS).map((categoria) => ({ categoria, total: cuenta((f) => f.insumo.categoria === categoria) }))
    };
  }

  Raiz.insumos = Raiz.insumos || {};
  Raiz.insumos.modelo = {
    CATEGORIAS, SUBTIPOS, TIPOS_INSUMO, VEREDICTOS, UNIDADES, DIAS_POR_VENCER_DEFECTO, CAMPOS_BUSQUEDA,
    nombreCategoria, nombreSubtipo, nombreTipo, fechaVencimiento, estadoVencimiento, tieneAlerta,
    numeroCodigo, siguienteCodigo, validarInsumo, pasaFiltros, resumirInsumos
  };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

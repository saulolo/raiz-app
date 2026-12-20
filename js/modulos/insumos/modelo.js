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

  // Dosis de la etiqueta por uso: "de minimo a maximo unidad por cada por medida"
  const UNIDADES_DOSIS = ["ml", "L", "g", "kg"];
  const MEDIDAS_DOSIS = { L: "L de agua", m2: "m²" };
  const CATEGORIAS_TOXICOLOGICAS = ["I", "II", "III", "IV"];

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

  // Vencido o por vencer
  const tieneAlerta = (estado) => estado === "vencido" || estado === "porVencer";

  // Una alerta de vencimiento o de bodega: cuenta para la insignia del menú y para "Solo con alerta", una sola vez por insumo.
  // fila: { estado, bodega (lo que calcula resumirBodega) }
  const filaConAlerta = ({ estado, bodega }) => tieneAlerta(estado) || Boolean(bodega && bodega.alerta);

  // Agotado o queda poco. El agotado sin mínimo sale aquí aunque no cuente como alerta
  const porReponer = ({ bodega }) => Boolean(bodega && bodega.aviso);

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

  // { minimo: 3, maximo: 5, unidad: "g", por: 1, medida: "m2" } → "3 a 5 g por 1 m²"
  function textoDosis({ minimo, maximo, unidad, por, medida }) {
    const numero = (n) => n.toLocaleString("es-CO", { maximumFractionDigits: 3 });
    return `${numero(minimo)}${maximo === null ? "" : ` a ${numero(maximo)}`} ${unidad} por ${numero(por)} ${medida === "m2" ? "m²" : "L"}`;
  }

  // dosis: los renglones del formulario, con números o null → un { campo: "mensaje" } por renglón, vacío si está bien.
  // El uso no se repite, porque con él se elige la dosis en la calculadora
  function validarDosis(dosis) {
    const positivo = (n) => Number.isFinite(n) && n > 0;
    return dosis.map(({ uso, minimo, maximo, unidad, por, medida }, i) => {
      const errores = {};
      if (!uso) errores.uso = "Escribe para qué es esta dosis.";
      else if (dosis.slice(0, i).some((d) => normalizar(d.uso) === normalizar(uso))) errores.uso = "Ya hay otra dosis con este uso.";
      if (!positivo(minimo)) errores.minimo = "Debe ser mayor que 0.";
      if (maximo !== null && !(positivo(maximo) && maximo > minimo)) errores.maximo = "Debe ser mayor que el mínimo.";
      if (!UNIDADES_DOSIS.includes(unidad)) errores.unidad = "Elige la unidad.";
      if (!positivo(por)) errores.por = "Debe ser mayor que 0.";
      if (!MEDIDAS_DOSIS[medida]) errores.medida = "Elige litros o m².";
      return errores;
    });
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
    if (datos.categoriaToxicologica && !CATEGORIAS_TOXICOLOGICAS.includes(datos.categoriaToxicologica)) errores.categoriaToxicologica = "Categoría no válida.";
    if (!VEREDICTOS[datos.veredicto]) errores.veredicto = "Elige un veredicto.";
    if (datos.vencimiento && !fechaValida(datos.vencimiento)) errores.vencimiento = "Fecha no válida.";
    if (datos.fechaCompra && !fechaValida(datos.fechaCompra)) errores.fechaCompra = "Fecha no válida.";
    if (datos.cantidadEnBodega !== null) {
      const n = Number(datos.cantidadEnBodega);
      if (!Number.isFinite(n) || n < 0) errores.cantidadEnBodega = "Debe ser un número mayor o igual a 0.";
    }
    if ((datos.minimoBodega ?? null) !== null) {
      const n = Number(datos.minimoBodega);
      if (!Number.isFinite(n) || n < 0) errores.minimoBodega = "Debe ser un número mayor o igual a 0.";
    }
    if (datos.precioCop !== null) {
      const n = Number(datos.precioCop);
      if (!Number.isInteger(n) || n < 0) errores.precioCop = "Debe ser un número entero mayor o igual a 0, sin puntos.";
    }
    if (datos.unidad && !UNIDADES.includes(datos.unidad)) errores.unidad = "Unidad no válida.";
    // Al editar, la cantidad y la unidad son de solo lectura: se cambian en Actualizar bodega
    else if (nuevo && datos.cantidadEnBodega !== null && !datos.unidad) errores.unidad = "Elige la unidad de la cantidad.";
    return errores;
  }

  // Textos en los que busca el buscador de la lista
  const textosBusqueda = (insumo) => [
    ...CAMPOS_BUSQUEDA.map((campo) => insumo[campo]),
    nombreCategoria(insumo.categoria), nombreSubtipo(insumo.categoria, insumo.subtipo), nombreTipo(insumo.tipo)
  ];

  // fila: { insumo, estado (de vencimiento), bodega }. filtros: { texto, categoria ("todas" o clave),
  // subtipo y veredicto ("todos" o clave), soloAlerta, vencimiento ("todos" | "vencido" | "porVencer"), soloReponer }
  function pasaFiltros(fila, filtros) {
    const { insumo, estado } = fila;
    const { texto = "", categoria = "todas", subtipo = "todos", veredicto = "todos", soloAlerta = false,
      vencimiento = "todos", soloReponer = false } = filtros;
    if (categoria !== "todas" && insumo.categoria !== categoria) return false;
    if (subtipo !== "todos" && insumo.subtipo !== subtipo) return false;
    if (veredicto !== "todos" && insumo.veredicto !== veredicto) return false;
    if (soloAlerta && !filaConAlerta(fila)) return false;
    if (soloReponer && !porReponer(fila)) return false;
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
      porReponer: cuenta(porReponer),
      ultimoRecurso: cuenta((f) => f.insumo.veredicto === "ultimoRecurso"),
      // Suma del precio de compra de los que lo tienen, en pesos enteros
      valorCompra: filas.reduce((suma, f) => suma + (Number.isFinite(f.insumo.precioCop) ? f.insumo.precioCop : 0), 0),
      conPrecio: cuenta((f) => Number.isFinite(f.insumo.precioCop)),
      porCategoria: Object.keys(CATEGORIAS).map((categoria) => ({ categoria, total: cuenta((f) => f.insumo.categoria === categoria) }))
    };
  }

  Raiz.insumos = Raiz.insumos || {};
  Raiz.insumos.modelo = {
    CATEGORIAS, SUBTIPOS, TIPOS_INSUMO, VEREDICTOS, UNIDADES, UNIDADES_DOSIS, MEDIDAS_DOSIS, CATEGORIAS_TOXICOLOGICAS,
    DIAS_POR_VENCER_DEFECTO, CAMPOS_BUSQUEDA, textoDosis, validarDosis,
    nombreCategoria, nombreSubtipo, nombreTipo, fechaVencimiento, estadoVencimiento, tieneAlerta, filaConAlerta, porReponer,
    numeroCodigo, siguienteCodigo, validarInsumo, pasaFiltros, resumirInsumos
  };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

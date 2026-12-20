/* js/modulos/insumos/bodega.js
   PURO: la cuenta de la bodega. Unidades que se convierten, salidas, lo que queda, avisos, y contar («Hay») o sumar una
   compra («Llegaron»). Lo que queda se calcula, nunca se guarda. Sin DOM ni base; "ahora" llega por parámetro. */
(function (Raiz) {
  "use strict";
  const { UNIDADES } = Raiz.insumos.modelo;

  /* ---------- Unidades ---------- */

  // Cada unidad con su medida y cuántas unidades menores trae. "unidad" solo es compatible consigo misma
  const MEDIDAS = { ml: ["volumen", 1], L: ["volumen", 1000], g: ["peso", 1], kg: ["peso", 1000], unidad: ["unidad", 1] };

  // A 3 decimales. toPrecision quita la basura del punto flotante antes de redondear (1,0005 → 1,001)
  const redondear = (n) => Math.round(Number((n * 1000).toPrecision(12))) / 1000 || 0;

  const sonCompatibles = (a, b) => Boolean(MEDIDAS[a] && MEDIDAS[b] && MEDIDAS[a][0] === MEDIDAS[b][0]);
  const unidadesCompatibles = (unidad) => UNIDADES.filter((u) => sonCompatibles(u, unidad));

  // Sin redondear, para no perder nada al sumar; null si no se puede convertir
  const convertir = (cantidad, de, a) => (sonCompatibles(de, a) ? (cantidad * MEDIDAS[de][1]) / MEDIDAS[a][1] : null);

  // 1,7 y "kg" → "1,7 kg"
  function textoCantidad(cantidad, unidad) {
    const numero = cantidad.toLocaleString("es-CO", { maximumFractionDigits: 3 });
    return [numero, unidad === "unidad" && cantidad !== 1 ? "unidades" : unidad].filter(Boolean).join(" ");
  }

  /* ---------- Salidas ---------- */

  // Lo que salió del insumo, de lo más reciente a lo más antiguo: aplicaciones y entradas de alimento tomadas de Insumos.
  // → [{ id, tipo: "aplicacion" | "alimento", lugar, fecha, creado, cantidad, unidad }]
  function salidasDe(codigo, aplicaciones, alimentos) {
    return [
      ...aplicaciones.filter((a) => a.codigoInsumo === codigo).map((a) => ({
        id: a.id, tipo: "aplicacion", lugar: a.arbolOCultivo, fecha: a.fecha, creado: a.creado,
        cantidad: a.cantidadGastada ?? null, unidad: a.unidad ?? null
      })),
      ...alimentos.filter((a) => a.tipo === "entrada" && a.codigoInsumo === codigo).map((a) => ({
        id: a.id, tipo: "alimento", lugar: a.codigoLote, fecha: a.fecha, creado: a.creado, cantidad: a.kg, unidad: "kg"
      }))
    ].sort((a, b) => b.fecha.localeCompare(a.fecha) || (b.creado || "").localeCompare(a.creado || ""));
  }

  const llevaCuenta = (insumo) => Number.isFinite(insumo.cantidadEnBodega);

  // Cuándo se contó, o null si no se lleva la cuenta. Los insumos de antes de SPEC 08 usan su última edición
  const fechaConteo = (insumo) => (llevaCuenta(insumo) ? insumo.conteoBodega || insumo.actualizado || null : null);

  // De un día después del conteo, o del mismo día y creada después. Lo anterior ya está en lo que se contó
  function esPosterior({ fecha, creado }, conteo) {
    const dia = conteo.slice(0, 10);
    return fecha > dia || (fecha === dia && (creado || "") > conteo);
  }

  // ¿Esta salida descuenta? → { descuenta (en la unidad del insumo, o null), motivo (null si descuenta) }.
  // motivo: "sinCuenta" | "anterior" | "sinCantidad" | "sinUnidad" | "otraUnidad"
  function efectoSalida(insumo, salida) {
    const conteo = fechaConteo(insumo);
    const no = (motivo) => ({ descuenta: null, motivo });
    if (!conteo) return no("sinCuenta");
    if (!esPosterior(salida, conteo)) return no("anterior");
    if (salida.cantidad === null) return no("sinCantidad");
    if (!salida.unidad) return no("sinUnidad");
    const descuenta = convertir(salida.cantidad, salida.unidad, insumo.unidad);
    return descuenta === null ? no("otraUnidad") : { descuenta, motivo: null };
  }

  /* ---------- Lo que queda ---------- */

  // "agotado" (0 o menos) | "quedaPoco" (hasta el mínimo) | null. Sin cuenta no hay aviso
  function avisoBodega(saldo, minimo) {
    if (saldo === null) return null;
    if (saldo <= 0) return "agotado";
    return minimo !== null && saldo <= minimo ? "quedaPoco" : null;
  }

  // → { conteo, unidad, minimo, saldo (puede ser negativo), queda (nunca menos de 0), gastoDeMas,
  //     salidas (posteriores al conteo, con su efecto), sinDescontar (cuántas de ellas no descuentan), aviso, alerta }.
  // Sin cantidad contada, conteo, saldo y queda son null
  function resumirBodega(insumo, aplicaciones, alimentos) {
    const conteo = fechaConteo(insumo);
    const minimo = insumo.minimoBodega ?? null;
    const salidas = !conteo ? [] : salidasDe(insumo.codigo, aplicaciones, alimentos)
      .map((salida) => ({ ...salida, ...efectoSalida(insumo, salida) }))
      .filter((s) => s.motivo !== "anterior");
    const gastado = salidas.reduce((suma, s) => suma + (s.descuenta ?? 0), 0);
    const saldo = llevaCuenta(insumo) ? redondear(insumo.cantidadEnBodega - gastado) : null;
    const aviso = avisoBodega(saldo, minimo);
    return {
      conteo, unidad: insumo.unidad ?? null, minimo, saldo,
      queda: saldo === null ? null : Math.max(saldo, 0),
      gastoDeMas: saldo !== null && saldo < 0,
      salidas,
      sinDescontar: salidas.filter((s) => s.motivo).length,
      aviso,
      alerta: aviso !== null && minimo !== null // agotado sin mínimo se muestra, pero no cuenta como alerta
    };
  }

  // Copias de los insumos con lo que queda, para los formularios de los demás módulos. Nunca se guardan
  const conBodega = (insumos, aplicaciones, alimentos) =>
    insumos.map((insumo) => ({ ...insumo, bodega: resumirBodega(insumo, aplicaciones, alimentos) }));

  // Lo que se dice de la bodega al registrar una salida con este insumo (de conBodega). fecha: la del formulario.
  // original: el registro que se corrige, o null → [texto]
  function textosBodega({ codigo, bodega }, { fecha, original = null }) {
    const { conteo, queda, unidad, gastoDeMas, salidas } = bodega;
    if (!conteo) return ["No llevas la cuenta de este insumo en la bodega."];
    const yaDescuenta = original && original.codigoInsumo === codigo && salidas.some((s) => s.id === original.id && !s.motivo);
    // Lo que se registra ahora siempre se crea después del conteo: solo importa el día
    const anterior = fecha && !esPosterior({ fecha, creado: original ? original.creado : "9999" }, conteo);
    return [
      `En bodega quedan ${textoCantidad(queda, unidad)}${yaDescuenta ? ", ya descontado lo guardado en este registro" : ""}.`,
      ...(gastoDeMas ? ["Se gastó más de lo contado: cuenta de nuevo."] : []),
      ...(anterior ? ["Es anterior al último conteo: no cambia la bodega."] : [])
    ];
  }

  /* ---------- Actualizar bodega ---------- */

  // opcion: "hay" | "llegaron". datos: { cantidad, unidad }, con los vacíos en null → { campo: "mensaje" }
  function validarBodega(insumo, opcion, { cantidad, unidad }) {
    const errores = {};
    const n = Number(cantidad);
    if (opcion === "hay") {
      if (cantidad === null) return errores; // vacío: deja de llevar la cuenta
      if (!Number.isFinite(n) || n < 0) errores.cantidad = "Debe ser un número mayor o igual a 0.";
    } else if (cantidad === null || !Number.isFinite(n) || n <= 0) {
      errores.cantidad = "Debe ser un número mayor que 0.";
    }
    if (!unidad) errores.unidad = "Elige la unidad.";
    else if (!UNIDADES.includes(unidad)) errores.unidad = "Unidad no válida.";
    else if (opcion === "llegaron" && llevaCuenta(insumo) && !sonCompatibles(unidad, insumo.unidad)) {
      errores.unidad = insumo.unidad ? `No se puede sumar a una cuenta en ${insumo.unidad}.` : "La cuenta no tiene unidad: anota primero cuánto hay.";
    }
    return errores;
  }

  // El mínimo, en la unidad nueva. Si no se puede convertir se quita; sin unidad anterior, se toma como está
  function minimoEn(insumo, unidad) {
    const minimo = insumo.minimoBodega ?? null;
    if (minimo === null || !insumo.unidad || insumo.unidad === unidad) return minimo;
    const convertido = convertir(minimo, insumo.unidad, unidad);
    return convertido === null ? null : redondear(convertido);
  }

  // ¿Contar en esta unidad quita el mínimo? Se advierte antes de guardar
  const quitaMinimo = (insumo, unidad) => (insumo.minimoBodega ?? null) !== null && Boolean(unidad) && minimoEn(insumo, unidad) === null;

  // «Hay»: fija la cantidad y la fecha del conteo. cantidad null deja de llevar la cuenta.
  // Los dos devuelven solo los campos que cambian: { cantidadEnBodega, unidad, conteoBodega, minimoBodega }
  function contarBodega(insumo, { cantidad, unidad }, ahora) {
    if (cantidad === null) {
      return { cantidadEnBodega: null, unidad: insumo.unidad ?? null, conteoBodega: null, minimoBodega: insumo.minimoBodega ?? null };
    }
    return { cantidadEnBodega: cantidad, unidad, conteoBodega: ahora, minimoBodega: minimoEn(insumo, unidad) };
  }

  // «Llegaron»: suma sin mover el conteo, para que una salida anterior a la compra que se anote después también descuente.
  // Con la cuenta en negativo queda justo lo que llegó; sin cuenta, lo que llegó es el conteo.
  // saldo: el de resumirBodega
  function sumarCompra(insumo, { cantidad, unidad }, saldo, ahora) {
    if (!llevaCuenta(insumo)) return contarBodega(insumo, { cantidad, unidad }, ahora);
    const faltante = Math.max(-saldo, 0);
    return {
      cantidadEnBodega: redondear(insumo.cantidadEnBodega + faltante + convertir(cantidad, unidad, insumo.unidad)),
      unidad: insumo.unidad, conteoBodega: fechaConteo(insumo), minimoBodega: insumo.minimoBodega ?? null
    };
  }

  Raiz.insumos.bodega = {
    redondear, sonCompatibles, unidadesCompatibles, convertir, textoCantidad,
    salidasDe, llevaCuenta, fechaConteo, esPosterior, efectoSalida,
    avisoBodega, resumirBodega, conBodega, textosBodega, validarBodega, minimoEn, quitaMinimo, contarBodega, sumarCompra
  };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

/* js/modulos/respaldo/respaldo-json.js
   Respaldo JSON { app, version, exportado, …los almacenes de la base, fotos, ajustes }.
   PURO: validarRespaldo, armarRespaldo y prepararImportacion. Con la base: leerParaRespaldo e importarEnLaBase. */
(function (Raiz) {
  "use strict";
  const { listar, guardarAjuste, reemplazarTodo } = Raiz.datos;
  const { blobABase64, base64ABlob } = Raiz.ui;
  const { CATEGORIAS, nombreSubtipo } = Raiz.insumos.modelo;
  const { planearMigracion } = Raiz.insumos.migracion;

  const RESPALDO_APP = "raiz";
  // Versión 1 (SPEC 01): insumos, fotos y ajustes · versión 2 (SPEC 03): agrega árboles, revisiones y aplicaciones ·
  // versión 3 (SPEC 04): agrega la huerta · versión 4 (SPEC 05): agrega los animales · versión 5 (SPEC 06): insumos por
  // categoría (FIT-001). Cambiarla exige decidir qué hacer con los respaldos viejos: se importan sin tocar los módulos
  // que no conocen, y los de versión 1 a 4 pasan por la misma migración de insumos que el arranque
  const RESPALDO_VERSION = 5;
  const VERSIONES_IMPORTABLES = [1, 2, 3, 4, 5];
  const ALMACENES_HUERTA = ["camas", "cultivos", "revisionesCultivo", "cosechas", "tareas"];
  const ALMACENES_ANIMALES = ["lotes", "movimientos", "revisionesLote", "posturas", "alimentos"];

  const porCodigo = (a, b) => a.codigo.localeCompare(b.codigo, "es", { numeric: true });

  /* ---------- Puro ---------- */

  // → null si el respaldo se puede importar, o el mensaje del problema
  function validarRespaldo(datos) {
    if (!datos || typeof datos !== "object") return "El archivo no tiene el formato de un respaldo.";
    if (datos.app !== RESPALDO_APP) return "Este archivo no es un respaldo de Raíz.";
    if (!VERSIONES_IMPORTABLES.includes(datos.version)) return `Este respaldo es de la versión ${datos.version} y la app solo lee hasta la versión ${RESPALDO_VERSION}.`;
    if (!Array.isArray(datos.insumos) || !Array.isArray(datos.fotos) || !Array.isArray(datos.ajustes)) {
      return "Al respaldo le faltan insumos, fotos o ajustes.";
    }
    if (datos.insumos.some((i) => !i || typeof i.codigo !== "string" || !i.codigo)) return "Hay insumos sin código en el respaldo.";
    if (datos.fotos.some((f) => !f || typeof f.id !== "string" || typeof f.base64 !== "string")) return "Hay fotos dañadas en el respaldo.";
    if (datos.ajustes.some((a) => !a || typeof a.clave !== "string")) return "Hay ajustes dañados en el respaldo.";
    return (traeArboles(datos) ? validarArboles(datos) : null)
      || (traeHuerta(datos) ? validarHuerta(datos) : null)
      || (traeAnimales(datos) ? validarAnimales(datos) : null)
      || (traeCategorias(datos) ? validarCategorias(datos) : validarMigracion(datos));
  }

  const traeArboles = (datos) => datos.version >= 2;
  const traeHuerta = (datos) => datos.version >= 3;
  const traeAnimales = (datos) => datos.version >= 4;
  const traeCategorias = (datos) => datos.version >= 5;

  // Versión 5: cada insumo con categoría y subtipo válidos, y un código de su categoría (FIT-001)
  function validarCategorias({ insumos }) {
    const valido = (i) => Boolean(CATEGORIAS[i.categoria]) && Boolean(nombreSubtipo(i.categoria, i.subtipo)) &&
      new RegExp(`^${i.categoria}-\\d{3,}$`).test(i.codigo);
    const malos = insumos.filter((i) => !valido(i));
    return malos.length ? `Hay insumos sin categoría o subtipo válidos en el respaldo: ${malos.map((i) => i.codigo).join(", ")}.` : null;
  }

  // Versión 1 a 4: los insumos deben estar todos en la tabla de la migración
  const datosMigracion = (datos) => ({
    insumos: datos.insumos, aplicaciones: datos.aplicaciones || [], alimentos: datos.alimentos || [], fotos: datos.fotos,
    ultimosCodigos: (datos.ajustes.find((a) => a.clave === "ultimosCodigosInsumo") || {}).valor || {}
  });

  function validarMigracion(datos) {
    const { desconocidos } = planearMigracion(datosMigracion(datos), datos.exportado || "");
    if (!desconocidos.length) return null;
    const lista = desconocidos.map((d) => `${d.codigo}${d.nombre ? ` (${d.nombre})` : ""}: ${d.motivo}`).join(" · ");
    return `Este respaldo tiene insumos que no están en la tabla de la migración a los códigos nuevos: ${lista}.`;
  }

  // Respaldo de versión 1 a 4 → el mismo respaldo con los insumos, las aplicaciones, el alimento, las fotos y los ajustes
  // migrados (como lo hace el arranque). Uno de versión 5 queda igual
  function migrarRespaldo(datos, ahora) {
    if (traeCategorias(datos)) return datos;
    const plan = planearMigracion(datosMigracion(datos), ahora);
    if (plan.desconocidos.length) throw new Error("El respaldo tiene insumos desconocidos para la migración.");
    const llaves = { insumos: "codigo", aplicaciones: "id", alimentos: "id", fotos: "id", ajustes: "clave" };
    const migrado = { ...datos };
    for (const [almacen, llave] of Object.entries(llaves)) {
      if (!Array.isArray(datos[almacen])) continue;
      const borrar = new Set(plan.eliminar.filter((e) => e.almacen === almacen).map((e) => e.clave));
      const porLlave = new Map(datos[almacen].filter((r) => !borrar.has(r[llave])).map((r) => [r[llave], r]));
      plan.guardar.filter((g) => g.almacen === almacen).forEach((g) => porLlave.set(g.registro[llave], g.registro));
      migrado[almacen] = [...porLlave.values()];
    }
    return migrado;
  }

  const conTexto = (registro, claves) => Boolean(registro) && claves.every((c) => typeof registro[c] === "string" && registro[c] !== "");

  function validarArboles({ arboles, revisiones, aplicaciones }) {
    if (![arboles, revisiones, aplicaciones].every(Array.isArray)) return "Al respaldo le faltan árboles, revisiones o tratamientos.";
    if (!arboles.every((a) => conTexto(a, ["codigo"]))) return "Hay árboles sin código en el respaldo.";
    if (!revisiones.every((r) => conTexto(r, ["id", "codigoArbol", "fecha", "creado"]) && Array.isArray(r.plagas))) return "Hay revisiones dañadas en el respaldo.";
    if (!aplicaciones.every((a) => conTexto(a, ["id", "fecha", "creado"]))) return "Hay tratamientos dañados en el respaldo.";
    return null;
  }

  function validarHuerta(datos) {
    if (!ALMACENES_HUERTA.every((a) => Array.isArray(datos[a]))) return "Al respaldo le faltan datos de la huerta.";
    const { camas, cultivos, revisionesCultivo, cosechas, tareas } = datos;
    if (!camas.every((c) => conTexto(c, ["codigo", "nombre"]))) return "Hay camas dañadas en el respaldo.";
    if (!cultivos.every((c) => conTexto(c, ["codigo", "especie", "fechaSiembra"]))) return "Hay cultivos dañados en el respaldo.";
    if (!revisionesCultivo.every((r) => conTexto(r, ["id", "codigoCultivo", "fecha", "creado"]) && Array.isArray(r.plagas))) return "Hay revisiones de cultivos dañadas en el respaldo.";
    if (!cosechas.every((c) => conTexto(c, ["id", "codigoCultivo", "fecha", "unidad", "creado"]) && typeof c.cantidad === "number")) return "Hay cosechas dañadas en el respaldo.";
    if (!tareas.every((t) => conTexto(t, ["codigo", "texto"]) && Array.isArray(t.hechas))) return "Hay tareas dañadas en el respaldo.";
    return null;
  }

  function validarAnimales(datos) {
    if (!ALMACENES_ANIMALES.every((a) => Array.isArray(datos[a]))) return "Al respaldo le faltan datos de los animales.";
    const { lotes, movimientos, revisionesLote, posturas, alimentos } = datos;
    const deLote = (registro, claves) => conTexto(registro, ["id", "codigoLote", "fecha", "creado", ...claves]);
    if (!lotes.every((l) => conTexto(l, ["codigo", "nombre", "especie"]) && Array.isArray(l.raciones))) return "Hay lotes de animales dañados en el respaldo.";
    if (!movimientos.every((m) => deLote(m, ["tipo"]) && typeof m.cantidad === "number")) return "Hay entradas o salidas de animales dañadas en el respaldo.";
    if (!revisionesLote.every((r) => deLote(r, []) && Array.isArray(r.problemas))) return "Hay revisiones de animales dañadas en el respaldo.";
    if (!posturas.every((p) => deLote(p, []) && typeof p.cantidad === "number")) return "Hay registros de huevos dañados en el respaldo.";
    if (!alimentos.every((a) => deLote(a, ["tipo"]) && typeof a.kg === "number")) return "Hay registros de alimento dañados en el respaldo.";
    return null;
  }

  // Lo que es de cada módulo dentro de los almacenes que comparten
  const esAplicacionDeHuerta = ({ arbolOCultivo }) => /^(CUL|CAM)-/.test(arbolOCultivo || "");
  const esFotoDeHuerta = ({ id }) => /^(cultivo|revisionCultivo):/.test(id);
  const esAplicacionDeAnimales = ({ arbolOCultivo }) => /^LOT-/.test(arbolOCultivo || "");
  const esTareaDeAnimales = ({ referencia }) => /^(LOT-|animales$)/.test(referencia || "");
  const esFotoDeAnimales = ({ id }) => /^(lote|revisionLote):/.test(id);

  // fotos ya en base64: [{ id, tipo, fecha, base64 }]
  function armarRespaldo({
    exportado, insumos, arboles, revisiones, aplicaciones, camas, cultivos, revisionesCultivo, cosechas, tareas,
    lotes, movimientos, revisionesLote, posturas, alimentos, fotos, ajustes
  }) {
    return {
      app: RESPALDO_APP,
      version: RESPALDO_VERSION,
      exportado,
      insumos: [...insumos].sort(porCodigo),
      arboles: [...arboles].sort(porCodigo),
      revisiones,
      aplicaciones,
      camas: [...camas].sort(porCodigo),
      cultivos: [...cultivos].sort(porCodigo),
      revisionesCultivo,
      cosechas,
      tareas: [...tareas].sort(porCodigo),
      lotes: [...lotes].sort(porCodigo),
      movimientos,
      revisionesLote,
      posturas,
      alimentos,
      fotos,
      ajustes
    };
  }

  // Respaldo válido → lo que queda en cada almacén, con las fotos aún en base64. ahora: ISO local.
  // Los almacenes que no devuelve no se tocan. Del contenido actual { fotos, aplicaciones, tareas, ajustes } conserva lo
  // que el respaldo no conoce: con uno de versión 3, las aplicaciones, las tareas y las fotos de los animales; con uno de
  // versión 2, además, las aplicaciones y las fotos de la huerta; con uno de versión 1, además, las fotos de árboles y
  // la marca de su semilla. Uno de versión 1 a 4 pasa antes por la migración de insumos. fotosConservadas: las actuales
  // que se quedan
  function prepararImportacion(respaldo, ahora, actual = { fotos: [], aplicaciones: [], tareas: [], ajustes: [] }) {
    const datos = migrarRespaldo(respaldo, ahora);
    const fotos = datos.fotos.map((f) => ({ id: f.id, tipo: f.tipo, base64: f.base64, fecha: f.fecha || datos.exportado || ahora }));
    const ajustes = datos.ajustes.map((a) => ({ clave: a.clave, valor: a.valor }));
    // Sin estas marcas, el próximo arranque volvería a sembrar los insumos o los árboles encima
    const marcar = (clave) => {
      if (!ajustes.some((a) => a.clave === clave)) ajustes.push({ clave, valor: ahora });
    };
    marcar("semillaCargada");
    if (traeArboles(datos)) {
      marcar("semillaArbolesCargada");
      const { insumos, arboles, revisiones, aplicaciones } = datos;
      const comunes = { insumos, arboles, revisiones, fotos, ajustes };
      const traidos = (almacenes) => Object.fromEntries(almacenes.map((a) => [a, datos[a]]));
      if (traeAnimales(datos)) {
        return { ...comunes, ...traidos([...ALMACENES_HUERTA, ...ALMACENES_ANIMALES]), aplicaciones, fotosConservadas: [] };
      }
      if (traeHuerta(datos)) {
        return {
          ...comunes,
          ...traidos(ALMACENES_HUERTA),
          aplicaciones: [...aplicaciones, ...actual.aplicaciones.filter(esAplicacionDeAnimales)],
          tareas: [...datos.tareas, ...actual.tareas.filter(esTareaDeAnimales)],
          fotosConservadas: actual.fotos.filter(esFotoDeAnimales)
        };
      }
      return {
        ...comunes,
        aplicaciones: [...aplicaciones, ...actual.aplicaciones.filter((a) => esAplicacionDeHuerta(a) || esAplicacionDeAnimales(a))],
        fotosConservadas: actual.fotos.filter((f) => esFotoDeHuerta(f) || esFotoDeAnimales(f))
      };
    }
    const marcaArboles = actual.ajustes.filter((a) => a.clave === "semillaArbolesCargada");
    return {
      insumos: datos.insumos,
      fotos,
      fotosConservadas: actual.fotos.filter((f) => !f.id.startsWith("insumo:")),
      ajustes: [...ajustes.filter((a) => a.clave !== "semillaArbolesCargada"), ...marcaArboles]
    };
  }

  /* ---------- Con la base ---------- */

  // Devuelve el objeto completo para descargar. Con registrar, guarda la fecha como último respaldo
  // (la copia automática antes de importar no la registra, para no cambiar nada)
  async function leerParaRespaldo(exportado, { registrar = true } = {}) {
    if (registrar) await guardarAjuste("ultimoRespaldo", exportado);
    const nombres = ["insumos", "arboles", "revisiones", "aplicaciones", ...ALMACENES_HUERTA, ...ALMACENES_ANIMALES, "fotos", "ajustes"];
    const listas = await Promise.all(nombres.map((a) => listar(a)));
    const { fotos, ...almacenes } = Object.fromEntries(nombres.map((a, i) => [a, listas[i]]));
    return armarRespaldo({
      ...almacenes,
      exportado,
      fotos: await Promise.all(fotos.map(async (f) => ({
        id: f.id,
        tipo: f.blob.type || "image/jpeg",
        fecha: f.fecha || null,
        base64: await blobABase64(f.blob)
      })))
    });
  }

  // Reemplaza lo que trae el respaldo (una transacción). Lanza error si las fotos están dañadas
  async function importarEnLaBase(datos, ahora) {
    const [fotosActuales, aplicaciones, tareas, ajustes] = await Promise.all(["fotos", "aplicaciones", "tareas", "ajustes"].map((a) => listar(a)));
    const actual = { fotos: fotosActuales, aplicaciones, tareas, ajustes };
    const { fotos, fotosConservadas, ...almacenes } = prepararImportacion(datos, ahora, actual);
    const fotosConBlob = fotos.map((f) => ({ id: f.id, blob: base64ABlob(f.base64, f.tipo), fecha: f.fecha }));
    await reemplazarTodo({ ...almacenes, fotos: [...fotosConBlob, ...fotosConservadas] });
  }

  Raiz.respaldo = Raiz.respaldo || {};
  Raiz.respaldo.json = {
    RESPALDO_APP, RESPALDO_VERSION, traeArboles, traeHuerta, traeAnimales, traeCategorias, esTareaDeAnimales,
    validarRespaldo, migrarRespaldo, armarRespaldo, prepararImportacion, leerParaRespaldo, importarEnLaBase
  };
  // globalThis: la parte pura no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

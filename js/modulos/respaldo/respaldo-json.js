/* js/modulos/respaldo/respaldo-json.js
   Respaldo JSON { app, version, exportado, insumos, arboles, revisiones, aplicaciones, fotos, ajustes }.
   PURO: validarRespaldo, armarRespaldo y prepararImportacion. Con la base: leerParaRespaldo e importarEnLaBase. */
(function (Raiz) {
  "use strict";
  const { listar, guardarAjuste, reemplazarTodo } = Raiz.datos;
  const { blobABase64, base64ABlob } = Raiz.ui;

  const RESPALDO_APP = "raiz";
  // Versión 1 (SPEC 01): insumos, fotos y ajustes · versión 2 (SPEC 03): agrega árboles, revisiones y aplicaciones.
  // Cambiarla exige decidir qué hacer con los respaldos viejos: los de versión 1 se importan sin tocar los árboles
  const RESPALDO_VERSION = 2;
  const VERSIONES_IMPORTABLES = [1, 2];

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
    return traeArboles(datos) ? validarArboles(datos) : null;
  }

  const traeArboles = (datos) => datos.version >= 2;

  function validarArboles({ arboles, revisiones, aplicaciones }) {
    if (![arboles, revisiones, aplicaciones].every(Array.isArray)) return "Al respaldo le faltan árboles, revisiones o tratamientos.";
    const conTexto = (registro, claves) => Boolean(registro) && claves.every((c) => typeof registro[c] === "string" && registro[c] !== "");
    if (!arboles.every((a) => conTexto(a, ["codigo"]))) return "Hay árboles sin código en el respaldo.";
    if (!revisiones.every((r) => conTexto(r, ["id", "codigoArbol", "fecha", "creado"]) && Array.isArray(r.plagas))) return "Hay revisiones dañadas en el respaldo.";
    if (!aplicaciones.every((a) => conTexto(a, ["id", "fecha", "creado"]))) return "Hay tratamientos dañados en el respaldo.";
    return null;
  }

  // fotos ya en base64: [{ id, tipo, fecha, base64 }]
  function armarRespaldo({ exportado, insumos, arboles, revisiones, aplicaciones, fotos, ajustes }) {
    return {
      app: RESPALDO_APP,
      version: RESPALDO_VERSION,
      exportado,
      insumos: [...insumos].sort(porCodigo),
      arboles: [...arboles].sort(porCodigo),
      revisiones,
      aplicaciones,
      fotos,
      ajustes
    };
  }

  // Respaldo válido → lo que queda en cada almacén, con las fotos aún en base64. ahora: ISO local.
  // Uno de versión 1 no trae árboles: no devuelve sus almacenes (no se tocan) y conserva del
  // contenido actual { fotos, ajustes } las fotos de árboles (fotosConservadas) y la marca de su semilla
  function prepararImportacion(datos, ahora, actual = { fotos: [], ajustes: [] }) {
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
      return { insumos, arboles, revisiones, aplicaciones, fotos, fotosConservadas: [], ajustes };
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
    const [insumos, arboles, revisiones, aplicaciones, fotos, ajustes] =
      await Promise.all(["insumos", "arboles", "revisiones", "aplicaciones", "fotos", "ajustes"].map((a) => listar(a)));
    return armarRespaldo({
      exportado,
      insumos,
      arboles,
      revisiones,
      aplicaciones,
      fotos: await Promise.all(fotos.map(async (f) => ({
        id: f.id,
        tipo: f.blob.type || "image/jpeg",
        fecha: f.fecha || null,
        base64: await blobABase64(f.blob)
      }))),
      ajustes
    });
  }

  // Reemplaza todo el contenido de la base (una transacción). Lanza error si las fotos están dañadas
  async function importarEnLaBase(datos, ahora) {
    const actual = { fotos: await listar("fotos"), ajustes: await listar("ajustes") };
    const { fotos, fotosConservadas, ...almacenes } = prepararImportacion(datos, ahora, actual);
    const fotosConBlob = fotos.map((f) => ({ id: f.id, blob: base64ABlob(f.base64, f.tipo), fecha: f.fecha }));
    await reemplazarTodo({ ...almacenes, fotos: [...fotosConBlob, ...fotosConservadas] });
  }

  Raiz.respaldo = Raiz.respaldo || {};
  Raiz.respaldo.json = {
    RESPALDO_APP, RESPALDO_VERSION, traeArboles,
    validarRespaldo, armarRespaldo, prepararImportacion, leerParaRespaldo, importarEnLaBase
  };
  // globalThis: la parte pura no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

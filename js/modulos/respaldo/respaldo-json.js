/* js/modulos/respaldo/respaldo-json.js
   Respaldo JSON { app, version, exportado, insumos, fotos, ajustes }.
   PURO: validarRespaldo, armarRespaldo y prepararImportacion. Con la base: leerParaRespaldo e importarEnLaBase. */
(function (Raiz) {
  "use strict";
  const { listar, guardarAjuste, reemplazarTodo } = Raiz.datos;
  const { blobABase64, base64ABlob } = Raiz.ui;

  const RESPALDO_APP = "raiz";
  const RESPALDO_VERSION = 1; // cambiarlo exige decidir qué hacer con los respaldos viejos

  const porCodigo = (a, b) => a.codigo.localeCompare(b.codigo, "es", { numeric: true });

  /* ---------- Puro ---------- */

  // → null si el respaldo se puede importar, o el mensaje del problema
  function validarRespaldo(datos) {
    if (!datos || typeof datos !== "object") return "El archivo no tiene el formato de un respaldo.";
    if (datos.app !== RESPALDO_APP) return "Este archivo no es un respaldo de Raíz.";
    if (datos.version !== RESPALDO_VERSION) return `Este respaldo es de la versión ${datos.version} y la app solo lee la versión ${RESPALDO_VERSION}.`;
    if (!Array.isArray(datos.insumos) || !Array.isArray(datos.fotos) || !Array.isArray(datos.ajustes)) {
      return "Al respaldo le faltan insumos, fotos o ajustes.";
    }
    if (datos.insumos.some((i) => !i || typeof i.codigo !== "string" || !i.codigo)) return "Hay insumos sin código en el respaldo.";
    if (datos.fotos.some((f) => !f || typeof f.id !== "string" || typeof f.base64 !== "string")) return "Hay fotos dañadas en el respaldo.";
    if (datos.ajustes.some((a) => !a || typeof a.clave !== "string")) return "Hay ajustes dañados en el respaldo.";
    return null;
  }

  // fotos ya en base64: [{ id, tipo, fecha, base64 }]
  function armarRespaldo({ exportado, insumos, fotos, ajustes }) {
    return {
      app: RESPALDO_APP,
      version: RESPALDO_VERSION,
      exportado,
      insumos: [...insumos].sort(porCodigo),
      fotos,
      ajustes
    };
  }

  // Respaldo válido → { insumos, fotos (aún en base64), ajustes } listos para la base. ahora: ISO local
  function prepararImportacion(datos, ahora) {
    const fotos = datos.fotos.map((f) => ({ id: f.id, tipo: f.tipo, base64: f.base64, fecha: f.fecha || datos.exportado || ahora }));
    const ajustes = datos.ajustes.map((a) => ({ clave: a.clave, valor: a.valor }));
    // Sin esta marca, el próximo arranque volvería a sembrar los 23 insumos encima
    if (!ajustes.some((a) => a.clave === "semillaCargada")) ajustes.push({ clave: "semillaCargada", valor: ahora });
    return { insumos: datos.insumos, fotos, ajustes };
  }

  /* ---------- Con la base ---------- */

  // Registra la fecha del respaldo y devuelve el objeto completo para descargar
  async function leerParaRespaldo(exportado) {
    await guardarAjuste("ultimoRespaldo", exportado);
    const [insumos, fotos, ajustes] = await Promise.all([listar("insumos"), listar("fotos"), listar("ajustes")]);
    return armarRespaldo({
      exportado,
      insumos,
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
    const { insumos, fotos, ajustes } = prepararImportacion(datos, ahora);
    const fotosConBlob = fotos.map((f) => ({ id: f.id, blob: base64ABlob(f.base64, f.tipo), fecha: f.fecha }));
    await reemplazarTodo({ insumos, fotos: fotosConBlob, ajustes });
  }

  Raiz.respaldo = Raiz.respaldo || {};
  Raiz.respaldo.json = {
    RESPALDO_APP, RESPALDO_VERSION,
    validarRespaldo, armarRespaldo, prepararImportacion, leerParaRespaldo, importarEnLaBase
  };
  // globalThis: la parte pura no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

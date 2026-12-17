/* js/modulos/respaldo/respaldo-json.js
   Respaldo JSON { app, version, exportado, …los almacenes de la base, fotos, ajustes }.
   PURO: validarRespaldo, armarRespaldo y prepararImportacion. Con la base: leerParaRespaldo e importarEnLaBase. */
(function (Raiz) {
  "use strict";
  const { listar, guardarAjuste, reemplazarTodo } = Raiz.datos;
  const { blobABase64, base64ABlob } = Raiz.ui;

  const RESPALDO_APP = "raiz";
  // Versión 1 (SPEC 01): insumos, fotos y ajustes · versión 2 (SPEC 03): agrega árboles, revisiones y aplicaciones ·
  // versión 3 (SPEC 04): agrega la huerta. Cambiarla exige decidir qué hacer con los respaldos viejos:
  // los de versión 1 se importan sin tocar los árboles ni la huerta, y los de versión 2, sin tocar la huerta
  const RESPALDO_VERSION = 3;
  const VERSIONES_IMPORTABLES = [1, 2, 3];
  const ALMACENES_HUERTA = ["camas", "cultivos", "revisionesCultivo", "cosechas", "tareas"];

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
    return (traeArboles(datos) ? validarArboles(datos) : null) || (traeHuerta(datos) ? validarHuerta(datos) : null);
  }

  const traeArboles = (datos) => datos.version >= 2;
  const traeHuerta = (datos) => datos.version >= 3;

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

  // Lo que es de la huerta dentro de los almacenes que comparte con los demás módulos
  const esAplicacionDeHuerta = ({ arbolOCultivo }) => /^(CUL|CAM)-/.test(arbolOCultivo || "");
  const esFotoDeHuerta = ({ id }) => /^(cultivo|revisionCultivo):/.test(id);

  // fotos ya en base64: [{ id, tipo, fecha, base64 }]
  function armarRespaldo({ exportado, insumos, arboles, revisiones, aplicaciones, camas, cultivos, revisionesCultivo, cosechas, tareas, fotos, ajustes }) {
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
      fotos,
      ajustes
    };
  }

  // Respaldo válido → lo que queda en cada almacén, con las fotos aún en base64. ahora: ISO local.
  // Los almacenes que no devuelve no se tocan. Del contenido actual { fotos, aplicaciones, ajustes } conserva lo
  // que el respaldo no conoce: con uno de versión 2, las aplicaciones y las fotos de la huerta; con uno de
  // versión 1, además, las fotos de árboles y la marca de su semilla. fotosConservadas: las actuales que se quedan
  function prepararImportacion(datos, ahora, actual = { fotos: [], aplicaciones: [], ajustes: [] }) {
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
      if (traeHuerta(datos)) {
        const huerta = Object.fromEntries(ALMACENES_HUERTA.map((a) => [a, datos[a]]));
        return { ...comunes, ...huerta, aplicaciones, fotosConservadas: [] };
      }
      return {
        ...comunes,
        aplicaciones: [...aplicaciones, ...actual.aplicaciones.filter(esAplicacionDeHuerta)],
        fotosConservadas: actual.fotos.filter(esFotoDeHuerta)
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
    const nombres = ["insumos", "arboles", "revisiones", "aplicaciones", ...ALMACENES_HUERTA, "fotos", "ajustes"];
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
    const [fotosActuales, aplicaciones, ajustes] = await Promise.all(["fotos", "aplicaciones", "ajustes"].map((a) => listar(a)));
    const actual = { fotos: fotosActuales, aplicaciones, ajustes };
    const { fotos, fotosConservadas, ...almacenes } = prepararImportacion(datos, ahora, actual);
    const fotosConBlob = fotos.map((f) => ({ id: f.id, blob: base64ABlob(f.base64, f.tipo), fecha: f.fecha }));
    await reemplazarTodo({ ...almacenes, fotos: [...fotosConBlob, ...fotosConservadas] });
  }

  Raiz.respaldo = Raiz.respaldo || {};
  Raiz.respaldo.json = {
    RESPALDO_APP, RESPALDO_VERSION, traeArboles, traeHuerta,
    validarRespaldo, armarRespaldo, prepararImportacion, leerParaRespaldo, importarEnLaBase
  };
  // globalThis: la parte pura no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

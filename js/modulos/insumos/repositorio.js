/* js/modulos/insumos/repositorio.js
   Insumos y sus fotos en la base: listar con estado de vencimiento, código siguiente, guardar y eliminar con foto,
   URL de la foto. */
(function (Raiz) {
  "use strict";
  const { listar, obtener, eliminar, cambiarVarios, leerAjuste, urlFotoGuardada, olvidarUrlFoto } = Raiz.datos;
  const { hoySinHora } = Raiz.fechas;
  const { DIAS_POR_VENCER_DEFECTO, estadoVencimiento, tieneAlerta, numeroCodigo, siguienteCodigo } = Raiz.insumos.modelo;

  const idFotoDe = (codigo) => `insumo:${codigo}`;

  // Prioridad: fotoId (blob en la base) → foto (ruta relativa) → null (ícono de frasco)
  async function urlFoto(insumo) {
    return (insumo.fotoId && await urlFotoGuardada(insumo.fotoId)) || insumo.foto || null;
  }

  const leerDiasPorVencer = () => leerAjuste("diasPorVencer", DIAS_POR_VENCER_DEFECTO);

  // → { insumos (ordenados por código), filas: [{ insumo, estado, urlFoto }], diasPorVencer }
  async function listarConEstado() {
    const [insumos, diasPorVencer] = await Promise.all([listar("insumos"), leerDiasPorVencer()]);
    insumos.sort((a, b) => a.codigo.localeCompare(b.codigo, "es", { numeric: true }));
    const hoy = hoySinHora();
    const filas = await Promise.all(insumos.map(async (insumo) => ({
      insumo,
      estado: estadoVencimiento(insumo, diasPorVencer, hoy),
      urlFoto: await urlFoto(insumo)
    })));
    return { insumos, filas, diasPorVencer };
  }

  // Número de insumos vencidos o por vencer (insignia del menú)
  async function contarAlertas() {
    const [insumos, dias] = await Promise.all([listar("insumos"), leerDiasPorVencer()]);
    const hoy = hoySinHora();
    return insumos.filter((i) => tieneAlerta(estadoVencimiento(i, dias, hoy))).length;
  }

  async function existeCodigo(codigo) {
    return Boolean(await obtener("insumos", codigo));
  }

  // Códigos que existen y pueden ser enlace en "Dónde se usa": árboles, camas, cultivos e insumos
  async function leerCodigosEnlazables() {
    const listas = await Promise.all(["arboles", "camas", "cultivos", "insumos"].map((a) => listar(a)));
    return new Set(listas.flat().map((r) => r.codigo));
  }

  // El mayor número usado en cada categoría: { FER: 8, FIT: 11, DES: 5 }
  const leerUltimosCodigos = () => leerAjuste("ultimosCodigosInsumo", {});

  // Código que recibiría un insumo nuevo de la categoría, leído de la base en este momento
  async function codigoSiguiente(categoria) {
    const [insumos, ultimos] = await Promise.all([listar("insumos"), leerUltimosCodigos()]);
    return siguienteCodigo(categoria, insumos, ultimos);
  }

  // cambioFoto: null (sin cambios) | { blob } (foto nueva) | { quitar: true }. ahora: ISO local. nuevo: además anota su
  // número en ultimosCodigosInsumo. Insumo, foto y ajuste van en una sola transacción
  async function guardarConFoto(insumo, cambioFoto, ahora, { nuevo = false } = {}) {
    const guardar = [];
    const eliminarFotos = [];
    const idFoto = idFotoDe(insumo.codigo);
    if (cambioFoto && cambioFoto.blob) {
      guardar.push({ almacen: "fotos", registro: { id: idFoto, blob: cambioFoto.blob, fecha: ahora } });
      insumo.fotoId = idFoto;
    } else if (cambioFoto && cambioFoto.quitar) {
      if (insumo.fotoId) eliminarFotos.push(insumo.fotoId);
      insumo.fotoId = null;
      insumo.foto = null;
    }
    guardar.push({ almacen: "insumos", registro: insumo });
    if (nuevo) {
      const ultimos = { ...(await leerUltimosCodigos()) };
      ultimos[insumo.categoria] = Math.max(Number(ultimos[insumo.categoria]) || 0, numeroCodigo(insumo.categoria, insumo.codigo) || 0);
      guardar.push({ almacen: "ajustes", registro: { clave: "ultimosCodigosInsumo", valor: ultimos } });
    }
    await cambiarVarios({ guardar, eliminar: eliminarFotos.map((clave) => ({ almacen: "fotos", clave })) });
    [idFoto, ...eliminarFotos].forEach(olvidarUrlFoto);
    return insumo;
  }

  async function eliminarConFoto(insumo) {
    const idFoto = insumo.fotoId || idFotoDe(insumo.codigo);
    await eliminar("fotos", idFoto);
    olvidarUrlFoto(idFoto);
    await eliminar("insumos", insumo.codigo);
  }

  Raiz.insumos.repositorio = {
    urlFoto, leerDiasPorVencer, listarConEstado, contarAlertas, existeCodigo, leerCodigosEnlazables, leerUltimosCodigos, codigoSiguiente,
    guardarConFoto, eliminarConFoto
  };
})(window.Raiz = window.Raiz || {});

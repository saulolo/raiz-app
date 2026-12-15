/* js/modulos/insumos/repositorio.js
   Insumos y sus fotos en la base: listar con estado de vencimiento, guardar y eliminar con foto, URL de la foto. */
(function (Raiz) {
  "use strict";
  const { listar, obtener, guardar, eliminar, leerAjuste, alReemplazarTodo } = Raiz.datos;
  const { hoySinHora } = Raiz.fechas;
  const { DIAS_POR_VENCER_DEFECTO, estadoVencimiento, tieneAlerta } = Raiz.insumos.modelo;

  const urlsFotos = new Map(); // fotoId → object URL (se reutiliza mientras la foto no cambie)

  const idFotoDe = (codigo) => `insumo:${codigo}`;

  function olvidarUrlFoto(id) {
    if (urlsFotos.has(id)) {
      URL.revokeObjectURL(urlsFotos.get(id));
      urlsFotos.delete(id);
    }
  }

  // Al importar un respaldo las fotos pueden cambiar con el mismo id: se descartan todas las URLs
  alReemplazarTodo(() => Array.from(urlsFotos.keys()).forEach(olvidarUrlFoto));

  // Prioridad: fotoId (blob en la base) → foto (ruta relativa) → null (ícono de frasco)
  async function urlFoto(insumo) {
    if (insumo.fotoId) {
      if (urlsFotos.has(insumo.fotoId)) return urlsFotos.get(insumo.fotoId);
      const registro = await obtener("fotos", insumo.fotoId);
      if (registro && registro.blob) {
        const url = URL.createObjectURL(registro.blob);
        urlsFotos.set(insumo.fotoId, url);
        return url;
      }
    }
    return insumo.foto || null;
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

  // cambioFoto: null (sin cambios) | { blob } (foto nueva) | { quitar: true }. ahora: ISO local
  async function guardarConFoto(insumo, cambioFoto, ahora) {
    const idFoto = idFotoDe(insumo.codigo);
    if (cambioFoto && cambioFoto.blob) {
      await guardar("fotos", { id: idFoto, blob: cambioFoto.blob, fecha: ahora });
      olvidarUrlFoto(idFoto);
      insumo.fotoId = idFoto;
    } else if (cambioFoto && cambioFoto.quitar) {
      if (insumo.fotoId) {
        await eliminar("fotos", insumo.fotoId);
        olvidarUrlFoto(insumo.fotoId);
      }
      insumo.fotoId = null;
      insumo.foto = null;
    }
    await guardar("insumos", insumo);
    return insumo;
  }

  async function eliminarConFoto(insumo) {
    const idFoto = insumo.fotoId || idFotoDe(insumo.codigo);
    await eliminar("fotos", idFoto);
    olvidarUrlFoto(idFoto);
    await eliminar("insumos", insumo.codigo);
  }

  Raiz.insumos.repositorio = {
    urlFoto, leerDiasPorVencer, listarConEstado, contarAlertas, existeCodigo, guardarConFoto, eliminarConFoto
  };
})(window.Raiz = window.Raiz || {});

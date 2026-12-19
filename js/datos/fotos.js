/* js/datos/fotos.js
   URLs de las fotos guardadas en el almacén "fotos": se crean una vez y se reutilizan mientras la foto no cambie. */
(function (Raiz) {
  "use strict";
  const { obtener, alReemplazarTodo } = Raiz.datos;

  const urls = new Map(); // id de la foto → object URL

  // → object URL, o null si la foto no está en la base
  async function urlFotoGuardada(id) {
    if (urls.has(id)) return urls.get(id);
    const registro = await obtener("fotos", id);
    if (!registro || !registro.blob) return null;
    const url = URL.createObjectURL(registro.blob);
    urls.set(id, url);
    return url;
  }

  // Llamar después de cambiar o borrar la foto
  function olvidarUrlFoto(id) {
    if (!urls.has(id)) return;
    URL.revokeObjectURL(urls.get(id));
    urls.delete(id);
  }

  // Lo que hay que escribir para cambiar la foto de un registro que ya existe. cambio: null | { blob } | { quitar: true }.
  // → { fotoId, guardar, eliminar }: las listas van a cambiarVarios, junto con el registro
  function planearCambioDeFoto(id, fotoIdActual, cambio, fecha) {
    if (!cambio) return { fotoId: fotoIdActual, guardar: [], eliminar: [] };
    if (fotoIdActual) olvidarUrlFoto(fotoIdActual);
    if (cambio.blob) return { fotoId: id, guardar: [{ almacen: "fotos", registro: { id, blob: cambio.blob, fecha } }], eliminar: [] };
    return { fotoId: null, guardar: [], eliminar: fotoIdActual ? [{ almacen: "fotos", clave: fotoIdActual }] : [] };
  }

  // Al importar un respaldo las fotos pueden cambiar con el mismo id: se descartan todas las URLs
  alReemplazarTodo(() => Array.from(urls.keys()).forEach(olvidarUrlFoto));

  Object.assign(Raiz.datos, { urlFotoGuardada, olvidarUrlFoto, planearCambioDeFoto });
})(window.Raiz = window.Raiz || {});

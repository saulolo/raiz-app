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

  // Al importar un respaldo las fotos pueden cambiar con el mismo id: se descartan todas las URLs
  alReemplazarTodo(() => Array.from(urls.keys()).forEach(olvidarUrlFoto));

  Object.assign(Raiz.datos, { urlFotoGuardada, olvidarUrlFoto });
})(window.Raiz = window.Raiz || {});

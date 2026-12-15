/* js/datos/semilla.js
   Siembra los insumos de INSUMOS_SEMILLA (datos/insumos.js) solo en el primer arranque. */
(function (Raiz) {
  "use strict";
  const { ahoraIso } = Raiz.fechas;
  const { guardar, leerAjuste, guardarAjuste } = Raiz.datos;

  // "fotos/INS-01.jpg" (ruta de la semilla) → "fotos/insumos/INS-01.jpg" (carpeta real)
  function rutaFotoSemilla(foto) {
    if (!foto) return null;
    return foto.replace(/^fotos\/(?!insumos\/)/, "fotos/insumos/");
  }

  async function sembrarSiHaceFalta() {
    if (await leerAjuste("semillaCargada")) return;
    if (typeof INSUMOS_SEMILLA === "undefined" || !Array.isArray(INSUMOS_SEMILLA)) {
      console.warn("Raíz: no se encontró datos/insumos.js; no se sembraron insumos.");
      return;
    }
    const ahora = ahoraIso();
    for (const semilla of INSUMOS_SEMILLA) {
      await guardar("insumos", {
        ...semilla,
        foto: rutaFotoSemilla(semilla.foto),
        fotoId: null,
        creado: ahora,
        actualizado: ahora
      });
    }
    await guardarAjuste("semillaCargada", ahora);
  }

  Raiz.datos.sembrarSiHaceFalta = sembrarSiHaceFalta;
})(window.Raiz = window.Raiz || {});

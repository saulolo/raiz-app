/* js/datos/semilla.js
   Siembra los insumos (datos/insumos.js) y los árboles (datos/arboles.js), cada grupo una sola vez. */
(function (Raiz) {
  "use strict";
  const { ahoraIso } = Raiz.fechas;
  const { guardar, guardarVarios, leerAjuste, guardarAjuste } = Raiz.datos;

  // "fotos/INS-01.jpg" (ruta de la semilla) → "fotos/insumos/INS-01.jpg" (carpeta real)
  function rutaFotoSemilla(foto) {
    if (!foto) return null;
    return foto.replace(/^fotos\/(?!insumos\/)/, "fotos/insumos/");
  }

  async function sembrarInsumos() {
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

  // Un registro de la semilla se parte en dos: el árbol (datos fijos) y su primera revisión (estado del inventario)
  function partirArbol(semilla, ahora) {
    return [
      { almacen: "arboles", registro: {
        codigo: semilla.codigo,
        nombre: semilla.nombre,
        especie: semilla.especie,
        variedad: semilla.variedad,
        ubicacion: semilla.ubicacion,
        fechaSiembra: semilla.fechaSiembra,
        alturaCm: semilla.alturaCm,
        diagnostico: semilla.diagnostico,
        tratamiento: semilla.tratamiento,
        notas: semilla.notas,
        foto: semilla.foto,
        fotoId: null,
        baja: null,
        creado: ahora,
        actualizado: ahora
      } },
      { almacen: "revisiones", registro: {
        id: `${semilla.codigo}:${ahora}`,
        codigoArbol: semilla.codigo,
        fecha: semilla.ultimaRevision,
        estado: semilla.estado,
        prioridad: semilla.prioridad,
        plagas: semilla.plagasActivas,
        otraPlaga: null,
        banda: null,
        nota: semilla.estadoDetalle,
        fotoId: null,
        proximaRevision: semilla.proximaRevision,
        origen: "inventario",
        creado: ahora
      } }
    ];
  }

  // Tiene su propio ajuste: quien ya usaba la app con sus insumos también recibe los árboles.
  // Todo va en una transacción con el ajuste, para que una siembra a medias no se repita ni se duplique
  async function sembrarArboles() {
    if (await leerAjuste("semillaArbolesCargada")) return;
    if (typeof ARBOLES_SEMILLA === "undefined" || !Array.isArray(ARBOLES_SEMILLA)) {
      console.warn("Raíz: no se encontró datos/arboles.js; no se sembraron árboles.");
      return;
    }
    const ahora = ahoraIso();
    await guardarVarios([
      ...ARBOLES_SEMILLA.flatMap((semilla) => partirArbol(semilla, ahora)),
      { almacen: "ajustes", registro: { clave: "semillaArbolesCargada", valor: ahora } }
    ]);
  }

  async function sembrarSiHaceFalta() {
    await sembrarInsumos();
    await sembrarArboles();
  }

  Object.assign(Raiz.datos, { partirArbol, sembrarSiHaceFalta });
})(window.Raiz = window.Raiz || {});

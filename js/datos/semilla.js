/* js/datos/semilla.js
   Siembra los insumos (datos/insumos.js) y los árboles (datos/arboles.js), cada grupo una sola vez,
   y completa los campos que no existían cuando se sembraron: el nombre científico de los árboles, y la dosis por uso y la
   categoría toxicológica de los insumos. */
(function (Raiz) {
  "use strict";
  const { ahoraIso } = Raiz.fechas;
  const { guardar, guardarVarios, leerAjuste, listar, alReemplazarTodo } = Raiz.datos;

  // El mayor número de cada categoría en la semilla: { FER: 7, FIT: 11, DES: 5 }. Un código borrado no se vuelve a dar
  function ultimosCodigosSemilla(insumos) {
    const ultimos = {};
    for (const { codigo } of insumos) {
      const m = /^([A-Z]{3})-(\d+)$/.exec(codigo);
      if (m) ultimos[m[1]] = Math.max(ultimos[m[1]] || 0, Number(m[2]));
    }
    return ultimos;
  }

  // La semilla ya viene con los códigos por categoría (SPEC 06): se marca como migrada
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
        fotoId: null,
        creado: ahora,
        actualizado: ahora
      });
    }
    await guardarVarios([
      { almacen: "ajustes", registro: { clave: "ultimosCodigosInsumo", valor: ultimosCodigosSemilla(INSUMOS_SEMILLA) } },
      { almacen: "ajustes", registro: { clave: "migracionInsumos", valor: ahora } },
      { almacen: "ajustes", registro: { clave: "semillaCargada", valor: ahora } }
    ]);
  }

  // Un registro de la semilla se parte en dos: el árbol (datos fijos) y su primera revisión (estado del inventario)
  function partirArbol(semilla, ahora) {
    return [
      { almacen: "arboles", registro: {
        codigo: semilla.codigo,
        nombre: semilla.nombre,
        especie: semilla.especie,
        nombreCientifico: semilla.nombreCientifico,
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

  // Árboles de la semilla guardados sin el campo (undefined), ya con su nombre científico. Los demás no salen:
  // ni los que la persona editó (aunque lo haya dejado vacío, es null), ni un código que ahora es de otra especie
  function completarNombresCientificos(arboles, semilla) {
    const porCodigo = new Map(semilla.map((s) => [s.codigo, s]));
    return arboles
      .filter((a) => a.nombreCientifico === undefined && porCodigo.has(a.codigo) && porCodigo.get(a.codigo).especie === a.especie)
      .map((a) => ({ ...a, nombreCientifico: porCodigo.get(a.codigo).nombreCientifico }));
  }

  // Insumos de la semilla guardados sin dosisEtiqueta o sin categoriaToxicologica (undefined), ya con ellas. Solo si
  // conservan su nombre y, para la dosis, el texto de la etiqueta: si lo cambiaron, la de la semilla puede no servir.
  // No cambia "actualizado": en los insumos de antes es la fecha de su conteo de bodega
  function completarDosis(insumos, semilla) {
    const porCodigo = new Map(semilla.map((s) => [s.codigo, s]));
    return insumos.flatMap((insumo) => {
      const suya = porCodigo.get(insumo.codigo);
      if (!suya || suya.nombre !== insumo.nombre) return [];
      const faltan = {};
      if (insumo.dosisEtiqueta === undefined && insumo.dosis === suya.dosis) faltan.dosisEtiqueta = suya.dosisEtiqueta;
      if (insumo.categoriaToxicologica === undefined) faltan.categoriaToxicologica = suya.categoriaToxicologica;
      return Object.keys(faltan).length ? [{ ...insumo, ...faltan }] : [];
    });
  }

  async function completarCampos() {
    const cambios = [];
    if (typeof ARBOLES_SEMILLA !== "undefined") {
      cambios.push(...completarNombresCientificos(await listar("arboles"), ARBOLES_SEMILLA).map((registro) => ({ almacen: "arboles", registro })));
    }
    if (typeof INSUMOS_SEMILLA !== "undefined") {
      cambios.push(...completarDosis(await listar("insumos"), INSUMOS_SEMILLA).map((registro) => ({ almacen: "insumos", registro })));
    }
    if (cambios.length) await guardarVarios(cambios);
  }

  async function sembrarSiHaceFalta() {
    await sembrarInsumos();
    await sembrarArboles();
  }

  // Va después de migrar los insumos, porque los busca por su código nuevo. Si falla, la app abre igual y lo intenta en el próximo arranque
  async function completarSemilla() {
    const completar = () => completarCampos().catch((error) => console.error("Raíz: no se completaron los campos nuevos de la semilla.", error));
    await completar();
    alReemplazarTodo(completar); // un respaldo anterior tampoco trae los campos
  }

  Object.assign(Raiz.datos, { partirArbol, completarNombresCientificos, completarDosis, sembrarSiHaceFalta, completarSemilla });
})(window.Raiz = window.Raiz || {});

/* js/modulos/arboles/dia.js
   PURO: lo que se hizo en un árbol, por día. Junta las revisiones y los tratamientos en días, y dice qué registros guardar y borrar
   cuando se registra o se corrige uno. Sin DOM ni base de datos. */
(function (Raiz) {
  "use strict";
  const { LABORES, ordenarRecientes, cambiosDeBanda } = Raiz.arboles.modelo;
  const { proximaRevisionSugerida } = Raiz.arboles.rutina;

  // Labor que se guarda cuando el manejo de plagas o la fertilización no llevan un producto
  const LABOR_DE = { plagas: "Control manual", fertilizar: "Abono" };
  const OTRAS_LABORES = LABORES.filter((l) => !Object.values(LABOR_DE).includes(l));

  // Tratamiento → "plagas", "fertilizar" o "labor" (lo demás)
  function actividadDe({ codigoInsumo, labor }) {
    const codigo = codigoInsumo || "";
    if (labor === LABOR_DE.plagas || codigo.startsWith("FIT-")) return "plagas";
    return labor === LABOR_DE.fertilizar || codigo.startsWith("FER-") ? "fertilizar" : "labor";
  }

  // revisiones y aplicaciones: las del árbol → días, del más reciente al más antiguo:
  // [{ fecha, revision (la última de ese día, o null), otras (las demás), deBanda (lo que creó su banda), tratamientos }]
  function agruparPorDia(revisiones, aplicaciones) {
    const dias = new Map();
    const dia = (fecha) => {
      if (!dias.has(fecha)) dias.set(fecha, { fecha, revision: null, otras: [], deBanda: [], tratamientos: [] });
      return dias.get(fecha);
    };
    const porId = new Map(revisiones.map((r) => [r.id, r]));
    ordenarRecientes(revisiones).forEach((r) => {
      const suyo = dia(r.fecha);
      if (suyo.revision) suyo.otras.push(r);
      else suyo.revision = r;
    });
    // Lo que creó la banda va con su revisión, aunque le hayan corregido la fecha
    ordenarRecientes(aplicaciones).forEach((a) => {
      const suya = porId.get(a.revisionId);
      if (suya) dia(suya.fecha).deBanda.push(a);
      else dia(a.fecha).tratamientos.push(a);
    });
    return [...dias.values()].sort((a, b) => b.fecha.localeCompare(a.fecha));
  }

  // Lo que se borra con el día. La revisión del inventario o de alta se queda: el árbol no puede quedar sin estado
  function borrablesDeDia({ revision, otras, deBanda, tratamientos }) {
    const revisiones = [revision, ...otras].filter((r) => r && r.origen === "app");
    const ids = new Set(revisiones.map((r) => r.id));
    return { revisiones, aplicaciones: [...deBanda.filter((a) => ids.has(a.revisionId)), ...tratamientos] };
  }

  const enAlmacen = (almacen) => (registro) => ({ almacen, registro });
  const claveEn = (almacen) => ({ id }) => ({ almacen, clave: id });

  // Al registrar en un día que ya tenía revisión se completa esa, sin perder lo que no se volvió a escribir
  function completar(previa, datos) {
    const conservaBanda = !datos.banda || (datos.banda === "bien" && previa.banda);
    return { ...datos, nota: datos.nota ?? previa.nota, banda: conservaBanda ? previa.banda : datos.banda };
  }

  // leido: { fecha, revision: datos o null si no se marcó, tratamientos: [{ clave, original, marcado, datos }] }.
  // dia: el que se corrige, o null si es nuevo. planFoto(id, fotoId) → { fotoId, guardar, eliminar }.
  // → { guardar: [{ almacen, registro }], eliminar: [{ almacen, clave }] }
  function planearDia({ arbol, revisiones }, dia, leido, { aplicaciones, ahora, planFoto }) {
    const { fecha } = leido;
    const guardar = [];
    const eliminar = [];
    const previa = dia ? dia.revision : revisiones.find((r) => r.fecha === fecha && r.origen === "app") || null;
    const ligadas = previa ? aplicaciones.filter((a) => a.revisionId === previa.id) : [];

    if (leido.revision) {
      const base = previa || { id: `${arbol.codigo}:${ahora}`, codigoArbol: arbol.codigo, fotoId: null, origen: "app", creado: ahora };
      const datos = previa && !dia ? completar(previa, leido.revision) : leido.revision;
      const foto = planFoto(`revision:${base.id}`, base.fotoId);
      const revision = { ...base, ...datos, fecha, fotoId: foto.fotoId, proximaElegida: datos.proximaRevision !== proximaRevisionSugerida(fecha) };
      const banda = cambiosDeBanda(previa || { fecha, banda: null }, revision, ligadas);
      guardar.push(...foto.guardar, { almacen: "revisiones", registro: revision }, ...banda.guardar.map(enAlmacen("aplicaciones")));
      eliminar.push(...foto.eliminar, ...banda.eliminar.map(claveEn("aplicaciones")));
    } else if (dia && previa) {
      eliminar.push(claveEn("revisiones")(previa), ...ligadas.map(claveEn("aplicaciones")));
      if (previa.fotoId) eliminar.push({ almacen: "fotos", clave: previa.fotoId });
    }

    leido.tratamientos.forEach(({ clave, original, marcado, datos }) => {
      if (!marcado) {
        if (original) eliminar.push(claveEn("aplicaciones")(original));
        return;
      }
      const base = original || { id: `APL:${ahora}:${arbol.codigo}:${clave}`, arbolOCultivo: arbol.codigo, revisionId: null, creado: ahora };
      guardar.push({ almacen: "aplicaciones", registro: { ...base, ...datos, fecha } });
    });
    return { guardar, eliminar };
  }

  Raiz.arboles.dia = { LABOR_DE, OTRAS_LABORES, actividadDe, agruparPorDia, borrablesDeDia, planearDia };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

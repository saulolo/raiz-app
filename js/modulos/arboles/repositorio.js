/* js/modulos/arboles/repositorio.js
   Árboles, revisiones y fotos en la base: todos los árboles con su estado calculado, el detalle de uno para su ficha,
   guardar árboles y sus bajas, y guardar o eliminar lo hecho en un día. */
(function (Raiz) {
  "use strict";
  const { listar, obtener, guardar, guardarVarios, eliminarVarios, cambiarVarios, urlFotoGuardada, olvidarUrlFoto, planearCambioDeFoto } = Raiz.datos;
  const { hoyIso } = Raiz.fechas;
  const { resumirArbol, tieneAlerta } = Raiz.arboles.modelo;
  const { planearDia, borrablesDeDia } = Raiz.arboles.dia;

  // Prioridad: fotoId (blob en la base) → foto (ruta relativa) → null (ícono de árbol)
  async function urlFoto(registro) {
    return (registro.fotoId && await urlFotoGuardada(registro.fotoId)) || registro.foto || null;
  }

  // Árboles ordenados por código, cada uno con lo que sale de sus revisiones y tratamientos:
  // [{ arbol, revisiones, actual, banda, fertilizacion, manejo, tareas, tarea, alertas }]
  async function listarResumenes() {
    const [arboles, revisiones, aplicaciones] = await Promise.all([listar("arboles"), listar("revisiones"), listar("aplicaciones")]);
    const porArbol = new Map(arboles.map((a) => [a.codigo, []]));
    revisiones.forEach((r) => porArbol.has(r.codigoArbol) && porArbol.get(r.codigoArbol).push(r));
    const tratamientos = new Map(arboles.map((a) => [a.codigo, []]));
    aplicaciones.forEach((a) => tratamientos.has(a.arbolOCultivo) && tratamientos.get(a.arbolOCultivo).push(a));
    const hoy = hoyIso();
    return arboles
      .sort((a, b) => a.codigo.localeCompare(b.codigo, "es", { numeric: true }))
      .map((arbol) => resumirArbol(arbol, porArbol.get(arbol.codigo), hoy, tratamientos.get(arbol.codigo)));
  }

  // Lo mismo, con la URL de la foto de cada árbol
  async function listarFilas() {
    const filas = await listarResumenes();
    return Promise.all(filas.map(async (fila) => ({ ...fila, urlFoto: await urlFoto(fila.arbol) })));
  }

  // Número de árboles con al menos una alerta (insignia del menú)
  async function contarAlertas() {
    return (await listarResumenes()).filter(tieneAlerta).length;
  }

  // Lo que la ficha necesita además de la fila:
  // { aplicaciones (del árbol), insumos: Map código → insumo, urlsFotos: Map fotoId → URL (de sus revisiones) }
  async function leerDetalle({ arbol, revisiones }) {
    const conFoto = revisiones.filter((r) => r.fotoId);
    const [aplicaciones, insumos, urls] = await Promise.all([
      listar("aplicaciones"),
      listar("insumos"),
      Promise.all(conFoto.map((r) => urlFotoGuardada(r.fotoId)))
    ]);
    return {
      aplicaciones: aplicaciones.filter((a) => a.arbolOCultivo === arbol.codigo),
      insumos: new Map(insumos.map((i) => [i.codigo, i])),
      urlsFotos: new Map(conFoto.map((r, i) => [r.fotoId, urls[i]]))
    };
  }

  async function existeCodigo(codigo) {
    return Boolean(await obtener("arboles", codigo));
  }

  // Guarda el árbol, su foto y, si es nuevo, su primera revisión: todo o nada.
  // cambioFoto: null (sin cambios) | { blob } (foto nueva) | { quitar: true }. ahora: ISO local
  async function guardarArbol(arbol, { cambioFoto = null, revision = null, ahora }) {
    const fotoAnterior = arbol.fotoId;
    const cambios = [];
    if (cambioFoto && cambioFoto.blob) {
      arbol.fotoId = `arbol:${arbol.codigo}`;
      cambios.push({ almacen: "fotos", registro: { id: arbol.fotoId, blob: cambioFoto.blob, fecha: ahora } });
    } else if (cambioFoto && cambioFoto.quitar) {
      arbol.fotoId = null;
      arbol.foto = null;
    }
    cambios.push({ almacen: "arboles", registro: arbol });
    if (revision) cambios.push({ almacen: "revisiones", registro: revision });
    // La foto puede cambiar con el mismo id: la URL vieja se olvida antes del aviso de cambio
    if (cambioFoto && arbol.fotoId) olvidarUrlFoto(arbol.fotoId);
    await guardarVarios(cambios);
    // El árbol ya no la usa: si este borrado falla, solo queda una foto suelta
    if (fotoAnterior && !arbol.fotoId) {
      await eliminar("fotos", fotoAnterior);
      olvidarUrlFoto(fotoAnterior);
    }
  }

  // baja: { fecha, motivo } para dar de baja, null para reactivar
  const guardarBaja = (arbol, baja, ahora) => guardar("arboles", { ...arbol, baja, actualizado: ahora });

  // Guarda o corrige lo hecho en un día: revisión, foto, banda y tratamientos, todo o nada. dia: el que se corrige, o null
  async function guardarDia(fila, dia, leido, cambioFoto, ahora) {
    const aplicaciones = await listar("aplicaciones");
    const planFoto = (id, fotoIdActual) => planearCambioDeFoto(id, fotoIdActual, cambioFoto, ahora);
    await cambiarVarios(planearDia(fila, dia, leido, { aplicaciones, ahora, planFoto }));
  }

  // Borra lo de un día, con sus fotos: todo o nada. Queda la revisión del inventario o de alta
  async function eliminarDia(dia) {
    const { revisiones, aplicaciones } = borrablesDeDia(dia);
    const fotos = revisiones.filter((r) => r.fotoId).map((r) => r.fotoId);
    await eliminarVarios([
      ...revisiones.map((r) => ({ almacen: "revisiones", clave: r.id })),
      ...aplicaciones.map((a) => ({ almacen: "aplicaciones", clave: a.id })),
      ...fotos.map((id) => ({ almacen: "fotos", clave: id }))
    ]);
    fotos.forEach(olvidarUrlFoto);
  }

  // Insumos en orden alfabético, para elegir uno en un tratamiento
  async function listarInsumos() {
    return (await listar("insumos")).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  }

  Raiz.arboles.repositorio = {
    urlFoto, listarResumenes, listarFilas, contarAlertas, leerDetalle, listarInsumos,
    existeCodigo, guardarArbol, guardarBaja,
    guardarDia, eliminarDia
  };
})(window.Raiz = window.Raiz || {});

/* js/modulos/huerta/repositorio.js
   La huerta en la base: leerla completa y ya resumida, con las fotos de los cultivos, el detalle de un cultivo, y guardar cultivos,
   revisiones, aplicaciones, cosechas, cierres, tareas, camas y sus bajas; y los enlaces de Referencias de las guías. */
(function (Raiz) {
  "use strict";
  const { listar, obtener, guardar, guardarVarios, eliminar, eliminarVarios, cambiarVarios, urlFotoGuardada, olvidarUrlFoto, planearCambioDeFoto,
    leerAjuste, guardarAjuste } = Raiz.datos;
  const { hoyIso } = Raiz.fechas;
  const { conBodega } = Raiz.insumos.bodega;
  const { resumirHuerta, siguienteCodigo, marcarHecha, contarAlertas: contarEnHuerta } = Raiz.huerta.modelo;

  const ALMACENES = ["camas", "cultivos", "revisionesCultivo", "aplicaciones", "cosechas", "tareas"];

  // → { camas: [{ cama, activos, terminados, aplicaciones, tareas }], semillero, filas, tareasGenerales }
  async function leerSinFotos() {
    const listas = await Promise.all(ALMACENES.map((a) => listar(a)));
    return resumirHuerta(Object.fromEntries(ALMACENES.map((a, i) => [a, listas[i]])), hoyIso());
  }

  // Lo mismo, y cada cultivo lleva además urlFoto (null sin foto)
  async function leerHuerta() {
    const huerta = await leerSinFotos();
    await Promise.all(huerta.filas.map(async (fila) => {
      fila.urlFoto = fila.cultivo.fotoId ? await urlFotoGuardada(fila.cultivo.fotoId) : null;
    }));
    return huerta;
  }

  // Número de la insignia del menú: cultivos con alerta y tareas que ya tocan
  const contarAlertas = async () => contarEnHuerta(await leerSinFotos(), hoyIso());

  // Copias de los insumos en orden alfabético, con lo que queda en bodega, para elegir uno en una aplicación
  async function listarInsumos() {
    const [insumos, aplicaciones, alimentos] = await Promise.all([listar("insumos"), listar("aplicaciones"), listar("alimentos")]);
    return conBodega(insumos, aplicaciones, alimentos).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  }

  // Lo que una ficha necesita además de su resumen: { insumos: Map código → insumo, urlsFotos: Map fotoId → URL }.
  // revisiones: las del cultivo; una cama no tiene
  async function leerDetalle({ revisiones = [] }) {
    const ids = revisiones.map((r) => r.fotoId).filter(Boolean);
    const [insumos, urls] = await Promise.all([listar("insumos"), Promise.all(ids.map(urlFotoGuardada))]);
    return {
      insumos: new Map(insumos.map((i) => [i.codigo, i])),
      urlsFotos: new Map(ids.map((id, i) => [id, urls[i]]))
    };
  }

  const proponerCodigoCultivo = async () => siguienteCodigo("CUL", await listar("cultivos"));

  // Guarda el cultivo, su foto y, si es nuevo, su primera revisión: todo o nada.
  // cambioFoto: null (sin cambios) | { blob } (foto nueva) | { quitar: true }. ahora: ISO local
  async function guardarCultivo(cultivo, { cambioFoto = null, revision = null, ahora }) {
    const fotoAnterior = cultivo.fotoId;
    const cambios = [];
    let fotoId = fotoAnterior;
    if (cambioFoto && cambioFoto.blob) {
      fotoId = `cultivo:${cultivo.codigo}`;
      cambios.push({ almacen: "fotos", registro: { id: fotoId, blob: cambioFoto.blob, fecha: ahora } });
    } else if (cambioFoto && cambioFoto.quitar) {
      fotoId = null;
    }
    cambios.push({ almacen: "cultivos", registro: { ...cultivo, fotoId } });
    if (revision) cambios.push({ almacen: "revisionesCultivo", registro: revision });
    // La foto puede cambiar con el mismo id: la URL vieja se olvida antes del aviso de cambio
    if (cambioFoto && fotoId) olvidarUrlFoto(fotoId);
    await guardarVarios(cambios);
    // El cultivo ya no la usa: si este borrado falla, solo queda una foto suelta
    if (fotoAnterior && !fotoId) {
      await eliminar("fotos", fotoAnterior);
      olvidarUrlFoto(fotoAnterior);
    }
  }

  // Guarda la revisión y su foto (blob o null): todo o nada
  async function guardarRevision(revision, blobFoto) {
    if (!blobFoto) {
      await guardar("revisionesCultivo", revision);
      return;
    }
    const fotoId = `revisionCultivo:${revision.id}`;
    await guardarVarios([
      { almacen: "fotos", registro: { id: fotoId, blob: blobFoto, fecha: revision.creado } },
      { almacen: "revisionesCultivo", registro: { ...revision, fotoId } }
    ]);
  }

  // Corrige una revisión ya guardada y su foto: todo o nada. cambioFoto: null | { blob } | { quitar: true }
  async function editarRevision(original, datos, cambioFoto, ahora) {
    const foto = planearCambioDeFoto(`revisionCultivo:${original.id}`, original.fotoId, cambioFoto, ahora);
    await cambiarVarios({
      guardar: [...foto.guardar, { almacen: "revisionesCultivo", registro: { ...original, ...datos, fotoId: foto.fotoId } }],
      eliminar: foto.eliminar
    });
  }

  // Borra la revisión y su foto: todo o nada
  async function eliminarRevision({ id, fotoId }) {
    await eliminarVarios([
      { almacen: "revisionesCultivo", clave: id },
      ...(fotoId ? [{ almacen: "fotos", clave: fotoId }] : [])
    ]);
    if (fotoId) olvidarUrlFoto(fotoId);
  }

  const guardarAplicacion = (aplicacion) => guardar("aplicaciones", aplicacion);
  const eliminarAplicacion = ({ id }) => eliminar("aplicaciones", id);

  // La cosecha y lo que cambia en su cultivo (próxima fecha o cierre): todo o nada
  const guardarCosecha = (cosecha, cultivo) => guardarVarios([
    { almacen: "cosechas", registro: cosecha },
    { almacen: "cultivos", registro: cultivo }
  ]);
  const editarCosecha = (cosecha) => guardar("cosechas", cosecha);
  const eliminarCosecha = ({ id }) => eliminar("cosechas", id);

  // cierre: { fecha, motivo, nota } para terminar, null para reabrir
  const guardarCierre = (cultivo, cierre, ahora) => guardar("cultivos", { ...cultivo, cierre, actualizado: ahora });

  const proponerCodigoTarea = async () => siguienteCodigo("TAR", await listar("tareas"));
  const guardarTarea = (tarea) => guardar("tareas", tarea);
  const eliminarTarea = ({ codigo }) => eliminar("tareas", codigo);

  // Se lee de nuevo: si otra pestaña ya la terminó o la borró, no se marca otra vez
  async function hacerTarea(codigo, hoy, ahora) {
    const tarea = await obtener("tareas", codigo);
    if (tarea && tarea.fecha) await guardarTarea(marcarHecha(tarea, hoy, ahora));
  }

  const proponerCodigoCama = async () => siguienteCodigo("CAM", await listar("camas"));

  const guardarCama = (cama) => guardar("camas", cama);

  // baja: { fecha, motivo } para dar de baja, null para reactivar
  const guardarBajaCama = (cama, baja, ahora) => guardar("camas", { ...cama, baja, actualizado: ahora });

  // Referencias de las guías: un solo ajuste { subtipo: [{ id, titulo, url, creado }] }, que va en el respaldo
  const AJUSTE_ENLACES = "enlacesGuias";
  const leerEnlacesGuias = async () => (await leerAjuste(AJUSTE_ENLACES, {})) || {};
  const guardarEnlacesGuias = (valor) => guardarAjuste(AJUSTE_ENLACES, valor);

  Raiz.huerta.repositorio = {
    leerEnlacesGuias, guardarEnlacesGuias,
    leerHuerta, contarAlertas, leerDetalle, listarInsumos, proponerCodigoCultivo, guardarCultivo,
    guardarRevision, editarRevision, eliminarRevision, guardarAplicacion, eliminarAplicacion,
    guardarCosecha, editarCosecha, eliminarCosecha, guardarCierre,
    proponerCodigoTarea, guardarTarea, eliminarTarea, hacerTarea,
    proponerCodigoCama, guardarCama, guardarBajaCama
  };
})(window.Raiz = window.Raiz || {});

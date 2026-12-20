/* js/modulos/animales/repositorio.js
   Los animales en la base: leerlos completos y ya resumidos, con las fotos de los lotes, el detalle de uno,
   y guardar y eliminar sus registros. */
(function (Raiz) {
  "use strict";
  const { listar, obtener, guardar, guardarVarios, eliminar, eliminarVarios, cambiarVarios, urlFotoGuardada, olvidarUrlFoto, planearCambioDeFoto } = Raiz.datos;
  const { hoyIso } = Raiz.fechas;
  const { conBodega } = Raiz.insumos.bodega;
  const { marcarHecha } = Raiz.huerta.modelo;
  const { resumirAnimales, siguienteCodigo, contarAlertas: contarEnAnimales } = Raiz.animales.modelo;

  const ALMACENES = ["lotes", "movimientos", "revisionesLote", "posturas", "alimentos", "aplicaciones", "tareas", "insumos"];

  // → { filas, activos, terminados, tareasGenerales }, como resumirAnimales
  async function leerSinFotos() {
    const listas = await Promise.all(ALMACENES.map((a) => listar(a)));
    return resumirAnimales(Object.fromEntries(ALMACENES.map((a, i) => [a, listas[i]])), hoyIso());
  }

  // Para el contador del menú
  const contarAlertas = async () => contarEnAnimales(await leerSinFotos(), hoyIso());

  // Lo mismo, y cada lote lleva además urlFoto (null sin foto)
  async function leerAnimales() {
    const animales = await leerSinFotos();
    await Promise.all(animales.filas.map(async (fila) => {
      fila.urlFoto = fila.lote.fotoId ? await urlFotoGuardada(fila.lote.fotoId) : null;
    }));
    return animales;
  }

  // Lo que una ficha necesita además de su resumen: { insumos: Map código → insumo, urlsFotos: Map fotoId → URL }
  async function leerDetalle({ revisiones }) {
    const ids = revisiones.map((r) => r.fotoId).filter(Boolean);
    const [insumos, urls] = await Promise.all([listar("insumos"), Promise.all(ids.map(urlFotoGuardada))]);
    return {
      insumos: new Map(insumos.map((i) => [i.codigo, i])),
      urlsFotos: new Map(ids.map((id, i) => [id, urls[i]]))
    };
  }

  // Los de todos los lotes, recién leídos: otra pestaña pudo registrar una salida mientras tanto
  const leerMovimientos = () => listar("movimientos");

  // Lo que necesitan los retiros: las aplicaciones de los lotes y los movimientos, por donde viajan con los traslados
  async function leerParaRetiros() {
    const [aplicaciones, movimientos] = await Promise.all([listar("aplicaciones"), listar("movimientos")]);
    return { aplicaciones: aplicaciones.filter((a) => /^LOT-/.test(a.arbolOCultivo || "")), movimientos };
  }

  const proponerCodigoLote = async () => siguienteCodigo("LOT", await listar("lotes"));

  // Guarda el lote, su movimiento inicial, su foto y, si es nuevo, su primera revisión: todo o nada.
  // cambioFoto: null (sin cambios) | { blob } (foto nueva) | { quitar: true }. ahora: ISO local
  async function guardarLote(lote, { movimiento, revision = null, cambioFoto = null, ahora }) {
    const fotoAnterior = lote.fotoId;
    const cambios = [];
    let fotoId = fotoAnterior;
    if (cambioFoto && cambioFoto.blob) {
      fotoId = `lote:${lote.codigo}`;
      cambios.push({ almacen: "fotos", registro: { id: fotoId, blob: cambioFoto.blob, fecha: ahora } });
    } else if (cambioFoto && cambioFoto.quitar) {
      fotoId = null;
    }
    cambios.push({ almacen: "lotes", registro: { ...lote, fotoId } }, { almacen: "movimientos", registro: movimiento });
    if (revision) cambios.push({ almacen: "revisionesLote", registro: revision });
    // La foto puede cambiar con el mismo id: la URL vieja se olvida antes del aviso de cambio
    if (cambioFoto && fotoId) olvidarUrlFoto(fotoId);
    await guardarVarios(cambios);
    // El lote ya no la usa: si este borrado falla, solo queda una foto suelta
    if (fotoAnterior && !fotoId) {
      await eliminar("fotos", fotoAnterior);
      olvidarUrlFoto(fotoAnterior);
    }
  }

  // La revisión y su foto, en una transacción
  async function guardarRevision(revision, blobFoto) {
    const cambios = [];
    if (blobFoto) {
      revision.fotoId = `revisionLote:${revision.id}`;
      cambios.push({ almacen: "fotos", registro: { id: revision.fotoId, blob: blobFoto, fecha: revision.creado } });
    }
    cambios.push({ almacen: "revisionesLote", registro: revision });
    await guardarVarios(cambios);
  }

  // Corrige una revisión ya guardada y su foto: todo o nada. cambioFoto: null | { blob } | { quitar: true }
  async function editarRevision(original, datos, cambioFoto, ahora) {
    const foto = planearCambioDeFoto(`revisionLote:${original.id}`, original.fotoId, cambioFoto, ahora);
    await cambiarVarios({
      guardar: [...foto.guardar, { almacen: "revisionesLote", registro: { ...original, ...datos, fotoId: foto.fotoId } }],
      eliminar: foto.eliminar
    });
  }

  // Borra la revisión y su foto: todo o nada
  async function eliminarRevision({ id, fotoId }) {
    await eliminarVarios([
      { almacen: "revisionesLote", clave: id },
      ...(fotoId ? [{ almacen: "fotos", clave: fotoId }] : [])
    ]);
    if (fotoId) olvidarUrlFoto(fotoId);
  }

  // Con cierre ({ fecha, motivo, nota }), el lote queda terminado en la misma transacción: todo o nada
  const guardarMovimiento = (movimiento, { lote = null, cierre = null, ahora = null } = {}) => guardarVarios([
    { almacen: "movimientos", registro: movimiento },
    ...(cierre ? [{ almacen: "lotes", registro: { ...lote, cierre, actualizado: ahora } }] : [])
  ]);
  const eliminarMovimiento = ({ id }) => eliminar("movimientos", id);

  // cierre: { fecha, motivo, nota } para terminar, null para reabrir
  const guardarCierre = (lote, cierre, ahora) => guardar("lotes", { ...lote, cierre, actualizado: ahora });

  // Copias de los insumos en orden alfabético, con lo que queda en bodega, para elegir uno al aplicar
  async function listarInsumos() {
    const [insumos, aplicaciones, alimentos] = await Promise.all([listar("insumos"), listar("aplicaciones"), listar("alimentos")]);
    return conBodega(insumos, aplicaciones, alimentos).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  }

  // Solo la aplicación: lo que queda en bodega se calcula con ella
  const guardarAplicacion = (aplicacion) => guardar("aplicaciones", aplicacion);
  // Las tareas comparten almacén con Huerta: los códigos TAN-NN son solo de Animales
  const proponerCodigoTarea = async () => siguienteCodigo("TAN", await listar("tareas"));
  const guardarTarea = (tarea) => guardar("tareas", tarea);
  const eliminarTarea = ({ codigo }) => eliminar("tareas", codigo);

  // La marca hecha hoy: si se repite, pasa a la siguiente fecha; si no, queda terminada
  async function hacerTarea(codigo, hoy, ahora) {
    const tarea = await obtener("tareas", codigo);
    if (tarea && tarea.fecha) await guardarTarea(marcarHecha(tarea, hoy, ahora));
  }

  const eliminarAplicacion = ({ id }) => eliminar("aplicaciones", id);
  // Un registro por lote y día: guardar el mismo id lo corrige
  const guardarPostura = (postura) => guardar("posturas", postura);
  // Corregir el día cambia el id: se borra el registro viejo en la misma transacción
  const moverPostura = (anterior, postura) => cambiarVarios({
    guardar: [{ almacen: "posturas", registro: postura }], eliminar: [{ almacen: "posturas", clave: anterior.id }]
  });
  const eliminarPostura = ({ id }) => eliminar("posturas", id);
  // Solo el registro: la cuenta del lote y la de la bodega se calculan con él
  const guardarAlimento = (alimento) => guardar("alimentos", alimento);
  const guardarRaciones = (lote, raciones, ahora) => guardar("lotes", { ...lote, raciones, actualizado: ahora });
  const eliminarAlimento = ({ id }) => eliminar("alimentos", id);

  Raiz.animales.repositorio = {
    leerAnimales, contarAlertas, leerDetalle, leerMovimientos, leerParaRetiros, proponerCodigoLote, guardarLote, guardarMovimiento, eliminarMovimiento, guardarCierre,
    guardarRevision, editarRevision, eliminarRevision, listarInsumos, guardarAplicacion, eliminarAplicacion, guardarPostura, moverPostura, eliminarPostura, guardarAlimento, guardarRaciones,
    proponerCodigoTarea, guardarTarea, eliminarTarea, hacerTarea, eliminarAlimento
  };
})(window.Raiz = window.Raiz || {});

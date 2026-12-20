/* js/modulos/insumos/repositorio.js
   Insumos y sus fotos en la base: listar con estado de vencimiento y lo que queda en bodega, código siguiente,
   guardar y eliminar con foto, actualizar la bodega y URL de la foto. */
(function (Raiz) {
  "use strict";
  const { listar, obtener, guardar, eliminar, cambiarVarios, leerAjuste, urlFotoGuardada, olvidarUrlFoto } = Raiz.datos;
  const { hoySinHora } = Raiz.fechas;
  const { DIAS_POR_VENCER_DEFECTO, estadoVencimiento, filaConAlerta, numeroCodigo, siguienteCodigo } = Raiz.insumos.modelo;
  const { resumirBodega, validarBodega, quitaMinimo, contarBodega, sumarCompra } = Raiz.insumos.bodega;

  const idFotoDe = (codigo) => `insumo:${codigo}`;

  // Prioridad: fotoId (blob en la base) → foto (ruta relativa) → null (ícono de frasco)
  async function urlFoto(insumo) {
    return (insumo.fotoId && await urlFotoGuardada(insumo.fotoId)) || insumo.foto || null;
  }

  const leerDiasPorVencer = () => leerAjuste("diasPorVencer", DIAS_POR_VENCER_DEFECTO);

  // → { insumos (ordenados por código), filas: [{ insumo, estado, bodega, urlFoto }], diasPorVencer }.
  // bodega: lo que calcula resumirBodega; va aparte del insumo para que nunca se guarde con él
  async function listarConEstado() {
    const [insumos, diasPorVencer, aplicaciones, alimentos] = await Promise.all([
      listar("insumos"), leerDiasPorVencer(), listar("aplicaciones"), listar("alimentos")
    ]);
    insumos.sort((a, b) => a.codigo.localeCompare(b.codigo, "es", { numeric: true }));
    const hoy = hoySinHora();
    const filas = await Promise.all(insumos.map(async (insumo) => ({
      insumo,
      estado: estadoVencimiento(insumo, diasPorVencer, hoy),
      bodega: resumirBodega(insumo, aplicaciones, alimentos),
      urlFoto: await urlFoto(insumo)
    })));
    return { insumos, filas, diasPorVencer };
  }

  // Número de insumos vencidos, por vencer o por debajo de su mínimo (insignia del menú)
  async function contarAlertas() {
    const [insumos, dias, aplicaciones, alimentos] = await Promise.all([
      listar("insumos"), leerDiasPorVencer(), listar("aplicaciones"), listar("alimentos")
    ]);
    const hoy = hoySinHora();
    return insumos.filter((i) => filaConAlerta({
      estado: estadoVencimiento(i, dias, hoy), bodega: resumirBodega(i, aplicaciones, alimentos)
    })).length;
  }

  async function existeCodigo(codigo) {
    return Boolean(await obtener("insumos", codigo));
  }

  const leerInsumo = (codigo) => obtener("insumos", codigo);

  // opcion: "hay" | "llegaron". datos: { cantidad, unidad } del formulario. Parte del insumo como está ahora en la base, por
  // si otra pestaña lo cambió. → { errores } | { quitaMinimo: true } (no guardó: falta aceptar que se pierde) | {} (guardado)
  async function actualizarBodega(codigo, opcion, datos, ahora, { aceptaQuitarMinimo = false } = {}) {
    const [insumo, aplicaciones, alimentos] = await Promise.all([leerInsumo(codigo), listar("aplicaciones"), listar("alimentos")]);
    if (!insumo) throw new Error(`El insumo ${codigo} ya no existe`);
    const errores = validarBodega(insumo, opcion, datos);
    if (Object.keys(errores).length) return { errores };
    const cantidad = datos.cantidad === null ? null : Number(datos.cantidad);
    if (cantidad !== null && quitaMinimo(insumo, datos.unidad) && !aceptaQuitarMinimo) return { quitaMinimo: true };
    const cambios = opcion === "hay"
      ? contarBodega(insumo, { ...datos, cantidad }, ahora)
      : sumarCompra(insumo, { ...datos, cantidad }, resumirBodega(insumo, aplicaciones, alimentos).saldo, ahora);
    await guardar("insumos", { ...insumo, ...cambios, actualizado: ahora });
    return {};
  }

  // Códigos que existen y pueden ser enlace en "Dónde se usa": árboles, camas, cultivos e insumos
  async function leerCodigosEnlazables() {
    const listas = await Promise.all(["arboles", "camas", "cultivos", "insumos"].map((a) => listar(a)));
    return new Set(listas.flat().map((r) => r.codigo));
  }

  // El mayor número usado en cada categoría: { FER: 8, FIT: 11, DES: 5 }
  const leerUltimosCodigos = () => leerAjuste("ultimosCodigosInsumo", {});

  // Código que recibiría un insumo nuevo de la categoría, leído de la base en este momento
  async function codigoSiguiente(categoria) {
    const [insumos, ultimos] = await Promise.all([listar("insumos"), leerUltimosCodigos()]);
    return siguienteCodigo(categoria, insumos, ultimos);
  }

  // cambioFoto: null (sin cambios) | { blob } (foto nueva) | { quitar: true }. ahora: ISO local. nuevo: además anota su
  // número en ultimosCodigosInsumo. Insumo, foto y ajuste van en una sola transacción
  async function guardarConFoto(insumo, cambioFoto, ahora, { nuevo = false } = {}) {
    const registros = [];
    const eliminarFotos = [];
    const idFoto = idFotoDe(insumo.codigo);
    if (cambioFoto && cambioFoto.blob) {
      registros.push({ almacen: "fotos", registro: { id: idFoto, blob: cambioFoto.blob, fecha: ahora } });
      insumo.fotoId = idFoto;
    } else if (cambioFoto && cambioFoto.quitar) {
      if (insumo.fotoId) eliminarFotos.push(insumo.fotoId);
      insumo.fotoId = null;
      insumo.foto = null;
    }
    registros.push({ almacen: "insumos", registro: insumo });
    if (nuevo) {
      const ultimos = { ...(await leerUltimosCodigos()) };
      ultimos[insumo.categoria] = Math.max(Number(ultimos[insumo.categoria]) || 0, numeroCodigo(insumo.categoria, insumo.codigo) || 0);
      registros.push({ almacen: "ajustes", registro: { clave: "ultimosCodigosInsumo", valor: ultimos } });
    }
    await cambiarVarios({ guardar: registros, eliminar: eliminarFotos.map((clave) => ({ almacen: "fotos", clave })) });
    [idFoto, ...eliminarFotos].forEach(olvidarUrlFoto);
    return insumo;
  }

  async function eliminarConFoto(insumo) {
    const idFoto = insumo.fotoId || idFotoDe(insumo.codigo);
    await eliminar("fotos", idFoto);
    olvidarUrlFoto(idFoto);
    await eliminar("insumos", insumo.codigo);
  }

  Raiz.insumos.repositorio = {
    urlFoto, leerDiasPorVencer, listarConEstado, contarAlertas, existeCodigo, leerCodigosEnlazables, leerUltimosCodigos, codigoSiguiente,
    leerInsumo, actualizarBodega, guardarConFoto, eliminarConFoto
  };
})(window.Raiz = window.Raiz || {});

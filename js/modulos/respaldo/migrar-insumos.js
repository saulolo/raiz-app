/* js/modulos/respaldo/migrar-insumos.js
   Migración de los insumos INS-NN a los códigos por categoría al arrancar (SPEC 06): respaldo previo, una sola
   transacción y avisos. Las reglas están en js/modulos/insumos/migracion.js (puro). */
(function (Raiz) {
  "use strict";
  const { listar, leerAjuste, cambiarVarios, olvidarUrlFoto } = Raiz.datos;
  const { ahoraIso } = Raiz.fechas;
  const { descargar, mostrarAviso } = Raiz.ui;
  const { quedanCodigosViejos, planearMigracion } = Raiz.insumos.migracion;
  const { leerParaRespaldo } = Raiz.respaldo.json;

  // El respaldo previo trae los insumos con la forma vieja: se marca como versión 4 para importarlo con la migración
  const VERSION_ANTES_DE_MIGRAR = 4;

  // → nombre del archivo descargado
  async function descargarRespaldoPrevio(ahora) {
    const nombre = `raiz-respaldo-antes-de-migrar-${ahora.slice(0, 10)}-${ahora.slice(11, 16).replace(":", "")}.json`;
    const respaldo = { ...(await leerParaRespaldo(ahora, { registrar: false })), version: VERSION_ANTES_DE_MIGRAR };
    descargar(new Blob([JSON.stringify(respaldo, null, 2)], { type: "application/json" }), nombre);
    return nombre;
  }

  // Corre mientras quede algún código INS- en insumos, aplicaciones o alimentos (aunque ya exista migracionInsumos:
  // otra pestaña vieja pudo escribir con los códigos viejos). → número de insumos migrados
  async function migrarInsumosSiHaceFalta() {
    const [insumos, aplicaciones, alimentos] = await Promise.all(["insumos", "aplicaciones", "alimentos"].map((a) => listar(a)));
    if (!quedanCodigosViejos({ insumos, aplicaciones, alimentos })) return 0;

    const ahora = ahoraIso();
    const fotos = await listar("fotos");
    const ultimosCodigos = await leerAjuste("ultimosCodigosInsumo", {});
    const plan = planearMigracion({ insumos, aplicaciones, alimentos, fotos, ultimosCodigos }, ahora);

    if (plan.desconocidos.length) {
      const lista = plan.desconocidos.map((d) => `${d.codigo}${d.nombre ? ` (${d.nombre})` : ""}: ${d.motivo}`).join(" · ");
      mostrarAviso(`No se migraron los insumos a los códigos nuevos y no se cambió nada. Hay que completar la tabla de la migración con: ${lista}.`);
      return 0;
    }

    try {
      await descargarRespaldoPrevio(ahora);
    } catch (error) {
      console.error("Raíz: no se pudo descargar el respaldo antes de migrar.", error);
      mostrarAviso("No se pudo descargar el respaldo antes de migrar los insumos, así que no se migraron. Exporta un respaldo desde Respaldo y recarga la página.");
      return 0;
    }

    try {
      await cambiarVarios(plan);
    } catch (error) {
      console.error("Raíz: falló la migración de los insumos.", error);
      mostrarAviso("No se pudo migrar los insumos a los códigos nuevos y no se cambió nada. Quedó un respaldo en Descargas. Recarga la página para intentarlo de nuevo.");
      return 0;
    }

    plan.eliminar.filter((e) => e.almacen === "fotos").forEach((e) => olvidarUrlFoto(e.clave));
    mostrarAviso(`Se migraron ${plan.migrados} insumos a los códigos nuevos. Quedó un respaldo en Descargas. Si tienes Raíz abierta en otras pestañas, ciérralas y vuelve a abrirla.`);
    return plan.migrados;
  }

  Raiz.respaldo = Raiz.respaldo || {};
  Raiz.respaldo.migrarInsumosSiHaceFalta = migrarInsumosSiHaceFalta;
})(window.Raiz = window.Raiz || {});

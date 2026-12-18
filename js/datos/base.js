/* js/datos/base.js
   Base IndexedDB "raiz" v4 (los almacenes están en ALMACENES) con API genérica. Si IndexedDB no abre, usa memoria. */
(function (Raiz) {
  "use strict";

  const BASE_NOMBRE = "raiz";
  const BASE_VERSION = 4;
  // almacén: keyPath
  const ALMACENES = {
    insumos: "codigo", fotos: "id", ajustes: "clave",                                                  // v1 (SPEC 01)
    arboles: "codigo", revisiones: "id", aplicaciones: "id",                                           // v2 (SPEC 03)
    camas: "codigo", cultivos: "codigo", revisionesCultivo: "id", cosechas: "id", tareas: "codigo",    // v3 (SPEC 04)
    lotes: "codigo", movimientos: "id", revisionesLote: "id", posturas: "id", alimentos: "id"          // v4 (SPEC 05)
  };

  let baseDatos = null;      // IDBDatabase cuando IndexedDB funciona
  let memoria = null;        // { almacen: Map } si IndexedDB falló

  function abrirIndexedDB() {
    return new Promise((resolver, rechazar) => {
      if (!("indexedDB" in window)) {
        rechazar(new Error("IndexedDB no está disponible"));
        return;
      }
      let solicitud;
      try {
        solicitud = indexedDB.open(BASE_NOMBRE, BASE_VERSION);
      } catch (error) {
        rechazar(error);
        return;
      }
      solicitud.onupgradeneeded = () => {
        // Solo crea los almacenes que faltan: al subir de versión, los que ya existen quedan intactos
        const db = solicitud.result;
        for (const [almacen, clave] of Object.entries(ALMACENES)) {
          if (!db.objectStoreNames.contains(almacen)) db.createObjectStore(almacen, { keyPath: clave });
        }
      };
      let bloqueada = false;
      solicitud.onsuccess = () => {
        // Si ya se avisó del bloqueo, la app corre en memoria: se suelta la base para no bloquear a otras pestañas
        if (bloqueada) solicitud.result.close();
        else resolver(solicitud.result);
      };
      solicitud.onerror = () => rechazar(solicitud.error);
      // Otra pestaña tiene abierta la versión anterior de la base
      solicitud.onblocked = () => {
        bloqueada = true;
        rechazar(Object.assign(new Error("La base de datos está bloqueada por otra pestaña"), { bloqueada }));
      };
    });
  }

  // Abre la base. → { enMemoria, bloqueada }. enMemoria: hubo que usar la memoria; bloqueada: por culpa de
  // otra pestaña con la versión anterior (quien llama muestra el aviso)
  async function abrir() {
    try {
      baseDatos = await abrirIndexedDB();
    } catch (error) {
      console.warn("Raíz: no se pudo abrir IndexedDB, se usa memoria.", error);
      memoria = Object.fromEntries(Object.keys(ALMACENES).map((a) => [a, new Map()]));
      return { enMemoria: true, bloqueada: Boolean(error.bloqueada) };
    }
    // Pedir almacenamiento persistente para que el navegador no borre los datos
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {});
    }
    return { enMemoria: false, bloqueada: false };
  }

  function solicitudAPromesa(solicitud) {
    return new Promise((resolver, rechazar) => {
      solicitud.onsuccess = () => resolver(solicitud.result);
      solicitud.onerror = () => rechazar(solicitud.error);
    });
  }

  function almacen(nombre, modo = "readonly") {
    return baseDatos.transaction(nombre, modo).objectStore(nombre);
  }

  const copiar = (valor) => (valor === undefined ? undefined : structuredClone(valor));

  // Avisos para quien muestre algo derivado de la base (insignias, URLs de fotos…).
  // alCambiar(fn): fn(almacenes) después de cada guardar, eliminar, guardarVarios, eliminarVarios, cambiarVarios o reemplazarTodo
  // alReemplazarTodo(fn): fn() solo después de reemplazarTodo (importar respaldo)
  const oyentesCambio = [];
  const oyentesReemplazo = [];
  const alCambiar = (fn) => oyentesCambio.push(fn);
  const alReemplazarTodo = (fn) => oyentesReemplazo.push(fn);
  const avisarCambio = (almacenes) => oyentesCambio.forEach((fn) => fn(almacenes));

  async function listar(nombre) {
    if (memoria) return Array.from(memoria[nombre].values(), copiar);
    return solicitudAPromesa(almacen(nombre).getAll());
  }

  async function obtener(nombre, clave) {
    if (memoria) return copiar(memoria[nombre].get(clave));
    return solicitudAPromesa(almacen(nombre).get(clave));
  }

  async function guardar(nombre, registro) {
    if (memoria) memoria[nombre].set(registro[ALMACENES[nombre]], copiar(registro));
    else await solicitudAPromesa(almacen(nombre, "readwrite").put(registro));
    avisarCambio([nombre]);
    return registro;
  }

  async function eliminar(nombre, clave) {
    if (memoria) memoria[nombre].delete(clave);
    else await solicitudAPromesa(almacen(nombre, "readwrite").delete(clave));
    avisarCambio([nombre]);
  }

  // Corre fn(tx) en una sola transacción de escritura: se guarda todo o no se guarda nada
  function enTransaccion(nombres, fn) {
    return new Promise((resolver, rechazar) => {
      const tx = baseDatos.transaction(nombres, "readwrite");
      tx.oncomplete = () => resolver();
      tx.onerror = () => rechazar(tx.error);
      tx.onabort = () => rechazar(tx.error || new Error("Operación cancelada"));
      try {
        fn(tx);
      } catch (error) {
        tx.abort(); // sin esto se guardaría lo escrito antes del error
        rechazar(error);
      }
    });
  }

  const almacenesDe = (cambios) => [...new Set(cambios.map((c) => c.almacen))];

  // cambios: [{ almacen, registro }]. Una transacción y un solo aviso de cambio
  async function guardarVarios(cambios) {
    if (!cambios.length) return;
    if (memoria) {
      const copias = cambios.map((c) => ({ ...c, registro: copiar(c.registro) })); // si algo no se puede copiar, falla antes de escribir
      copias.forEach(({ almacen: nombre, registro }) => memoria[nombre].set(registro[ALMACENES[nombre]], registro));
    } else {
      await enTransaccion(almacenesDe(cambios), (tx) => cambios.forEach((c) => tx.objectStore(c.almacen).put(c.registro)));
    }
    avisarCambio(almacenesDe(cambios));
  }

  // cambios: [{ almacen, clave }]. Una transacción y un solo aviso de cambio
  async function eliminarVarios(cambios) {
    if (!cambios.length) return;
    if (memoria) cambios.forEach((c) => memoria[c.almacen].delete(c.clave));
    else await enTransaccion(almacenesDe(cambios), (tx) => cambios.forEach((c) => tx.objectStore(c.almacen).delete(c.clave)));
    avisarCambio(almacenesDe(cambios));
  }

  // { guardar: [{ almacen, registro }], eliminar: [{ almacen, clave }] } en una sola transacción: todo o nada.
  // Primero borra y después guarda. Sirve para cambiar la llave de un registro (escribir el nuevo y borrar el viejo)
  async function cambiarVarios({ guardar: aGuardar = [], eliminar: aEliminar = [] }) {
    const almacenes = almacenesDe([...aEliminar, ...aGuardar]);
    if (!almacenes.length) return;
    if (memoria) {
      const copias = aGuardar.map((c) => ({ ...c, registro: copiar(c.registro) })); // si algo no se puede copiar, falla antes de escribir
      aEliminar.forEach((c) => memoria[c.almacen].delete(c.clave));
      copias.forEach(({ almacen: nombre, registro }) => memoria[nombre].set(registro[ALMACENES[nombre]], registro));
    } else {
      await enTransaccion(almacenes, (tx) => {
        aEliminar.forEach((c) => tx.objectStore(c.almacen).delete(c.clave));
        aGuardar.forEach((c) => tx.objectStore(c.almacen).put(c.registro));
      });
    }
    avisarCambio(almacenes);
  }

  async function leerAjuste(clave, porDefecto = null) {
    const ajuste = await obtener("ajustes", clave);
    return ajuste ? ajuste.valor : porDefecto;
  }

  function guardarAjuste(clave, valor) {
    return guardar("ajustes", { clave, valor });
  }

  // Reemplaza TODO el contenido de los almacenes en una sola transacción (importar respaldo)
  async function reemplazarTodo(contenidoPorAlmacen) {
    await reemplazarAlmacenes(contenidoPorAlmacen);
    oyentesReemplazo.forEach((fn) => fn());
    avisarCambio(Object.keys(contenidoPorAlmacen));
  }

  async function reemplazarAlmacenes(contenidoPorAlmacen) {
    if (memoria) {
      for (const [nombre, registros] of Object.entries(contenidoPorAlmacen)) {
        memoria[nombre] = new Map(registros.map((r) => [r[ALMACENES[nombre]], copiar(r)]));
      }
      return;
    }
    const nombres = Object.keys(contenidoPorAlmacen);
    await enTransaccion(nombres, (tx) => {
      for (const nombre of nombres) {
        const almacenTx = tx.objectStore(nombre);
        almacenTx.clear();
        for (const registro of contenidoPorAlmacen[nombre]) almacenTx.put(registro);
      }
    });
  }

  Raiz.datos = Raiz.datos || {};
  Object.assign(Raiz.datos, {
    abrir, listar, obtener, guardar, eliminar, guardarVarios, eliminarVarios, cambiarVarios,
    leerAjuste, guardarAjuste, reemplazarTodo, alCambiar, alReemplazarTodo
  });
})(window.Raiz = window.Raiz || {});

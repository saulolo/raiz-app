/* js/datos/base.js
   Base IndexedDB "raiz" v1 (insumos, fotos, ajustes) con API genérica. Si IndexedDB no abre, usa memoria. */
(function (Raiz) {
  "use strict";

  const BASE_NOMBRE = "raiz";
  const BASE_VERSION = 1;
  const ALMACENES = { insumos: "codigo", fotos: "id", ajustes: "clave" };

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
        const db = solicitud.result;
        for (const [almacen, clave] of Object.entries(ALMACENES)) {
          if (!db.objectStoreNames.contains(almacen)) db.createObjectStore(almacen, { keyPath: clave });
        }
      };
      solicitud.onsuccess = () => resolver(solicitud.result);
      solicitud.onerror = () => rechazar(solicitud.error);
      solicitud.onblocked = () => rechazar(new Error("La base de datos está bloqueada por otra pestaña"));
    });
  }

  // Abre la base. → { enMemoria: true } si hubo que usar la memoria (quien llama muestra el aviso)
  async function abrir() {
    try {
      baseDatos = await abrirIndexedDB();
    } catch (error) {
      console.warn("Raíz: no se pudo abrir IndexedDB, se usa memoria.", error);
      memoria = Object.fromEntries(Object.keys(ALMACENES).map((a) => [a, new Map()]));
      return { enMemoria: true };
    }
    // Pedir almacenamiento persistente para que el navegador no borre los datos
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {});
    }
    return { enMemoria: false };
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
  // alCambiar(fn): fn(almacenes) después de cada guardar, eliminar o reemplazarTodo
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
    await new Promise((resolver, rechazar) => {
      const tx = baseDatos.transaction(nombres, "readwrite");
      for (const nombre of nombres) {
        const almacenTx = tx.objectStore(nombre);
        almacenTx.clear();
        for (const registro of contenidoPorAlmacen[nombre]) almacenTx.put(registro);
      }
      tx.oncomplete = () => resolver();
      tx.onerror = () => rechazar(tx.error);
      tx.onabort = () => rechazar(tx.error || new Error("Importación cancelada"));
    });
  }

  Raiz.datos = Raiz.datos || {};
  Object.assign(Raiz.datos, { abrir, listar, obtener, guardar, eliminar, leerAjuste, guardarAjuste, reemplazarTodo, alCambiar, alReemplazarTodo });
})(window.Raiz = window.Raiz || {});

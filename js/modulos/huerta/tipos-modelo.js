/* js/modulos/huerta/tipos-modelo.js
   PURO: pestañas de la página de un subtipo, búsquedas en el catálogo de tipos de huerto y lectura de las rutas #/huerta/tipos/…
   Sin DOM y sin base de datos: el catálogo (TIPOS_HUERTO) llega por parámetro. */
(function (Raiz) {
  "use strict";

  // En el orden en que se ven. La clave va en la ruta; la primera es la que abre sin escribirla
  const PESTANAS_HUERTO = [
    { clave: "guia", nombre: "Guía", icono: "libreta", frase: "Aquí irá el paso a paso, con gráficos, para hacer el bancal." },
    { clave: "calculadora", nombre: "Calculadora", icono: "ajustes", frase: "Aquí irá el cálculo de los materiales y la tierra según las medidas." },
    { clave: "bancales", nombre: "Mis bancales", icono: "brote", frase: "Aquí irá el registro de los bancales de la finca." }
  ];

  const buscarPorClave = (lista, clave) => lista.find((x) => x.clave === clave) || null;

  const buscarTipo = (tipos, clave) => buscarPorClave(tipos, clave);

  const buscarSubtipo = (tipo, clave) => buscarPorClave(tipo.subtipos, clave);

  // Un tipo se puede abrir si al menos uno de sus subtipos tiene página. Se calcula, no se guarda
  const tipoDisponible = (tipo) => tipo.subtipos.some((s) => s.disponible);

  // partes: lo que sigue a #/huerta/tipos, por ejemplo ["elevado", "mesa-cultivo", "guia", "riego"]
  // secciones: { claveSubtipo: [claves de las secciones de su guía] }, solo de los subtipos que tienen guía
  // → { tipo, subtipo, pestana, seccion }, con null en lo que la ruta no trae; o null si algo no existe o todavía no tiene página.
  // Una sección solo vale en la Guía de un subtipo con guía
  function leerRutaTipos(tipos, partes, secciones = {}) {
    const [claveTipo, claveSubtipo, clavePestana, claveSeccion, sobra] = partes;
    if (sobra) return null;
    const ruta = { tipo: null, subtipo: null, pestana: null, seccion: null };
    if (!claveTipo) return ruta;
    const tipo = buscarTipo(tipos, claveTipo);
    if (!tipo || !tipoDisponible(tipo)) return null;
    if (!claveSubtipo) return { ...ruta, tipo };
    const subtipo = buscarSubtipo(tipo, claveSubtipo);
    if (!subtipo || !subtipo.disponible) return null;
    const pestana = clavePestana ? buscarPorClave(PESTANAS_HUERTO, clavePestana) : PESTANAS_HUERTO[0];
    if (!pestana) return null;
    if (!claveSeccion) return { ...ruta, tipo, subtipo, pestana };
    const claves = secciones[subtipo.clave] || [];
    if (pestana.clave !== "guia" || !claves.includes(claveSeccion)) return null;
    return { tipo, subtipo, pestana, seccion: claveSeccion };
  }

  Raiz.huerta = Raiz.huerta || {};
  Raiz.huerta.tiposModelo = { PESTANAS_HUERTO, buscarTipo, buscarSubtipo, tipoDisponible, leerRutaTipos };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

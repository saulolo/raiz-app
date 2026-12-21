/* js/modulos/huerta/guia-modelo.js
   PURO: lectura de las guías de los subtipos de huerto (datos/guias/*.js): marcas del texto y secciones; y los enlaces
   que guarda el usuario en Referencias. Sin DOM y sin base de datos: la guía y los enlaces llegan por parámetro. */
(function (Raiz) {
  "use strict";

  // **negrilla** y *cursiva*. El asterisco no sale en el texto de los manuales
  const MARCAS = /\*\*(.+?)\*\*|\*(.+?)\*/g;

  // "Es un **cajón** *firme*." → [{ tipo: "texto", texto: "Es un " }, { tipo: "negrilla", texto: "cajón" },
  //   { tipo: "texto", texto: " " }, { tipo: "cursiva", texto: "firme" }, { tipo: "texto", texto: "." }]. Sin texto → []
  function partirTexto(texto) {
    if (texto === null || texto === undefined || texto === "") return [];
    const cadena = String(texto);
    const partes = [];
    let desde = 0;
    for (const m of cadena.matchAll(MARCAS)) {
      if (m.index > desde) partes.push({ tipo: "texto", texto: cadena.slice(desde, m.index) });
      if (m[1] !== undefined) partes.push({ tipo: "negrilla", texto: m[1] });
      else partes.push({ tipo: "cursiva", texto: m[2] });
      desde = m.index + m[0].length;
    }
    if (desde < cadena.length) partes.push({ tipo: "texto", texto: cadena.slice(desde) });
    return partes;
  }

  // Las claves de las secciones, en orden: son las que van en la ruta …/guia/<clave>
  const clavesSecciones = (guia) => guia.secciones.map((s) => s.clave);

  // El texto sin marcas, para leerlo de corrido (títulos del índice)
  function textoPlano(texto) {
    return partirTexto(texto)
      .map((p) => p.texto)
      .join("")
      .replace(/\s+/g, " ")
      .trim();
  }

  /* ---------- Referencias: enlaces que guarda el usuario en cada guía (ajuste enlacesGuias) ---------- */
  const LARGO_NOMBRE_ENLACE = 120;
  const SITIOS_DE_VIDEO = ["youtube.com", "youtu.be", "vimeo.com"];

  // Lo escrito → URL completa: sin http(s):// se le pone https://. Vacío → null
  function normalizarUrl(texto) {
    const limpio = String(texto ?? "").trim();
    if (!limpio) return null;
    return /^[a-z][a-z0-9+.-]*:/i.test(limpio) ? limpio : `https://${limpio}`;
  }

  // Solo http y https, con un dominio que tenga punto: nada de javascript:, file: ni data:
  function urlSegura(url) {
    try {
      const u = new URL(url);
      return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".");
    } catch {
      return false;
    }
  }

  // "https://www.youtube.com/watch?v=x" → "youtube.com". Una URL que no sirve → null
  function dominioDe(url) {
    if (!urlSegura(url)) return null;
    return new URL(url).hostname.replace(/^(www|m)\./, "");
  }

  const esVideo = (url) => SITIOS_DE_VIDEO.some((sitio) => {
    const dominio = dominioDe(url);
    return dominio === sitio || (dominio || "").endsWith(`.${sitio}`);
  });

  // Los enlaces de una guía en el valor del ajuste { subtipo: [enlaces] }. Lo dañado (de un respaldo) se salta
  function enlacesDe(valor, subtipo) {
    const lista = valor && Array.isArray(valor[subtipo]) ? valor[subtipo] : [];
    return lista.filter((e) => e && typeof e.titulo === "string" && typeof e.url === "string");
  }

  // { titulo, url } ya normalizados → { campo: "mensaje" }. idPropio: el enlace que se corrige, para no chocar consigo
  function validarEnlace({ titulo, url }, lista, idPropio = null) {
    const errores = {};
    if (!titulo) errores.titulo = "Escribe el nombre.";
    else if (titulo.length > LARGO_NOMBRE_ENLACE) errores.titulo = `Máximo ${LARGO_NOMBRE_ENLACE} caracteres.`;
    if (!url) errores.url = "Pega el enlace.";
    else if (!urlSegura(url)) errores.url = "Ese enlace no sirve. Cópialo completo desde el navegador.";
    else if (lista.some((e) => e.url === url && e.id !== idPropio)) errores.url = "Ese enlace ya está en la lista.";
    return errores;
  }

  const siguienteIdEnlace = (lista) => lista.reduce((mayor, e) => Math.max(mayor, Number(e.id) || 0), 0) + 1;

  // Devuelven el valor nuevo del ajuste completo; las otras guías quedan igual
  function agregarEnlace(valor, subtipo, { titulo, url }, ahora) {
    const lista = enlacesDe(valor, subtipo);
    return { ...valor, [subtipo]: [...lista, { id: siguienteIdEnlace(lista), titulo, url, creado: ahora }] };
  }

  function cambiarEnlace(valor, subtipo, id, { titulo, url }) {
    return { ...valor, [subtipo]: enlacesDe(valor, subtipo).map((e) => (e.id === id ? { ...e, titulo, url } : e)) };
  }

  function quitarEnlace(valor, subtipo, id) {
    return { ...valor, [subtipo]: enlacesDe(valor, subtipo).filter((e) => e.id !== id) };
  }

  Raiz.huerta = Raiz.huerta || {};
  Raiz.huerta.guiaModelo = {
    partirTexto, clavesSecciones, textoPlano,
    LARGO_NOMBRE_ENLACE, normalizarUrl, urlSegura, dominioDe, esVideo, enlacesDe, validarEnlace,
    siguienteIdEnlace, agregarEnlace, cambiarEnlace, quitarEnlace
  };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

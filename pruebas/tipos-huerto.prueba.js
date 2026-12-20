/* pruebas/tipos-huerto.prueba.js
   Catálogo de tipos de huerto y sus funciones puras (casos de SPEC 09). */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const { PESTANAS_HUERTO, buscarTipo, buscarSubtipo, tipoDisponible, leerRutaTipos } = Raiz.huerta.tiposModelo;

  const subtipos = TIPOS_HUERTO.flatMap((t) => t.subtipos);
  const claves = (lista) => lista.map((x) => x.clave);
  const leer = (...partes) => leerRutaTipos(TIPOS_HUERTO, partes);

  describir("Tipos de huerto: catálogo", () => {
    probar("tiene 5 tipos, con Huerto elevado de primero", () => {
      esperarQue(claves(TIPOS_HUERTO)).seaIgualA(["elevado", "suelo", "recipientes", "vertical", "protegido"]);
    });
    probar("tiene 12 subtipos", () => esperarQue(subtipos.length).sea(12));
    probar("ninguna clave se repite, ni entre tipos y subtipos", () => {
      const todas = [...claves(TIPOS_HUERTO), ...claves(subtipos)];
      esperarQue(new Set(todas).size).sea(todas.length);
    });
    probar("las claves van en minúsculas, sin tildes y en kebab-case", () => {
      const malas = [...claves(TIPOS_HUERTO), ...claves(subtipos)].filter((c) => !/^[a-z]+(-[a-z]+)*$/.test(c));
      esperarQue(malas).seaIgualA([]);
    });
    probar("todos tienen nombre y descripción", () => {
      esperarQue([...TIPOS_HUERTO, ...subtipos].every((x) => Boolean(x.nombre && x.descripcion))).seaVerdadero();
    });
    probar("solo el bancal de madera está disponible", () => {
      esperarQue(claves(subtipos.filter((s) => s.disponible))).seaIgualA(["bancal-madera"]);
    });
    probar("ningún tipo guarda si está disponible", () => {
      esperarQue(TIPOS_HUERTO.some((t) => "disponible" in t)).seaFalso();
    });
  });

  describir("Tipos de huerto: búsquedas", () => {
    probar("buscarTipo encuentra por clave, o da null", () => {
      esperarQue(buscarTipo(TIPOS_HUERTO, "suelo").nombre).sea("Huerto en suelo");
      esperarQue(buscarTipo(TIPOS_HUERTO, "nada")).seaNulo();
    });
    probar("buscarSubtipo busca solo dentro de ese tipo", () => {
      const elevado = buscarTipo(TIPOS_HUERTO, "elevado");
      esperarQue(buscarSubtipo(elevado, "mesa-cultivo").nombre).sea("Mesa de cultivo");
      esperarQue(buscarSubtipo(elevado, "surcos")).seaNulo();
    });
    probar("tipoDisponible solo da verdadero para elevado", () => {
      esperarQue(claves(TIPOS_HUERTO.filter(tipoDisponible))).seaIgualA(["elevado"]);
    });
  });

  describir("Tipos de huerto: rutas", () => {
    probar("sin partes es la pantalla de tipos", () => {
      esperarQue(leer()).seaIgualA({ tipo: null, subtipo: null, pestana: null });
    });
    probar("con un tipo disponible es la de sus subtipos", () => {
      const ruta = leer("elevado");
      esperarQue(ruta.tipo.clave).sea("elevado");
      esperarQue(ruta.subtipo).seaNulo();
      esperarQue(ruta.pestana).seaNulo();
    });
    probar("un subtipo sin pestaña abre en Guía", () => {
      const ruta = leer("elevado", "bancal-madera");
      esperarQue(ruta.subtipo.clave).sea("bancal-madera");
      esperarQue(ruta.pestana.clave).sea("guia");
    });
    probar("cada pestaña tiene su ruta", () => {
      esperarQue(claves(PESTANAS_HUERTO)).seaIgualA(["guia", "calculadora", "bancales"]);
      esperarQue(PESTANAS_HUERTO.every((p) => leer("elevado", "bancal-madera", p.clave).pestana === p)).seaVerdadero();
    });
    probar("un tipo, un subtipo o una pestaña que no existe da null", () => {
      esperarQue(leer("nada")).seaNulo();
      esperarQue(leer("elevado", "nada")).seaNulo();
      esperarQue(leer("elevado", "bancal-madera", "nada")).seaNulo();
      esperarQue(leer("elevado", "bancal-madera", "guia", "nada")).seaNulo();
    });
    probar("un tipo o un subtipo sin página da null", () => {
      esperarQue(leer("suelo")).seaNulo();
      esperarQue(leer("suelo", "surcos")).seaNulo();
      esperarQue(leer("elevado", "mesa-cultivo")).seaNulo();
    });
  });
})();

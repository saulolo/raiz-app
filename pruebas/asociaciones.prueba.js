/* pruebas/asociaciones.prueba.js
   Asociaciones de cultivos: datos y funciones puras de asociaciones-modelo.js (casos de SPEC 10, Parte 2). */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const M = Raiz.huerta.asociacionesModelo;
  const datos = ASOCIACIONES_CULTIVOS;
  const tipo = (a, b) => M.relacion(datos, a, b).tipo;
  const claves = (lista) => lista.map((p) => p.clave);

  describir("Asociaciones: datos", () => {
    probar("trae 60 plantas, 10 bancales, 4 sucesiones, 7 efectos y 9 fuentes", () => {
      esperarQue([datos.plantas.length, datos.bancalesEjemplo.length, datos.sucesiones.length, datos.efectosAsociacion.length, datos.fuentes.length])
        .seaIgualA([60, 10, 4, 7, 9]);
    });
    probar("revisarDatos no encuentra problemas: claves de vecinos, evitar, cuadros y sucesiones; bancales de 8 × 3", () => {
      esperarQue(M.revisarDatos(datos)).seaIgualA([]);
    });
    probar("cada bancal tiene 8 filas de 3 cuadros", () => {
      esperarQue(datos.bancalesEjemplo.filter((b) => b.cuadros.length !== 8 || b.cuadros.some((f) => f.length !== 3))).seaIgualA([]);
    });
    probar("ningún bancal de ejemplo pone juntas (también en diagonal) dos plantas que se evitan", () => {
      esperarQue(datos.bancalesEjemplo.flatMap((b) => M.conflictosBancal(datos, b))).seaIgualA([]);
    });
    probar("revisarDatos sí ve una clave que no existe, un bancal mal formado y un 0 suelto", () => {
      const copia = JSON.parse(JSON.stringify(datos));
      copia.plantas[0].vecinos.push("mandarina");
      copia.bancalesEjemplo[0].cuadros.pop();
      copia.bancalesEjemplo[1].cuadros[0][0].plantas = 0;
      const problemas = M.revisarDatos(copia);
      esperarQue(problemas.some((p) => p.includes("mandarina"))).seaVerdadero();
      esperarQue(problemas.some((p) => p.includes("no tiene 8 filas"))).seaVerdadero();
      esperarQue(problemas.some((p) => p.includes(`${copia.bancalesEjemplo[1].clave}: el cuadro 1A con 0`))).seaVerdadero();
    });
    probar("conflictosBancal encuentra dos plantas que se evitan en diagonal", () => {
      const copia = JSON.parse(JSON.stringify(datos.bancalesEjemplo[0]));
      copia.cuadros[0][0] = { planta: "tomate", plantas: 1 };
      copia.cuadros[1][1] = { planta: "papa", plantas: 1 };
      const conflictos = M.conflictosBancal(datos, copia);
      esperarQue(conflictos.some((c) => c.plantas.join() === "tomate,papa" && c.tipo === "evitar")).seaVerdadero();
    });
  });

  describir("Asociaciones: compatibilidad", () => {
    probar("tomate y albahaca se ayudan; tomate y papa, evitar; tomate y pepino, evitar por tradición", () => {
      esperarQue(tipo("tomate", "albahaca")).sea("ayudan");
      esperarQue(tipo("tomate", "papa")).sea("evitar");
      esperarQue(tipo("tomate", "pepino")).sea("evitarTradicion");
    });
    probar("papa y pimentón: si un lado no es tradición, gana evitar", () => {
      esperarQue(tipo("papa", "pimenton")).sea("evitar");
    });
    probar("tomate y tomillo no tienen relación conocida; una planta consigo misma tampoco", () => {
      esperarQue(tipo("tomate", "tomillo")).sea("sinRelacion");
      esperarQue(tipo("tomate", "tomate")).sea("sinRelacion");
    });
    probar("vale igual al revés, en todos los pares", () => {
      const distintos = [];
      for (const a of datos.plantas) for (const b of datos.plantas) {
        if (a.clave < b.clave && tipo(a.clave, b.clave) !== tipo(b.clave, a.clave)) distintos.push(`${a.clave}/${b.clave}`);
      }
      esperarQue(distintos).seaIgualA([]);
    });
    probar("un vecino anotado en un solo lado cuenta para los dos", () => {
      const a = datos.plantas.find((p) => p.vecinos.some((v) => !datos.plantas.find((q) => q.clave === v).vecinos.includes(p.clave)));
      const b = a.vecinos.find((v) => !datos.plantas.find((q) => q.clave === v).vecinos.includes(a.clave));
      esperarQue(tipo(b, a.clave)).sea("ayudan");
      esperarQue(claves(M.vecinosDe(datos, b))).contenga(a.clave);
    });
    probar("los motivos de evitar vienen de los dos lados", () => {
      esperarQue(M.relacion(datos, "papa", "tomate").motivos.map((m) => m.motivo)).contenga("Comparten la gota (tizón)");
    });
    probar("evitarDe marca la tradición y trae el motivo, ordenado por nombre", () => {
      const evitar = M.evitarDe(datos, "tomate");
      esperarQue(evitar.find((e) => e.planta.clave === "pepino").tradicion).seaVerdadero();
      esperarQue(evitar.find((e) => e.planta.clave === "papa").motivos).seaIgualA(["Comparten la gota (tizón)"]);
      const nombres = evitar.map((e) => e.planta.nombre);
      esperarQue(nombres).seaIgualA([...nombres].sort((x, y) => x.localeCompare(y, "es")));
    });
  });

  describir("Asociaciones: búsqueda y filtros", () => {
    probar("busca sin tildes ni mayúsculas", () => {
      esperarQue(claves(M.buscarPlantas(datos.plantas, { texto: "frijol" }))).seaIgualA(["frijolArbustivo", "frijolVoluble"]);
      esperarQue(claves(M.buscarPlantas(datos.plantas, { texto: "CALABACIN" }))).seaIgualA(["calabacin"]);
    });
    probar("filtra por familia, plástico y ciclo; sin filtros vienen todas", () => {
      esperarQue(M.buscarPlantas(datos.plantas).length).sea(60);
      esperarQue(M.buscarPlantas(datos.plantas, { familia: "Coles" }).length).sea(11);
      esperarQue(M.buscarPlantas(datos.plantas, { plastico: "si" }).length).sea(12);
      esperarQue(M.buscarPlantas(datos.plantas, { ciclo: "corto" }).length).sea(14);
      esperarQue(M.buscarPlantas(datos.plantas, { ciclo: M.SIN_CICLO }).length).sea(18);
    });
    probar("las opciones de los filtros salen de los datos", () => {
      const o = M.opcionesFiltros(datos.plantas);
      esperarQue(o.familias.length).sea(13);
      esperarQue(o.plasticos).seaIgualA(["si", "no", "enLluvias"]);
      esperarQue(o.ciclos).contenga(M.SIN_CICLO);
    });
    probar("textoPorCuadro", () => {
      esperarQue(M.textoPorCuadro(4)).sea("4 por cuadro");
      esperarQue(M.textoPorCuadro(0.25)).sea("1 cada 4 cuadros");
      esperarQue(M.textoPorCuadro(null)).sea("Va fuera del bancal");
    });
  });

  describir("Asociaciones: rutas", () => {
    const leer = (...partes) => M.leerRutaAsociaciones(datos, partes);
    const resumen = (r) => r && [r.pestana.clave, r.planta?.clave || null, r.bancal?.clave || null, r.a?.clave || null, r.b?.clave || null];
    probar("sin pestaña abre Cultivos, la primera", () => {
      esperarQue(resumen(leer())).seaIgualA(["cultivos", null, null, null, null]);
      esperarQue(M.PESTANAS_ASOCIACIONES[0].clave).sea("cultivos");
      esperarQue(M.PESTANAS_ASOCIACIONES.length).sea(7);
    });
    probar("cada pestaña, sola, es válida", () => {
      esperarQue(M.PESTANAS_ASOCIACIONES.every((p) => leer(p.clave)?.pestana.clave === p.clave)).seaVerdadero();
    });
    probar("una planta, un bancal y una pareja que existen", () => {
      esperarQue(resumen(leer("cultivos", "tomate"))).seaIgualA(["cultivos", "tomate", null, null, null]);
      esperarQue(resumen(leer("bancales", "calabacin"))).seaIgualA(["bancales", null, "calabacin", null, null]);
      esperarQue(resumen(leer("compatibilidad", "tomate", "papa"))).seaIgualA(["compatibilidad", null, null, "tomate", "papa"]);
      esperarQue(resumen(leer("compatibilidad", "tomate"))).seaIgualA(["compatibilidad", null, null, "tomate", null]);
    });
    probar("lo que no existe da null", () => {
      esperarQue(leer("nada")).seaNulo();
      esperarQue(leer("cultivos", "mandarina")).seaNulo();
      esperarQue(leer("bancales", "nada")).seaNulo();
      esperarQue(leer("compatibilidad", "nada")).seaNulo();
      esperarQue(leer("compatibilidad", "tomate", "papa", "sobra")).seaNulo();
      esperarQue(leer("compatibilidad", "tomate", "nada")).seaNulo();
      esperarQue(leer("manejo", "riego")).seaNulo();
      esperarQue(leer("cultivos", "tomate", "sobra")).seaNulo();
    });
  });

  describir("Asociaciones: bancales, protectoras y sucesiones", () => {
    probar("los totales de los 10 bancales", () => {
      esperarQue(datos.bancalesEjemplo.map((b) => M.totalesBancal(b).total)).seaIgualA([113, 99, 155, 105, 112, 89, 124, 203, 162, 123]);
    });
    probar("las variedades se cuentan aparte, en orden de aparición", () => {
      const lista = M.totalesBancal(datos.bancalesEjemplo[0]).lista;
      esperarQue(lista.slice(0, 2).map((x) => `${x.planta}:${x.variedad}`)).seaIgualA(["tomate:Cherry", "tomate:Chonto"]);
    });
    probar("el bancal de calabacín dibuja dos bloques de 2 × 2, en 1A y 4A", () => {
      const bancal = datos.bancalesEjemplo.find((b) => b.clave === "calabacin");
      const bloques = M.celdasBancal(bancal, datos.plantas).filter((c) => c.planta === "calabacin");
      esperarQue(bloques.map((c) => [c.fila, c.columna, c.alto, c.ancho])).seaIgualA([[1, 1, 2, 2], [4, 1, 2, 2]]);
    });
    probar("las celdas de un bancal cubren sus 24 cuadros", () => {
      for (const b of datos.bancalesEjemplo) {
        esperarQue(M.celdasBancal(b, datos.plantas).reduce((n, c) => n + c.alto * c.ancho, 0)).sea(24);
      }
    });
    probar("protectoras: 11 dentro del bancal y 8 fuera", () => {
      const { dentro, fuera } = M.protectoras(datos.plantas);
      esperarQue([dentro.length, fuera.length]).seaIgualA([11, 8]);
      esperarQue(fuera.every((p) => !p.dentroDelBancal)).seaVerdadero();
    });
    probar("una sucesión va en orden de cosecha", () => {
      const s = datos.sucesiones.find((x) => x.clave === "rabano-lechuga-tomate");
      const orden = M.ordenSucesion(datos, s);
      esperarQue(claves(orden)).seaIgualA(["rabano", "lechuga", "tomate"]);
      esperarQue(orden.map((p) => p.diasCosechaAprox)).seaIgualA([...orden.map((p) => p.diasCosechaAprox)].sort((a, b) => a - b));
    });
    probar("una planta y un bancal nuevos entran sin tocar código", () => {
      const copia = JSON.parse(JSON.stringify(datos));
      copia.plantas.push({ ...copia.plantas[0], clave: "tomateRinon", nombre: "Tomate riñón", familia: "Solanáceas nuevas", vecinos: ["albahaca"], evitar: [] });
      const nuevo = JSON.parse(JSON.stringify(copia.bancalesEjemplo[0]));
      nuevo.clave = "prueba"; nuevo.numero = 11; nuevo.cuadros[0][0] = { planta: "tomateRinon", plantas: 1 };
      copia.bancalesEjemplo.push(nuevo);
      esperarQue(M.revisarDatos(copia)).seaIgualA([]);
      esperarQue(M.relacion(copia, "albahaca", "tomateRinon").tipo).sea("ayudan");
      esperarQue(M.opcionesFiltros(copia.plantas).familias).contenga("Solanáceas nuevas");
      esperarQue(claves(M.buscarPlantas(copia.plantas, { texto: "rinon" }))).seaIgualA(["tomateRinon"]);
    });
  });
})();

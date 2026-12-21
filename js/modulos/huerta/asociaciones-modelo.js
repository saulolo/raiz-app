/* js/modulos/huerta/asociaciones-modelo.js
   PURO: reglas de las asociaciones de cultivos (datos/asociaciones-cultivos.js): compatibilidad, búsqueda, bancales y revisión.
   Sin DOM y sin base de datos: los datos llegan por parámetro. Ninguna planta, familia ni bancal está escrito aquí. */
(function (Raiz) {
  "use strict";
  const { normalizar } = Raiz.utilidades;

  const FILAS = 8;
  const COLUMNAS = 3;
  const SIN_CICLO = "sinCiclo";

  const plantaDe = (datos, clave) => datos.plantas.find((p) => p.clave === clave) || null;
  const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, "es");

  // Lo que a o b dicen del otro en "evitar": [{ de, contra, motivo, tradicion, fuente }]
  function motivosEvitar(datos, a, b) {
    const desde = (x, y) => (plantaDe(datos, x)?.evitar || [])
      .filter((e) => e.clave === y)
      .map((e) => ({ de: x, contra: y, motivo: e.motivo, tradicion: e.tradicion, fuente: e.fuente }));
    return [...desde(a, b), ...desde(b, a)];
  }

  // Vale en los dos sentidos. Gana evitar; es "de tradición" solo si todas las marcas lo son
  function relacion(datos, a, b) {
    if (a === b) return { tipo: "sinRelacion", motivos: [] };
    const motivos = motivosEvitar(datos, a, b);
    if (motivos.length) return { tipo: motivos.every((m) => m.tradicion) ? "evitarTradicion" : "evitar", motivos };
    const A = plantaDe(datos, a);
    const B = plantaDe(datos, b);
    const ayudan = (A && A.vecinos.includes(b)) || (B && B.vecinos.includes(a));
    return { tipo: ayudan ? "ayudan" : "sinRelacion", motivos: [] };
  }

  // Las plantas que se ayudan con esta, mirando los dos lados, por nombre
  function vecinosDe(datos, clave) {
    return datos.plantas
      .filter((p) => p.clave !== clave && relacion(datos, clave, p.clave).tipo === "ayudan")
      .sort(porNombre);
  }

  // Lo que hay que evitar junto a esta, mirando los dos lados: [{ planta, tradicion, motivos }], por nombre
  function evitarDe(datos, clave) {
    return datos.plantas
      .filter((p) => p.clave !== clave)
      .map((p) => ({ planta: p, ...relacion(datos, clave, p.clave) }))
      .filter((r) => r.tipo === "evitar" || r.tipo === "evitarTradicion")
      .map((r) => ({
        planta: r.planta,
        tradicion: r.tipo === "evitarTradicion",
        motivos: [...new Set(r.motivos.map((m) => m.motivo).filter(Boolean))]
      }))
      .sort((x, y) => porNombre(x.planta, y.planta));
  }

  // Sin tildes ni mayúsculas, en nombre, familia y nota. Un filtro null no filtra
  function buscarPlantas(plantas, { texto = "", familia = null, plastico = null, ciclo = null } = {}) {
    const buscado = normalizar(texto || "").trim();
    return plantas.filter((p) =>
      (!familia || p.familia === familia) &&
      (!plastico || p.plastico === plastico) &&
      (!ciclo || (ciclo === SIN_CICLO ? p.ciclo === null : p.ciclo === ciclo)) &&
      (!buscado || normalizar([p.nombre, p.familia, p.nota].filter(Boolean).join(" ")).includes(buscado)));
  }

  // Los valores que existen en los datos, en orden de aparición (los filtros salen de aquí)
  function opcionesFiltros(plantas) {
    const unicos = (f) => [...new Set(plantas.map(f))];
    return {
      familias: unicos((p) => p.familia),
      plasticos: unicos((p) => p.plastico),
      ciclos: unicos((p) => (p.ciclo === null ? SIN_CICLO : p.ciclo))
    };
  }

  // Cuántos cuadros por lado ocupa una planta: con porCuadro 0,25, un bloque de 2 × 2
  function ladoDe(planta) {
    const n = planta && planta.porCuadro;
    return n > 0 && n < 1 ? Math.round(1 / Math.sqrt(n)) : 1;
  }

  // "4 por cuadro", "1 cada 4 cuadros" o "Va fuera del bancal"
  function textoPorCuadro(porCuadro) {
    if (porCuadro === null || porCuadro === undefined) return "Va fuera del bancal";
    if (porCuadro < 1) return `1 cada ${Math.round(1 / porCuadro)} cuadros`;
    return `${String(porCuadro).replace(".", ",")} por cuadro`;
  }

  // Celdas para dibujar el bancal. Los cuadros con plantas: 0 son parte del bloque de una planta grande
  function celdasBancal(bancal, plantas) {
    const celdas = [];
    bancal.cuadros.forEach((fila, f) => fila.forEach((c, col) => {
      if (c.plantas === 0) return;
      const lado = ladoDe(plantas.find((p) => p.clave === c.planta));
      celdas.push({
        fila: f + 1, columna: col + 1,
        alto: Math.min(lado, FILAS - f), ancho: Math.min(lado, COLUMNAS - col),
        planta: c.planta, plantas: c.plantas, variedad: c.variedad || null
      });
    }));
    return celdas;
  }

  // Lo que lleva el bancal, por planta y variedad, en orden de aparición, y el total
  function totalesBancal(bancal) {
    const lista = [];
    for (const c of bancal.cuadros.flat()) {
      const variedad = c.variedad || null;
      let item = lista.find((x) => x.planta === c.planta && x.variedad === variedad);
      if (!item) lista.push(item = { planta: c.planta, variedad, plantas: 0 });
      item.plantas += c.plantas;
    }
    return { lista, total: lista.reduce((n, x) => n + x.plantas, 0) };
  }

  // Pares de cuadros vecinos (también en diagonal) con plantas que se evitan
  function conflictosBancal(datos, bancal) {
    const conflictos = [];
    const C = bancal.cuadros;
    for (let f = 0; f < C.length; f++) {
      for (let c = 0; c < C[f].length; c++) {
        for (const [df, dc] of [[0, 1], [1, -1], [1, 0], [1, 1]]) {
          const otro = C[f + df] && C[f + df][c + dc];
          if (!otro || otro.planta === C[f][c].planta) continue;
          const { tipo } = relacion(datos, C[f][c].planta, otro.planta);
          if (tipo === "evitar" || tipo === "evitarTradicion") {
            conflictos.push({ desde: [f + 1, c + 1], hasta: [f + df + 1, c + dc + 1], plantas: [C[f][c].planta, otro.planta], tipo });
          }
        }
      }
    }
    return conflictos;
  }

  // Las de rol protectora, separadas por dónde van
  function protectoras(plantas) {
    const lista = plantas.filter((p) => p.rol.includes("protectora"));
    return { dentro: lista.filter((p) => p.dentroDelBancal), fuera: lista.filter((p) => !p.dentroDelBancal) };
  }

  // Los pasos de una sucesión en orden de cosecha; los que no tienen días van al final
  function ordenSucesion(datos, sucesion) {
    const dias = (p) => (p.diasCosechaAprox === null ? Infinity : p.diasCosechaAprox);
    return sucesion.pasos.map((clave) => plantaDe(datos, clave)).filter(Boolean)
      .map((p, i) => ({ p, i }))
      .sort((x, y) => dias(x.p) - dias(y.p) || x.i - y.i)
      .map(({ p }) => p);
  }

  // Problemas de los datos: claves que no existen, bancales que no son 8 × 3, cuadros con 0 fuera de un bloque. [] si todo está bien
  function revisarDatos(datos) {
    const problemas = [];
    const existe = (clave) => Boolean(plantaDe(datos, clave));
    const grupos = new Set(datos.gruposRotacion.map((g) => g.clave));
    const claves = datos.plantas.map((p) => p.clave);
    claves.filter((c, i) => claves.indexOf(c) !== i).forEach((c) => problemas.push(`Planta repetida: ${c}`));
    for (const p of datos.plantas) {
      p.vecinos.filter((v) => !existe(v)).forEach((v) => problemas.push(`${p.clave}: el vecino ${v} no existe`));
      p.evitar.filter((e) => !existe(e.clave)).forEach((e) => problemas.push(`${p.clave}: evitar ${e.clave}, que no existe`));
      if (!grupos.has(p.grupoRotacion)) problemas.push(`${p.clave}: el grupo ${p.grupoRotacion} no existe`);
    }
    for (const b of datos.bancalesEjemplo) {
      if (b.cuadros.length !== FILAS || b.cuadros.some((f) => f.length !== COLUMNAS)) problemas.push(`${b.clave}: no tiene ${FILAS} filas de ${COLUMNAS} cuadros`);
      if (!grupos.has(b.grupoRotacion)) problemas.push(`${b.clave}: el grupo ${b.grupoRotacion} no existe`);
      b.cuadros.flat().filter((c) => !existe(c.planta)).forEach((c) => problemas.push(`${b.clave}: la planta ${c.planta} no existe`));
      const cubiertos = new Set();
      for (const c of celdasBancal(b, datos.plantas)) {
        for (let f = c.fila; f < c.fila + c.alto; f++) for (let k = c.columna; k < c.columna + c.ancho; k++) {
          if (f === c.fila && k === c.columna) continue;
          cubiertos.add(`${f}-${k}-${c.planta}`);
          const cuadro = b.cuadros[f - 1][k - 1];
          if (cuadro.planta !== c.planta || cuadro.plantas !== 0) problemas.push(`${b.clave}: ${c.planta} ocupa el cuadro ${f}${"ABC"[k - 1]}, que tiene otra cosa`);
        }
      }
      b.cuadros.forEach((fila, f) => fila.forEach((c, k) => {
        if (c.plantas === 0 && !cubiertos.has(`${f + 1}-${k + 1}-${c.planta}`)) problemas.push(`${b.clave}: el cuadro ${f + 1}${"ABC"[k]} con 0 no es parte de una planta grande`);
      }));
    }
    for (const s of datos.sucesiones) s.pasos.filter((k) => !existe(k)).forEach((k) => problemas.push(`${s.clave}: la planta ${k} no existe`));
    return problemas;
  }

  // Pestañas de #/huerta/asociaciones, en orden. La primera es la que abre la ruta sola
  const PESTANAS_ASOCIACIONES = [
    { clave: "cultivos", nombre: "Cultivos" },
    { clave: "compatibilidad", nombre: "Compatibilidad" },
    { clave: "bancales", nombre: "Bancales" },
    { clave: "protectoras", nombre: "Protectoras" },
    { clave: "sucesiones", nombre: "Sucesiones" },
    { clave: "manejo", nombre: "Manejo" },
    { clave: "evidencia", nombre: "Qué está probado" }
  ];

  // partes: lo que sigue a #/huerta/asociaciones → { pestana, planta, bancal, a, b }, o null si algo no existe
  function leerRutaAsociaciones(datos, partes) {
    const [clavePestana = "cultivos", ...resto] = partes.filter((p) => p !== "");
    const pestana = PESTANAS_ASOCIACIONES.find((p) => p.clave === clavePestana);
    if (!pestana) return null;
    const ruta = { pestana, planta: null, bancal: null, a: null, b: null };
    if (!resto.length) return ruta;
    if (pestana.clave === "cultivos" && resto.length === 1) {
      ruta.planta = plantaDe(datos, resto[0]);
      return ruta.planta ? ruta : null;
    }
    if (pestana.clave === "bancales" && resto.length === 1) {
      ruta.bancal = datos.bancalesEjemplo.find((b) => b.clave === resto[0]) || null;
      return ruta.bancal ? ruta : null;
    }
    // Compatibilidad: una planta (la otra falta por elegir) o las dos
    if (pestana.clave === "compatibilidad" && resto.length <= 2) {
      ruta.a = plantaDe(datos, resto[0]);
      ruta.b = resto.length === 2 ? plantaDe(datos, resto[1]) : null;
      return ruta.a && (resto.length === 1 || ruta.b) ? ruta : null;
    }
    return null;
  }

  Raiz.huerta = Raiz.huerta || {};
  Raiz.huerta.asociacionesModelo = {
    PESTANAS_ASOCIACIONES, leerRutaAsociaciones,
    SIN_CICLO, plantaDe, relacion, vecinosDe, evitarDe, buscarPlantas, opcionesFiltros, ladoDe, textoPorCuadro,
    celdasBancal, totalesBancal, conflictosBancal, protectoras, ordenSucesion, revisarDatos
  };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

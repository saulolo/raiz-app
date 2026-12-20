/* pruebas/calculo-dosificacion.prueba.js
   Cálculo de mezclas con las dosis de la semilla y "hoy" fijo en 2026-12-19 (casos de SPEC 08). */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const C = Raiz.dosificacion.calculo;

  const HOY = "2026-12-19";
  const insumo = (codigo) => INSUMOS_SEMILLA.find((i) => i.codigo === codigo);
  const dosisDe = (codigo, uso) => insumo(codigo).dosisEtiqueta.find((d) => d.uso === uso);
  const aMano = (minimo, por, cambios = {}) => ({ uso: null, minimo, maximo: null, unidad: "ml", por, medida: "L", nota: null, ...cambios });
  const CITRICOS = dosisDe("FIT-002", "Cítricos");
  const HORMIGUERO = dosisDe("FIT-004", "Hormiguero");
  const ALISIN = { codigoInsumo: "FIT-002", uso: "Cítricos", cantidad: 2, unidad: "ml", por: 1, medida: "L", preparar: 20 };

  describir("Dosificación: cálculo", () => {
    describir("Cuánto producto", () => {
      probar("15 ml en 20 L, para 10 L, da 7,5 ml", () => {
        const { minimo, maximo } = C.cuantoProducto(aMano(15, 20), 10);
        esperarQue([minimo, maximo, C.textoProducto(minimo, "ml")]).seaIgualA([7.5, null, "7,5 ml (cc)"]);
      });
      probar("Alisín, Cítricos, 20 L, da 40 ml", () => esperarQue(C.cuantoProducto(CITRICOS, 20).minimo).sea(40));
      probar("Trompa SB, 4 m², da de 12 a 20 g", () => {
        esperarQue(C.cuantoProducto(HORMIGUERO, 4)).seaIgualA({ minimo: 12, maximo: 20 });
        esperarQue(C.textoPreparar(4, HORMIGUERO.medida)).sea("4 m²");
      });
      probar("las de la etiqueta por bomba de 20 L: Divino 5 y 12 ml, Potenzol 3000 de 10 a 20 ml", () => {
        esperarQue([C.cuantoProducto(dosisDe("FIT-005", "Antracnosis"), 20).minimo, C.cuantoProducto(dosisDe("FIT-005", "Alternaria"), 20).minimo]).seaIgualA([5, 12]);
        esperarQue(C.cuantoProducto(dosisDe("FIT-007", "Mezclado con químicos"), 20)).seaIgualA({ minimo: 10, maximo: 20 });
      });
      probar("redondea a 3 decimales", () => esperarQue(C.cuantoProducto(aMano(1, 3), 1).minimo).sea(0.333));
      probar("vacío, 0, negativo y texto no dan resultado", () => {
        esperarQue([null, 0, -1, NaN, Infinity].map((n) => C.cuantoProducto(CITRICOS, n))).seaIgualA([null, null, null, null, null]);
        esperarQue([aMano(0, 1), aMano(null, 1), aMano(1, 0), aMano(1, null), aMano(NaN, 1), null].map((d) => C.cuantoProducto(d, 1)))
          .seaIgualA([null, null, null, null, null, null]);
      });
    });

    describir("Al revés", () => {
      probar("250 ml de Alisín para cítricos alcanzan para 125 L", () => {
        esperarQue(C.paraCuanto(CITRICOS, 250)).seaIgualA({ conMinimo: 125, conMaximo: null });
      });
      probar("con un rango, la dosis mínima alcanza para más", () => {
        esperarQue(C.paraCuanto(HORMIGUERO, 60)).seaIgualA({ conMinimo: 20, conMaximo: 12 });
      });
      probar("0 y vacío no dan resultado", () => esperarQue([0, null, NaN].map((n) => C.paraCuanto(CITRICOS, n))).seaIgualA([null, null, null]));
    });

    describir("Qué falta", () => {
      const falta = (cambios) => C.queFalta({ insumo: insumo("FIT-002"), dosis: CITRICOS, valor: 20, ...cambios });
      probar("en el orden de los pasos", () => {
        esperarQue(falta({})).seaNulo();
        esperarQue([falta({ insumo: null }), falta({ dosis: null }), falta({ valor: null }), falta({ valor: null, dosis: HORMIGUERO }), falta({ valor: null, alReves: true })])
          .seaIgualA(["Elige un producto.", "Elige el uso.", "Escribe cuántos litros vas a preparar.", "Escribe cuántos m² vas a tratar.", "Escribe cuánto producto tienes."]);
        esperarQue([0, -1, NaN].map((valor) => falta({ valor }))).seaIgualA(Array(3).fill("Debe ser un número mayor que 0."));
      });
      probar("en la dosis escrita a mano", () => {
        esperarQue([falta({ dosis: aMano(null, 1) }), falta({ dosis: aMano(1, null) }), falta({ dosis: aMano(1, null, { medida: "m2" }) })])
          .seaIgualA(["Escribe cuánto producto lleva la dosis.", "Escribe en cuántos litros de agua va la dosis.", "Escribe para cuántos m² es la dosis."]);
        esperarQue([falta({ dosis: aMano(0, 1) }) !== null, falta({ dosis: aMano(1, -1) }) !== null]).seaIgualA([true, true]);
      });
      probar("si no falta nada hay resultado, y al contrario", () => {
        const casos = [null, 0, -1, NaN, 5].flatMap((valor) => [CITRICOS, aMano(0, 1), aMano(1, NaN), null].map((dosis) => ({ dosis, valor })));
        esperarQue(casos.every(({ dosis, valor }) => (falta({ dosis, valor }) === null) === (C.cuantoProducto(dosis, valor) !== null))).seaVerdadero();
      });
    });

    describir("Rangos y mezcla", () => {
      probar("con un rango no hay mezcla sin elegir la cantidad", () => {
        const trompa = insumo("FIT-004");
        esperarQue(C.armarMezcla(trompa, HORMIGUERO, null, 4)).seaNulo();
        esperarQue(C.armarMezcla(trompa, HORMIGUERO, 4, 4)).seaIgualA({ codigoInsumo: "FIT-004", uso: "Hormiguero", cantidad: 4, unidad: "g", por: 1, medida: "m2", preparar: 4 });
      });
      probar("sin rango usa la dosis", () => esperarQue(C.armarMezcla(insumo("FIT-002"), CITRICOS, null, 20)).seaIgualA(ALISIN));
      probar("fuera del rango advierte; los extremos están dentro", () => {
        esperarQue([2.9, 3, 4, 5, 5.1, null].map((n) => C.fueraDeRango(HORMIGUERO, n))).seaIgualA([true, false, false, false, true, false]);
        esperarQue(C.fueraDeRango(CITRICOS, 9)).seaFalso();
      });
    });

    describir("Bodega", () => {
      const bodega = (queda, unidad = "ml") => ({ queda, unidad });
      const alcanza = (necesita, ...datos) => { const { estado, texto } = C.alcanzaBodega(necesita, "ml", bodega(...datos)); return [estado, texto]; };
      probar("alcanza, justo o de sobra", () => {
        esperarQue([alcanza(40, 250), alcanza(250, 250)]).seaIgualA([["alcanza", "En bodega quedan 250 ml."], ["alcanza", "En bodega quedan 250 ml."]]);
      });
      probar("dice cuánto falta, también con otra unidad", () => {
        esperarQue([alcanza(40, 25), alcanza(40, 0.025, "L")]).seaIgualA([["falta", "Faltan 15 ml. En bodega quedan 25 ml."], ["falta", "Faltan 15 ml. En bodega quedan 0,025 L."]]);
      });
      probar("sin cuenta o con una unidad incompatible lo dice", () => {
        esperarQue([alcanza(40, null)[0], alcanza(40, 2, "kg")[0], alcanza(40, 2, null)[0]]).seaIgualA(["sinCuenta", "otraUnidad", "otraUnidad"]);
      });
      probar("equivalencia en la unidad de la cuenta: 40 ml = 0,04 L", () => {
        esperarQue([C.equivalencia(40, "ml", bodega(1, "L")), C.equivalencia(40, "ml", bodega(1)), C.equivalencia(40, "ml", bodega(1, "kg")), C.equivalencia(40, "ml", bodega(null, "L"))])
          .seaIgualA(["0,04 L", null, null, null]);
      });
    });

    describir("Avisos", () => {
      const titulos = (codigo, datos = {}, cambios = {}) => C.avisosDe({ ...insumo(codigo), carenciaReentrada: null, ...cambios }, { hoy: HOY, ...datos }).map((a) => a.titulo);
      probar("cada veredicto", () => {
        const con = (veredicto) => titulos("FER-001", {}, { veredicto, vencimiento: null });
        esperarQue(["usar", "noUsar", "soloCasa", "soloPotreros", "ultimoRecurso"].map(con)).seaIgualA([
          [], ["Este insumo está marcado como «No usar»"], ["Solo para la casa: nunca en plantas ni animales"], ["Solo para potreros"], ["Químico de último recurso"]]);
      });
      probar("«No usar» muestra lo que dice Cómo aplicar", () => {
        esperarQue(C.avisosDe({ ...insumo("FER-001"), veredicto: "noUsar", comoAplicar: "Entregar" }, { hoy: HOY })[0].texto).sea("Entregar");
      });
      probar("vencido desde el día siguiente a la fecha", () => {
        const aviso = (vencimiento) => C.avisosDe({ ...insumo("FER-001"), carenciaReentrada: null, vencimiento }, { hoy: HOY });
        esperarQue([aviso(HOY).length, aviso("2026-12-18").map((a) => `${a.titulo} ${a.texto}`)]).seaIgualA([0, ["Este insumo está vencido Venció el 18/12/2026."]]);
      });
      probar("categoría toxicológica, y el registro de Lorsban, que dice PELIGRO sin número", () => {
        const sin = { vencimiento: null, veredicto: "usar" };
        esperarQue(titulos("FIT-010", {}, sin)).seaIgualA(["Categoría toxicológica III"]);
        const lorsban = C.avisosDe({ ...insumo("FIT-008"), ...sin, carenciaReentrada: null }, { hoy: HOY });
        esperarQue(lorsban.map((a) => a.texto)).seaIgualA(["ICA PL0001122025 · PELIGRO"]);
      });
      probar("carencia completa y dosis a mano", () => {
        const avisos = C.avisosDe({ ...insumo("FER-001"), vencimiento: null, carenciaReentrada: "7 días · 12 horas" }, { hoy: HOY, aMano: true });
        esperarQue(avisos.map((a) => [a.titulo, a.texto])).seaIgualA([["Carencia y reentrada", "7 días · 12 horas"], ["Esta dosis la escribiste tú: compárala con la etiqueta", null]]);
      });
    });

    describir("Parte de cada lugar", () => {
      probar("8 L de una mezcla de 20 L con 40 ml son 16 ml y 8 L de agua", () => {
        esperarQue(C.parteDe(ALISIN, 8)).seaIgualA({ cantidadGastada: 16, unidad: "ml", aguaLitros: 8 });
      });
      probar("por m² no hay agua", () => {
        esperarQue(C.parteDe({ ...ALISIN, cantidad: 4, unidad: "g", medida: "m2" }, 3)).seaIgualA({ cantidadGastada: 12, unidad: "g", aguaLitros: null });
      });
      probar("20 L entre tres árboles suman 40 ml", () => {
        esperarQue([8, 7, 5].reduce((suma, litros) => suma + C.parteDe(ALISIN, litros).cantidadGastada, 0)).sea(40);
      });
      probar("no deja pasar de lo que queda, ni 0, ni vacío", () => {
        esperarQue(C.errorDeParte(12, 12, "L")).seaNulo();
        esperarQue(C.errorDeParte(12.1, 12, "L")).sea("De esta mezcla solo quedan 12 L.");
        esperarQue([0, -1, null, NaN].every((n) => C.errorDeParte(n, 12, "L") !== null)).seaVerdadero();
      });
      probar("texto de la dosis usada, con los litros al final para un lote", () => {
        esperarQue([C.textoDosisUsada(ALISIN), C.textoDosisUsada({ ...ALISIN, uso: null }), C.textoDosisUsada(ALISIN, 8)])
          .seaIgualA(["2 ml por 1 L (Cítricos)", "2 ml por 1 L", "2 ml por 1 L (Cítricos) · 8 L de agua"]);
      });
    });

    describir("Favoritas", () => {
      const cambio = (cambios, dosis) => C.cambioDeFavorita({ ...ALISIN, ...cambios }, dosis === undefined ? insumo("FIT-002") : dosis && { ...insumo("FIT-002"), dosisEtiqueta: dosis });
      probar("nombre propuesto", () => {
        esperarQue([C.nombreFavorita(ALISIN, insumo("FIT-002")), C.nombreFavorita({ ...ALISIN, uso: null }, insumo("FIT-002"))]).seaIgualA(["Alisín · Cítricos · 20 L", "Alisín · 20 L"]);
      });
      probar("el nombre es obligatorio y no se repite", () => {
        esperarQue([C.errorDeFavorita(null, []), C.errorDeFavorita("alisin", [{ nombre: "Alisín" }]), C.errorDeFavorita("Otra", [{ nombre: "Alisín" }])].map(Boolean)).seaIgualA([true, true, false]);
      });
      probar("sin cambios en la etiqueta no avisa, aunque esté escrita en otra proporción", () => {
        esperarQue([cambio({}), cambio({ cantidad: 40, por: 20 }), cambio({ cantidad: 0.002, unidad: "L" }), cambio({ uso: null, cantidad: 99 })]).seaIgualA([null, null, null, null]);
      });
      probar("dentro de un rango no avisa; fuera, sí", () => {
        const rango = [{ ...CITRICOS, minimo: 1, maximo: 3 }];
        esperarQue([1, 2, 3, 3.5].map((cantidad) => cambio({ cantidad }, rango))).seaIgualA([null, null, null, "otraDosis"]);
      });
      const abrir = (cambios, dosis) => {
        const { uso, otro, aMano, eleccion, otra, preparar, avisoFavorita } = C.abrirFavorita({ ...ALISIN, ...cambios }, dosis ? { ...insumo("FIT-002"), dosisEtiqueta: dosis } : insumo("FIT-002"));
        return [uso, otro, aMano ? aMano.minimo : null, eleccion, otra, preparar, Boolean(avisoFavorita)];
      };
      probar("al abrirla llena el uso y los litros; en un rango, también la cantidad", () => {
        const rango = [{ ...CITRICOS, minimo: 1, maximo: 3 }];
        esperarQue([abrir({}), abrir({ cantidad: 1 }, rango), abrir({ cantidad: 3 }, rango), abrir({}, rango), abrir({ cantidad: 40, por: 20 }, rango)]).seaIgualA([
          ["Cítricos", false, null, null, null, 20, false], ["Cítricos", false, null, "minimo", null, 20, false], ["Cítricos", false, null, "maximo", null, 20, false],
          ["Cítricos", false, null, "otra", 2, 20, false], ["Cítricos", false, null, "otra", 2, 20, false]]);
      });
      probar("si la etiqueta cambió, deja la dosis guardada escrita a mano y lo advierte", () => {
        esperarQue([abrir({ uso: null }), abrir({}, [{ ...CITRICOS, minimo: 3 }]), abrir({}, [{ ...CITRICOS, uso: "Otro cultivo" }])]).seaIgualA([
          [null, true, 2, null, null, 20, false], [null, true, 2, null, null, 20, true], [null, true, 2, null, null, 20, true]]);
      });
      probar("insumo borrado, uso quitado y dosis cambiada", () => {
        esperarQue([cambio({}, null), cambio({}, []), cambio({}, [{ ...CITRICOS, minimo: 3 }]), cambio({}, [{ ...CITRICOS, medida: "m2" }]), cambio({}, [{ ...CITRICOS, unidad: "g" }])])
          .seaIgualA(["borrado", "sinUso", "otraDosis", "otraDosis", "otraDosis"]);
      });
    });
  });
})();

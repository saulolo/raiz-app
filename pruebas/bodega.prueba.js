/* pruebas/bodega.prueba.js
   Cuenta de la bodega: unidades, salidas, lo que queda, avisos, «Hay» y «Llegaron» (casos de SPEC 08). */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const B = Raiz.insumos.bodega;

  const CONTEO = "2026-12-10T10:00:00";
  const AHORA = "2026-12-19T08:00:00";
  const insumo = (cambios = {}) => ({
    codigo: "FIT-001", nombre: "Sáfertac", cantidadEnBodega: 2, unidad: "kg", conteoBodega: CONTEO, minimoBodega: null,
    actualizado: "2026-12-01T08:00:00", ...cambios
  });
  const aplicacion = (cantidadGastada, unidad = "g", cambios = {}) => ({
    id: "APL:1", arbolOCultivo: "ARB-05", codigoInsumo: "FIT-001", fecha: "2026-12-12", creado: "2026-12-12T09:00:00",
    cantidadGastada, unidad, ...cambios
  });
  const entrada = (kg, cambios = {}) => ({
    id: "ALI:1", codigoLote: "LOT-01", tipo: "entrada", codigoInsumo: "FIT-001", fecha: "2026-12-12", creado: "2026-12-12T09:00:00", kg, ...cambios
  });
  const resumen = (aplicaciones = [], cambios = {}, alimentos = []) => B.resumirBodega(insumo(cambios), aplicaciones, alimentos);
  const queda = (...datos) => resumen(...datos).queda;
  // Lo que queda después de aplicar los cambios de «Hay» o «Llegaron»
  const quedaCon = (cambios, aplicaciones = []) => queda(aplicaciones, cambios);

  describir("Bodega", () => {
    describir("Unidades", () => {
      probar("convierte ml con L y g con kg, y nada más", () => {
        esperarQue(B.convertir(300, "g", "kg")).sea(0.3);
        esperarQue(B.convertir(1.5, "L", "ml")).sea(1500);
        esperarQue(B.convertir(3, "unidad", "unidad")).sea(3);
        esperarQue([["g", "ml"], ["kg", "unidad"], [null, "kg"], ["kg", null], [null, null]].map(([de, a]) => B.convertir(1, de, a)))
          .seaIgualA([null, null, null, null, null]);
      });
      probar("unidades compatibles de cada una", () => {
        esperarQue(["kg", "ml", "unidad", null].map(B.unidadesCompatibles)).seaIgualA([["g", "kg"], ["ml", "L"], ["unidad"], []]);
      });
      probar("redondea a 3 decimales, sin errores de punto flotante ni −0", () => {
        esperarQue([0.1 + 0.2, 1.0005, 2 / 3, 1.23449].map(B.redondear)).seaIgualA([0.3, 1.001, 0.667, 1.234]);
        esperarQue(Object.is(B.redondear(-0.0001), 0)).seaVerdadero();
      });
    });

    describir("Texto de una cantidad", () => {
      probar("con coma decimal, hasta 3 decimales y unidades en plural", () => {
        esperarQue([B.textoCantidad(1.7, "kg"), B.textoCantidad(0.0625, "L"), B.textoCantidad(1, "unidad"), B.textoCantidad(3, "unidad"), B.textoCantidad(2, null)])
          .seaIgualA(["1,7 kg", "0,063 L", "1 unidad", "3 unidades", "2"]);
      });
    });

    describir("Lo que queda", () => {
      probar("2 kg menos 300 g son 1,7; corregida a 500 g, 1,5; eliminada, 2", () => {
        esperarQue(queda([aplicacion(300)])).sea(1.7);
        esperarQue(queda([aplicacion(500)])).sea(1.5);
        esperarQue(queda([])).sea(2);
      });
      probar("descuentan igual un árbol, un cultivo, una cama y un lote", () => {
        esperarQue(["ARB-05", "CUL-01", "CAM-01", "LOT-01"].map((arbolOCultivo) => queda([aplicacion(300, "g", { arbolOCultivo })])))
          .seaIgualA([1.7, 1.7, 1.7, 1.7]);
      });
      probar("descuenta una entrada de alimento de Insumos, en kilos", () => {
        esperarQue(queda([], {}, [entrada(0.5)])).sea(1.5);
        esperarQue(queda([], { cantidadEnBodega: 2000, unidad: "g" }, [entrada(0.5)])).sea(1500);
      });
      probar("no descuentan un conteo de alimento, una entrada de otro producto ni una aplicación de otro insumo o de una labor", () => {
        const alimentos = [entrada(1, { tipo: "conteo", codigoInsumo: null }), entrada(1, { codigoInsumo: null, producto: "Maíz" }), entrada(1, { codigoInsumo: "ALI-001" })];
        esperarQue(queda([aplicacion(300, "g", { codigoInsumo: "FIT-002" }), aplicacion(300, "g", { codigoInsumo: null, labor: "Poda" })], {}, alimentos)).sea(2);
      });
      probar("un día anterior al conteo no descuenta, aunque se anote después", () => {
        esperarQue(queda([aplicacion(300, "g", { fecha: "2026-12-09", creado: "2026-12-15T08:00:00" })])).sea(2);
      });
      probar("el mismo día del conteo, solo descuenta la creada después", () => {
        const deEseDia = (hora) => aplicacion(300, "g", { fecha: "2026-12-10", creado: `2026-12-10T${hora}` });
        esperarQue(["09:59:59", "10:00:00", "10:00:01"].map((hora) => queda([deEseDia(hora)]))).seaIgualA([2, 2, 1.7]);
      });
      probar("sin cantidad, sin unidad o con una incompatible no descuenta y se cuenta aparte", () => {
        const r = resumen([aplicacion(null), aplicacion(5, null), aplicacion(5, "ml"), aplicacion(300)]);
        esperarQue([r.queda, r.sinDescontar, r.salidas.length]).seaIgualA([1.7, 3, 4]);
        esperarQue(r.salidas.map((s) => s.motivo).sort()).seaIgualA([null, "otraUnidad", "sinCantidad", "sinUnidad"].sort());
      });
      probar("las anteriores al conteo no salen en la lista ni entre las que no descuentan", () => {
        const r = resumen([aplicacion(null, null, { fecha: "2026-12-01" })]);
        esperarQue([r.salidas.length, r.sinDescontar]).seaIgualA([0, 0]);
      });
      probar("las salidas van de la más reciente a la más antigua, con su lugar", () => {
        const r = resumen([aplicacion(1), aplicacion(1, "g", { arbolOCultivo: "CUL-01", fecha: "2026-12-14" })], {}, [entrada(1, { fecha: "2026-12-13" })]);
        esperarQue(r.salidas.map((s) => s.lugar)).seaIgualA(["CUL-01", "LOT-01", "ARB-05"]);
      });
      probar("sumar muchas cantidades pequeñas no pierde nada", () => {
        esperarQue(queda(Array.from({ length: 10 }, () => aplicacion(0.4, "ml")), { cantidadEnBodega: 1, unidad: "L" })).sea(0.996);
      });
      probar("un insumo con cantidad y sin conteoBodega usa actualizado", () => {
        const viejo = { conteoBodega: undefined, minimoBodega: undefined, actualizado: "2026-12-11T08:00:00" };
        const r = resumen([aplicacion(300), aplicacion(300, "g", { fecha: "2026-12-10" })], viejo);
        esperarQue([r.conteo, r.queda, r.minimo]).seaIgualA(["2026-12-11T08:00:00", 1.7, null]);
      });
      probar("sin cantidad contada no hay cuenta, salidas ni aviso", () => {
        const r = resumen([aplicacion(300)], { cantidadEnBodega: null, conteoBodega: null, minimoBodega: 1 });
        esperarQue([r.conteo, r.saldo, r.queda, r.salidas.length, r.aviso, r.alerta, r.gastoDeMas]).seaIgualA([null, null, null, 0, null, false, false]);
      });
      probar("si se gastó más de lo contado queda 0 y lo dice", () => {
        const r = resumen([aplicacion(2.5, "kg")]);
        esperarQue([r.saldo, r.queda, r.gastoDeMas]).seaIgualA([-0.5, 0, true]);
        esperarQue(resumen([aplicacion(2, "kg")]).gastoDeMas).seaFalso();
      });
      probar("no cambia el insumo", () => {
        const original = Object.freeze(insumo());
        B.resumirBodega(original, [aplicacion(300)], []);
        esperarQue(original).seaIgualA(insumo());
      });
    });

    describir("Por qué una salida no descuenta", () => {
      const motivo = (salida, cambios) => B.efectoSalida(insumo(cambios), { fecha: "2026-12-12", creado: "2026-12-12T09:00:00", cantidad: 1, unidad: "kg", ...salida }).motivo;
      probar("cada motivo", () => {
        esperarQue(motivo({})).seaNulo();
        esperarQue(motivo({}, { cantidadEnBodega: null })).sea("sinCuenta");
        esperarQue(motivo({ fecha: "2026-12-01" })).sea("anterior");
        esperarQue(motivo({ cantidad: null })).sea("sinCantidad");
        esperarQue(motivo({ unidad: null })).sea("sinUnidad");
        esperarQue(motivo({ unidad: "L" })).sea("otraUnidad");
      });
    });

    describir("Textos en los formularios", () => {
      const textos = (aplicaciones, datos, cambios) => B.textosBodega(B.conBodega([insumo(cambios)], aplicaciones, [])[0], { fecha: "2026-12-19", ...datos });
      probar("lo que queda, y si ya descuenta el registro que se corrige", () => {
        const guardada = aplicacion(300);
        esperarQue(textos([guardada])).seaIgualA(["En bodega quedan 1,7 kg."]);
        esperarQue(textos([guardada], { original: guardada })).seaIgualA(["En bodega quedan 1,7 kg, ya descontado lo guardado en este registro."]);
      });
      probar("no dice que descuenta si lo guardado era de otro insumo o no descontaba", () => {
        const sinCantidad = aplicacion(null);
        esperarQue(textos([], { original: aplicacion(300, "g", { codigoInsumo: "FIT-002" }) })).seaIgualA(["En bodega quedan 2 kg."]);
        esperarQue(textos([sinCantidad], { original: sinCantidad })).seaIgualA(["En bodega quedan 2 kg."]);
      });
      probar("avisa una fecha anterior al conteo; el mismo día, solo si el registro se creó antes", () => {
        const aviso = (datos) => textos([], datos).includes("Es anterior al último conteo: no cambia la bodega.");
        const deEseDia = (hora) => aplicacion(1, "g", { fecha: "2026-12-10", creado: `2026-12-10T${hora}` });
        esperarQue([aviso({ fecha: "2026-12-09" }), aviso({ fecha: "2026-12-10" }), aviso({ fecha: "" }),
          aviso({ fecha: "2026-12-10", original: deEseDia("08:00:00") }), aviso({ fecha: "2026-12-10", original: deEseDia("11:00:00") })])
          .seaIgualA([true, false, false, true, false]);
      });
      probar("sin cuenta lo dice, y si se gastó de más también", () => {
        esperarQue(textos([], {}, { cantidadEnBodega: null })).seaIgualA(["No llevas la cuenta de este insumo en la bodega."]);
        esperarQue(textos([aplicacion(3, "kg")])).seaIgualA(["En bodega quedan 0 kg.", "Se gastó más de lo contado: cuenta de nuevo."]);
      });
      probar("conBodega no cambia los insumos", () => {
        const original = Object.freeze(insumo());
        esperarQue(["bodega" in original, "bodega" in B.conBodega([original], [], [])[0]]).seaIgualA([false, true]);
      });
    });

    describir("Avisos", () => {
      const aviso = (cantidadEnBodega, minimoBodega) => {
        const r = resumen([], { cantidadEnBodega, minimoBodega });
        return [r.aviso, r.alerta];
      };
      probar("agotado sin mínimo no es alerta; con mínimo, sí", () => {
        esperarQue(aviso(0, null)).seaIgualA(["agotado", false]);
        esperarQue(aviso(0, 0.5)).seaIgualA(["agotado", true]);
      });
      probar("queda poco hasta el mínimo, incluido", () => {
        esperarQue([aviso(0.4, 0.5), aviso(0.5, 0.5), aviso(0.501, 0.5)]).seaIgualA([["quedaPoco", true], ["quedaPoco", true], [null, false]]);
      });
      probar("con cantidad y sin mínimo no hay aviso", () => esperarQue(aviso(0.1, null)).seaIgualA([null, false]));
    });

    describir("Hay (conteo)", () => {
      probar("«Hay 3 kg» deja 3 kg, con el conteo de ahora", () => {
        const cambios = B.contarBodega(insumo(), { cantidad: 3, unidad: "kg" }, AHORA);
        esperarQue(cambios).seaIgualA({ cantidadEnBodega: 3, unidad: "kg", conteoBodega: AHORA, minimoBodega: null });
        esperarQue(quedaCon(cambios, [aplicacion(300)])).sea(3);
      });
      probar("«Hay» vacío deja de llevar la cuenta y conserva la unidad y el mínimo", () => {
        const cambios = B.contarBodega(insumo({ minimoBodega: 0.5 }), { cantidad: null, unidad: null }, AHORA);
        esperarQue(cambios).seaIgualA({ cantidadEnBodega: null, unidad: "kg", conteoBodega: null, minimoBodega: 0.5 });
      });
      probar("de kg a g convierte el mínimo; de kg a unidad, lo quita y lo advierte", () => {
        const conMinimo = insumo({ minimoBodega: 0.5 });
        esperarQue(B.contarBodega(conMinimo, { cantidad: 900, unidad: "g" }, AHORA).minimoBodega).sea(500);
        esperarQue(B.contarBodega(conMinimo, { cantidad: 3, unidad: "unidad" }, AHORA).minimoBodega).seaNulo();
        esperarQue(["kg", "g", "unidad", null].map((u) => B.quitaMinimo(conMinimo, u))).seaIgualA([false, false, true, false]);
        esperarQue(B.quitaMinimo(insumo(), "unidad")).seaFalso();
      });
    });

    describir("Llegaron (compra)", () => {
      const comprar = (cantidad, unidad, aplicaciones = [], cambios = {}) =>
        B.sumarCompra(insumo(cambios), { cantidad, unidad }, resumen(aplicaciones, cambios).saldo, AHORA);

      probar("«Llegaron 500 g» con 1,7 kg deja 2,2 kg, sin mover el conteo", () => {
        const cambios = comprar(500, "g", [aplicacion(300)]);
        esperarQue(cambios).seaIgualA({ cantidadEnBodega: 2.5, unidad: "kg", conteoBodega: CONTEO, minimoBodega: null });
        esperarQue(quedaCon(cambios, [aplicacion(300)])).sea(2.2);
      });
      probar("después de una compra, una aplicación de ayer descuenta", () => {
        const deAyer = aplicacion(300, "g", { fecha: "2026-12-18", creado: "2026-12-19T09:00:00" });
        esperarQue(quedaCon(comprar(1, "kg"), [deAyer])).sea(2.7);
      });
      probar("«Llegaron 1 kg» con la cuenta en −0,5 kg deja 1 kg", () => {
        const gasto = [aplicacion(2.5, "kg")];
        esperarQue(quedaCon(comprar(1, "kg", gasto), gasto)).sea(1);
      });
      probar("sin conteo previo, lo que llegó es el conteo", () => {
        esperarQue(comprar(1, "kg", [], { cantidadEnBodega: null, unidad: null, conteoBodega: null }))
          .seaIgualA({ cantidadEnBodega: 1, unidad: "kg", conteoBodega: AHORA, minimoBodega: null });
      });
      probar("un insumo de antes guarda en conteoBodega la fecha que se venía usando", () => {
        esperarQue(comprar(1, "kg", [], { conteoBodega: undefined }).conteoBodega).sea("2026-12-01T08:00:00");
      });
    });

    describir("Validación", () => {
      const campos = (opcion, cantidad, unidad, cambios) => Object.keys(B.validarBodega(insumo(cambios), opcion, { cantidad, unidad }));
      probar("«Hay» acepta 0 y vacío, pero no negativos, texto ni sin unidad", () => {
        esperarQue([campos("hay", "0", "kg"), campos("hay", null, null)]).seaIgualA([[], []]);
        esperarQue([campos("hay", "-1", "kg"), campos("hay", "x", "kg"), campos("hay", "2", null), campos("hay", "2", "lb")])
          .seaIgualA([["cantidad"], ["cantidad"], ["unidad"], ["unidad"]]);
      });
      probar("«Llegaron» exige más de 0 y una unidad compatible con la cuenta", () => {
        esperarQue(campos("llegaron", "500", "g")).seaIgualA([]);
        esperarQue([campos("llegaron", "0", "kg"), campos("llegaron", null, "kg"), campos("llegaron", "1", "L")])
          .seaIgualA([["cantidad"], ["cantidad"], ["unidad"]]);
        esperarQue(campos("llegaron", "1", "L", { cantidadEnBodega: null })).seaIgualA([]);
        esperarQue(campos("llegaron", "1", "kg", { unidad: null })).seaIgualA(["unidad"]);
      });
    });
  });
})();

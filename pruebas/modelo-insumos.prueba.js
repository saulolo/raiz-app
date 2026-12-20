/* pruebas/modelo-insumos.prueba.js
   Reglas puras de Insumos con los 22 insumos de la semilla y "hoy" fijo en 2026-12-14 (casos de SPEC 01, con los
   códigos de SPEC 06),
   y categorías, códigos, validación y filtros nuevos con insumos de ejemplo (SPEC 06). */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const {
    CATEGORIAS, SUBTIPOS, TIPOS_INSUMO, VEREDICTOS, nombreCategoria, nombreSubtipo, nombreTipo,
    fechaVencimiento, estadoVencimiento, tieneAlerta, filaConAlerta, porReponer, textoDosis, validarDosis, numeroCodigo, siguienteCodigo, validarInsumo, pasaFiltros, resumirInsumos
  } = Raiz.insumos.modelo;

  const HOY = new Date(2026, 11, 14);
  const SIN_FILTROS = { texto: "", veredicto: "todos", soloAlerta: false };

  const filasCon = (dias) => INSUMOS_SEMILLA.map((insumo) => ({ insumo, estado: estadoVencimiento(insumo, dias, HOY) }));
  const codigosQuePasan = (filtros, dias = 30) =>
    filasCon(dias).filter((fila) => pasaFiltros(fila, { ...SIN_FILTROS, ...filtros })).map((f) => f.insumo.codigo);
  const codigosEn = (estado, dias) => filasCon(dias).filter((f) => f.estado === estado).map((f) => f.insumo.codigo);

  // Un insumo completo como lo entrega el formulario (vacíos en null)
  const datosValidos = (cambios = {}) => ({
    codigo: "FIT-012", categoria: "FIT", subtipo: "fungicida",
    nombre: "Caldo bordelés", presentacion: null, tipo: null, veredicto: "usar",
    composicion: null, registro: null, vencimiento: null, elaboracionLote: null,
    paraQueSirve: null, controlaPreviene: null, dondeSeUsa: null, dosis: null, comoAplicar: null,
    carenciaReentrada: null, precauciones: null, cantidadEnBodega: null, unidad: null, fechaCompra: null,
    precioCop: null, lugarCompra: null, notas: null, ...cambios
  });

  describir("Dosis de la etiqueta", () => {
    const deSemilla = (codigo) => INSUMOS_SEMILLA.find((i) => i.codigo === codigo);
    const dosis = (cambios = {}) => ({ uso: "Cítricos", minimo: 2, maximo: null, unidad: "ml", por: 1, medida: "L", nota: null, ...cambios });
    const campos = (...renglones) => validarDosis(renglones).map((e) => Object.keys(e).join());

    probar("la semilla trae la tabla de SPEC 08: 14 dosis en 7 insumos, todas válidas", () => {
      const conDosis = INSUMOS_SEMILLA.filter((i) => i.dosisEtiqueta.length);
      esperarQue(conDosis.map((i) => `${i.codigo} ${i.dosisEtiqueta.length}`)).seaIgualA(["FIT-002 4", "FIT-004 1", "FIT-005 2", "FIT-006 2", "FIT-007 1", "FIT-008 1", "DES-001 3"]);
      esperarQue(conDosis.flatMap((i) => validarDosis(i.dosisEtiqueta)).every((e) => !Object.keys(e).length)).seaVerdadero();
    });
    probar("textos de la tabla", () => {
      esperarQue(["FIT-002", "FIT-004", "FIT-005", "FIT-006", "FIT-007", "FIT-008", "DES-001"].map((c) => deSemilla(c).dosisEtiqueta.map(textoDosis).join(" | "))).seaIgualA([
        "2 ml por 1 L | 1 ml por 1 L | 2 ml por 1 L | 1 ml por 1 L", "3 a 5 g por 1 m²", "0,25 ml por 1 L | 0,6 ml por 1 L",
        "300 ml por 100 L | 250 a 500 ml por 100 L", "0,5 a 1 ml por 1 L", "30 g por 1 m²", "10 g por 10 L | 10 g por 10 L | 5 g por 10 L"
      ]);
    });
    probar("categorías toxicológicas: IV en 2, III en 5 y null en las demás, también Lorsban", () => {
      const con = (c) => INSUMOS_SEMILLA.filter((i) => i.categoriaToxicologica === c).map((i) => i.codigo);
      esperarQue([con("IV"), con("III"), con(null).length]).seaIgualA([["FIT-002", "FIT-006"], ["FIT-004", "FIT-005", "FIT-007", "FIT-010", "DES-002"], 15]);
      esperarQue(deSemilla("FIT-008").categoriaToxicologica).seaNulo();
    });
    probar("un renglón sin uso, con 0, sin cantidad o con el máximo mal tiene error", () => {
      esperarQue(campos(dosis(), dosis({ uso: "Rango", maximo: 3 }))).seaIgualA(["", ""]);
      esperarQue([campos(dosis({ uso: null })), campos(dosis({ minimo: 0 })), campos(dosis({ minimo: null })), campos(dosis({ por: 0 })),
        campos(dosis({ maximo: 1 })), campos(dosis({ maximo: 2 })), campos(dosis({ unidad: "unidad" })), campos(dosis({ medida: "ha" }))].flat())
        .seaIgualA(["uso", "minimo", "minimo", "por", "maximo", "maximo", "unidad", "medida"]);
    });
    probar("el uso no se repite, aunque cambien tildes o mayúsculas", () => {
      esperarQue(campos(dosis(), dosis({ uso: "citricos" }))).seaIgualA(["", "uso"]);
    });

    const { completarDosis } = Raiz.datos;
    const guardado = (codigo, cambios = {}) => {
      const { dosisEtiqueta, categoriaToxicologica, ...viejo } = deSemilla(codigo);
      return { ...viejo, actualizado: "2026-12-14T08:00:00", ...cambios };
    };
    probar("los insumos de antes reciben los dos campos, sin cambiar nada más", () => {
      const viejos = INSUMOS_SEMILLA.map((i) => guardado(i.codigo));
      esperarQue(completarDosis(viejos, INSUMOS_SEMILLA)).seaIgualA(INSUMOS_SEMILLA.map((i) => ({ ...i, actualizado: "2026-12-14T08:00:00" })));
    });
    probar("con el texto de la dosis editado solo recibe la categoría; con otro nombre, nada", () => {
      const [uno, ...mas] = completarDosis([guardado("FIT-002", { dosis: "Otra" }), guardado("FIT-004", { nombre: "Otro" }), guardado("FIT-005", { codigo: "FIT-050" })], INSUMOS_SEMILLA);
      esperarQue([uno.codigo, uno.categoriaToxicologica, uno.dosisEtiqueta, mas.length]).seaIgualA(["FIT-002", "IV", undefined, 0]);
    });
    probar("una lista vacía y una categoría null se respetan", () => {
      esperarQue(completarDosis([guardado("FIT-002", { dosisEtiqueta: [], categoriaToxicologica: null })], INSUMOS_SEMILLA)).seaIgualA([]);
    });
    probar("los insumos INS-NN también los reciben después de la migración de códigos", () => {
      const { guardar } = Raiz.insumos.migracion.planearMigracion({ insumos: INSUMOS_VIEJOS.map((i) => ({ ...i, fotoId: null, creado: "2026-12-01T08:00:00", actualizado: "2026-12-01T08:00:00" })) }, "2026-12-14T10:00:00");
      const migrados = guardar.filter((g) => g.almacen === "insumos").map((g) => g.registro);
      const completos = new Map(completarDosis(migrados, INSUMOS_SEMILLA).map((i) => [i.codigo, i.dosisEtiqueta]));
      esperarQue(INSUMOS_SEMILLA.filter((i) => JSON.stringify(completos.get(i.codigo)) !== JSON.stringify(i.dosisEtiqueta)).map((i) => i.codigo)).seaIgualA([]);
    });
  });

  describir("Modelo de Insumos", () => {
    probar("con cantidad, la unidad es obligatoria solo al crear", () => {
      const errores = (nuevo, cambios) => Object.keys(validarInsumo(datosValidos(cambios), { nuevo }));
      esperarQue([errores(true, { cantidadEnBodega: "2" }), errores(true, { cantidadEnBodega: "2", unidad: "kg" }), errores(true, { unidad: "kg" }), errores(false, { cantidadEnBodega: 2 })])
        .seaIgualA([["unidad"], [], [], []]);
    });
    describir("Semilla", () => {
      probar("trae 22 insumos con los códigos nuevos y sin DES-003", () => {
        esperarQue(INSUMOS_SEMILLA.length).sea(22);
        esperarQue(INSUMOS_SEMILLA.every((i) => /^(FER|FIT|DES)-\d{3}$/.test(i.codigo))).seaVerdadero();
        esperarQue(INSUMOS_SEMILLA.some((i) => i.codigo === "DES-003")).seaFalso();
      });
      probar("cada insumo tiene categoría, subtipo, estado y tipo válidos, y ya no trae registroIca ni vencimientoTexto", () => {
        const errores = INSUMOS_SEMILLA.map((i) => validarInsumo(i, { nuevo: false }));
        esperarQue(errores.filter((e) => Object.keys(e).length)).seaIgualA([]);
        esperarQue(INSUMOS_SEMILLA.every((i) => i.categoria === i.codigo.slice(0, 3))).seaVerdadero();
        esperarQue(INSUMOS_SEMILLA.some((i) => "registroIca" in i || "vencimientoTexto" in i)).seaFalso();
      });
      probar("las fotos están en fotos/insumos/ con el código nuevo", () => {
        esperarQue(INSUMOS_SEMILLA.find((i) => i.codigo === "FIT-004").foto).sea("fotos/insumos/FIT-004.jpg");
      });
      probar("semilla con la forma de la migración: FIT-005 vence el 2028-02-29 y FER-001 tiene su fecha de elaboración", () => {
        const insumo = (codigo) => INSUMOS_SEMILLA.find((i) => i.codigo === codigo);
        esperarQue(insumo("FIT-005").vencimiento).sea("2028-02-29");
        esperarQue(insumo("FER-001").elaboracionLote).sea("Empacada 06/03/2025");
        esperarQue(INSUMOS_SEMILLA.filter((i) => i.elaboracionLote).map((i) => i.codigo)).seaIgualA(["FER-001"]);
        esperarQue(insumo("FIT-002").registro).sea("ICA registro de venta 4356 · categoría IV");
      });
    });

    describir("Búsqueda y filtros (SPEC 01)", () => {
      probar('buscar "arriera" muestra FIT-001, FIT-003, FIT-004, FIT-008 y FIT-011', () => {
        esperarQue(codigosQuePasan({ texto: "arriera" })).seaIgualA(["FIT-001", "FIT-003", "FIT-004", "FIT-008", "FIT-011"]);
      });
      probar('buscar "lulo" muestra FIT-002, FIT-005 y FIT-010', () => {
        esperarQue(codigosQuePasan({ texto: "lulo" })).seaIgualA(["FIT-002", "FIT-005", "FIT-010"]);
      });
      probar('buscar "hormiguicida" encuentra los 4 hormiguicidas', () => {
        esperarQue(codigosQuePasan({ texto: "hormiguicida" })).seaIgualA(["FIT-003", "FIT-004", "FIT-008", "FIT-011"]);
      });
      probar("FIT + Hormiguicida muestra FIT-003, FIT-004, FIT-008 y FIT-011", () => {
        esperarQue(codigosQuePasan({ categoria: "FIT", subtipo: "hormiguicida" })).seaIgualA(["FIT-003", "FIT-004", "FIT-008", "FIT-011"]);
      });
      probar('el veredicto "No usar" muestra FIT-003, FIT-011, DES-002 y DES-004', () => {
        esperarQue(codigosQuePasan({ veredicto: "noUsar" })).seaIgualA(["FIT-003", "FIT-011", "DES-002", "DES-004"]);
      });
      probar("la búsqueda ignora mayúsculas, tildes y espacios de los lados", () => {
        esperarQue(codigosQuePasan({ texto: "  ARRÍERA " })).seaIgualA(codigosQuePasan({ texto: "arriera" }));
      });
      probar("sin texto ni filtros pasan los 22", () => {
        esperarQue(codigosQuePasan({}).length).sea(22);
      });
      probar('el veredicto "No usar" muestra FIT-003, FIT-011, DES-002 y DES-004', () => {
        esperarQue(codigosQuePasan({ veredicto: "noUsar" })).seaIgualA(["FIT-003", "FIT-011", "DES-002", "DES-004"]);
      });
      probar('"Solo con alerta" con 30 días deja los vencidos y por vencer', () => {
        esperarQue(codigosQuePasan({ soloAlerta: true })).seaIgualA(["FIT-006", "FIT-007", "FIT-010", "DES-004"]);
      });
      probar("los filtros se combinan: arriera + No usar", () => {
        esperarQue(codigosQuePasan({ texto: "arriera", veredicto: "noUsar" })).seaIgualA(["FIT-003", "FIT-011"]);
      });
    });

    describir("Vencimiento (hoy = 2026-12-14)", () => {
      probar("con 30 días, FIT-006, FIT-007 y DES-004 están vencidos", () => {
        esperarQue(codigosEn("vencido", 30)).seaIgualA(["FIT-006", "FIT-007", "DES-004"]);
      });
      probar("con 30 días, FIT-010 (2026-12-31) está por vencer", () => {
        esperarQue(INSUMOS_SEMILLA.find((i) => i.codigo === "FIT-010").vencimiento).sea("2026-12-31");
        esperarQue(codigosEn("porVencer", 30)).seaIgualA(["FIT-010"]);
      });
      probar("con 365 días, se suman FER-003, FER-004, FIT-008 y FIT-009 como por vencer", () => {
        esperarQue(codigosEn("porVencer", 365)).seaIgualA(["FER-003", "FER-004", "FIT-008", "FIT-009", "FIT-010"]);
      });
      probar("con 365 días, DES-001 (2027-12-31) sigue vigente", () => {
        esperarQue(INSUMOS_SEMILLA.find((i) => i.codigo === "DES-001").vencimiento).sea("2027-12-31");
        esperarQue(codigosEn("vigente", 365)).contenga("DES-001");
      });
      probar("solo AAAA-MM-DD es fecha: AAAA-MM ya no se lee", () => {
        esperarQue(fechaVencimiento("2028-02-29")).seaIgualA(new Date(2028, 1, 29));
        esperarQue(fechaVencimiento("2026-12")).seaNulo();
        esperarQue(estadoVencimiento({ vencimiento: "2026-12" }, 30, HOY)).sea("sinFecha");
      });
      probar("vence hoy → por vencer; venció ayer → vencido", () => {
        esperarQue(estadoVencimiento({ vencimiento: "2026-12-14" }, 30, HOY)).sea("porVencer");
        esperarQue(estadoVencimiento({ vencimiento: "2026-12-13" }, 30, HOY)).sea("vencido");
      });
      probar("el último día de la anticipación cuenta como por vencer", () => {
        esperarQue(estadoVencimiento({ vencimiento: "2027-01-13" }, 30, HOY)).sea("porVencer");
        esperarQue(estadoVencimiento({ vencimiento: "2027-01-14" }, 30, HOY)).sea("vigente");
      });
      probar("sin fecha o con fecha ilegible → sinFecha", () => {
        esperarQue(estadoVencimiento({ vencimiento: null }, 30, HOY)).sea("sinFecha");
        esperarQue(estadoVencimiento({ vencimiento: "13/08/2028" }, 30, HOY)).sea("sinFecha");
      });
      probar("tieneAlerta solo para vencido y por vencer", () => {
        esperarQue(["vencido", "porVencer", "vigente", "sinFecha"].map(tieneAlerta)).seaIgualA([true, true, false, false]);
      });
    });

    describir("Código por categoría (SPEC 06)", () => {
      const fit = [{ codigo: "FIT-001" }, { codigo: "FIT-011" }, { codigo: "FER-008" }, { codigo: "DES-005" }];
      probar("un FIT nuevo recibe FIT-012 y un ALI recibe ALI-001", () => {
        esperarQue(siguienteCodigo("FIT", fit, {})).sea("FIT-012");
        esperarQue(siguienteCodigo("ALI", fit, {})).sea("ALI-001");
      });
      probar("un código borrado no se vuelve a dar: con FIT-012 borrado, el siguiente es FIT-013", () => {
        esperarQue(siguienteCodigo("FIT", fit, { FIT: 12 })).sea("FIT-013");
      });
      probar("sin INS-08 (DES-003 reservado), el siguiente DES es DES-006", () => {
        const sinDes003 = [{ codigo: "DES-001" }, { codigo: "DES-002" }, { codigo: "DES-004" }];
        esperarQue(siguienteCodigo("DES", sinDes003, { DES: 5 })).sea("DES-006");
      });
      probar("sigue al mayor número, no al último de la lista", () => {
        esperarQue(siguienteCodigo("FER", [{ codigo: "FER-100" }, { codigo: "FER-007" }], { FER: 8 })).sea("FER-101");
      });
      probar("pasado 999 usa 4 dígitos", () => {
        esperarQue(siguienteCodigo("VET", [{ codigo: "VET-999" }])).sea("VET-1000");
      });
      probar("ignora códigos viejos y de otro formato, y acepta ultimosCodigos vacío", () => {
        esperarQue(siguienteCodigo("FIT", [{ codigo: "INS-05" }, { codigo: "FIT-1" }, { codigo: "ARB-99" }], null)).sea("FIT-001");
      });
      probar("numeroCodigo solo lee códigos de su categoría", () => {
        esperarQue(numeroCodigo("FIT", "FIT-011")).sea(11);
        esperarQue(numeroCodigo("FER", "FIT-011")).seaNulo();
        esperarQue(numeroCodigo("FIT", "INS-01")).seaNulo();
      });
    });

    describir("Constantes de categoría (SPEC 06)", () => {
      probar("6 categorías en el orden FER, FIT, ALI, VET, DES, SEM", () => {
        esperarQue(Object.keys(CATEGORIAS)).seaIgualA(["FER", "FIT", "ALI", "VET", "DES", "SEM"]);
      });
      probar("cada categoría tiene sus subtipos", () => {
        esperarQue(Object.keys(SUBTIPOS)).seaIgualA(Object.keys(CATEGORIAS));
        esperarQue(Object.values(SUBTIPOS.FER)).seaIgualA(["Químico", "Orgánico", "Enmienda"]);
        esperarQue(Object.values(SUBTIPOS.VET)).seaIgualA(["Vacuna", "Medicamento", "Vitamina", "Desparasitante"]);
      });
      probar("13 tipos y ningún insumo de la semilla trae estado", () => {
        esperarQue(INSUMOS_SEMILLA.some((i) => "estado" in i)).seaFalso();
        esperarQue(Object.keys(TIPOS_INSUMO).length).sea(13);
      });
      probar("las etiquetas salen de las claves y son null si la clave no existe", () => {
        esperarQue(nombreCategoria("DES")).sea("Desinfección y control en casa");
        esperarQue(nombreSubtipo("FIT", "hormiguicida")).sea("Hormiguicida");
        esperarQue(nombreSubtipo("FER", "hormiguicida")).seaNulo();
        esperarQue(nombreTipo("abonoSolido")).sea("Abono sólido");
        esperarQue(nombreTipo(null)).seaNulo();
        esperarQue(nombreCategoria("INS")).seaNulo();
      });
    });

    describir("Filtros por categoría y subtipo (SPEC 06)", () => {
      const ejemplo = [
        { codigo: "FER-001", categoria: "FER", subtipo: "enmienda", veredicto: "usar", tipo: "polvo", nombre: "Tierra de diatomeas" },
        { codigo: "FIT-003", categoria: "FIT", subtipo: "hormiguicida", veredicto: "noUsar", tipo: "cebo", nombre: "Arrieritas" },
        { codigo: "FIT-004", categoria: "FIT", subtipo: "hormiguicida", veredicto: "ultimoRecurso", tipo: "cebo", nombre: "Trompa SB" },
        { codigo: "FIT-005", categoria: "FIT", subtipo: "fungicida", veredicto: "ultimoRecurso", tipo: "liquido", nombre: "Divino 250 EC" },
        { codigo: "DES-002", categoria: "DES", subtipo: "insecticidaDomestico", veredicto: "noUsar", tipo: "liquido", nombre: "Cipermetrina" },
        { codigo: "DES-004", categoria: "DES", subtipo: "desinfectante", veredicto: "noUsar", tipo: "liquido", nombre: "Creso puro" }
      ];
      const pasan = (filtros) => ejemplo.filter((insumo) => pasaFiltros({ insumo, estado: "sinFecha" }, filtros)).map((i) => i.codigo);

      probar("sin filtros pasan todos, aunque falten las claves nuevas", () => {
        esperarQue(pasan({ texto: "", veredicto: "todos", soloAlerta: false }).length).sea(6);
      });
      probar("categoría FIT y subtipo hormiguicida", () => {
        esperarQue(pasan({ categoria: "FIT", subtipo: "hormiguicida" })).seaIgualA(["FIT-003", "FIT-004"]);
      });
      probar("veredicto y categoría se combinan", () => {
        esperarQue(pasan({ categoria: "DES", veredicto: "noUsar" })).seaIgualA(["DES-002", "DES-004"]);
      });
      probar('buscar "hormiguicida" encuentra por la etiqueta del subtipo', () => {
        esperarQue(pasan({ texto: "HORMIGUICIDA" })).seaIgualA(["FIT-003", "FIT-004"]);
      });
      probar("busca en las etiquetas de categoría y tipo, no en sus claves", () => {
        esperarQue(pasan({ texto: "desinfeccion" })).seaIgualA(["DES-002", "DES-004"]);
        esperarQue(pasan({ texto: "cebo" })).seaIgualA(["FIT-003", "FIT-004"]);
        esperarQue(pasan({ texto: "insecticidaDomestico" })).seaIgualA([]);
      });
    });

    describir("Validación", () => {
      const NUEVO = { nuevo: true, codigoExiste: false };
      probar("un insumo completo no tiene errores", () => {
        esperarQue(validarInsumo(datosValidos(), NUEVO)).seaIgualA({});
      });
      probar("código repetido es error al crear (FIT-012 ya existe)", () => {
        esperarQue(validarInsumo(datosValidos(), { nuevo: true, codigoExiste: true }).codigo)
          .sea("Ya existe un insumo con el código FIT-012.");
      });
      probar("al editar, el código no se valida", () => {
        esperarQue(validarInsumo(datosValidos({ codigo: "otro" }), { nuevo: false, codigoExiste: true })).seaIgualA({});
      });
      probar("categoría y subtipo son obligatorios; el estado ya no existe", () => {
        const errores = validarInsumo(datosValidos({ categoria: null, subtipo: null, estado: null }), NUEVO);
        esperarQue(errores).seaIgualA({ categoria: "Elige una categoría.", subtipo: "Elige un subtipo." });
      });
      probar("un subtipo de otra categoría es error", () => {
        esperarQue(validarInsumo(datosValidos({ categoria: "FER", subtipo: "fungicida" }), NUEVO))
          .seaIgualA({ subtipo: "Ese subtipo no es de la categoría elegida." });
      });
      probar("una categoría desconocida es error", () => {
        const errores = validarInsumo(datosValidos({ categoria: "INS" }), NUEVO);
        esperarQue(Object.keys(errores)).seaIgualA(["categoria"]);
      });
      probar("tipo vacío o de la lista es válido; otro texto es error", () => {
        esperarQue(validarInsumo(datosValidos({ tipo: "cebo" }), NUEVO)).seaIgualA({});
        esperarQue(Object.keys(validarInsumo(datosValidos({ tipo: "Cebo hormiguicida" }), NUEVO))).seaIgualA(["tipo"]);
      });
      probar("nombre y veredicto son obligatorios", () => {
        const errores = validarInsumo(datosValidos({ nombre: null, veredicto: "talVez" }), NUEVO);
        esperarQue(Object.keys(errores).sort()).seaIgualA(["nombre", "veredicto"]);
      });
      probar("vencimiento solo acepta AAAA-MM-DD: una fecha incompleta es \"Fecha no válida.\"", () => {
        esperarQue(validarInsumo(datosValidos({ vencimiento: "2028-02-29" }), NUEVO)).seaIgualA({});
        esperarQue(validarInsumo(datosValidos({ vencimiento: "2028-08" }), NUEVO)).seaIgualA({ vencimiento: "Fecha no válida." });
        esperarQue(validarInsumo(datosValidos({ vencimiento: "2027-02-29" }), NUEVO)).seaIgualA({ vencimiento: "Fecha no válida." });
      });
      probar("fecha de compra exige día", () => {
        esperarQue(Object.keys(validarInsumo(datosValidos({ fechaCompra: "2026-12" }), NUEVO))).seaIgualA(["fechaCompra"]);
      });
      probar("cantidad negativa, precio con decimales y unidad desconocida son errores", () => {
        const errores = validarInsumo(datosValidos({ cantidadEnBodega: "-1", precioCop: "45000.5", unidad: "litros" }), NUEVO);
        esperarQue(Object.keys(errores).sort()).seaIgualA(["cantidadEnBodega", "precioCop", "unidad"]);
      });
      probar("cantidad con decimales y precio entero son válidos", () => {
        esperarQue(validarInsumo(datosValidos({ cantidadEnBodega: "0.5", precioCop: "45000", unidad: "L" }), NUEVO)).seaIgualA({});
      });
      probar("hay 5 veredictos con sus etiquetas", () => {
        esperarQue(Object.values(VEREDICTOS)).seaIgualA(["Usar", "Último recurso", "Solo casa", "Solo potreros", "No usar"]);
      });
    });

    describir("Resumen del encabezado (SPEC 06)", () => {
      const resumen = resumirInsumos(filasCon(30));
      const vencidos = codigosEn("vencido", 30);
      const porVencer = codigosEn("porVencer", 30);
      probar("cuenta vencidos, por vencer y último recurso de toda la lista", () => {
        esperarQue(resumen.total).sea(22);
        esperarQue(resumen.vencidos).sea(vencidos.length);
        esperarQue(resumen.porVencer).sea(porVencer.length);
        esperarQue(resumen.ultimoRecurso).sea(INSUMOS_SEMILLA.filter((i) => i.veredicto === "ultimoRecurso").length);
      });
      probar("suma el precio de compra de los que lo tienen y cuenta cuántos son", () => {
        esperarQue([resumen.valorCompra, resumen.conPrecio]).seaIgualA([0, 0]);
        const filas = [
          { insumo: { ...INSUMOS_SEMILLA[0], precioCop: 45000 }, estado: "vigente" },
          { insumo: { ...INSUMOS_SEMILLA[1], precioCop: 12500 }, estado: "vigente" },
          { insumo: { ...INSUMOS_SEMILLA[2], precioCop: null }, estado: "vigente" }
        ];
        esperarQue([resumirInsumos(filas).valorCompra, resumirInsumos(filas).conPrecio]).seaIgualA([57500, 2]);
      });
      probar("la barra trae las 6 categorías en orden: FER 7, FIT 11 y DES 4", () => {
        esperarQue(resumen.porCategoria.map((c) => `${c.categoria} ${c.total}`))
          .seaIgualA(["FER 7", "FIT 11", "ALI 0", "VET 0", "DES 4", "SEM 0"]);
      });
      probar("avisos de bodega: alerta, «Solo con alerta» y «Por reponer»", () => {
        const fila = (codigo, estado, aviso, alerta) => ({ insumo: { ...INSUMOS_SEMILLA[0], codigo }, estado, bodega: { aviso, alerta } });
        const filas = [
          fila("A", "vigente", "agotado", false), fila("B", "vigente", "agotado", true), fila("C", "vigente", "quedaPoco", true),
          fila("D", "vencido", "quedaPoco", true), fila("E", "porVencer", null, false), fila("F", "vigente", null, false)
        ];
        const pasan = (filtros) => filas.filter((f) => pasaFiltros(f, { ...SIN_FILTROS, ...filtros })).map((f) => f.insumo.codigo).join("");
        esperarQue([pasan({ soloAlerta: true }), pasan({ soloReponer: true }), pasan({ soloReponer: true, vencimiento: "vencido" })]).seaIgualA(["BCDE", "ABCD", "D"]);
        esperarQue([filas.filter(filaConAlerta).length, filas.filter(porReponer).length, resumirInsumos(filas).porReponer]).seaIgualA([4, 4, 4]);
      });
      probar("el mínimo acepta 0 y vacío, pero no negativos ni texto", () => {
        const error = (minimoBodega) => "minimoBodega" in validarInsumo(datosValidos({ minimoBodega }), { nuevo: true });
        esperarQue([null, undefined, "0", "0.5", "-1", "x"].map(error)).seaIgualA([false, false, false, false, true, true]);
      });
      probar("el filtro vencimiento deja pasar lo que cuentan las tarjetas", () => {
        esperarQue(codigosQuePasan({ vencimiento: "vencido" })).seaIgualA(vencidos);
        esperarQue(codigosQuePasan({ vencimiento: "porVencer" })).seaIgualA(porVencer);
      });
    });
  });
})();

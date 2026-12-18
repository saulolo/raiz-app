/* js/modulos/insumos/migracion.js
   PURO: migración de los insumos INS-NN a los códigos por categoría (SPEC 06): tabla, textos de la semilla y plan. */
(function (Raiz) {
  "use strict";
  const { normalizar } = Raiz.utilidades;

  // Código viejo → [palabra clave del nombre, código nuevo, subtipo, tipo, ¿el texto de etiqueta pasa a
  // "Fecha de elaboración / lote"?]. La categoría es el prefijo del código nuevo
  const TABLA_MIGRACION = Object.fromEntries([
    ["INS-01", "safertac",        "FIT-001", "insecticida",          "adhesivo",    false],
    ["INS-02", "alisin",          "FIT-002", "insecticida",          "liquido",     false],
    ["INS-03", "arrieritas",      "FIT-003", "hormiguicida",         "cebo",        false],
    ["INS-04", "trompa",          "FIT-004", "hormiguicida",         "cebo",        false],
    ["INS-05", "divino",          "FIT-005", "fungicida",            "liquido",     false],
    ["INS-06", "deltaforce",      "DES-001", "insecticidaDomestico", "granulado",   false],
    ["INS-07", "cipermetrina",    "DES-002", "insecticidaDomestico", "liquido",     false],
    ["INS-08", "acido sulfonico", "DES-003", "otro",                 "liquido",     false],
    ["INS-09", "creso",           "DES-004", "desinfectante",        "liquido",     false],
    ["INS-10", "potenzol 900",    "FIT-006", "coadyuvante",          "liquido",     true],
    ["INS-11", "potenzol 3000",   "FIT-007", "coadyuvante",          "liquido",     false],
    ["INS-12", "lorsban",         "FIT-008", "hormiguicida",         "polvo",       false],
    ["INS-13", "metsulfuron",     "FIT-009", "herbicida",            "granulado",   false],
    ["INS-14", "manzate",         "FIT-010", "fungicida",            "polvo",       true],
    ["INS-15", "arriera kill",    "FIT-011", "hormiguicida",         "liquido",     false],
    ["INS-16", "diatomeas",       "FER-001", "enmienda",             "polvo",       true],
    ["INS-17", "creolina",        "DES-005", "desinfectante",        "liquido",     false],
    ["INS-18", "lumus",           "FER-002", "organico",             "abonoSolido", true],
    ["INS-19", "hidrofollaje",    "FER-003", "quimico",              "polvo",       true],
    ["INS-20", "forza",           "FER-004", "quimico",              "granulado",   true],
    ["INS-21", "mezcla",          "FER-005", "quimico",              "granulado",   false],
    ["INS-22", "urea",            "FER-006", "quimico",              "granulado",   false],
    ["INS-23", "triple 15",       "FER-007", "quimico",              "granulado",   false],
    ["INS-24", "gallinaza",       "FER-008", "organico",             "abonoSolido", true]
  ].map(([viejo, clave, codigo, subtipo, tipo, etiquetaAElaboracion]) =>
    [viejo, { clave, codigo, categoria: codigo.slice(0, 3), subtipo, tipo, etiquetaAElaboracion }]));

  // El mayor número que deja la tabla en cada categoría (también los que no estén en los datos, como DES-003)
  const ULTIMOS_CODIGOS_MIGRACION = { FER: 8, FIT: 11, DES: 5 };

  // Textos de la semilla vieja que nombran árboles e insumos por número. Solo se reemplazan si siguen iguales
  const TEXTOS_SEMILLA = {
    "INS-01": { dondeSeUsa: {
      antes: "Cítricos 1, 3, 5, 7, 9, 12 · aguacates 8, 14 · huerta (trampas)",
      nuevo: "Cítricos ARB-01, ARB-03, ARB-05, ARB-07, ARB-09, ARB-12 · aguacates ARB-08, ARB-14 · huerta (trampas)" } },
    "INS-05": { dondeSeUsa: {
      antes: "Tomate de árbol 6 · lulo 10 · tomate, uchuva, ají, pimentón, berenjena. No está para cítricos ni aguacate",
      nuevo: "Tomate de árbol ARB-06 · lulo ARB-10 · tomate, uchuva, ají, pimentón, berenjena. No está para cítricos ni aguacate" } },
    "INS-09": { dondeSeUsa: {
      antes: "Ninguno. Lo reemplaza la creolina (17)",
      nuevo: "Ninguno. Lo reemplaza la creolina (DES-005)" } },
    "INS-14": { dondeSeUsa: {
      antes: "Tomate, uchuva, lulo 10, tomate de árbol 6 · aguacates 8, 14 y mango · cebolla",
      nuevo: "Tomate, uchuva, lulo ARB-10, tomate de árbol ARB-06 · aguacates ARB-08, ARB-14 y mango · cebolla" } },
    "INS-18": { comoAplicar: {
      antes: "Rinde poco: reservarlo para trasplantes, semilleros y los árboles débiles (3, 5, 12). En la zona de goteo, tapado con hojarasca",
      nuevo: "Rinde poco: reservarlo para trasplantes, semilleros y los árboles débiles (ARB-03, ARB-05, ARB-12). En la zona de goteo, tapado con hojarasca" } }
  };

  const esCodigoViejo = (codigo) => /^INS-\d+$/.test(codigo || "");

  // ¿Queda algún código INS- en insumos, aplicaciones o alimentos? Si no, no hay nada que migrar
  const quedanCodigosViejos = ({ insumos = [], aplicaciones = [], alimentos = [] }) =>
    insumos.some((i) => esCodigoViejo(i.codigo)) ||
    [...aplicaciones, ...alimentos].some((r) => esCodigoViejo(r.codigoInsumo));

  // "2028-02" → "2028-02-29" (último día del mes); lo demás queda igual
  function finDeMes(valor) {
    const m = /^(\d{4})-(\d{2})$/.exec(valor || "");
    if (!m) return valor ?? null;
    const ultimo = new Date(Number(m[1]), Number(m[2]), 0).getDate();
    return `${m[1]}-${m[2]}-${String(ultimo).padStart(2, "0")}`;
  }

  // "fotos/INS-04.jpg" o "fotos/insumos/INS-04.jpg" → "fotos/insumos/FIT-004.jpg"; otra ruta queda igual
  function rutaFoto(foto, codigo) {
    const m = /^fotos\/(?:insumos\/)?INS-\d+\.(\w+)$/.exec(foto || "");
    return m ? `fotos/insumos/${codigo}.${m[1]}` : (foto ?? null);
  }

  // Un insumo viejo con la forma nueva. regla: la fila de TABLA_MIGRACION. conFoto: tiene una foto guardada
  function migrarInsumo(insumo, viejo, regla, ahora, conFoto = Boolean(insumo.fotoId)) {
    const { registroIca = null, vencimientoTexto = null, tipo = null, ...resto } = insumo;
    const nuevo = { ...resto };

    let registro = insumo.registro ?? null;
    if (registroIca && !normalizar(registro).includes(normalizar(registroIca))) {
      registro = registro ? `${registro} · ICA ${registroIca}` : `ICA ${registroIca}`;
    }

    const vencimiento = finDeMes(insumo.vencimiento);
    let elaboracionLote = insumo.elaboracionLote ?? null;
    if (vencimientoTexto && !elaboracionLote && (regla.etiquetaAElaboracion || !vencimiento)) elaboracionLote = vencimientoTexto;

    let notas = insumo.notas ?? null;
    if (tipo) notas = `Tipo anterior: ${tipo}` + (notas ? `\n${notas}` : "");

    const textos = TEXTOS_SEMILLA[viejo] || {};
    for (const campo of Object.keys(textos)) {
      if (insumo[campo] === textos[campo].antes) nuevo[campo] = textos[campo].nuevo;
    }

    return {
      ...nuevo,
      codigo: regla.codigo, categoria: regla.categoria, subtipo: regla.subtipo,
      tipo: regla.tipo, registro, vencimiento, elaboracionLote, notas,
      foto: rutaFoto(insumo.foto, regla.codigo),
      fotoId: conFoto ? `insumo:${regla.codigo}` : null,
      actualizado: ahora
    };
  }

  // datos: { insumos, aplicaciones, alimentos, fotos, ultimosCodigos }. ahora: "AAAA-MM-DDTHH:MM:SS".
  // → { guardar: [{ almacen, registro }], eliminar: [{ almacen, clave }], ultimosCodigos, desconocidos, migrados }.
  // Si hay desconocidos ({ codigo, nombre, motivo }), guardar y eliminar van vacíos: no se toca nada
  function planearMigracion(datos, ahora) {
    const { insumos = [], aplicaciones = [], alimentos = [], fotos = [], ultimosCodigos = {} } = datos;
    const guardar = [];
    const eliminar = [];
    const desconocidos = [];
    const codigosActuales = new Set(insumos.map((i) => i.codigo));
    const fotosPorId = new Map(fotos.map((f) => [f.id, f]));
    let migrados = 0;

    for (const insumo of insumos.filter((i) => esCodigoViejo(i.codigo))) {
      const regla = TABLA_MIGRACION[insumo.codigo];
      if (!regla || !normalizar(insumo.nombre).includes(regla.clave)) {
        desconocidos.push({ codigo: insumo.codigo, nombre: insumo.nombre ?? null, motivo: regla ? "El nombre no coincide con la tabla" : "No está en la tabla" });
        continue;
      }
      if (codigosActuales.has(regla.codigo)) {
        desconocidos.push({ codigo: insumo.codigo, nombre: insumo.nombre ?? null, motivo: `Ya existe un insumo ${regla.codigo}` });
        continue;
      }
      // La foto por su fotoId o, si no lo tiene, por el id que le daría la app (insumo:INS-01)
      const foto = fotosPorId.get(insumo.fotoId) || fotosPorId.get(`insumo:${insumo.codigo}`);
      const migrado = migrarInsumo(insumo, insumo.codigo, regla, ahora, Boolean(insumo.fotoId || foto));
      guardar.push({ almacen: "insumos", registro: migrado });
      eliminar.push({ almacen: "insumos", clave: insumo.codigo });
      if (foto) {
        guardar.push({ almacen: "fotos", registro: { ...foto, id: migrado.fotoId } });
        eliminar.push({ almacen: "fotos", clave: foto.id });
      }
      migrados++;
    }

    // Aplicaciones (Árboles, Huerta y Animales) y entradas de alimento que nombran un insumo viejo
    for (const [almacen, registros] of [["aplicaciones", aplicaciones], ["alimentos", alimentos]]) {
      for (const registro of registros.filter((r) => esCodigoViejo(r.codigoInsumo))) {
        const regla = TABLA_MIGRACION[registro.codigoInsumo];
        if (!regla) {
          desconocidos.push({ codigo: registro.codigoInsumo, nombre: null, motivo: `Lo usa un registro de ${almacen} y no está en la tabla` });
          continue;
        }
        guardar.push({ almacen, registro: { ...registro, codigoInsumo: regla.codigo } });
      }
    }

    const ultimos = { ...ultimosCodigos };
    for (const [categoria, numero] of Object.entries(ULTIMOS_CODIGOS_MIGRACION)) {
      ultimos[categoria] = Math.max(Number(ultimos[categoria]) || 0, numero);
    }

    if (desconocidos.length) return { guardar: [], eliminar: [], ultimosCodigos: ultimos, desconocidos, migrados: 0 };
    guardar.push(
      { almacen: "ajustes", registro: { clave: "ultimosCodigosInsumo", valor: ultimos } },
      { almacen: "ajustes", registro: { clave: "migracionInsumos", valor: ahora } }
    );
    return { guardar, eliminar, ultimosCodigos: ultimos, desconocidos, migrados };
  }

  Raiz.insumos = Raiz.insumos || {};
  Raiz.insumos.migracion = {
    TABLA_MIGRACION, ULTIMOS_CODIGOS_MIGRACION, TEXTOS_SEMILLA,
    esCodigoViejo, quedanCodigosViejos, finDeMes, rutaFoto, migrarInsumo, planearMigracion
  };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

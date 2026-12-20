/* js/modulos/dosificacion/calculo.js
   PURO: la calculadora de mezclas. Multiplica la dosis de la etiqueta, o la que escribió el usuario, por los litros o los m²;
   también al revés. Nunca propone una dosis ni elige dentro de un rango. Sin DOM ni base; "hoy" llega por parámetro. */
(function (Raiz) {
  "use strict";
  const { normalizar } = Raiz.utilidades;
  const { formatearFecha } = Raiz.fechas;
  const { textoDosis } = Raiz.insumos.modelo;
  const { redondear, convertir, sonCompatibles, textoCantidad } = Raiz.insumos.bodega;

  const positivo = (n) => Number.isFinite(n) && n > 0;

  /* ---------- Textos ---------- */

  const textoNumero = (n) => n.toLocaleString("es-CO", { maximumFractionDigits: 3 });
  // "40 ml (cc)": en la calculadora se dice que son lo mismo
  const textoUnidad = (unidad) => (unidad === "ml" ? "ml (cc)" : unidad);
  const textoProducto = (cantidad, unidad) => `${textoNumero(cantidad)} ${textoUnidad(unidad)}`;
  // Lo que se prepara: "20 L" o "4 m²"
  const textoPreparar = (cantidad, medida) => `${textoNumero(cantidad)} ${medida === "m2" ? "m²" : "L"}`;

  /* ---------- Cálculo ---------- */

  // dosis: un renglón de dosisEtiqueta, o la escrita a mano: { uso: null, minimo, maximo: null, unidad, por, medida }
  const dosisValida = (dosis) => Boolean(dosis) && positivo(dosis.minimo) && positivo(dosis.por) && (dosis.maximo === null || positivo(dosis.maximo));

  const producto = (cantidad, por, preparar) => redondear((cantidad / por) * preparar);

  // Cuánto producto va en esos litros o m² → { minimo, maximo (null si no es un rango) }, o null si falta algo
  function cuantoProducto(dosis, preparar) {
    if (!dosisValida(dosis) || !positivo(preparar)) return null;
    return {
      minimo: producto(dosis.minimo, dosis.por, preparar),
      maximo: dosis.maximo === null ? null : producto(dosis.maximo, dosis.por, preparar)
    };
  }

  // Para cuántos litros o m² alcanza el producto, en la unidad de la dosis → { conMinimo, conMaximo (null sin rango) }, o null
  function paraCuanto(dosis, cantidad) {
    if (!dosisValida(dosis) || !positivo(cantidad)) return null;
    const alcanza = (valor) => redondear((cantidad / valor) * dosis.por);
    return { conMinimo: alcanza(dosis.minimo), conMaximo: dosis.maximo === null ? null : alcanza(dosis.maximo) };
  }

  // Lo primero que falta para dar un resultado, o null. alReves: se escribió el producto que hay, y no lo que se prepara.
  // Vacío es null; NaN es lo que no se entiende como número
  function queFalta({ insumo, dosis, alReves = false, valor }) {
    if (!insumo) return "Elige un producto.";
    if (!dosis) return "Elige el uso.";
    if (dosis.minimo === null) return "Escribe cuánto producto lleva la dosis.";
    if (!positivo(dosis.minimo)) return "La cantidad de la dosis debe ser un número mayor que 0.";
    if (dosis.por === null) return dosis.medida === "m2" ? "Escribe para cuántos m² es la dosis." : "Escribe en cuántos litros de agua va la dosis.";
    if (!positivo(dosis.por)) return `Los ${dosis.medida === "m2" ? "m²" : "litros"} de la dosis deben ser un número mayor que 0.`;
    if (valor === null) {
      if (alReves) return "Escribe cuánto producto tienes.";
      return dosis.medida === "m2" ? "Escribe cuántos m² vas a tratar." : "Escribe cuántos litros vas a preparar.";
    }
    return positivo(valor) ? null : "Debe ser un número mayor que 0.";
  }

  // La cantidad elegida en un rango no está dentro de él: se advierte, pero se puede usar
  const fueraDeRango = ({ minimo, maximo }, cantidad) => maximo !== null && positivo(cantidad) && (cantidad < minimo || cantidad > maximo);

  // "0,04 L" si el insumo lleva su cuenta en otra unidad compatible; null si no. bodega: la de resumirBodega
  function equivalencia(cantidad, unidad, bodega) {
    if (bodega.queda === null || bodega.unidad === unidad || !sonCompatibles(unidad, bodega.unidad)) return null;
    return textoCantidad(redondear(convertir(cantidad, unidad, bodega.unidad)), bodega.unidad);
  }

  /* ---------- Bodega ---------- */

  // necesita: lo que lleva la mezcla (en un rango sin elegir, el máximo) → { estado, texto }.
  // estado: "alcanza" | "falta" | "sinCuenta" | "otraUnidad"; los dos últimos enlazan a Actualizar bodega
  function alcanzaBodega(necesita, unidad, bodega) {
    if (bodega.queda === null) return { estado: "sinCuenta", texto: "No llevas la cuenta de este insumo en la bodega." };
    const hay = convertir(bodega.queda, bodega.unidad, unidad);
    const quedan = `En bodega quedan ${textoCantidad(bodega.queda, bodega.unidad)}`;
    if (hay === null) return { estado: "otraUnidad", texto: `${quedan}: no se puede comparar con ${unidad}.` };
    const falta = redondear(necesita - hay);
    return falta > 0 ? { estado: "falta", texto: `Faltan ${textoCantidad(falta, unidad)}. ${quedan}.` } : { estado: "alcanza", texto: `${quedan}.` };
  }

  /* ---------- Avisos ---------- */

  const DE_VEREDICTO = {
    soloCasa: "Solo para la casa: nunca en plantas ni animales",
    soloPotreros: "Solo para potreros",
    ultimoRecurso: "Químico de último recurso"
  };

  // Avisos de seguridad del insumo, del más grave al menos. hoy: "AAAA-MM-DD". aMano: la dosis la escribió el usuario.
  // → [{ titulo, texto (o null), grave }]. Nunca impiden calcular
  function avisosDe(insumo, { hoy, aMano = false }) {
    const avisos = [];
    const agregar = (titulo, texto = null, grave = false) => avisos.push({ titulo, texto: texto || null, grave });
    if (insumo.vencimiento && insumo.vencimiento < hoy) agregar("Este insumo está vencido", `Venció el ${formatearFecha(insumo.vencimiento)}.`, true);
    if (insumo.veredicto === "noUsar") agregar("Este insumo está marcado como «No usar»", insumo.comoAplicar, true);
    if (DE_VEREDICTO[insumo.veredicto]) agregar(DE_VEREDICTO[insumo.veredicto], null, insumo.veredicto !== "ultimoRecurso");
    if (insumo.categoriaToxicologica) agregar(`Categoría toxicológica ${insumo.categoriaToxicologica}`);
    // Una etiqueta que dice PELIGRO sin dar el número (Lorsban): se muestra lo que dice
    else if (normalizar(insumo.registro).includes("peligro")) agregar("La etiqueta dice «Peligro»", insumo.registro, true);
    if (insumo.carenciaReentrada) agregar("Carencia y reentrada", insumo.carenciaReentrada);
    if (aMano) agregar("Esta dosis la escribiste tú: compárala con la etiqueta");
    return avisos;
  }

  /* ---------- Mezcla lista para usar ---------- */

  // Una mezcla: { codigoInsumo, uso (null si es a mano), cantidad, unidad, por, medida, preparar }. cantidad: la elegida en la dosis.
  // Con un rango hay que elegirla: sin cantidad → null
  function armarMezcla(insumo, dosis, cantidad, preparar) {
    const elegida = dosis && dosis.maximo === null ? dosis.minimo : cantidad;
    if (!insumo || !dosisValida(dosis) || !positivo(elegida) || !positivo(preparar)) return null;
    return { codigoInsumo: insumo.codigo, uso: dosis.uso, cantidad: elegida, unidad: dosis.unidad, por: dosis.por, medida: dosis.medida, preparar };
  }

  // "2 ml por 1 L (Cítricos)". Con litros, para el lote, que no tiene campo de agua: "2 ml por 1 L (Cítricos) · 8 L de agua"
  function textoDosisUsada({ uso, cantidad, unidad, por, medida }, litros = null) {
    const dosis = textoDosis({ minimo: cantidad, maximo: null, unidad, por, medida });
    const agua = litros !== null && medida === "L" ? ` · ${textoNumero(litros)} L de agua` : "";
    return `${dosis}${uso ? ` (${uso})` : ""}${agua}`;
  }

  // Lo que va a un lugar donde se gastaron esos litros o m² → { cantidadGastada, unidad, aguaLitros (null por m²) }
  const parteDe = ({ cantidad, unidad, por, medida }, gastado) =>
    ({ cantidadGastada: producto(cantidad, por, gastado), unidad, aguaLitros: medida === "L" ? gastado : null });

  // gastado: litros o m² de un lugar. queda: lo que no se ha usado de la mezcla → mensaje de error, o null
  function errorDeParte(gastado, queda, medida) {
    if (!positivo(gastado)) return "Debe ser un número mayor que 0.";
    return gastado > queda ? `De esta mezcla solo quedan ${textoPreparar(queda, medida)}.` : null;
  }

  /* ---------- Favoritas ---------- */

  // "Alisín · Cítricos · 20 L"
  const nombreFavorita = ({ uso, preparar, medida }, { nombre }) => [nombre, uso, textoPreparar(preparar, medida)].filter(Boolean).join(" · ");

  function errorDeFavorita(nombre, favoritas) {
    if (!nombre) return "Escribe un nombre.";
    return favoritas.some((f) => normalizar(f.nombre) === normalizar(nombre)) ? "Ya hay una favorita con ese nombre." : null;
  }

  // La cantidad guardada, en la unidad y por los mismos litros o m² de la dosis de la etiqueta
  const enLaEtiqueta = ({ cantidad, unidad, por }, actual) =>
    Number((convertir(cantidad, unidad, actual.unidad) * (actual.por / por)).toPrecision(12));

  // ¿La dosis guardada sigue en la etiqueta? insumo: undefined si lo borraron → null (todo igual) | "borrado" | "sinUso" | "otraDosis"
  function cambioDeFavorita({ uso, cantidad, unidad, por, medida }, insumo) {
    if (!insumo) return "borrado";
    if (uso === null) return null; // se escribió a mano: no hay con qué compararla
    const actual = (insumo.dosisEtiqueta || []).find((d) => normalizar(d.uso) === normalizar(uso));
    if (!actual) return "sinUso";
    if (actual.medida !== medida || !sonCompatibles(unidad, actual.unidad)) return "otraDosis";
    const guardada = enLaEtiqueta({ cantidad, unidad, por }, actual);
    return guardada < actual.minimo || guardada > (actual.maximo ?? actual.minimo) ? "otraDosis" : null;
  }

  const TEXTOS_CAMBIO = {
    sinUso: "La etiqueta de este insumo ya no tiene ese uso.",
    otraDosis: "La dosis guardada no es la que dice ahora la etiqueta."
  };

  // Lo que se pone en la calculadora al abrirla → { uso, otro, aMano, eleccion, otra, preparar, avisoFavorita (texto, o null) }.
  // Si ya no coincide con la etiqueta, la dosis guardada queda escrita a mano, con su aviso
  function abrirFavorita(favorita, insumo) {
    const { uso, cantidad, unidad, por, medida, preparar } = favorita;
    const cambio = cambioDeFavorita(favorita, insumo);
    const aMano = { minimo: cantidad, unidad, por, medida };
    if (uso === null || cambio) return { uso: null, otro: true, aMano, eleccion: null, otra: null, preparar, avisoFavorita: TEXTOS_CAMBIO[cambio] || null };
    const actual = insumo.dosisEtiqueta.find((d) => normalizar(d.uso) === normalizar(uso));
    const elegida = enLaEtiqueta(favorita, actual);
    const eleccion = actual.maximo === null ? null : elegida === actual.minimo ? "minimo" : elegida === actual.maximo ? "maximo" : "otra";
    return { uso: actual.uso, otro: false, eleccion, otra: eleccion === "otra" ? elegida : null, preparar, avisoFavorita: null };
  }

  Raiz.dosificacion = Raiz.dosificacion || {};
  Raiz.dosificacion.calculo = {
    textoNumero, textoUnidad, textoProducto, textoPreparar, cuantoProducto, paraCuanto, queFalta, fueraDeRango, equivalencia,
    alcanzaBodega, avisosDe, armarMezcla, textoDosisUsada, parteDe, errorDeParte,
    nombreFavorita, errorDeFavorita, cambioDeFavorita, abrirFavorita
  };
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

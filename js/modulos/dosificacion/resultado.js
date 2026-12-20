/* js/modulos/dosificacion/resultado.js
   HTML del resultado de la calculadora: avisos, cuánto producto (o para cuánto alcanza), bodega y cómo preparar. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;
  const { hoyIso } = Raiz.fechas;
  const { dato } = Raiz.componentes;
  const {
    textoNumero, textoProducto, textoPreparar, cuantoProducto, paraCuanto, queFalta, fueraDeRango,
    equivalencia, alcanzaBodega, avisosDe
  } = Raiz.dosificacion.calculo;

  const htmlAvisos = (insumo, aMano) => {
    const avisos = avisosDe(insumo, { hoy: hoyIso(), aMano });
    if (!avisos.length) return "";
    return `<ul class="alertas-ficha avisos-mezcla" aria-label="Avisos">${avisos.map(({ titulo, texto, grave }) =>
      `<li class="${grave ? "alerta-grave" : ""}">${escaparHtml(titulo)}${texto ? `<small>${escaparHtml(texto)}</small>` : ""}</li>`).join("")}</ul>`;
  };

  // grande: lo que se busca. contexto: de dónde sale
  const htmlCifra = (grande, contexto, notas = []) => `
    <p class="resultado-cifra">${escaparHtml(grande)}</p>
    <p class="resultado-contexto">${escaparHtml(contexto)}</p>
    ${notas.filter(Boolean).map((nota) => `<p class="resultado-nota">${escaparHtml(nota)}</p>`).join("")}`;

  function htmlBodega(insumo, necesita, unidad) {
    const { estado, texto } = alcanzaBodega(necesita, unidad, insumo.bodega);
    const enlace = estado === "sinCuenta" || estado === "otraUnidad"
      ? ` <a href="#/insumos/${encodeURIComponent(insumo.codigo)}/bodega">Actualizar bodega</a>` : "";
    return `<p class="${estado === "falta" ? "advertencia" : "resultado-bodega"}">${escaparHtml(texto)}${enlace}</p>`;
  }

  // elegida: la cantidad escogida de la dosis, o null en un rango sin elegir
  function htmlNecesito(insumo, dosis, preparar, elegida) {
    const { unidad, por, medida } = dosis;
    const rango = cuantoProducto(dosis, preparar);
    const deRango = rango.maximo !== null;
    const una = deRango && elegida !== null ? cuantoProducto({ ...dosis, minimo: elegida, maximo: null }, preparar).minimo : null;
    const textoRango = deRango ? `De ${textoNumero(rango.minimo)} a ${textoProducto(rango.maximo, unidad)}` : null;
    const cantidad = una ?? rango.minimo;
    const enCuenta = deRango && una === null
      ? [equivalencia(rango.minimo, unidad, insumo.bodega), equivalencia(rango.maximo, unidad, insumo.bodega)]
      : [equivalencia(cantidad, unidad, insumo.bodega)];
    const textoCuenta = enCuenta[0] && (enCuenta.length === 2 ? `De ${enCuenta[0]} a ${enCuenta[1]}` : `${textoNumero(cantidad)} ${unidad} = ${enCuenta[0]}`);
    const notas = [
      textoCuenta,
      una !== null && `Según la etiqueta van de ${textoNumero(rango.minimo)} a ${textoProducto(rango.maximo, unidad)}.`,
      deRango && una === null && "Es un rango: elige en el paso 2 cuánto vas a usar."
    ];
    const advertencia = deRango && fueraDeRango(dosis, elegida)
      ? `<p class="advertencia">${escaparHtml(`${textoProducto(elegida, unidad)} por ${textoPreparar(por, medida)} está fuera del rango de la etiqueta.`)}</p>` : "";
    return htmlCifra(una === null && deRango ? textoRango : textoProducto(cantidad, unidad), `para ${textoPreparar(preparar, medida)}`, notas)
      + advertencia + htmlBodega(insumo, una ?? rango.maximo ?? rango.minimo, unidad);
  }

  function htmlAlcanza(dosis, tengo) {
    const { conMinimo, conMaximo } = paraCuanto(dosis, tengo);
    const { unidad, medida } = dosis;
    const con = `con ${textoProducto(tengo, unidad)} de producto`;
    if (conMaximo === null) return htmlCifra(`Alcanza para ${textoPreparar(conMinimo, medida)}`, con);
    return htmlCifra(`De ${textoNumero(conMaximo)} a ${textoPreparar(conMinimo, medida)}`, con, [
      `Con la dosis mínima (${textoProducto(dosis.minimo, unidad)}) alcanza para ${textoPreparar(conMinimo, medida)}.`,
      `Con la máxima (${textoProducto(dosis.maximo, unidad)}), para ${textoPreparar(conMaximo, medida)}.`
    ]);
  }

  function htmlComoPreparar({ comoAplicar, precauciones }) {
    if (!comoAplicar && !precauciones) return "";
    return `
      <section class="grupo-ficha">
        <h3>Cómo preparar</h3>
        <dl class="datos-ficha">
          ${comoAplicar ? dato("Cómo aplicar", comoAplicar, { texto: true }) : ""}
          ${precauciones ? dato("Precauciones", precauciones, { texto: true }) : ""}
        </dl>
      </section>`;
  }

  // Con un rango sin elegir todavía no hay mezcla (lista: false)
  const htmlAcciones = (lista) => `
    <div class="resultado-acciones">
      <button type="button" class="boton boton-primario" data-usar-mezcla ${lista ? "" : "disabled"}>Usar en registro</button>
      <button type="button" class="boton" data-guardar-favorita ${lista ? "" : "disabled"}>Guardar como favorita</button>
    </div>`;

  // datos: { insumo, dosis, aMano, alReves, valor, elegida, lista, avisoFavorita }
  function htmlResultado({ insumo, dosis, aMano, alReves, valor, elegida, lista, avisoFavorita }) {
    const falta = queFalta({ insumo, dosis, alReves, valor });
    const cuerpo = falta
      ? `<p class="resultado-falta">${escaparHtml(falta)}</p>`
      : alReves ? htmlAlcanza(dosis, valor) : htmlNecesito(insumo, dosis, valor, elegida);
    return `
      ${avisoFavorita ? `<p class="advertencia aviso-favorita">${escaparHtml(avisoFavorita)}</p>` : ""}
      ${insumo ? htmlAvisos(insumo, aMano) : ""}
      <h2 class="solo-lectores">Resultado</h2>
      <div class="resultado-mezcla" aria-live="polite">${cuerpo}</div>
      ${falta || alReves ? "" : htmlAcciones(lista)}
      ${insumo ? htmlComoPreparar(insumo) : ""}`;
  }

  Raiz.dosificacion.resultado = { htmlResultado };
})(window.Raiz = window.Raiz || {});

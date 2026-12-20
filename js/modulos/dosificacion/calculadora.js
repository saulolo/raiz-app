/* js/modulos/dosificacion/calculadora.js
   Calculadora: producto, uso, cuánto preparar (o cuánto hay) y el resultado, que cambia al escribir.
   Cada paso se vuelve a pintar solo cuando cambia uno anterior, para no perder el foco. */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { campoEnvoltura, grupoOpciones, opcionesLista } = Raiz.componentes;
  const { CATEGORIAS, UNIDADES_DOSIS, MEDIDAS_DOSIS, textoDosis } = Raiz.insumos.modelo;
  const { textoNumero, textoUnidad, armarMezcla } = Raiz.dosificacion.calculo;
  const { htmlResultado } = Raiz.dosificacion.resultado;
  const estado = Raiz.dosificacion.estado;

  const ATAJOS_LITROS = [20, 10, 1];
  const OTRO = "otro";

  /* ---------- Lo elegido ---------- */

  const listaDe = (insumo) => (insumo && insumo.dosisEtiqueta) || [];
  const escribeDosis = (insumo) => Boolean(insumo) && (estado.calculadora.otro || !listaDe(insumo).length);

  // La dosis con la que se calcula, o null si falta elegir el uso
  function dosisActual(insumo) {
    const { uso, aMano } = estado.calculadora;
    if (!insumo) return null;
    if (escribeDosis(insumo)) return { uso: null, maximo: null, nota: null, ...aMano };
    return listaDe(insumo).find((d) => d.uso === uso) || null;
  }

  // La cantidad escogida de la dosis; null en un rango sin elegir o con una cantidad que no sirve
  function cantidadElegida(dosis) {
    const { eleccion, otra } = estado.calculadora;
    if (!dosis) return null;
    if (dosis.maximo === null) return dosis.minimo;
    if (eleccion === "otra") return otra > 0 ? otra : null;
    return eleccion ? dosis[eleccion] : null;
  }

  /* ---------- Pasos ---------- */

  const campoNumero = (nombre, etiqueta, valor, opciones) => campoEnvoltura(nombre, etiqueta,
    `<input id="campo-${nombre}" name="${nombre}" type="number" min="0" step="any" inputmode="decimal" autocomplete="off" value="${valor ?? ""}">`, opciones);

  function opcionesProducto(insumos, elegido) {
    const grupos = Object.entries(CATEGORIAS).map(([clave, { nombre }]) => [nombre, insumos.filter((i) => i.categoria === clave)]);
    return opcionesLista("Elige un producto…", []) + grupos.filter(([, suyos]) => suyos.length).map(([nombre, suyos]) =>
      `<optgroup label="${escaparHtml(nombre)}">${opcionesLista(null, suyos.map((i) => [i.codigo, `${i.nombre} · ${i.codigo}`]), elegido)}</optgroup>`).join("");
  }

  const htmlEtiqueta = (insumo) => (insumo ? `
    ${insumo.presentacion ? `<p>${escaparHtml(insumo.presentacion)}</p>` : ""}
    <p><span class="historial-etiqueta">Dosis de la etiqueta:</span> ${escaparHtml(insumo.dosis || "no está anotada")}</p>` : "");

  const htmlAMano = ({ minimo, unidad, por, medida }) => `
    <fieldset class="dosis-a-mano">
      <legend class="solo-lectores">Dosis escrita a mano</legend>
      ${campoNumero("minimo", "Producto", minimo)}
      ${campoEnvoltura("unidad", "Unidad", `<select id="campo-unidad" name="unidad">${opcionesLista(null, UNIDADES_DOSIS.map((u) => [u, textoUnidad(u)]), unidad)}</select>`)}
      ${campoNumero("por", "En", por)}
      ${campoEnvoltura("medida", "De qué", `<select id="campo-medida" name="medida">${opcionesLista(null, Object.entries(MEDIDAS_DOSIS), medida)}</select>`)}
    </fieldset>`;

  // En un rango la app no elige: mínimo, máximo u otra cantidad
  function htmlRango({ minimo, maximo, unidad, por, medida }) {
    const { eleccion, otra } = estado.calculadora;
    const opciones = { minimo: `El mínimo: ${textoNumero(minimo)} ${textoUnidad(unidad)}`, maximo: `El máximo: ${textoNumero(maximo)} ${textoUnidad(unidad)}`, otra: "Otra cantidad" };
    const cada = `${textoNumero(por)} ${medida === "m2" ? "m²" : "L"}`;
    return grupoOpciones("eleccion", `¿Cuánto vas a usar por cada ${cada}?`, opciones, [eleccion])
      + `<div id="zona-otra-cantidad" ${eleccion === "otra" ? "" : "hidden"}>${campoNumero("otra", `${textoUnidad(unidad)} por cada ${cada}`, otra)}</div>`;
  }

  function htmlUso(insumo) {
    if (!insumo) return `<p class="ayuda">Elige primero el producto.</p>`;
    const { uso, otro, aMano, alReves } = estado.calculadora;
    const lista = listaDe(insumo);
    const opciones = Object.fromEntries(lista.map((d, i) => [`u${i}`, `${d.uso} · ${textoDosis({ ...d, unidad: textoUnidad(d.unidad) })}`]));
    const elegida = otro ? OTRO : `u${lista.findIndex((d) => d.uso === uso)}`;
    const dosis = dosisActual(insumo);
    return `
      ${lista.length ? grupoOpciones("uso", "¿Para qué es?", { ...opciones, [OTRO]: "Otro" }, [elegida])
        : `<p class="ayuda">Este insumo no tiene dosis por uso. Escríbela como la dice la etiqueta.</p>`}
      ${escribeDosis(insumo) ? htmlAMano(aMano) : ""}
      ${dosis && dosis.nota ? `<p class="ayuda">${escaparHtml(dosis.nota)}</p>` : ""}
      ${dosis && dosis.maximo !== null && !alReves ? htmlRango(dosis) : ""}`;
  }

  function htmlCuanto(dosis) {
    const { alReves, preparar, tengo } = estado.calculadora;
    if (!dosis) return `<p class="ayuda">Elige primero el uso.</p>`;
    if (alReves) return campoNumero("tengo", `Producto que tienes, en ${textoUnidad(dosis.unidad)}`, tengo);
    if (dosis.medida === "m2") return campoNumero("preparar", "Metros cuadrados por tratar", preparar);
    return `${campoNumero("preparar", "Litros por preparar", preparar)}
      <div class="atajos-litros" role="group" aria-label="Atajos de litros">
        ${ATAJOS_LITROS.map((n) => `<button type="button" class="boton" data-litros="${n}">${n} L</button>`).join("")}
      </div>`;
  }

  const htmlPaso = (titulo, id, contenido) => `
    <section class="paso-mezcla">
      <h2>${titulo}</h2>
      <div id="${id}">${contenido}</div>
    </section>`;

  /* ---------- Pantalla ---------- */

  // insumos: copias con bodega. alElegir(codigo | null): para que la dirección siga al producto. alUsar(mezcla): "Usar en registro".
  // alGuardar(mezcla, insumo): "Guardar como favorita"
  function pintarCalculadora(zona, insumos, { alElegir, alUsar, alGuardar }) {
    const calc = () => estado.calculadora;
    const insumo = () => insumos.find((i) => i.codigo === calc().codigoInsumo) || null;
    // Desde la última vez pudieron borrar el insumo o quitarle ese uso; lo ilegible se vuelve a escribir
    if (calc().codigoInsumo && !insumo()) estado.calculadora = estado.calculadoraVacia();
    if (calc().uso !== null && !listaDe(insumo()).some((d) => d.uso === calc().uso)) Object.assign(calc(), { uso: null, eleccion: null, otra: null });
    [calc(), calc().aMano].forEach((datos) => Object.keys(datos).forEach((k) => { if (Number.isNaN(datos[k])) datos[k] = null; }));

    zona.innerHTML = `
      <div class="calculadora">
        <form class="tarjeta pasos-mezcla" id="formulario-mezcla" novalidate autocomplete="off">
          ${htmlPaso("1. Producto", "paso-producto", `
            ${campoEnvoltura("producto", "¿Qué vas a usar?", `<select id="campo-producto" name="producto">${opcionesProducto(insumos, calc().codigoInsumo)}</select>`)}
            <div id="etiqueta-producto" class="etiqueta-producto">${htmlEtiqueta(insumo())}</div>`)}
          ${htmlPaso("2. Uso", "paso-uso", htmlUso(insumo()))}
          ${htmlPaso("3. Cuánto", "paso-cuanto", `
            ${grupoOpciones("sentido", "¿Qué quieres saber?", { necesito: "Cuánto producto necesito", alcanza: "Para cuánto me alcanza" }, [calc().alReves ? "alcanza" : "necesito"])}
            <div id="zona-cuanto">${htmlCuanto(dosisActual(insumo()))}</div>`)}
        </form>
        <section class="tarjeta resultado-zona" id="resultado-mezcla" aria-label="Resultado"></section>
      </div>`;

    const formulario = $("#formulario-mezcla", zona);
    const pintarUso = () => { $("#paso-uso", zona).innerHTML = htmlUso(insumo()); };
    const pintarCuanto = () => { $("#zona-cuanto", zona).innerHTML = htmlCuanto(dosisActual(insumo())); };
    const mezcla = () => armarMezcla(insumo(), dosisActual(insumo()), cantidadElegida(dosisActual(insumo())), calc().preparar);
    const pintarResultado = () => {
      const dosis = dosisActual(insumo());
      $("#resultado-mezcla", zona).innerHTML = htmlResultado({
        insumo: insumo(), dosis, aMano: escribeDosis(insumo()), alReves: calc().alReves,
        valor: calc().alReves ? calc().tengo : calc().preparar, elegida: cantidadElegida(dosis),
        lista: Boolean(mezcla()), avisoFavorita: calc().avisoFavorita
      });
    };
    const enfocar = (selector) => { const control = $(selector, zona); if (control) control.focus(); };

    // Otra medida u otra unidad: lo escrito en la anterior ya no vale
    function cambiarDosis(cambio) {
      const antes = dosisActual(insumo());
      cambio();
      const ahora = dosisActual(insumo());
      if (antes && ahora && antes.medida !== ahora.medida) calc().preparar = null;
      if (antes && ahora && antes.unidad !== ahora.unidad) calc().tengo = null;
      pintarCuanto();
    }

    const alCambiar = {
      producto(valor) {
        estado.calculadora = { ...estado.calculadoraVacia(), codigoInsumo: valor || null, alReves: calc().alReves };
        if (insumo() && UNIDADES_DOSIS.includes(insumo().unidad)) calc().aMano.unidad = insumo().unidad;
        $("#etiqueta-producto", zona).innerHTML = htmlEtiqueta(insumo());
        pintarUso();
        pintarCuanto();
        alElegir(calc().codigoInsumo);
      },
      uso(valor) {
        cambiarDosis(() => Object.assign(calc(), { otro: valor === OTRO, uso: valor === OTRO ? null : listaDe(insumo())[Number(valor.slice(1))].uso, eleccion: null, otra: null, avisoFavorita: null }));
        pintarUso();
        enfocar('input[name="uso"]:checked');
      },
      unidad: (valor) => cambiarDosis(() => { calc().aMano.unidad = valor; }),
      medida: (valor) => cambiarDosis(() => { calc().aMano.medida = valor; }),
      sentido(valor) {
        calc().alReves = valor === "alcanza";
        pintarUso(); // el rango solo se elige para saber cuánto producto va
        pintarCuanto();
      },
      eleccion(valor) {
        calc().eleccion = valor;
        $("#zona-otra-cantidad", zona).hidden = valor !== "otra";
        if (valor === "otra") enfocar("#campo-otra");
      }
    };

    formulario.addEventListener("submit", (e) => e.preventDefault());
    formulario.addEventListener("change", ({ target }) => {
      if (!alCambiar[target.name]) return;
      alCambiar[target.name](target.value);
      pintarResultado();
    });
    formulario.addEventListener("input", ({ target }) => {
      if (target.type !== "number") return;
      const valor = target.validity.badInput ? NaN : target.value === "" ? null : Number(target.value);
      (target.name === "minimo" || target.name === "por" ? calc().aMano : calc())[target.name] = valor;
      pintarResultado();
    });
    formulario.addEventListener("click", ({ target }) => {
      const atajo = target.closest("[data-litros]");
      if (!atajo) return;
      calc().preparar = Number(atajo.dataset.litros);
      $("#campo-preparar", zona).value = atajo.dataset.litros;
      pintarResultado();
    });
    $("#resultado-mezcla", zona).addEventListener("click", ({ target }) => {
      if (target.closest("[data-usar-mezcla]")) alUsar(mezcla());
      else if (target.closest("[data-guardar-favorita]")) alGuardar(mezcla(), insumo());
    });
    pintarResultado();
  }

  Raiz.dosificacion.calculadora = { pintarCalculadora };
})(window.Raiz = window.Raiz || {});

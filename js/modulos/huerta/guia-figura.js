/* js/modulos/huerta/guia-figura.js
   Figura de una guía de huerto con sus etiquetas (estilos recuadros, columna y medidas) y ampliar a pantalla completa.
   Cada etiqueta está una sola vez en el HTML: según el ancho de la figura (@container) es un recuadro, un texto en
   columna o un renglón de la lista numerada. Las líneas se dibujan aquí, con el tamaño real de cada recuadro. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;

  const SVG = "http://www.w3.org/2000/svg";
  const SEPARACION_COLUMNA = 6; // px entre dos textos de la columna

  const fraccion = (n) => Number(n).toFixed(4);
  const posicion = ([x, y]) => `--x: ${fraccion(x)}; --y: ${fraccion(y)}`;

  // Imagen con su espacio reservado y el botón que la amplía. Encima van los puntos y las cotas.
  // La imagen lleva .foto-grande.foto-insumo para que foto-ampliada.js la abra a pantalla completa; el botón la tapa,
  // así que el mouse nunca pasa por ella y no sale la foto flotante
  function htmlImagen({ imagen, ancho, alto, alt }, carpeta, encima = "") {
    return `
      <div class="guia-marco" style="aspect-ratio: ${Number(ancho)} / ${Number(alto)}">
        <img class="guia-imagen foto-grande foto-insumo" src="${escaparHtml(carpeta + imagen)}" alt="${escaparHtml(alt)}"
          width="${Number(ancho)}" height="${Number(alto)}" data-icono="brote">
        <button type="button" class="guia-ampliar" aria-label="${escaparHtml(`Ampliar: ${alt}`)}"></button>
        ${encima}
      </div>`;
  }

  // Línea punteada de cada cota, en las coordenadas de la imagen
  const lineasCotas = (cotas, ancho, alto) => `
    <svg class="guia-lineas-cotas" viewBox="0 0 ${Number(ancho)} ${Number(alto)}" preserveAspectRatio="none" aria-hidden="true">
      ${cotas.map(({ desde, hasta }) => `
        <line x1="${desde[0] * ancho}" y1="${desde[1] * alto}" x2="${hasta[0] * ancho}" y2="${hasta[1] * alto}" vector-effect="non-scaling-stroke"/>
        <circle cx="${desde[0] * ancho}" cy="${desde[1] * alto}" r="7"/><circle cx="${hasta[0] * ancho}" cy="${hasta[1] * alto}" r="7"/>`).join("")}
    </svg>`;

  // La medida va en el centro de la cota
  const htmlCotas = (cotas, htmlTexto) => `
    <ul class="guia-cotas">
      ${cotas.map(({ texto, desde, hasta }) => `
        <li style="${posicion([(desde[0] + hasta[0]) / 2, (desde[1] + hasta[1]) / 2])}">${htmlTexto(texto)}</li>`).join("")}
    </ul>`;

  // Puntos sobre la imagen: pequeños con los recuadros y numerados con la lista. Solo dibujo: el texto está en la lista
  const htmlPuntos = (etiquetas) => etiquetas.map((e, i) => `
    <span class="guia-punto" style="${posicion(e.punto)}" aria-hidden="true">${i + 1}</span>`).join("");

  const htmlEtiquetas = (etiquetas, htmlTexto) => `
    <ol class="guia-etiquetas">
      ${etiquetas.map((e, i) => `
        <li${e.recuadro ? ` style="${posicion(e.recuadro)}"` : ""}>
          <span class="guia-etiqueta-numero" aria-hidden="true">${i + 1}</span>
          <span class="guia-etiqueta-texto"><strong>${htmlTexto(e.titulo)}</strong>${e.detalle ? `<span>${htmlTexto(e.detalle)}</span>` : ""}</span>
        </li>`).join("")}
    </ol>`;

  // b: bloque figura de la guía. htmlTexto llega de guia-bloques.js
  function htmlFigura(b, { carpeta, htmlTexto }) {
    const etiquetas = b.etiquetas || [];
    const cotas = b.cotas || [];
    const estilo = b.estilo || "sola";
    const encima = (cotas.length ? lineasCotas(cotas, b.ancho, b.alto) + htmlCotas(cotas, htmlTexto) : "") + htmlPuntos(etiquetas);
    return `
      <figure class="guia-figura guia-figura-${escaparHtml(estilo)}${b.lado ? ` guia-lado-${escaparHtml(b.lado)}` : ""}">
        <div class="guia-figura-caja" style="--ancho: ${Number(b.ancho)}">
          <div class="guia-figura-interior">
            ${htmlImagen(b, carpeta, encima)}
            ${etiquetas.length ? htmlEtiquetas(etiquetas, htmlTexto) : ""}
            ${etiquetas.length ? `<svg class="guia-lineas" aria-hidden="true"></svg>` : ""}
          </div>
        </div>
        ${b.pie ? `<figcaption>${htmlTexto(b.pie)}</figcaption>` : ""}
      </figure>`;
  }

  /* ---------- Líneas y columna (solo cuando las etiquetas van sobre la figura) ---------- */
  const relativo = (caja, r) => ({ izquierda: r.left - caja.left, arriba: r.top - caja.top, derecha: r.right - caja.left, abajo: r.bottom - caja.top });

  // Dónde toca la línea al recuadro: al lado más cercano, a media altura; si el punto está encima o debajo, arriba o abajo
  function bordeRecuadro(punto, r) {
    const medio = (r.arriba + r.abajo) / 2;
    if (punto.x < r.izquierda) return [r.izquierda, medio];
    if (punto.x > r.derecha) return [r.derecha, medio];
    return [punto.x, punto.y < r.arriba ? r.arriba : r.abajo];
  }

  // Los textos de la columna van a la altura de su punto, sin montarse: si no caben, bajan
  function ubicarColumna(items, puntos, marco) {
    let piso = 0;
    items.forEach((li, i) => {
      const alto = li.offsetHeight;
      const arriba = Math.max(piso, puntos[i].y - alto / 2);
      li.style.top = `${arriba}px`;
      piso = arriba + alto + SEPARACION_COLUMNA;
    });
    // Si el último se sale por abajo, todo sube lo que haga falta
    const sobra = piso - SEPARACION_COLUMNA - marco.height;
    if (sobra > 0) items.forEach((li) => { li.style.top = `${Math.max(0, parseFloat(li.style.top) - sobra)}px`; });
  }

  // caja: el contenedor de la figura (@container). Las líneas se miden contra su interior, que es donde va el svg
  function dibujar(caja) {
    const interior = caja.querySelector(".guia-figura-interior");
    const svg = caja.querySelector(".guia-lineas");
    const lista = caja.querySelector(".guia-etiquetas");
    if (!interior || !svg || !lista) return;
    svg.replaceChildren();
    const items = [...lista.children];
    // El CSS dice si las etiquetas van sobre la figura (figura ancha y con imagen) o en la lista de abajo
    const sobreLaFigura = getComputedStyle(lista).getPropertyValue("--guia-sobre-figura").trim() === "si";
    if (!sobreLaFigura) { items.forEach((li) => li.style.removeProperty("top")); return; }

    const rCaja = interior.getBoundingClientRect();
    const marco = relativo(rCaja, caja.querySelector(".guia-marco").getBoundingClientRect());
    marco.width = marco.derecha - marco.izquierda;
    marco.height = marco.abajo - marco.arriba;
    const puntos = [...caja.querySelectorAll(".guia-punto")].map((p) => {
      const r = relativo(rCaja, p.getBoundingClientRect());
      return { x: (r.izquierda + r.derecha) / 2, y: (r.arriba + r.abajo) / 2 };
    });
    const enColumna = caja.closest(".guia-figura-columna");
    if (enColumna) ubicarColumna(items, puntos.map((p) => ({ y: p.y - marco.arriba })), marco);

    svg.setAttribute("viewBox", `0 0 ${rCaja.width} ${rCaja.height}`);
    items.forEach((li, i) => {
      const r = relativo(rCaja, li.getBoundingClientRect());
      const p = puntos[i];
      const linea = document.createElementNS(SVG, "polyline");
      let trazo;
      if (enColumna) {
        const y = (r.arriba + r.abajo) / 2;
        const borde = enColumna.classList.contains("guia-lado-izquierda") ? r.derecha + 4 : r.izquierda - 4;
        const codo = borde + (enColumna.classList.contains("guia-lado-izquierda") ? 14 : -14);
        trazo = [[p.x, p.y], [codo, y], [borde, y]];
      } else {
        trazo = [[p.x, p.y], bordeRecuadro(p, r)];
      }
      linea.setAttribute("points", trazo.map((xy) => xy.map((n) => n.toFixed(1)).join(",")).join(" "));
      svg.appendChild(linea);
    });
  }

  /* ---------- Ampliar ---------- */
  // El botón de la imagen o una etiqueta: le pasa el clic a la imagen, que foto-ampliada.js abre a pantalla completa
  function alTocar(e) {
    const origen = e.target.closest(".guia-ampliar, .guia-etiquetas li");
    if (!origen) return;
    const img = origen.closest(".guia-figura-caja, .guia-marco").querySelector("img.guia-imagen.foto-insumo");
    if (img) img.click();
  }

  // contenedor: el elemento de la guía, que se crea de nuevo con cada pintada
  function montarFiguras(contenedor) {
    contenedor.addEventListener("click", alTocar);
    const vigia = new ResizeObserver((entradas) => {
      if (!contenedor.isConnected) { vigia.disconnect(); return; }
      entradas.forEach((e) => dibujar(e.target));
    });
    contenedor.querySelectorAll(".guia-figura-caja").forEach((caja) => vigia.observe(caja));
    // Si una imagen falta, foto.js ya la cambió por el ícono (escucha antes, en document) y las etiquetas pasan a la lista
    contenedor.addEventListener("error", () => {
      requestAnimationFrame(() => contenedor.querySelectorAll(".guia-figura-caja").forEach(dibujar));
    }, true);
  }

  Raiz.huerta = Raiz.huerta || {};
  Raiz.huerta.guiaFigura = { htmlImagen, htmlFigura, montarFiguras };
})(window.Raiz = window.Raiz || {});

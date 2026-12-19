/* js/componentes/posicion-flotante.js
   PURO: tamaño y posición de la foto flotante junto a su miniatura, sin salirse de la ventana. */
(function (Raiz) {
  "use strict";

  const MAXIMO = { ancho: 480, alto: 640 }; // el de las listas
  const MARGEN = 12;     // distancia mínima a los bordes de la ventana
  const SEPARACION = 12; // distancia a la miniatura

  const acotar = (valor, minimo, maximo) => Math.max(minimo, Math.min(valor, maximo));

  // miniatura: { izquierda, arriba, ancho, alto } en la ventana; foto (tamaño real), ventana y maximo: { ancho, alto }
  function ubicarFlotante(miniatura, foto, ventana, maximo = MAXIMO) {
    // Completa y en proporción; nunca más grande que su tamaño real
    const escala = Math.min(
      1,
      maximo.ancho / foto.ancho,
      maximo.alto / foto.alto,
      (ventana.ancho - 2 * MARGEN) / foto.ancho,
      (ventana.alto - 2 * MARGEN) / foto.alto
    );
    const ancho = Math.round(foto.ancho * escala);
    const alto = Math.round(foto.alto * escala);

    // A la derecha; si no cabe, al lado con más espacio
    const finMiniatura = miniatura.izquierda + miniatura.ancho;
    const espacioDerecha = ventana.ancho - MARGEN - (finMiniatura + SEPARACION);
    const espacioIzquierda = miniatura.izquierda - SEPARACION - MARGEN;
    const vaDerecha = ancho <= espacioDerecha || espacioDerecha >= espacioIzquierda;
    const izquierda = vaDerecha ? finMiniatura + SEPARACION : miniatura.izquierda - SEPARACION - ancho;
    const arriba = miniatura.arriba + miniatura.alto / 2 - alto / 2;

    return {
      izquierda: acotar(Math.round(izquierda), MARGEN, ventana.ancho - MARGEN - ancho),
      arriba: acotar(Math.round(arriba), MARGEN, ventana.alto - MARGEN - alto),
      ancho,
      alto
    };
  }

  Raiz.componentes = Raiz.componentes || {};
  Raiz.componentes.ubicarFlotante = ubicarFlotante;
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

/* js/componentes/vista-zoom.js
   PURO: acercar, mover y limitar una foto centrada en la ventana. Una vista es { escala, x, y }: la escala sobre el tamaño
   con que la foto cabe completa, y lo que se corre desde el centro, en píxeles. */
(function (Raiz) {
  "use strict";

  const ZOOM_MAXIMO = 4;
  const VISTA_INICIAL = { escala: 1, x: 0, y: 0 };

  const acotar = (valor, minimo, maximo) => Math.max(minimo, Math.min(valor, maximo));

  // La foto no se aleja de sus bordes; si en un sentido cabe completa, queda centrada.
  // foto: { ancho, alto } con escala 1. ventana: { ancho, alto }
  function limitarVista({ escala, x, y }, foto, ventana) {
    const e = acotar(escala, 1, ZOOM_MAXIMO);
    const sobraX = Math.max(0, (foto.ancho * e - ventana.ancho) / 2);
    const sobraY = Math.max(0, (foto.alto * e - ventana.alto) / 2);
    // + 0 convierte -0 en 0
    return { escala: e, x: acotar(x, -sobraX, sobraX) + 0, y: acotar(y, -sobraY, sobraY) + 0 };
  }

  // Cambia la escala dejando quieto lo que está en el punto (medido desde el centro de la ventana)
  function acercarVista(vista, escala, punto, foto, ventana) {
    const e = acotar(escala, 1, ZOOM_MAXIMO);
    const razon = e / vista.escala;
    return limitarVista({
      escala: e,
      x: punto.x - (punto.x - vista.x) * razon,
      y: punto.y - (punto.y - vista.y) * razon
    }, foto, ventana);
  }

  const moverVista = (vista, dx, dy, foto, ventana) =>
    limitarVista({ escala: vista.escala, x: vista.x + dx, y: vista.y + dy }, foto, ventana);

  Raiz.componentes = Raiz.componentes || {};
  Object.assign(Raiz.componentes, { ZOOM_MAXIMO, VISTA_INICIAL, limitarVista, acercarVista, moverVista });
  // globalThis: el archivo no depende del navegador
})(globalThis.Raiz = globalThis.Raiz || {});

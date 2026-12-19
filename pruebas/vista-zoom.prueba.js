/* pruebas/vista-zoom.prueba.js
   Zoom de la foto en pantalla completa: acercar a un punto, mover y límites (SPEC 07). */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const { ZOOM_MAXIMO, VISTA_INICIAL, acercarVista, moverVista } = Raiz.componentes;

  const FOTO = { ancho: 400, alto: 800 };
  const VENTANA = { ancho: 1000, alto: 800 };
  const acercar = (vista, escala, punto) => acercarVista(vista, escala, punto, FOTO, VENTANA);

  describir("Zoom de la foto", () => {
    probar("acerca dejando quieto el punto del cursor", () => {
      const v = acercar(VISTA_INICIAL, 4, { x: 100, y: 200 });
      esperarQue(v).seaIgualA({ escala: 4, x: -300, y: -600 });
      // El punto de la foto que estaba en (100, 200) sigue allí
      esperarQue([100 * v.escala + v.x, 200 * v.escala + v.y]).seaIgualA([100, 200]);
    });
    probar("no pasa del máximo ni baja de la foto completa", () => {
      esperarQue(acercar(VISTA_INICIAL, 50, { x: 0, y: 0 }).escala).sea(ZOOM_MAXIMO);
      esperarQue(acercar({ escala: 3, x: 50, y: 400 }, 0.2, { x: 80, y: 90 })).seaIgualA(VISTA_INICIAL);
    });
    probar("si cabe a lo ancho, queda centrada en ese sentido", () => {
      esperarQue(acercar(VISTA_INICIAL, 2, { x: 100, y: 200 })).seaIgualA({ escala: 2, x: 0, y: -200 });
    });
    probar("al mover no se pasa de los bordes", () => {
      const v = moverVista({ escala: 4, x: 0, y: 0 }, 9999, -9999, FOTO, VENTANA);
      esperarQue(v).seaIgualA({ escala: 4, x: 300, y: -1200 });
    });
    probar("sin acercar no se mueve", () => {
      esperarQue(moverVista(VISTA_INICIAL, 50, 50, FOTO, VENTANA)).seaIgualA(VISTA_INICIAL);
    });
  });
})();

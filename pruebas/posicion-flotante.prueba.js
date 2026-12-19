/* pruebas/posicion-flotante.prueba.js
   Tamaño y posición de la foto flotante (casos de SPEC 07). */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const { ubicarFlotante } = Raiz.componentes;

  const ARBOL = { ancho: 567, alto: 1280 };
  const VENTANA = { ancho: 1440, alto: 900 };
  const miniatura = (izquierda, arriba) => ({ izquierda, arriba, ancho: 48, alto: 48 });
  const tamano = ({ ancho, alto }) => ({ ancho, alto });

  describir("Foto flotante: tamaño", () => {
    probar("la foto de un árbol queda de 284 × 640", () => {
      esperarQue(tamano(ubicarFlotante(miniatura(300, 400), ARBOL, VENTANA))).seaIgualA({ ancho: 284, alto: 640 });
    });
    probar("una foto horizontal llega a 480 de ancho", () => {
      esperarQue(tamano(ubicarFlotante(miniatura(300, 400), { ancho: 1280, alto: 960 }, VENTANA))).seaIgualA({ ancho: 480, alto: 360 });
    });
    probar("una foto pequeña no se estira", () => {
      esperarQue(tamano(ubicarFlotante(miniatura(300, 400), { ancho: 200, alto: 150 }, VENTANA))).seaIgualA({ ancho: 200, alto: 150 });
    });
    probar("en una ventana de 1280 × 600 cabe con 12 px de margen", () => {
      const r = ubicarFlotante(miniatura(300, 280), ARBOL, { ancho: 1280, alto: 600 });
      esperarQue(r).seaIgualA({ izquierda: 360, arriba: 12, ancho: 255, alto: 576 });
    });
    probar("con otro máximo (la ficha) llega casi al alto de la ventana", () => {
      const ficha = { izquierda: 903, arriba: 84, ancho: 502, alto: 340 };
      esperarQue(ubicarFlotante(ficha, ARBOL, VENTANA, { ancho: 960, alto: 960 })).seaIgualA({ izquierda: 503, arriba: 12, ancho: 388, alto: 876 });
    });
    probar("en una ventana angosta se reduce al ancho disponible", () => {
      const r = ubicarFlotante(miniatura(100, 400), { ancho: 1280, alto: 960 }, { ancho: 324, alto: 900 });
      esperarQue([r.izquierda, r.ancho, r.alto]).seaIgualA([12, 300, 225]);
    });
  });

  describir("Foto flotante: posición", () => {
    probar("va a la derecha, a 12 px y centrada con la miniatura", () => {
      const r = ubicarFlotante(miniatura(300, 426), ARBOL, VENTANA);
      esperarQue([r.izquierda, r.arriba]).seaIgualA([360, 130]);
    });
    probar("si cabe justo a la derecha, se queda a la derecha", () => {
      // 1440 - 12 de margen - 284 de foto - 12 de separación - 48 de miniatura = 1084
      esperarQue(ubicarFlotante(miniatura(1084, 400), ARBOL, VENTANA).izquierda).sea(1144);
    });
    probar("si no cabe a la derecha, va a la izquierda", () => {
      esperarQue(ubicarFlotante(miniatura(1085, 400), ARBOL, VENTANA).izquierda).sea(1085 - 12 - 284);
    });
    probar("si no cabe en ningún lado, va al de más espacio sin salirse", () => {
      const ventana = { ancho: 500, alto: 900 };
      esperarQue(ubicarFlotante(miniatura(200, 400), ARBOL, ventana).izquierda).sea(500 - 12 - 284);
      esperarQue(ubicarFlotante(miniatura(260, 400), ARBOL, ventana).izquierda).sea(12);
    });
    probar("la primera y la última fila no se salen de la ventana", () => {
      esperarQue(ubicarFlotante(miniatura(300, 0), ARBOL, VENTANA).arriba).sea(12);
      esperarQue(ubicarFlotante(miniatura(300, 850), ARBOL, VENTANA).arriba).sea(900 - 12 - 640);
    });
  });
})();

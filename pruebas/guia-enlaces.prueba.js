/* pruebas/guia-enlaces.prueba.js
   Referencias de las guías: los enlaces que guarda el usuario (funciones puras de guia-modelo.js). */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const { normalizarUrl, urlSegura, dominioDe, esVideo, enlacesDe, validarEnlace, siguienteIdEnlace,
    agregarEnlace, cambiarEnlace, quitarEnlace } = Raiz.huerta.guiaModelo;

  const AHORA = "2026-12-20T10:00:00";
  const VIDEO = "https://www.youtube.com/watch?v=abc123";

  describir("Referencias: enlaces", () => {
    probar("normalizarUrl le pone https:// a lo que no trae protocolo", () => {
      esperarQue(normalizarUrl("youtube.com/watch?v=x")).sea("https://youtube.com/watch?v=x");
      esperarQue(normalizarUrl("  http://finca.co  ")).sea("http://finca.co");
      esperarQue(normalizarUrl("")).seaNulo();
      esperarQue(normalizarUrl(null)).seaNulo();
    });
    probar("solo sirven http y https con un dominio", () => {
      esperarQue(urlSegura(VIDEO)).seaVerdadero();
      esperarQue(urlSegura("http://huerta.co/guia")).seaVerdadero();
      esperarQue(urlSegura("javascript:alert(1)")).seaFalso();
      esperarQue(urlSegura("file:///C:/video.mp4")).seaFalso();
      esperarQue(urlSegura("https://localhost")).seaFalso();
      esperarQue(urlSegura("https://")).seaFalso();
    });
    probar("dominioDe quita www y m; esVideo reconoce YouTube y Vimeo", () => {
      esperarQue(dominioDe(VIDEO)).sea("youtube.com");
      esperarQue(dominioDe("https://m.youtube.com/watch?v=x")).sea("youtube.com");
      esperarQue(dominioDe("javascript:x")).seaNulo();
      esperarQue(esVideo("https://youtu.be/abc")).seaVerdadero();
      esperarQue(esVideo("https://vimeo.com/123")).seaVerdadero();
      esperarQue(esVideo("https://music.youtube.com/watch?v=x")).seaVerdadero();
      esperarQue(esVideo("https://notyoutube.com/x")).seaFalso();
      esperarQue(esVideo("https://agrosavia.co/huertas")).seaFalso();
    });
    probar("enlacesDe lee la guía pedida y salta lo dañado", () => {
      const valor = { "mesa-cultivo": [{ id: 1, titulo: "A", url: VIDEO }, null, { id: 2, titulo: 5 }], otra: [{ id: 1, titulo: "B", url: VIDEO }] };
      esperarQue(enlacesDe(valor, "mesa-cultivo")).seaIgualA([{ id: 1, titulo: "A", url: VIDEO }]);
      esperarQue(enlacesDe(valor, "bancal-madera")).seaIgualA([]);
      esperarQue(enlacesDe(null, "mesa-cultivo")).seaIgualA([]);
      esperarQue(enlacesDe({ "mesa-cultivo": "x" }, "mesa-cultivo")).seaIgualA([]);
    });
    probar("validarEnlace pide nombre y un enlace que sirva, sin repetir", () => {
      const lista = [{ id: 1, titulo: "A", url: VIDEO }];
      esperarQue(validarEnlace({ titulo: "Armar la mesa", url: "https://youtu.be/x" }, lista)).seaIgualA({});
      esperarQue(validarEnlace({ titulo: null, url: null }, lista)).seaIgualA({ titulo: "Escribe el nombre.", url: "Pega el enlace." });
      esperarQue(validarEnlace({ titulo: "x".repeat(121), url: "https://youtu.be/x" }, lista).titulo).sea("Máximo 120 caracteres.");
      esperarQue(validarEnlace({ titulo: "Malo", url: "javascript:alert(1)" }, lista).url).contenga("no sirve");
      esperarQue(validarEnlace({ titulo: "Otro", url: VIDEO }, lista).url).sea("Ese enlace ya está en la lista.");
      // Al corregirlo, su propio enlace no cuenta como repetido
      esperarQue(validarEnlace({ titulo: "Otro nombre", url: VIDEO }, lista, 1)).seaIgualA({});
    });
    probar("agregar, cambiar y quitar no tocan las otras guías", () => {
      const otra = [{ id: 1, titulo: "B", url: "https://vimeo.com/1" }];
      let valor = agregarEnlace({ otra }, "mesa-cultivo", { titulo: "A", url: VIDEO }, AHORA);
      esperarQue(valor["mesa-cultivo"]).seaIgualA([{ id: 1, titulo: "A", url: VIDEO, creado: AHORA }]);
      valor = agregarEnlace(valor, "mesa-cultivo", { titulo: "C", url: "https://youtu.be/c" }, AHORA);
      esperarQue(valor["mesa-cultivo"].map((e) => e.id)).seaIgualA([1, 2]);
      valor = cambiarEnlace(valor, "mesa-cultivo", 1, { titulo: "A2", url: VIDEO });
      esperarQue(valor["mesa-cultivo"][0]).seaIgualA({ id: 1, titulo: "A2", url: VIDEO, creado: AHORA });
      valor = quitarEnlace(valor, "mesa-cultivo", 1);
      esperarQue(valor["mesa-cultivo"].map((e) => e.titulo)).seaIgualA(["C"]);
      esperarQue(valor.otra).seaIgualA(otra);
    });
    probar("un id borrado no se reutiliza mientras quede uno mayor", () => {
      esperarQue(siguienteIdEnlace([])).sea(1);
      esperarQue(siguienteIdEnlace([{ id: 2 }, { id: 5 }])).sea(6);
    });
  });
})();

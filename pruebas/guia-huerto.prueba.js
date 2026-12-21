/* pruebas/guia-huerto.prueba.js
   Guía de la mesa de cultivo: funciones puras de guia-modelo.js y conteos del manual (casos de SPEC 10). */
(function () {
  "use strict";
  const { describir, probar, esperarQue } = MiniPruebas;
  const { partirTexto, clavesSecciones, textoPlano } = Raiz.huerta.guiaModelo;
  const guia = GUIA_MESA_CULTIVO;

  // Todos los bloques de la guía, también los que van dentro de grupos y columnas
  function todosLosBloques() {
    const lista = [];
    const entrar = (b) => {
      lista.push(b);
      if (b.tipo === "grupo") b.bloques.forEach(entrar);
      if (b.tipo === "columnas") b.columnas.forEach((c) => c.forEach(entrar));
    };
    guia.introduccion.forEach(entrar);
    guia.secciones.forEach((s) => s.bloques.forEach(entrar));
    return lista;
  }
  const bloques = todosLosBloques();
  const deTipo = (tipo) => bloques.filter((b) => b.tipo === tipo);
  const listas = (estilo) => deTipo("lista").filter((b) => b.estilo === estilo);
  const figuras = deTipo("figura");

  // Todos los textos que pueden llevar marcas
  function todosLosTextos() {
    const textos = [guia.portada.titulo, guia.portada.subtitulo];
    for (const b of bloques) {
      switch (b.tipo) {
        case "parrafo": case "subtitulo": textos.push(b.texto); break;
        case "tabla": textos.push(...b.columnas, ...b.filas.flat()); break;
        case "lista": textos.push(b.titulo || null, ...b.items); break;
        case "fichas": textos.push(...b.items); break;
        case "pasos": textos.push(b.titulo || null); b.items.forEach((i) => textos.push(i.titulo, ...i.parrafos)); break;
        case "recomendacion": case "advertencia": case "nota": textos.push(b.titulo, b.texto); break;
        case "figura": b.etiquetas.forEach((e) => textos.push(e.titulo, e.detalle)); (b.cotas || []).forEach((c) => textos.push(c.texto)); textos.push(b.pie); break;
        case "rotacion": b.grupos.forEach((g) => textos.push(g.titulo, g.texto)); break;
        case "chequeo": textos.push(b.titulo, b.encabezado, ...b.items); break;
        case "referencia": textos.push(b.titulo, b.texto); b.datos.forEach((d) => textos.push(d.valor, d.nombre)); break;
        case "leyenda": b.items.forEach((i) => textos.push(i.muestra, i.texto)); break;
      }
    }
    return textos.filter((t) => t !== null);
  }

  describir("Guía: partirTexto", () => {
    probar("separa texto, negrilla y cursiva, en orden", () => {
      esperarQue(partirTexto("Es un **cajón**, *muy* firme.")).seaIgualA([
        { tipo: "texto", texto: "Es un " }, { tipo: "negrilla", texto: "cajón" }, { tipo: "texto", texto: ", " },
        { tipo: "cursiva", texto: "muy" }, { tipo: "texto", texto: " firme." }
      ]);
    });
    probar("un texto sin marcas queda entero", () => {
      esperarQue(partirTexto("Riego")).seaIgualA([{ tipo: "texto", texto: "Riego" }]);
    });
    probar("sin texto da una lista vacía", () => {
      esperarQue(partirTexto(null)).seaIgualA([]);
      esperarQue(partirTexto("")).seaIgualA([]);
    });
    probar("no toma por marca las comillas de pulgadas ni un corchete", () => {
      esperarQue(partirTexto("Tubo de ½\" [F3]")).seaIgualA([{ tipo: "texto", texto: "Tubo de ½\" [F3]" }]);
    });
    probar("el HTML queda como texto, para escaparlo al pintar", () => {
      esperarQue(partirTexto("<b>x</b>")).seaIgualA([{ tipo: "texto", texto: "<b>x</b>" }]);
    });
  });

  describir("Guía: textoPlano y secciones", () => {
    probar("textoPlano quita las marcas", () => {
      esperarQue(textoPlano("**Cero agacharse:** de *pie*.")).sea("Cero agacharse: de pie.");
      esperarQue(textoPlano("  Caléndula ·   repollo ")).sea("Caléndula · repollo");
    });
    probar("las secciones van en el orden del manual", () => {
      esperarQue(clavesSecciones(guia)).seaIgualA(["que-es", "medidas", "materiales", "construccion", "lombrices", "relleno",
        "riego", "cubierta", "siembra", "mantenimiento", "peso", "chequeo", "referencias", "fuentes"]);
    });
    probar("las secciones tienen número del 1 al 12, y Referencias y Fuentes no", () => {
      esperarQue(guia.secciones.map((s) => s.numero)).seaIgualA([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, null, null]);
    });
    probar("solo Cubierta tiene otro título en el índice", () => {
      esperarQue(guia.secciones.filter((s) => s.tituloIndice).map((s) => s.tituloIndice)).seaIgualA(["Cubierta con arcos (mini invernadero)"]);
    });
  });

  describir("Guía: contenido del manual", () => {
    probar("es la guía de la mesa de cultivo, que existe en el catálogo", () => {
      esperarQue(guia.subtipo).sea("mesa-cultivo");
      esperarQue(TIPOS_HUERTO.some((t) => t.subtipos.some((s) => s.clave === guia.subtipo && s.disponible))).seaVerdadero();
    });
    probar("12 figuras más la imagen de la portada, con 12 archivos", () => {
      esperarQue(figuras.length).sea(12);
      esperarQue(guia.portada.imagen.imagen).sea("portada.jpg");
      esperarQue(new Set([guia.portada.imagen.imagen, ...figuras.map((f) => f.imagen)]).size).sea(12);
    });
    probar("4 tablas, 19 pasos, 8 recomendaciones, 6 advertencias y 2 notas", () => {
      esperarQue(deTipo("tabla").length).sea(4);
      esperarQue(deTipo("pasos").reduce((n, b) => n + b.items.length, 0)).sea(19);
      esperarQue(deTipo("recomendacion").length).sea(8);
      esperarQue(deTipo("advertencia").length).sea(6);
      esperarQue(deTipo("nota").length).sea(2);
    });
    probar("21 renglones de compras, 18 de chequeo, 9 errores y 12 fuentes", () => {
      esperarQue(listas("compras").reduce((n, b) => n + b.items.length, 0)).sea(21);
      esperarQue(deTipo("chequeo")[0].items.length).sea(18);
      esperarQue(listas("numerada").find((l) => l.items.length !== 7).items.length).sea(9);
      esperarQue(guia.fuentes.map((f) => f.codigo)).seaIgualA(["F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12"]);
    });
    probar("ningún texto lleva códigos de fuente: las fuentes van solo al final", () => {
      esperarQue(todosLosTextos().filter((t) => /\[F\d+\]/.test(t))).seaIgualA([]);
      esperarQue(guia.secciones.at(-1).bloques.some((b) => b.tipo === "fuentes")).seaVerdadero();
      esperarQue(guia.secciones.at(-2).bloques.map((b) => b.tipo)).seaIgualA(["parrafo", "enlaces"]);
      esperarQue(guia.fuentes.find((f) => f.codigo === "F3").texto).sea("Bomba de Agua, \"Huerto elevado: guía paso a paso\". bombadeagua.es");
    });
    probar("la tabla de madera trae las 6 opciones de la finca, con su recomendación debajo", () => {
      const materiales = guia.secciones.find((s) => s.clave === "materiales").bloques;
      const i = materiales.findIndex((b) => b.tipo === "tabla");
      esperarQue(materiales[i].filas.map((f) => textoPlano(f[0]))).seaIgualA(["Pino pátula inmunizado", "Ciprés", "Eucalipto inmunizado",
        "Guadua inmunizada", "Teca, chanul, guayacán, sapán o nazareno", "Pino sin tratar"]);
      esperarQue(materiales[i + 1].texto).sea("Ciprés o pátula inmunizado para el cajón, y eucalipto inmunizado para las patas.");
    });
    probar("debajo de la tabla de madera va el desplegable de cómo inmunizarla, con 7 pasos y su advertencia", () => {
      const materiales = guia.secciones.find((s) => s.clave === "materiales").bloques;
      const i = materiales.findIndex((b) => b.tipo === "tabla");
      const recuadro = materiales[i + 2];
      esperarQue(recuadro.tipo).sea("grupo");
      esperarQue(recuadro.plegable).seaVerdadero();
      esperarQue(recuadro.titulo).sea("Cómo inmunizar la madera");
      esperarQue(recuadro.bloques.map((b) => b.tipo)).seaIgualA(["parrafo", "parrafo", "lista", "advertencia"]);
      esperarQue(recuadro.bloques[2].items.length).sea(7);
      esperarQue(recuadro.bloques[3].texto).sea("No uses ACPM, aceite quemado ni creosota. Contaminan la tierra donde vas a sembrar comida.");
    });
    probar("la torre de lombrices va antes del relleno, y las referencias cruzadas apuntan bien", () => {
      const seccion = (clave) => guia.secciones.find((s) => s.clave === clave);
      esperarQue([seccion("lombrices").numero, seccion("relleno").numero]).seaIgualA([5, 6]);
      const textos = todosLosTextos().join(" ");
      esperarQue((textos.match(/sección 5/g) || []).length).sea(2);
      esperarQue(textos).noContenga("sección 6");
      esperarQue(textos).noContenga("página anterior");
      const puntos = seccion("relleno").bloques.find((b) => b.tipo === "columnas").columnas[0][0].items;
      esperarQue(puntos[0]).sea("Con la torre ya fijada en el centro, rellena las capas alrededor, sin tapar su boca.");
    });
    probar("Mantenimiento trae el cuidado de la madera: párrafo, acabado, mantenimiento, nota y advertencia, antes de la rotación", () => {
      const bloquesMant = guia.secciones.find((s) => s.clave === "mantenimiento").bloques;
      const i = bloquesMant.findIndex((b) => b.tipo === "subtitulo" && b.texto === "Cuidado de la madera");
      esperarQue(i).sea(1);
      esperarQue(bloquesMant.slice(i + 1, i + 6).map((b) => b.tipo)).seaIgualA(["parrafo", "pasos", "lista", "nota", "advertencia"]);
      esperarQue(bloquesMant[i + 1].texto).sea("El barniz forma una capa que se agrieta cuando la madera se mueve, y el sol (UV) la vuelve gris. Usa acabados que penetren y dejen respirar la madera, con pigmento para frenar el gris. Solo por fuera.");
      const acabado = bloquesMant[i + 2];
      esperarQue(acabado.titulo).sea("Acabado inicial (color nogal)");
      esperarQue(acabado.items.map((p) => p.titulo)).seaIgualA(["Prepara", "Tiñe con nogalina", "Protege con lasur"]);
      const mantenimiento = bloquesMant[i + 3];
      esperarQue(mantenimiento.titulo).sea("Mantenimiento");
      esperarQue(mantenimiento.estilo).sea("puntos");
      esperarQue(mantenimiento.items).seaIgualA([
        "**Cada 2 a 3 años:** lija suave y una mano de lasur, sin pelar nada. Si algún lado se aclara antes, retócalo.",
        "**Cada año:** revisa los tornillos y las escuadras, y busca partes blandas metiendo la punta de un destornillador. Cambia solo la tabla dañada.",
        "**Al cambiar de ciclo:** mira que el forro siga entero."
      ]);
      esperarQue(bloquesMant[i + 4].texto).sea("Linaza cocida con un poco de nogalina o pigmento de óxido. Sola puede criar moho en clima húmedo y hay que repetirla cada 6 a 12 meses.");
      esperarQue(bloquesMant[i + 5].texto).sea("Por dentro, donde toca la tierra, no uses barniz, lasur, pintura con plomo, ACPM ni aceite quemado. Ahí va el forro.");
      esperarQue(bloquesMant[i + 6].texto).sea("Rotación en 4 grupos");
      // El punto de pernos y patas volvió a la rutina, al final
      const rutina = bloquesMant[0].columnas[0][1].items;
      esperarQue(rutina.length).sea(6);
      esperarQue(rutina.at(-1)).sea("**Cada 6 meses:** aprieta pernos y tornillos, revisa que las patas no estén blandas en la base y que no se haya ladeado.");
    });
    probar("las tablas de las paredes dicen su grueso, en Materiales y en el paso 6", () => {
      const compras = listas("compras").flatMap((l) => l.items);
      esperarQue(compras).contenga("**4** tablas de 15 cm × 4 cm × 2,4 m y **4** de 15 cm × 4 cm × 0,96 m (paredes, 2 hileras). Mínimo 2,5 cm de grueso; 4 cm no se pandea con la tierra mojada.");
      const paso6 = deTipo("pasos").flatMap((b) => b.items).find((p) => p.titulo === "Fondo y paredes");
      esperarQue(paso6.parrafos[0]).contenga("tablas de 15 cm × 4 cm de grueso");
    });
    probar("después del paso 8 va el drenaje: figura, paso 9, advertencia y recomendación del lixiviado", () => {
      const construccion = guia.secciones.find((s) => s.clave === "construccion").bloques;
      const i = construccion.findIndex((b) => b.tipo === "figura" && b.imagen === "drenaje.jpg");
      esperarQue(construccion[i - 1].items.at(-1).numero).sea(8);
      esperarQue(construccion[i].etiquetas.map((e) => e.titulo)).seaIgualA(["Lámina inclinada", "Canal de PVC", "Balde de 20 L", "Soporte inclinado", "Repisa seca"]);
      esperarQue(construccion[i + 1].items.map((p) => [p.numero, p.titulo])).seaIgualA([[9, "Instala la bandeja de drenaje"]]);
      const [[advertencia], [recomendacion]] = construccion[i + 2].columnas;
      esperarQue(advertencia.titulo).sea("La repisa se moja sin bandeja");
      esperarQue(recomendacion.texto).contenga("rebajado 1 a 10");
    });
    probar("debajo de los 4 grupos de rotación va cuándo rotar", () => {
      const bloquesMant = guia.secciones.find((s) => s.clave === "mantenimiento").bloques;
      const i = bloquesMant.findIndex((b) => b.tipo === "rotacion");
      esperarQue(bloquesMant[i + 1].texto).sea("Rota en cada ciclo de cultivo, al cosechar y antes de volver a sembrar (cada 3 a 4 meses en clima frío). La vuelta completa a los 4 grupos tarda cerca de un año. Si tienes un solo bancal, divídelo en 4 franjas y en cada ciclo pasa cada grupo a la franja siguiente.");
    });
    probar("la leyenda ya no explica los códigos de fuente", () => {
      esperarQue(deTipo("leyenda")[0].items.map((i) => i.estilo)).seaIgualA(["recomendacion", "advertencia"]);
    });
    probar("la portada trae su título y su imagen, sin pie ni PDF", () => {
      esperarQue(guia.portada.titulo).sea("Huerto elevado");
      esperarQue(guia.portada.imagen.imagen).sea("portada.jpg");
      esperarQue(guia.portada.pie === undefined && guia.pdf === undefined).seaVerdadero();
    });
    probar("la capa de cultivo dice el texto completo, que el PDF corta", () => {
      const capas = figuras.find((f) => f.imagen === "capas.jpg");
      esperarQue(capas.etiquetas.find((e) => e.titulo === "Capa de cultivo").detalle).sea("tierra + compost + cascarilla · 16 cm");
    });
    probar("ningún texto lleva HTML", () => {
      esperarQue(todosLosTextos().filter((t) => /[<>]/.test(t))).seaIgualA([]);
    });
  });

  describir("Guía: figuras", () => {
    const etiquetas = figuras.flatMap((f) => f.etiquetas);
    const cotas = figuras.flatMap((f) => f.cotas || []);
    const fraccion = (par) => Array.isArray(par) && par.length === 2 && par.every((n) => typeof n === "number" && n >= 0 && n <= 1);
    probar("51 etiquetas, contando las 4 cotas", () => {
      esperarQue(etiquetas.length + cotas.length).sea(51);
      esperarQue(cotas.map((c) => c.texto)).seaIgualA(["1,70 m", "95 cm", "2,4 m", "30 cm"]);
    });
    probar("los puntos, los recuadros y las cotas son fracciones de la imagen", () => {
      esperarQue(etiquetas.every((e) => fraccion(e.punto))).seaVerdadero();
      esperarQue(cotas.every((c) => fraccion(c.desde) && fraccion(c.hasta))).seaVerdadero();
      esperarQue(etiquetas.filter((e) => e.recuadro).every((e) => fraccion(e.recuadro))).seaVerdadero();
    });
    probar("cada estilo trae lo suyo", () => {
      const conEstilo = (estilo) => figuras.filter((f) => f.estilo === estilo);
      esperarQue(conEstilo("recuadros").length).sea(8);
      esperarQue(conEstilo("recuadros").every((f) => f.etiquetas.every((e) => e.recuadro))).seaVerdadero();
      esperarQue(conEstilo("columna").map((f) => [f.imagen, f.lado])).seaIgualA([["capas.jpg", "derecha"], ["corte.jpg", "izquierda"]]);
      esperarQue(conEstilo("columna").every((f) => f.etiquetas.every((e) => !("recuadro" in e)))).seaVerdadero();
      esperarQue(conEstilo("medidas").map((f) => [f.imagen, f.cotas.length, f.etiquetas.length])).seaIgualA([["medidas.jpg", 4, 2]]);
      esperarQue(figuras.filter((f) => f.estilo === null).map((f) => [f.imagen, f.etiquetas.length])).seaIgualA([["corte.jpg", 0]]);
    });
    probar("cada figura reserva su espacio y tiene texto alternativo", () => {
      esperarQue([guia.portada.imagen, ...figuras].every((f) => f.ancho > 0 && f.alto > 0 && Boolean(f.alt))).seaVerdadero();
    });
    probar("un punto copiado del paquete: la pata del armado", () => {
      const armado = figuras.find((f) => f.imagen === "armado.jpg");
      esperarQue(armado.etiquetas[0]).seaIgualA({ titulo: "Pata 9 × 9 cm", detalle: "de 90 cm, sobre el bloque", punto: [0.283, 0.4632], recuadro: [0.0287, 0.5326] });
    });
  });
})();

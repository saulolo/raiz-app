/* js/modulos/arboles/vista-rutina.js
   La rutina de un árbol: cada cuánto va cada actividad, la última vez y la próxima, y su HTML. Las casillas pendientes abren "Registrar" con esa actividad marcada. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;
  const { formatearFecha, hoyIso, diasEntre } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { nombresPlagas } = Raiz.arboles.modelo;
  const { fechaConDia, tareaDe, ritmoDeBanda, conHormigas } = Raiz.arboles.rutina;
  const { hrefArbol } = Raiz.arboles.lista;

  const enDias = (n) => `${n} ${n === 1 ? "día" : "días"}`;

  // Insignia de la próxima fecha: "Atrasada 14 días", "Toca hoy" o "En 5 días"
  function insigniaDe(tarea, hecho) {
    const dias = diasEntre(tarea.fecha, hoyIso());
    const clase = tarea.cuando !== "futura" ? `insignia-tarea-${tarea.cuando}` : hecho ? "insignia-al-dia" : "insignia-tarea-futura";
    const texto = tarea.cuando === "atrasada" ? `Atrasada ${enDias(dias)}` : tarea.cuando === "hoy" ? "Toca hoy" : `En ${enDias(-dias)}`;
    return `<span class="insignia ${clase}">${texto}</span>`;
  }

  function notaDePlagas({ actual, manejo }) {
    const nombres = actual && actual.plagas.length ? `Tiene ${escaparHtml(nombresPlagas(actual).join(", ").toLowerCase())}. ` : "";
    if (manejo.quimico) return `${nombres}Si el manejo orgánico no alcanza, puede ir control químico, como último recurso y con la dosis de la etiqueta.`;
    return nombres && `${nombres}Manejo orgánico.`;
  }

  function pasoBanda(fila) {
    const { actual, banda } = fila;
    const comun = { clave: "banda", icono: "banda" };
    if (!banda) {
      return { ...comun, titulo: "Banda de Sáfertac", cada: "Sin banda", ultima: null, tarea: null,
        nota: conHormigas(actual) ? "Tiene hormigas: conviene ponerle una." : "" };
    }
    const cambiar = tareaDe(fila, "cambiarBanda");
    if (cambiar.cuando !== "futura") {
      return { ...comun, titulo: "Cambiar la banda de Sáfertac", cada: "Cada mes", ultima: banda.puesta, tarea: cambiar };
    }
    return { ...comun, titulo: "Banda de Sáfertac", cada: ritmoDeBanda(actual).texto, ultima: banda.revisada, tarea: tareaDe(fila, "revisarBanda"),
      nota: `Puesta el ${formatearFecha(banda.puesta)}. Cambiarla el ${fechaConDia(cambiar.fecha)}.` };
  }

  // fila: un árbol activo de listarFilas → [{ clave, icono, titulo, cada, ultima, tarea, nota (HTML), hecho }]
  function pasosDe(fila) {
    const { actual, fertilizacion, manejo } = fila;
    const pasos = [
      { clave: "revisar", icono: "calendario", titulo: "Revisión general", cada: "Todos los lunes", ultima: actual && actual.fecha,
        tarea: tareaDe(fila, "revisarArbol") },
      { clave: "plagas", icono: "insecto", titulo: "Manejo de plagas", cada: manejo.cada, ultima: manejo.ultima, tarea: tareaDe(fila, "manejarPlagas"),
        nota: notaDePlagas(fila) },
      pasoBanda(fila),
      { clave: "fertilizar", icono: "brote", titulo: "Fertilización", cada: "Cada mes", ultima: fertilizacion.ultima, tarea: tareaDe(fila, "fertilizar") }
    ];
    // Hecho: hay registro y todavía no toca de nuevo
    return pasos.map((p) => ({ ...p, hecho: Boolean(p.ultima) && (!p.tarea || p.tarea.cuando === "futura") }));
  }

  // "Última: 14/12/2026 · Próxima: <b>lunes 21/12/2026</b>"
  const textoFechas = ({ ultima, tarea }) => (!ultima && !tarea ? "" : [
    ultima ? `Última: ${formatearFecha(ultima)}` : "Sin registrar",
    tarea && `${tarea.cuando === "atrasada" ? "Tocaba" : "Próxima"}: <b>${fechaConDia(tarea.fecha)}</b>`
  ].filter(Boolean).join(" · "));

  function htmlPaso(paso, codigo) {
    const { clave, titulo, cada, tarea, nota, hecho } = paso;
    const fechas = textoFechas(paso);
    const clase = hecho ? "rutina-hecha" : tarea && tarea.cuando !== "futura" ? `rutina-${tarea.cuando}` : "";
    const contenido = `
          <span class="casilla ${hecho ? "marcada" : ""}">${hecho ? `<span class="solo-lectores">Hecha: </span>` : ""}</span>
          <span class="rutina-icono">${icono(paso.icono)}</span>
          <span class="rutina-cuerpo">
            <span class="rutina-titulo"><strong>${titulo}</strong>${tarea ? insigniaDe(tarea, hecho) : ""}</span>
            <span class="rutina-cada">${cada}</span>
            ${fechas ? `<span class="rutina-fechas">${fechas}</span>` : ""}
            ${nota ? `<span class="rutina-nota">${nota}</span>` : ""}
          </span>`;
    return `
      <li data-paso="${clave}" class="${clase}">
        ${hecho ? `<div class="rutina-fila">${contenido}</div>` : `<a class="rutina-fila" href="${hrefArbol(codigo)}/registrar/${clave}">${contenido}</a>`}
      </li>`;
  }

  // fila: un árbol activo de listarFilas
  function htmlRutina(fila) {
    const pasos = pasosDe(fila);
    const hechas = pasos.filter((p) => p.hecho).length;
    return `
      <p class="rutina-avance">
        <span>${hechas} de ${pasos.length} hechas</span>
        <progress max="${pasos.length}" value="${hechas}" aria-label="Actividades hechas"></progress>
      </p>
      <ul class="rutina-pasos">${pasos.map((p) => htmlPaso(p, fila.arbol.codigo)).join("")}</ul>`;
  }

  Raiz.arboles.vistaRutina = { pasosDe, textoFechas, htmlRutina };
})(window.Raiz = window.Raiz || {});

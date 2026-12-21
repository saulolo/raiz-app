/* js/modulos/huerta/asociaciones-compatibilidad.js
   Pestaña Compatibilidad de Asociaciones: dos plantas y si se ayudan, se evitan o no tienen relación conocida.
   La elección queda en la ruta (#/huerta/asociaciones/compatibilidad/<a>/<b>). */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const M = Raiz.huerta.asociacionesModelo;
  const { RUTA_ASOCIACIONES, registrarPestana } = Raiz.huerta.asociacionesVista;
  const { hrefPlanta } = Raiz.huerta.asociacionesCultivos;

  const RUTA = `${RUTA_ASOCIACIONES}/compatibilidad`;
  const RESULTADOS = {
    ayudan: "Se ayudan",
    evitar: "Evitar",
    evitarTradicion: "Evitar (tradición)",
    sinRelacion: "Sin relación conocida"
  };

  const ordenadas = (datos) => [...datos.plantas].sort((x, y) => x.nombre.localeCompare(y.nombre, "es"));

  function lista(id, etiqueta, plantas, elegida) {
    return `
      <label class="campo-compatibilidad">
        <span>${etiqueta}</span>
        <select id="${id}">
          <option value="">Elige una planta</option>
          ${plantas.map((p) => `<option value="${escaparHtml(p.clave)}" ${elegida && elegida.clave === p.clave ? "selected" : ""}>${escaparHtml(p.nombre)}</option>`).join("")}
        </select>
      </label>`;
  }

  // Los motivos de los dos lados, sin repetir el mismo texto
  function htmlMotivos(motivos) {
    const unicos = [];
    for (const m of motivos) {
      if (!unicos.some((u) => u.motivo === m.motivo && u.tradicion === m.tradicion)) unicos.push(m);
    }
    const conTexto = unicos.filter((m) => m.motivo);
    if (!conTexto.length) return "";
    return `
      <ul class="motivos-compatibilidad">
        ${conTexto.map((m) => `<li>${escaparHtml(m.motivo)}${m.tradicion ? ` <span class="insignia insignia-tradicion">Tradición</span>` : ""}</li>`).join("")}
      </ul>`;
  }

  function htmlResultado(ruta, datos) {
    const { a, b } = ruta;
    if (!a || !b) {
      return `<p class="resultado-compatibilidad resultado-vacio">Elige las dos plantas para ver si se pueden sembrar juntas.</p>`;
    }
    if (a.clave === b.clave) {
      return `<p class="resultado-compatibilidad resultado-vacio">Es la misma planta: elige otra.</p>`;
    }
    const { tipo, motivos } = M.relacion(datos, a.clave, b.clave);
    return `
      <section class="resultado-compatibilidad resultado-${tipo}" aria-live="polite">
        <p class="resultado-plantas">
          <a href="${hrefPlanta(a.clave)}">${escaparHtml(a.nombre)}</a> y <a href="${hrefPlanta(b.clave)}">${escaparHtml(b.nombre)}</a>
        </p>
        <p class="resultado-veredicto">${RESULTADOS[tipo]}</p>
        ${htmlMotivos(motivos)}
      </section>`;
  }

  function html(ruta, datos) {
    const plantas = ordenadas(datos);
    return `
      <div class="compatibilidad">
        <div class="compatibilidad-elegir">
          ${lista("compatibilidad-a", "Planta", plantas, ruta.a)}
          <button type="button" class="boton boton-intercambiar" id="compatibilidad-intercambiar">Intercambiar</button>
          ${lista("compatibilidad-b", "Con", plantas, ruta.b)}
        </div>
        <div class="compatibilidad-resultado">${htmlResultado(ruta, datos)}</div>
      </div>`;
  }

  // La ruta con lo elegido. Solo la segunda no tiene ruta: se queda en la pantalla hasta elegir la primera
  function rutaDe(a, b) {
    if (a && b) return `${RUTA}/${encodeURIComponent(a)}/${encodeURIComponent(b)}`;
    if (a) return `${RUTA}/${encodeURIComponent(a)}`;
    return b ? null : RUTA;
  }

  function montar(contenedor) {
    const listaA = $("#compatibilidad-a", contenedor);
    const listaB = $("#compatibilidad-b", contenedor);
    // replace: cambiar de planta no llena el historial; Atrás sale de la pestaña
    const ir = (a, b) => {
      const ruta = rutaDe(a, b);
      if (ruta) location.replace(ruta);
      else $(".compatibilidad-resultado", contenedor).innerHTML = htmlResultado({ a: null, b: null }, null);
    };
    listaA.addEventListener("change", () => ir(listaA.value, listaB.value));
    listaB.addEventListener("change", () => ir(listaA.value, listaB.value));
    $("#compatibilidad-intercambiar", contenedor).addEventListener("click", () => ir(listaB.value, listaA.value));
  }

  // La pestaña ya está en pantalla: solo cambian las listas y el resultado (el foco sigue donde estaba)
  function actualizar(ruta, datos) {
    const listaA = $("#compatibilidad-a");
    const listaB = $("#compatibilidad-b");
    listaA.value = ruta.a ? ruta.a.clave : "";
    listaB.value = ruta.b ? ruta.b.clave : "";
    $(".compatibilidad-resultado").innerHTML = htmlResultado(ruta, datos);
  }

  registrarPestana("compatibilidad", { html, montar, actualizar });
})(window.Raiz = window.Raiz || {});

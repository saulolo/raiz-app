/* js/modulos/animales/pendientes.js
   "Lo que toca hacer" en Animales: lo atrasado, lo de hoy y lo de los próximos días, con el botón de cada acción.
   Solo devuelve HTML: los botones "Hecha" los conecta tareas.js. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;
  const { hoyIso } = Raiz.fechas;
  const { insigniaFecha, botonHecha } = Raiz.componentes;
  const { pendientes } = Raiz.animales.modelo;
  const { hrefLote } = Raiz.animales.lista;

  // tipo de pendiente → [acción de la ruta del lote, texto del botón]
  const ACCIONES = {
    urgente: ["revisar", "Revisar"],
    revisar: ["revisar", "Revisar"],
    huevos: ["huevos", "Anotar"],
    dosis: ["aplicar", "Aplicar"]
  };

  // Enlace al lote, o todos los animales
  const aQueCorresponde = ({ fila }) => (fila ? `<a href="${hrefLote(fila.lote.codigo)}">${escaparHtml(fila.lote.nombre)}</a>` : "Todos los animales");

  // La dosis lleva el id de su aplicación, para que el formulario traiga la clase y el producto puestos
  function boton({ tipo, fila, aplicacion, tarea }) {
    if (tipo === "tarea") return botonHecha(tarea);
    if (!fila || !ACCIONES[tipo]) return "";
    const [accion, texto] = ACCIONES[tipo];
    const href = `${hrefLote(fila.lote.codigo)}/${accion}${tipo === "dosis" ? `/${encodeURIComponent(aplicacion.id)}` : ""}`;
    return `<a class="boton" href="${href}" aria-label="${texto}: ${escaparHtml(fila.lote.nombre)}">${texto}</a>`;
  }

  // animales: lo que devuelve leerAnimales
  function htmlPendientes(animales) {
    const lista = pendientes(animales, hoyIso());
    return `
      <section class="pendientes tarjeta" aria-labelledby="titulo-pendientes">
        <header class="pendientes-encabezado">
          <h2 id="titulo-pendientes">Lo que toca hacer</h2>
          <a href="#/animales/tareas">Todas las tareas</a>
        </header>
        ${lista.length ? `
        <ul>
          ${lista.map((p) => `
            <li data-pendiente="${p.tipo}">
              <div class="pendiente-cuerpo">
                <strong>${escaparHtml(p.texto)}</strong>
                <span class="pendiente-donde">${aQueCorresponde(p)}</span>
              </div>
              ${insigniaFecha(p)}
              ${boton(p)}
            </li>`).join("")}
        </ul>` : `<p class="sin-pendientes">No hay nada pendiente esta semana.</p>`}
      </section>`;
  }

  Raiz.animales.pendientes = { htmlPendientes };
})(window.Raiz = window.Raiz || {});

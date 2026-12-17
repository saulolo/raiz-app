/* js/modulos/huerta/pendientes.js
   "Lo que toca hacer": lo atrasado, lo de hoy y lo de los próximos días, con el botón de cada acción.
   Solo devuelve HTML: los botones "Hecha" los conecta tareas.js. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;
  const { formatearFecha, hoyIso } = Raiz.fechas;
  const { pendientes } = Raiz.huerta.modelo;
  const { hrefHuerta, tituloCultivo } = Raiz.huerta.lista;

  // tipo de pendiente → [acción de la ruta del cultivo, texto del botón]
  const ACCIONES = {
    urgente: ["revisar", "Revisar"],
    revisar: ["revisar", "Revisar"],
    trasplantar: ["trasplantar", "Trasplantar"],
    cosechar: ["cosechar", "Cosechar"]
  };

  // Enlace al cultivo y, si está en una cama, su nombre. Sin cultivo, la cama; sin ninguno, toda la huerta
  function aQueCorresponde({ fila, cama }) {
    const enlace = (codigo, texto) => `<a href="${hrefHuerta(codigo)}">${escaparHtml(texto)}</a>`;
    if (fila) return `${enlace(fila.cultivo.codigo, tituloCultivo(fila.cultivo))} · ${cama ? escaparHtml(cama.nombre) : "Semillero"}`;
    return cama ? enlace(cama.codigo, cama.nombre) : "Toda la huerta";
  }

  function insigniaFecha({ tipo, fecha, cuando }) {
    if (tipo === "urgente") return `<span class="insignia insignia-urgente">Urgente</span>`;
    const texto = { atrasada: `Atrasado · ${formatearFecha(fecha)}`, hoy: "Hoy", futura: formatearFecha(fecha) }[cuando];
    return `<span class="insignia insignia-tarea-${cuando}">${texto}</span>`;
  }

  const botonHecha = ({ codigo, texto }) =>
    `<button type="button" class="boton" data-hecha="${escaparHtml(codigo)}" aria-label="Hecha: ${escaparHtml(texto)}">Hecha</button>`;

  function boton({ tipo, fila, tarea }) {
    if (tipo === "tarea") return botonHecha(tarea);
    if (!ACCIONES[tipo]) return "";
    const [accion, texto] = ACCIONES[tipo];
    return `<a class="boton" href="${hrefHuerta(fila.cultivo.codigo)}/${accion}" aria-label="${texto} ${escaparHtml(tituloCultivo(fila.cultivo))}">${texto}</a>`;
  }

  // huerta: lo que devuelve leerHuerta. No depende de los filtros
  function htmlPendientes(huerta) {
    const lista = pendientes(huerta, hoyIso());
    return `
      <section class="pendientes tarjeta" aria-labelledby="titulo-pendientes">
        <header class="pendientes-encabezado">
          <h2 id="titulo-pendientes">Lo que toca hacer</h2>
          <a href="#/huerta/tareas">Todas las tareas</a>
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

  Raiz.huerta.pendientes = { aQueCorresponde, insigniaFecha, botonHecha, htmlPendientes };
})(window.Raiz = window.Raiz || {});

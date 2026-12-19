/* js/modulos/arboles/lista.js
   Lista de árboles: tabla (escritorio) y tarjetas (celular), con contador y filtros aplicados. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { formatearFecha } = Raiz.fechas;
  const { htmlFoto, chipVeredicto, htmlContador } = Raiz.componentes;
  const { navegar } = Raiz.router;
  const { ESTADOS, pasaFiltros } = Raiz.arboles.modelo;
  const { textoTarea, loQueSigue } = Raiz.arboles.rutina;
  const { estado } = Raiz.arboles;

  const hrefArbol = (codigo) => `#/arboles/${encodeURIComponent(codigo)}`;

  // Chip de color del estado y, si es urgente, su insignia
  function etiquetasEstado({ actual }) {
    if (!actual) return "—";
    const urgente = actual.prioridad === "urgente" ? `<span class="insignia insignia-urgente">Urgente</span>` : "";
    return `${chipVeredicto(actual.estado, ESTADOS[actual.estado])}${urgente}`;
  }

  // "Revisar árbol · 17/12/2026": atrasada en terracota, para hoy en ámbar, futura sin color
  function insigniaTarea({ tarea }) {
    if (!tarea) return `<span class="sin-dato">Sin tarea</span>`;
    return `<span class="insignia insignia-tarea-${tarea.cuando}">${escaparHtml(textoTarea(tarea))}</span>`;
  }

  function mensajeTarea(fila) {
    const texto = loQueSigue(fila);
    return texto && `<small class="lo-que-sigue">${escaparHtml(texto)}</small>`;
  }

  const textoUltimaRevision = ({ actual }) => (actual ? formatearFecha(actual.fecha) : "Sin revisar");

  function tablaArboles(filas) {
    return `
      <div class="tabla-lista tabla-arboles tarjeta">
        <table>
          <thead>
            <tr>
              <th class="col-foto"><span class="solo-lectores">Foto</span></th>
              <th>Código</th>
              <th>Nombre</th>
              <th>Estado</th>
              <th>Última revisión</th>
              <th>Próxima tarea</th>
            </tr>
          </thead>
          <tbody>
            ${filas.map((fila) => `
              <tr data-codigo="${escaparHtml(fila.arbol.codigo)}" tabindex="0">
                <td class="col-foto">${htmlFoto(fila.urlFoto, "miniatura", fila.arbol.nombre, "arbol")}</td>
                <td class="col-codigo">${escaparHtml(fila.arbol.codigo)}</td>
                <td class="col-nombre">${escaparHtml(fila.arbol.nombre)}${fila.arbol.variedad ? `<small class="variedad">${escaparHtml(fila.arbol.variedad)}</small>` : ""}<small class="ubicacion">${escaparHtml(fila.arbol.ubicacion)}</small></td>
                <td><span class="etiquetas-estado">${etiquetasEstado(fila)}</span></td>
                <td class="col-fecha">${textoUltimaRevision(fila)}</td>
                <td>${insigniaTarea(fila)}${mensajeTarea(fila)}</td>
              </tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  }

  function tarjetasArboles(filas) {
    return `
      <ul class="tarjetas-lista">
        ${filas.map((fila) => `
          <li class="tarjeta">
            <a class="tarjeta-lista" href="${hrefArbol(fila.arbol.codigo)}">
              ${htmlFoto(fila.urlFoto, "miniatura", fila.arbol.nombre, "arbol")}
              <div class="tarjeta-lista-cuerpo">
                <div class="tarjeta-lista-titulo">
                  <strong>${escaparHtml(fila.arbol.nombre)}</strong>
                  <span class="codigo">${escaparHtml(fila.arbol.codigo)}</span>
                </div>
                ${fila.arbol.variedad ? `<p class="tarjeta-lista-detalle variedad">${escaparHtml(fila.arbol.variedad)}</p>` : ""}
                <p class="tarjeta-lista-detalle">${escaparHtml(fila.arbol.ubicacion)}</p>
                <div class="tarjeta-lista-etiquetas">
                  ${etiquetasEstado(fila)}
                  ${insigniaTarea(fila)}
                </div>
                ${mensajeTarea(fila)}
                <p class="tarjeta-lista-detalle ultima-revision">Última revisión: ${textoUltimaRevision(fila)}</p>
              </div>
            </a>
            ${fila.arbol.baja ? "" : `
            <div class="tarjeta-accion">
              <a class="boton boton-primario" href="${hrefArbol(fila.arbol.codigo)}/registrar">Registrar</a>
            </div>`}
          </li>`).join("")}
      </ul>`;
  }

  // Pinta en #resultados-arboles las filas que pasan los filtros y actualiza el contador.
  // El total cuenta los árboles activos, o los dados de baja si se filtra por ellos
  function pintarResultados(filas) {
    const enBaja = estado.filtros.estado === "baja";
    const total = filas.filter((f) => Boolean(f.arbol.baja) === enBaja).length;
    const visibles = filas.filter((fila) => pasaFiltros(fila, estado.filtros));
    $("#contador-arboles").innerHTML = htmlContador(visibles.length, total, ["árbol", "árboles"]);
    const resultados = $("#resultados-arboles");
    if (!visibles.length) {
      const mensaje = total ? "Ningún árbol coincide con la búsqueda o los filtros." : enBaja ? "No hay árboles dados de baja." : "No hay árboles.";
      resultados.innerHTML = `<p class="vacio tarjeta">${mensaje}</p>`;
      return;
    }
    resultados.innerHTML = tablaArboles(visibles) + tarjetasArboles(visibles);
    $$("tr[data-codigo]", resultados).forEach((tr) => {
      const abrir = () => navegar(hrefArbol(tr.dataset.codigo));
      tr.addEventListener("click", abrir);
      tr.addEventListener("keydown", (e) => { if (e.key === "Enter") abrir(); });
    });
  }

  Raiz.arboles.lista = { hrefArbol, etiquetasEstado, insigniaTarea, pintarResultados };
})(window.Raiz = window.Raiz || {});

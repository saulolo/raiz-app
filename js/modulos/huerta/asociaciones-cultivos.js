/* js/modulos/huerta/asociaciones-cultivos.js
   Pestaña Cultivos de Asociaciones: buscador, filtros, tarjetas de las plantas y la ficha de una planta en el panel. */
(function (Raiz) {
  "use strict";
  const { $, escaparHtml } = Raiz.utilidades;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { htmlContador, dato, grupoFicha, seccionFicha, textoVacio } = Raiz.componentes;
  const M = Raiz.huerta.asociacionesModelo;
  const { RUTA_ASOCIACIONES, registrarPestana } = Raiz.huerta.asociacionesVista;

  const RUTA = `${RUTA_ASOCIACIONES}/cultivos`;
  // Se conservan al abrir y cerrar una ficha, y al cambiar de pestaña
  const filtros = { texto: "", familia: null, plastico: null, ciclo: null };

  // "largo" → "Largo"; los valores del dato se muestran tal cual, con mayúscula inicial
  const conMayuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);
  const textoCiclo = (ciclo) => (ciclo === null || ciclo === M.SIN_CICLO ? "Sin ciclo" : conMayuscula(ciclo));
  const esProtectora = (planta) => planta.rol.includes("protectora");
  const hrefPlanta = (clave) => `${RUTA}/${encodeURIComponent(clave)}`;
  const enlacePlanta = (planta) => `<a href="${hrefPlanta(planta.clave)}">${escaparHtml(planta.nombre)}</a>`;

  function insignias(planta, datos) {
    return [
      `<span class="insignia insignia-plastico-${escaparHtml(planta.plastico)}">${escaparHtml(datos.valoresPlastico[planta.plastico] || planta.plastico)}</span>`,
      `<span class="insignia insignia-vigente">${escaparHtml(textoCiclo(planta.ciclo))}</span>`,
      esProtectora(planta) ? `<span class="insignia insignia-protectora">Protectora</span>` : ""
    ].join("");
  }

  const tarjeta = (planta, datos) => `
    <li>
      <a class="tarjeta tarjeta-planta" href="${hrefPlanta(planta.clave)}">
        <span class="tarjeta-planta-nombre">${escaparHtml(planta.nombre)}</span>
        <span class="tarjeta-planta-familia">${escaparHtml(planta.familia)} · ${escaparHtml(M.textoPorCuadro(planta.porCuadro))}</span>
        <span class="tarjeta-planta-insignias">${insignias(planta, datos)}</span>
      </a>
    </li>`;

  function selector(id, etiqueta, todas, opciones, elegido) {
    return `
      <label class="filtro-select">
        <span>${etiqueta}</span>
        <select id="${id}">
          <option value="">${todas}</option>
          ${opciones.map(([valor, texto]) => `<option value="${escaparHtml(valor)}" ${valor === elegido ? "selected" : ""}>${escaparHtml(texto)}</option>`).join("")}
        </select>
      </label>`;
  }

  function htmlResultados(datos) {
    const visibles = M.buscarPlantas(datos.plantas, filtros);
    return `
      <p class="contador" aria-live="polite">${htmlContador(visibles.length, datos.plantas.length, ["planta", "plantas"])}</p>
      ${visibles.length
        ? `<ul class="tarjetas-plantas">${visibles.map((p) => tarjeta(p, datos)).join("")}</ul>`
        : textoVacio("Ninguna planta coincide con la búsqueda y los filtros.")}`;
  }

  function html(ruta, datos) {
    const { familias, plasticos, ciclos } = M.opcionesFiltros(datos.plantas);
    return `
      <div class="filtros filtros-asociaciones">
        <label class="buscador">
          <span class="solo-lectores">Buscar por nombre, familia o nota</span>
          <input id="buscar-asociaciones" type="search" placeholder="Buscar por nombre, familia o nota…  ( / )"
                 value="${escaparHtml(filtros.texto)}" autocomplete="off">
        </label>
        <div class="filtros-selectores">
          ${selector("filtro-familia-asociaciones", "Familia", "Todas", familias.map((f) => [f, f]), filtros.familia)}
          ${selector("filtro-plastico-asociaciones", "Plástico", "Todos", plasticos.map((v) => [v, datos.valoresPlastico[v] || v]), filtros.plastico)}
          ${selector("filtro-ciclo-asociaciones", "Ciclo", "Todos", ciclos.map((c) => [c, textoCiclo(c)]), filtros.ciclo)}
        </div>
      </div>
      <div class="resultados-asociaciones">${htmlResultados(datos)}</div>`;
  }

  // ---------- Ficha de una planta ----------

  function listaEnlaces(plantas) {
    return plantas.length
      ? `<ul class="lista-vecinos">${plantas.map((p) => `<li>${enlacePlanta(p)}</li>`).join("")}</ul>`
      : textoVacio("Ninguno conocido.");
  }

  function listaEvitar(evitar) {
    if (!evitar.length) return textoVacio("Ninguno conocido.");
    return `
      <ul class="lista-evitar">
        ${evitar.map(({ planta, tradicion, motivos }) => `
          <li>
            ${enlacePlanta(planta)}
            ${tradicion ? `<span class="insignia insignia-tradicion">Tradición</span>` : ""}
            ${motivos.length ? `<span class="motivo-evitar">${escaparHtml(motivos.join(" · "))}</span>` : ""}
          </li>`).join("")}
      </ul>`;
  }

  function htmlFicha(planta, datos) {
    const grupo = datos.gruposRotacion.find((g) => g.clave === planta.grupoRotacion);
    const ciclo = planta.diasCosechaAprox === null
      ? textoCiclo(planta.ciclo)
      : `${textoCiclo(planta.ciclo)} · unos ${planta.diasCosechaAprox} días`;
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${RUTA}" aria-label="Cerrar ficha">${icono("cerrar")}</a>
        <span class="panel-codigo">${escaparHtml(planta.familia)}</span>
      </header>
      <div class="ficha ficha-planta">
        <div class="ficha-titulo">
          <h2 id="panel-titulo">${escaparHtml(planta.nombre)}</h2>
          <div class="ficha-etiquetas">${insignias(planta, datos)}</div>
        </div>
        ${planta.nota ? `<p class="ficha-planta-nota">${escaparHtml(planta.nota)}</p>` : ""}
        ${grupoFicha("Cómo se siembra", [
          dato("Por cuadro de 30 × 30 cm", M.textoPorCuadro(planta.porCuadro)),
          dato("Ciclo", ciclo),
          dato("Raíz", planta.raiz === null ? null : conMayuscula(planta.raiz)),
          dato("Grupo de rotación", grupo ? grupo.nombre : null)
        ])}
        ${planta.diasCosechaAprox === null ? "" : `<p class="ficha-planta-ayuda">${escaparHtml(datos.notaCiclos)}</p>`}
        ${esProtectora(planta) ? grupoFicha("Como protectora", [
          dato("Qué hace", planta.funcionProtectora, { texto: true }),
          dato("Dónde va", planta.donde, { texto: true })
        ]) : ""}
        ${seccionFicha("Buenos vecinos", listaEnlaces(M.vecinosDe(datos, planta.clave)))}
        ${seccionFicha("Evitar", listaEvitar(M.evitarDe(datos, planta.clave)))}
        <p class="ficha-botones">
          <a class="boton" href="${RUTA_ASOCIACIONES}/compatibilidad/${encodeURIComponent(planta.clave)}">Comparar con otra planta</a>
        </p>
      </div>`;
  }

  // ---------- Montar ----------

  function montar(contenedor, ruta, datos) {
    const resultados = $(".resultados-asociaciones", contenedor);
    const refrescar = () => { resultados.innerHTML = htmlResultados(datos); };
    const buscador = $("#buscar-asociaciones", contenedor);
    buscador.addEventListener("input", () => { filtros.texto = buscador.value; refrescar(); });
    [["familia", "#filtro-familia-asociaciones"], ["plastico", "#filtro-plastico-asociaciones"], ["ciclo", "#filtro-ciclo-asociaciones"]]
      .forEach(([clave, id]) => {
        const lista = $(id, contenedor);
        lista.addEventListener("change", () => { filtros[clave] = lista.value || null; refrescar(); });
      });
    abrirFicha(ruta, datos);
  }

  // Con la planta en la ruta, su ficha va en el panel (el router ya cerró el anterior)
  function abrirFicha(ruta, datos) {
    if (ruta.planta) abrirPanel(htmlFicha(ruta.planta, datos), `${ruta.planta.nombre} · Raíz`, RUTA);
  }

  // Al abrir o cerrar una ficha la lista ya está en pantalla: no se vuelve a pintar (se conservan el scroll y el foco)
  registrarPestana("cultivos", {
    html,
    montar,
    actualizar: abrirFicha
  });

  Raiz.huerta.asociacionesCultivos = { hrefPlanta };
})(window.Raiz = window.Raiz || {});

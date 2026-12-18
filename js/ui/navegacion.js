/* js/ui/navegacion.js
   Menú lateral, barra inferior y panel "Más" (celular), ítem activo e insignia de alertas de un ítem. */
(function (Raiz) {
  "use strict";
  const { $, $$ } = Raiz.utilidades;
  const { icono } = Raiz.iconos;

  const MODULOS = [
    { tecla: "1", ruta: "inicio",       nombre: "Inicio",       icono: "casa" },
    { tecla: "2", ruta: "insumos",      nombre: "Insumos",      icono: "frasco" },
    { tecla: "3", ruta: "arboles",      nombre: "Árboles",      icono: "arbol" },
    { tecla: "4", ruta: "huerta",       nombre: "Huerta",       icono: "brote" },
    { tecla: "5", ruta: "animales",     nombre: "Animales",     icono: "gallina" },
    { tecla: "6", ruta: "aplicaciones", nombre: "Aplicaciones", icono: "gota" },
    { tecla: "7", ruta: "cronograma",   nombre: "Cronograma",   icono: "calendario" },
    { tecla: "8", ruta: "visitas",      nombre: "Visitas",      icono: "libreta" }
  ];

  const RESPALDO = { ruta: "respaldo", nombre: "Respaldo y ajustes", icono: "ajustes" };

  // Celular: 4 módulos en la barra + "Más" con el resto
  const BARRA_PRINCIPAL = ["inicio", "insumos", "arboles", "aplicaciones"];
  const BARRA_MAS = ["huerta", "animales", "cronograma", "visitas"];

  const moduloPorRuta = (ruta) => MODULOS.find((m) => m.ruta === ruta);

  function construirNavegacion() {
    $("#menu-modulos").innerHTML = MODULOS.map((m) => `
      <li>
        <a class="menu-item" href="#/${m.ruta}" data-ruta="${m.ruta}" title="Tecla ${m.tecla}" aria-keyshortcuts="${m.tecla}">
          ${icono(m.icono)}
          <span>${m.nombre}</span>
        </a>
      </li>`).join("");

    $("#barra-items").innerHTML = BARRA_PRINCIPAL.map((ruta) => {
      const m = moduloPorRuta(ruta);
      return `<a class="barra-item" href="#/${m.ruta}" data-ruta="${m.ruta}">${icono(m.icono)}<span>${m.nombre}</span></a>`;
    }).join("") + `<button type="button" class="barra-item" id="boton-mas" data-ruta="mas">${icono("mas")}<span>Más</span></button>`;

    $("#panel-mas-items").innerHTML = BARRA_MAS.map((ruta) => {
      const m = moduloPorRuta(ruta);
      return `<a class="panel-mas-item" href="#/${m.ruta}" data-ruta="${m.ruta}">${icono(m.icono)}<span>${m.nombre}</span></a>`;
    }).join("") + `<a class="panel-mas-item ancho" href="#/${RESPALDO.ruta}" data-ruta="${RESPALDO.ruta}">${icono(RESPALDO.icono)}<span>${RESPALDO.nombre}</span></a>`;

    $("#boton-mas").addEventListener("click", () => alternarPanelMas());
    $("#panel-mas").addEventListener("click", (e) => {
      if (e.target.closest("[data-cerrar-mas], a")) alternarPanelMas(false);
    });
  }

  function alternarPanelMas(abrir) {
    const panel = $("#panel-mas");
    panel.hidden = abrir === undefined ? !panel.hidden : !abrir;
  }

  const panelMasAbierto = () => !$("#panel-mas").hidden;

  function marcarActivo(ruta) {
    $$("[data-ruta]").forEach((el) => el.classList.toggle("activo", el.dataset.ruta === ruta));
    // En celular, "Más" queda activo si la ruta está dentro de su panel
    const enMas = BARRA_MAS.includes(ruta) || ruta === RESPALDO.ruta;
    $("#boton-mas").classList.toggle("activo", enMas);
  }

  // Insignia con un número en los ítems de una ruta (menú y barra). total 0 → se quita
  function ponerInsigniaMenu(ruta, total, titulo = "") {
    $$(`[data-ruta="${ruta}"]`).forEach((item) => {
      let insignia = $(".insignia-menu", item);
      if (!total) {
        if (insignia) insignia.remove();
        return;
      }
      if (!insignia) {
        insignia = document.createElement("span");
        insignia.className = "insignia-menu";
        item.querySelector(".icono").after(insignia);
      }
      insignia.textContent = total;
      insignia.title = titulo;
      insignia.setAttribute("aria-label", titulo);
    });
  }

  Raiz.ui = Raiz.ui || {};
  Object.assign(Raiz.ui, {
    MODULOS, RESPALDO, moduloPorRuta,
    construirNavegacion, alternarPanelMas, panelMasAbierto, marcarActivo, ponerInsigniaMenu
  });
})(window.Raiz = window.Raiz || {});

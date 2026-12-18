/* js/modulos/arboles/pantalla.js
   Pantalla de Árboles: orquesta lista, filtros y panel (ficha, formulario, revisión o tratamiento) según la ruta, y se registra en el router (reemplaza a "Próximamente").
   También la insignia de alertas del menú y los atajos / y N, que solo valen en esta pantalla. */
(function (Raiz) {
  "use strict";
  const { $ } = Raiz.utilidades;
  const { icono } = Raiz.iconos;
  const { cerrarPanel, ponerInsigniaMenu, registrarAtajo } = Raiz.ui;
  const { navegar, tomarTurno, turnoVigente, registrar, alEnrutar } = Raiz.router;
  const { alCambiar } = Raiz.datos;
  const { listarFilas, contarAlertas, leerDetalle, listarInsumos } = Raiz.arboles.repositorio;
  const { estado } = Raiz.arboles;
  const { pintarResultados } = Raiz.arboles.lista;
  const { barraFiltros, montarFiltros } = Raiz.arboles.filtros;
  const franja = Raiz.arboles.resumen;
  const { abrirFicha } = Raiz.arboles.ficha;
  const { abrirRevision } = Raiz.arboles.revision;
  const { abrirFormulario } = Raiz.arboles.formulario;
  const { abrirTratamiento } = Raiz.arboles.tratamiento;

  // Rutas: #/arboles (lista), #/arboles/nuevo, #/arboles/ARB-05 (ficha), …/editar, …/revisar y …/tratar.
  // Cualquier otra vuelve a la lista
  async function renderizar(contenido, partes = []) {
    const turno = tomarTurno();
    const filas = await listarFilas();
    if (!turnoVigente(turno)) return;

    contenido.innerHTML = `
      <header class="encabezado-lista">
        <h1 class="titulo-pantalla">${icono("arbol")}Árboles</h1>
        <p class="contador" id="contador-arboles" aria-live="polite"></p>
        <a class="boton boton-primario" href="#/arboles/nuevo">+ Nuevo árbol</a>
      </header>
      ${franja.htmlResumen(filas)}
      ${barraFiltros(filas)}
      <div id="resultados-arboles"></div>`;

    const pintar = () => {
      pintarResultados(filas);
      franja.marcar(contenido);
    };
    montarFiltros(contenido, pintar);
    franja.montar(contenido);
    pintar();

    const [codigo, accion] = partes;
    cerrarPanel();
    if (!codigo) {
      if (estado.enfocarBusqueda) $("#buscar-arboles", contenido).focus();
      estado.enfocarBusqueda = false;
      return;
    }
    if (codigo === "nuevo") {
      await abrirFormulario(null, filas.map((f) => f.arbol));
      return;
    }
    const fila = filas.find((f) => f.arbol.codigo === codigo);
    if (accion === "editar" && fila) {
      await abrirFormulario(fila.arbol, []);
      return;
    }
    if (accion === "revisar" && fila && !fila.arbol.baja) {
      abrirRevision(fila);
      return;
    }
    if (accion === "tratar" && fila && !fila.arbol.baja) {
      const insumos = await listarInsumos();
      if (turnoVigente(turno)) abrirTratamiento(fila, insumos);
      return;
    }
    if (!fila || accion) {
      location.replace("#/arboles");
      return;
    }
    const detalle = await leerDetalle(fila);
    if (turnoVigente(turno)) abrirFicha(fila, detalle);
  }

  // Insignia con el número de árboles que tienen al menos una alerta
  async function actualizarInsigniaMenu() {
    const total = await contarAlertas();
    ponerInsigniaMenu("arboles", total, `${total} ${total === 1 ? "árbol con alertas" : "árboles con alertas"}`);
  }

  // "/" enfoca el buscador. Con el panel abierto, vuelve a la lista y lo enfoca al pintar
  registrarAtajo("/", () => {
    const buscador = $("#buscar-arboles");
    if (buscador && !$("#panel")) {
      buscador.focus();
      buscador.select();
    } else {
      estado.enfocarBusqueda = true;
      navegar("#/arboles");
    }
  }, "arboles");

  // "N" abre el formulario de árbol nuevo
  registrarAtajo(["n", "N"], () => navegar("#/arboles/nuevo"), "arboles");

  // La insignia se refresca en cada cambio de ruta (en cualquier pantalla) y cuando cambian los árboles o sus revisiones
  alEnrutar(actualizarInsigniaMenu);
  alCambiar((almacenes) => {
    if (almacenes.includes("arboles") || almacenes.includes("revisiones")) actualizarInsigniaMenu();
  });
  registrar("arboles", { titulo: "Árboles", icono: "arbol", renderizar });
})(window.Raiz = window.Raiz || {});

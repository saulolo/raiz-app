/* js/modulos/arboles/pantalla.js
   Pantalla de Árboles: orquesta lista, filtros y panel (ficha, formulario o registro) según la ruta, y se registra en el router (reemplaza a "Próximamente").
   También la insignia de alertas del menú y los atajos / y N, que solo valen en esta pantalla. */
(function (Raiz) {
  "use strict";
  const { $ } = Raiz.utilidades;
  const { icono } = Raiz.iconos;
  const { cerrarPanel, ponerInsigniaMenu, registrarAtajo } = Raiz.ui;
  const { navegar, tomarTurno, turnoVigente, registrar, alEnrutar } = Raiz.router;
  const { alCambiar, mezclaEnCurso } = Raiz.datos;
  const { listarFilas, contarAlertas, leerDetalle, listarInsumos } = Raiz.arboles.repositorio;
  const { estado } = Raiz.arboles;
  const { pintarResultados } = Raiz.arboles.lista;
  const { barraFiltros, montarFiltros } = Raiz.arboles.filtros;
  const franja = Raiz.arboles.resumen;
  const { abrirFicha } = Raiz.arboles.ficha;
  const { abrirFormulario } = Raiz.arboles.formulario;
  const { agruparPorDia } = Raiz.arboles.dia;
  const { ACTIVIDADES, abrirRegistro } = Raiz.arboles.registro;

  // Rutas: #/arboles (lista), #/arboles/nuevo, #/arboles/ARB-05 (ficha), …/editar, …/registrar, …/registrar/<actividad> (ya marcada),
  // …/registrar/mezcla (con la mezcla en curso de la calculadora; si no hay, el formulario normal)
  // y …/dia/AAAA-MM-DD (corregir lo de un día). Cualquier otra vuelve a la lista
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

    const [codigo, accion, id] = partes;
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
    if (accion === "registrar" && fila && !fila.arbol.baja && (!id || id === "mezcla" || ACTIVIDADES[id])) {
      const insumos = await listarInsumos();
      if (turnoVigente(turno)) abrirRegistro(fila, insumos, { marcadas: id ? [id] : [], mezcla: id === "mezcla" ? mezclaEnCurso.parteDe(codigo) : null });
      return;
    }
    // Lo guardado se corrige también en un árbol dado de baja
    if (accion === "dia" && fila) {
      const [{ aplicaciones }, insumos] = await Promise.all([leerDetalle(fila), listarInsumos()]);
      if (!turnoVigente(turno)) return;
      const dia = agruparPorDia(fila.revisiones, aplicaciones).find((d) => d.fecha === id);
      if (dia) abrirRegistro(fila, insumos, { dia, vigente: () => turnoVigente(turno) });
      else location.replace("#/arboles");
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

  // La insignia se refresca en cada cambio de ruta (en cualquier pantalla) y cuando cambian los árboles, sus revisiones o sus tratamientos
  alEnrutar(actualizarInsigniaMenu);
  alCambiar((almacenes) => {
    if (["arboles", "revisiones", "aplicaciones"].some((a) => almacenes.includes(a))) actualizarInsigniaMenu();
  });
  registrar("arboles", { titulo: "Árboles", icono: "arbol", renderizar });
})(window.Raiz = window.Raiz || {});

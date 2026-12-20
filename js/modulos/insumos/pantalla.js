/* js/modulos/insumos/pantalla.js
   Pantalla de Insumos: orquesta lista, filtros y panel (ficha o formulario) según la ruta, y se registra en el router.
   También la insignia de alertas del menú y los atajos / y N. */
(function (Raiz) {
  "use strict";
  const { $ } = Raiz.utilidades;
  const { icono } = Raiz.iconos;
  const { cerrarPanel, ponerInsigniaMenu, registrarAtajo } = Raiz.ui;
  const { navegar, leerRuta, tomarTurno, turnoVigente, registrar, alEnrutar } = Raiz.router;
  const { alCambiar } = Raiz.datos;
  const { listarConEstado, contarAlertas, leerCodigosEnlazables } = Raiz.insumos.repositorio;
  const { estado } = Raiz.insumos;
  const { pintarResultados } = Raiz.insumos.lista;
  const { barraFiltros, montarFiltros } = Raiz.insumos.filtros;
  const franja = Raiz.insumos.resumen;
  const { abrirFicha } = Raiz.insumos.ficha;
  const { abrirFormulario } = Raiz.insumos.formulario;
  const { abrirFormularioBodega } = Raiz.insumos.formularioBodega;

  // Rutas: #/insumos (lista), #/insumos/FIT-004 (ficha), #/insumos/nuevo y #/insumos/FIT-004/editar (formulario)
  // y #/insumos/FIT-004/bodega (Actualizar bodega)
  async function renderizar(contenido, partes = []) {
    const turno = tomarTurno();
    const [codigo, accion] = partes;
    // La ficha necesita los códigos que existen, para los enlaces de "Dónde se usa"
    const [{ filas }, enlazables] = await Promise.all([
      listarConEstado(), codigo && codigo !== "nuevo" && !accion ? leerCodigosEnlazables() : null
    ]);
    if (!turnoVigente(turno)) return;

    contenido.innerHTML = `
      <header class="encabezado-lista">
        <h1 class="titulo-pantalla">${icono("frasco")}Insumos</h1>
        <p class="contador" id="contador-insumos" aria-live="polite"></p>
        <a class="boton boton-primario" href="#/insumos/nuevo">+ Nuevo insumo</a>
      </header>
      ${franja.htmlResumen(filas)}
      ${barraFiltros()}
      <div id="resultados-insumos"></div>`;

    const pintar = () => {
      pintarResultados(filas);
      franja.marcar(contenido);
    };
    montarFiltros(contenido, pintar);
    franja.montar(contenido, pintar);
    pintar();

    cerrarPanel();
    if (!codigo) {
      if (estado.enfocarBusqueda) $("#buscar-insumos", contenido).focus();
      estado.enfocarBusqueda = false;
      return;
    }
    if (codigo === "nuevo") {
      abrirFormulario(null);
      return;
    }
    const fila = filas.find((f) => f.insumo.codigo === codigo);
    if (!fila || (accion && accion !== "editar" && accion !== "bodega")) {
      location.replace("#/insumos");
      return;
    }
    if (accion === "editar") abrirFormulario(fila.insumo, fila.bodega);
    else if (accion === "bodega") abrirFormularioBodega(fila);
    else abrirFicha(fila, enlazables);
  }

  // Insignia con el número de insumos con alerta (vencimiento o bodega) en el ítem Insumos
  async function actualizarInsigniaMenu() {
    const total = await contarAlertas();
    const titulo = `${total} ${total === 1 ? "insumo vencido, por vencer o por reponer" : "insumos vencidos, por vencer o por reponer"}`;
    ponerInsigniaMenu("insumos", total, titulo);
  }

  // "/" enfoca el buscador (si no está a la vista, navega y lo enfoca al pintar)
  registrarAtajo("/", () => {
    const buscador = $("#buscar-insumos");
    if (buscador && !$("#panel") && leerRuta().modulo === "insumos") {
      buscador.focus();
      buscador.select();
    } else {
      estado.enfocarBusqueda = true;
      navegar("#/insumos");
    }
  });

  // "N" abre el formulario de insumo nuevo
  registrarAtajo(["n", "N"], () => navegar("#/insumos/nuevo"));

  // La insignia se refresca en cada cambio de ruta y cuando cambian los insumos, lo que descuenta de la
  // bodega o los ajustes (por ejemplo, los días de anticipación en Respaldo), sin que otro módulo tenga que llamarla
  alEnrutar(actualizarInsigniaMenu);
  alCambiar((almacenes) => {
    if (["insumos", "ajustes", "aplicaciones", "alimentos"].some((a) => almacenes.includes(a))) actualizarInsigniaMenu();
  });
  registrar("insumos", { titulo: "Insumos", icono: "frasco", porDefecto: true, renderizar });
})(window.Raiz = window.Raiz || {});

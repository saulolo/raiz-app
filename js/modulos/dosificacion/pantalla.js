/* js/modulos/dosificacion/pantalla.js
   Pantalla de Dosificación: abre la calculadora (con el panel "Usar en registro") o el historial según la ruta, y se registra
   en el router. También los atajos / y N. */
(function (Raiz) {
  "use strict";
  const { $ } = Raiz.utilidades;
  const { icono } = Raiz.iconos;
  const { cerrarPanel, confirmar, registrarAtajo } = Raiz.ui;
  const { navegar, tomarTurno, turnoVigente, registrar } = Raiz.router;
  const { mezclaEnCurso } = Raiz.datos;
  const { leerInsumos, leerLugares, leerHistorial } = Raiz.dosificacion.repositorio;
  const { pintarCalculadora } = Raiz.dosificacion.calculadora;
  const { lugaresActivos } = Raiz.dosificacion.modelo;
  const { textoPreparar, abrirFavorita } = Raiz.dosificacion.calculo;
  const { htmlMezclaEnCurso, nombreMezcla, abrirLugares } = Raiz.dosificacion.lugares;
  const { pintarFavoritas, pedirFavorita } = Raiz.dosificacion.favoritas;
  const { pintarHistorial } = Raiz.dosificacion.historial;
  const { abrirFicha } = Raiz.dosificacion.ficha;
  const estado = Raiz.dosificacion.estado;

  const INICIO = "#/dosificacion";
  const HISTORIAL = `${INICIO}/historial`;
  const hrefProducto = (codigo) => (codigo ? `${INICIO}/producto/${encodeURIComponent(codigo)}` : INICIO);

  const quedaMezcla = () => Boolean(mezclaEnCurso.leer()) && mezclaEnCurso.leer().queda > 0;

  // accion: HTML de la derecha del título. enHistorial: cuál de las dos vistas está abierta
  const htmlEncabezado = (enHistorial, accion) => `
    <header class="encabezado-lista">
      <h1 class="titulo-pantalla">${icono("gota")}Dosificación</h1>
      ${accion}
    </header>
    <nav class="vistas-dosificacion" aria-label="Vistas de Dosificación">
      <a href="${INICIO}" ${enHistorial ? "" : `aria-current="page"`}>Calculadora</a>
      <a href="${HISTORIAL}" ${enHistorial ? `aria-current="page"` : ""}>Historial</a>
    </nav>`;

  // Con otro producto, o para repetir, la calculadora empieza vacía
  function elegirProducto(codigo) {
    estado.calculadora = { ...estado.calculadoraVacia(), codigoInsumo: codigo };
  }

  // #/dosificacion/historial y …/historial/<id> (ficha en el panel; si no existe, vuelve al historial)
  async function renderizarHistorial(contenido, id, turno) {
    const filas = await leerHistorial();
    if (!turnoVigente(turno)) return;
    cerrarPanel();
    contenido.innerHTML = `${htmlEncabezado(true, `<p class="contador" id="contador-historial" aria-live="polite"></p>`)}<div id="zona-historial"></div>`;
    document.title = "Historial · Dosificación · Raíz";
    pintarHistorial($("#zona-historial", contenido), filas, $("#contador-historial", contenido));
    if (!id) return;
    const fila = filas.find((f) => f.aplicacion.id === id);
    if (!fila) {
      location.replace(HISTORIAL);
      return;
    }
    abrirFicha(fila, (codigo) => {
      elegirProducto(codigo);
      navegar(hrefProducto(codigo));
    });
  }

  // Rutas: las del historial, #/dosificacion, #/dosificacion/producto/FIT-002 (con ese producto elegido) y #/dosificacion/usar (elegir el lugar;
  // sin una mezcla en curso, vuelve a la calculadora)
  async function renderizar(contenido, partes = []) {
    const turno = tomarTurno();
    const [vista, codigo] = partes;
    if (vista === "historial") {
      await renderizarHistorial(contenido, codigo, turno);
      return;
    }
    const [insumos, lugares] = await Promise.all([leerInsumos(), vista === "usar" ? leerLugares() : null]);
    if (!turnoVigente(turno)) return;
    const existe = !vista || (vista === "usar" && quedaMezcla()) || (vista === "producto" && insumos.some((i) => i.codigo === codigo));
    if (!existe) {
      location.replace(INICIO);
      return;
    }
    if (vista === "producto" && estado.calculadora.codigoInsumo !== codigo) elegirProducto(codigo);

    cerrarPanel();
    contenido.innerHTML = `
      ${htmlEncabezado(false, `<button type="button" class="boton" id="mezcla-nueva">Empezar de nuevo</button>`)}
      ${htmlMezclaEnCurso(insumos)}
      <div id="zona-favoritas"></div>
      <div id="zona-calculadora"></div>`;
    $("#mezcla-nueva", contenido).addEventListener("click", empezarDeNuevo);
    const alAbrir = (favorita, insumo) => {
      estado.calculadora = { ...estado.calculadoraVacia(), codigoInsumo: insumo.codigo, ...abrirFavorita(favorita, insumo) };
      navegar(hrefProducto(insumo.codigo));
    };
    const pintarLasFavoritas = () => pintarFavoritas($("#zona-favoritas", contenido), insumos, alAbrir);
    await pintarLasFavoritas();
    if (!turnoVigente(turno)) return;
    // La dirección sigue al producto sin volver a pintar, para que recargar lo conserve
    pintarCalculadora($("#zona-calculadora", contenido), insumos, {
      alElegir: (elegido) => history.replaceState(history.state, "", hrefProducto(elegido)),
      alUsar: (mezcla) => usarMezcla(mezcla, insumos),
      alGuardar: async (mezcla, insumo) => { if (await pedirFavorita(mezcla, insumo)) pintarLasFavoritas(); }
    });
    if (vista === "usar") abrirLugares(lugaresActivos(lugares), insumos);
    else if (mezclaEnCurso.leer() && !quedaMezcla()) mezclaEnCurso.borrar(); // se gastó toda: el aviso sale una sola vez
  }

  // Si de la mezcla en curso ya se usó algo y queda, pide confirmación antes de cambiarla por otra
  async function puedeDejarla(insumos) {
    if (!mezclaEnCurso.aMedias()) return true;
    const { mezcla, queda } = mezclaEnCurso.leer();
    return confirmar({
      titulo: "¿Empezar otra mezcla?",
      mensaje: `Todavía quedan ${textoPreparar(queda, mezcla.medida)} de ${nombreMezcla(mezcla, insumos)} sin registrar. Lo ya registrado no cambia.`,
      textoAceptar: "Empezar otra", textoCancelar: "Seguir con esta"
    });
  }

  // La misma mezcla sigue con lo que queda; una distinta empieza de cero
  async function usarMezcla(mezcla, insumos) {
    const actual = mezclaEnCurso.leer();
    const esLaMisma = quedaMezcla() && JSON.stringify(actual.mezcla) === JSON.stringify(mezcla);
    if (!esLaMisma) {
      if (!await puedeDejarla(insumos)) return;
      mezclaEnCurso.poner(mezcla);
    }
    navegar(`${INICIO}/usar`);
  }

  async function empezarDeNuevo() {
    if (!await puedeDejarla(await leerInsumos())) return;
    mezclaEnCurso.borrar();
    estado.calculadora = estado.calculadoraVacia();
    navegar(INICIO);
  }

  // "/" enfoca el buscador del historial. Fuera de él, o con la ficha abierta, va al historial y lo enfoca al pintar
  registrarAtajo("/", () => {
    const buscador = $("#buscar-historial");
    if (buscador && !$("#panel")) {
      buscador.focus();
      buscador.select();
    } else {
      estado.enfocarBusqueda = true;
      navegar(HISTORIAL);
    }
  }, "dosificacion");
  registrarAtajo(["n", "N"], empezarDeNuevo, "dosificacion");
  registrar("dosificacion", { titulo: "Dosificación", icono: "gota", renderizar });
  // La dirección de antes, por si quedó guardada
  registrar("aplicaciones", { titulo: "Dosificación", icono: "gota", renderizar: () => location.replace(INICIO) });
})(window.Raiz = window.Raiz || {});

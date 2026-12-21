/* js/modulos/huerta/pantalla.js
   Pantalla de Huerta: orquesta las camas, los cultivos y el panel según la ruta, y se registra en el router (reemplaza a "Próximamente").
   También la insignia de alertas del menú y los atajos / y N, que solo valen en esta pantalla. */
(function (Raiz) {
  "use strict";
  const { $ } = Raiz.utilidades;
  const { icono } = Raiz.iconos;
  const { cerrarPanel, ponerInsigniaMenu, registrarAtajo } = Raiz.ui;
  const { navegar, tomarTurno, turnoVigente, registrar, alEnrutar } = Raiz.router;
  const { alCambiar, mezclaEnCurso } = Raiz.datos;
  const { siguienteCodigo } = Raiz.huerta.modelo;
  const { leerHuerta, contarAlertas, leerDetalle, listarInsumos } = Raiz.huerta.repositorio;
  const { estado } = Raiz.huerta;
  const { pintarResultados } = Raiz.huerta.lista;
  const { barraFiltros, montarFiltros } = Raiz.huerta.filtros;
  const franja = Raiz.huerta.resumen;
  const { htmlPendientes } = Raiz.huerta.pendientes;
  const { montarHechas, abrirTareas } = Raiz.huerta.tareas;
  const { abrirFormularioTarea } = Raiz.huerta.formularioTarea;
  const { abrirFichaCama } = Raiz.huerta.fichaCama;
  const { abrirFormularioCama } = Raiz.huerta.formularioCama;
  const { abrirFormularioCultivo } = Raiz.huerta.formularioCultivo;
  const { abrirFichaCultivo } = Raiz.huerta.fichaCultivo;
  const { abrirRevision } = Raiz.huerta.revision;
  const { abrirAplicacion } = Raiz.huerta.aplicacion;
  const { abrirCosecha } = Raiz.huerta.cosecha;
  const { abrirTrasplante } = Raiz.huerta.trasplante;
  const { renderizarTipos } = Raiz.huerta.tiposVistas;
  const { renderizarAsociaciones } = Raiz.huerta.asociacionesVista;

  const volverAHuerta = () => location.replace("#/huerta");

  // …/aplicar/mezcla: con la mezcla en curso de la calculadora. Si no hay una para ese lugar, sale el formulario normal
  const mezclaPara = (codigo, id) => (id === "mezcla" ? mezclaEnCurso.parteDe(codigo) : null);

  // Corregir una aplicación del cultivo o de la cama (codigo). Las de toda la cama se corrigen desde la cama
  async function abrirAplicacionGuardada(destino, codigo, aplicaciones, id, turno) {
    const guardada = aplicaciones.find((a) => a.id === id && a.arbolOCultivo === codigo);
    if (!guardada) {
      volverAHuerta();
      return;
    }
    const insumos = await listarInsumos();
    if (turnoVigente(turno)) abrirAplicacion(destino, insumos, guardada);
  }

  // #/huerta/CAM-01, …/editar, …/aplicar y …/aplicacion/<id> (corregir una). Una cama dada de baja solo se puede ver y reactivar
  async function abrirCama(resumen, [accion, id], turno) {
    const { cama } = resumen;
    if (!accion) {
      const detalle = await leerDetalle(resumen);
      if (turnoVigente(turno)) abrirFichaCama(resumen, detalle);
    } else if (accion === "editar" && !cama.baja) {
      abrirFormularioCama(cama, cama.codigo);
    } else if (accion === "aplicar" && !cama.baja) {
      const insumos = await listarInsumos();
      if (turnoVigente(turno)) abrirAplicacion({ cama }, insumos, null, mezclaPara(cama.codigo, id));
    } else if (accion === "aplicacion" && !cama.baja) {
      await abrirAplicacionGuardada({ cama }, cama.codigo, resumen.aplicaciones, id, turno);
    } else {
      volverAHuerta();
    }
  }

  // #/huerta/CUL-01, …/editar, …/revisar, …/revisar/<id> (corregir una), …/aplicar, …/aplicacion/<id> (corregir una), …/cosechar (solo en cama), …/cosechar/<id> (corregir una) y …/trasplantar (solo en semillero). Un cultivo terminado solo se puede ver
  async function abrirCultivo(fila, [accion, id], camas, turno) {
    if (!accion) {
      const detalle = await leerDetalle(fila);
      if (turnoVigente(turno)) abrirFichaCultivo(fila, detalle);
    } else if (accion === "editar" && fila.etapa !== "terminado") {
      abrirFormularioCultivo(fila, camas);
    } else if (accion === "revisar" && fila.etapa !== "terminado") {
      const guardada = id ? fila.revisiones.find((r) => r.id === id) : null;
      if (id && !guardada) volverAHuerta();
      else await abrirRevision(fila, guardada, () => turnoVigente(turno));
    } else if (accion === "aplicar" && fila.etapa !== "terminado") {
      const insumos = await listarInsumos();
      if (turnoVigente(turno)) abrirAplicacion(fila, insumos, null, mezclaPara(fila.cultivo.codigo, id));
    } else if (accion === "aplicacion" && fila.etapa !== "terminado") {
      await abrirAplicacionGuardada(fila, fila.cultivo.codigo, fila.aplicaciones, id, turno);
    } else if (accion === "cosechar" && id && fila.etapa !== "terminado") {
      const guardada = fila.cosechas.find((c) => c.id === id);
      const { insumos } = await leerDetalle(fila);
      if (!turnoVigente(turno)) return;
      if (guardada) abrirCosecha(fila, insumos, guardada);
      else volverAHuerta();
    } else if (accion === "cosechar" && !id && fila.etapa === "cama") {
      const { insumos } = await leerDetalle(fila);
      if (turnoVigente(turno)) abrirCosecha(fila, insumos);
    } else if (accion === "trasplantar" && fila.etapa === "semillero") {
      abrirTrasplante(fila, camas);
    } else {
      volverAHuerta();
    }
  }

  // #/huerta/tareas, #/huerta/tarea-nueva (o …/tarea-nueva/CUL-01, de un cultivo activo o una cama en uso) y #/huerta/TAR-01/editar
  // → true si la ruta era de tareas
  function abrirRutaDeTareas(huerta, codigo, accion) {
    const { camas, filas, tareasGenerales } = huerta;
    if (codigo === "tareas" && !accion) {
      abrirTareas(huerta);
      return true;
    }
    if (codigo === "tarea-nueva") {
      const vale = !accion || camas.some(({ cama }) => cama.codigo === accion && !cama.baja)
        || filas.some(({ cultivo }) => cultivo.codigo === accion && !cultivo.cierre);
      if (vale) abrirFormularioTarea(null, huerta, accion);
      return vale;
    }
    const tarea = [...tareasGenerales, ...[...camas, ...filas].flatMap((x) => x.tareas)].find((t) => t.codigo === codigo);
    if (!tarea || accion !== "editar") return false;
    abrirFormularioTarea(tarea, huerta);
    return true;
  }

  // Rutas: #/huerta, #/huerta/tipos… y #/huerta/asociaciones… (catálogos que se dibujan aparte), #/huerta/cama-nueva, #/huerta/nuevo (o …/nuevo/CAM-01), las de tareas y las de una cama o un cultivo. Cualquier otra vuelve a #/huerta
  async function renderizar(contenido, partes = []) {
    if (partes[0] === "tipos") {
      renderizarTipos(contenido, partes.slice(1));
      return;
    }
    if (partes[0] === "asociaciones") {
      renderizarAsociaciones(contenido, partes.slice(1));
      return;
    }
    const turno = tomarTurno();
    const huerta = await leerHuerta();
    if (!turnoVigente(turno)) return;

    contenido.innerHTML = `
      <header class="encabezado-lista">
        <h1 class="titulo-pantalla">${icono("brote")}Huerta</h1>
        <p class="contador" id="contador-huerta" aria-live="polite"></p>
        <a class="boton" href="#/huerta/tipos">Tipos de huerto</a>
        <a class="boton" href="#/huerta/asociaciones">Asociaciones</a>
        <a class="boton" href="#/huerta/tarea-nueva">+ Tarea</a>
        <a class="boton" href="#/huerta/cama-nueva">+ Cama</a>
        <a class="boton boton-primario" href="#/huerta/nuevo">+ Nuevo cultivo</a>
      </header>
      ${huerta.camas.length || huerta.filas.length || huerta.tareasGenerales.length ? htmlPendientes(huerta) : ""}
      ${franja.htmlResumen(huerta.filas)}
      ${barraFiltros(huerta.filas)}
      <div id="resultados-huerta"></div>`;
    montarHechas(contenido);
    const pintar = () => {
      pintarResultados(huerta);
      franja.marcar(contenido);
    };
    montarFiltros(contenido, pintar);
    franja.montar(contenido);
    pintar();

    const [codigo, accion, extra] = partes;
    cerrarPanel();
    if (!codigo) {
      const buscador = $("#buscar-huerta", contenido);
      if (estado.enfocarBusqueda && buscador) buscador.focus();
      estado.enfocarBusqueda = false;
      return;
    }
    if (codigo === "cama-nueva" && !accion) {
      abrirFormularioCama(null, siguienteCodigo("CAM", huerta.camas.map((c) => c.cama)));
      return;
    }
    const camasEnUso = huerta.camas.map((c) => c.cama).filter((c) => !c.baja);
    if (codigo === "nuevo" && (!accion || camasEnUso.some((c) => c.codigo === accion))) {
      abrirFormularioCultivo(null, camasEnUso, accion);
      return;
    }
    if (abrirRutaDeTareas(huerta, codigo, accion)) return;
    const fila = huerta.filas.find((f) => f.cultivo.codigo === codigo);
    const resumen = huerta.camas.find((c) => c.cama.codigo === codigo);
    if (resumen) await abrirCama(resumen, [accion, extra], turno);
    else if (fila) await abrirCultivo(fila, [accion, extra], camasEnUso, turno);
    else volverAHuerta();
  }

  async function actualizarInsigniaMenu() {
    const total = await contarAlertas();
    ponerInsigniaMenu("huerta", total, `${total} ${total === 1 ? "alerta" : "alertas"} en la huerta`);
  }

  // "/" enfoca el buscador. Con el panel abierto, vuelve a la pantalla principal y lo enfoca al pintar
  registrarAtajo("/", () => {
    // En Asociaciones, "/" va a su buscador
    const buscador = $("#buscar-huerta") || $("#buscar-asociaciones");
    if (buscador && !$("#panel")) {
      buscador.focus();
      buscador.select();
    } else {
      estado.enfocarBusqueda = true;
      navegar("#/huerta");
    }
  }, "huerta");

  // "N" abre el formulario de cultivo nuevo
  registrarAtajo(["n", "N"], () => navegar("#/huerta/nuevo"), "huerta");

  // La insignia se refresca en cada cambio de ruta (en cualquier pantalla) y cuando cambia algo de lo que depende
  const CON_ALERTAS = ["camas", "cultivos", "revisionesCultivo", "aplicaciones", "tareas"];
  alEnrutar(actualizarInsigniaMenu);
  alCambiar((almacenes) => {
    if (almacenes.some((a) => CON_ALERTAS.includes(a))) actualizarInsigniaMenu();
  });
  registrar("huerta", { titulo: "Huerta", icono: "brote", renderizar });
})(window.Raiz = window.Raiz || {});

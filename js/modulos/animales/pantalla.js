/* js/modulos/animales/pantalla.js
   Pantalla de Animales: orquesta las tarjetas de los lotes y el panel según la ruta, y se registra en el router
   (reemplaza a "Próximamente"). */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;
  const { hoyIso } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { cerrarPanel, ponerInsigniaMenu, registrarAtajo } = Raiz.ui;
  const { navegar, tomarTurno, turnoVigente, registrar, alEnrutar } = Raiz.router;
  const { alCambiar, mezclaEnCurso } = Raiz.datos;
  const { textoTotales, lotesDestino } = Raiz.animales.modelo;
  const { leerAnimales, contarAlertas, leerDetalle, leerParaRetiros, listarInsumos } = Raiz.animales.repositorio;
  const { htmlLotes } = Raiz.animales.lista;
  const { htmlPendientes } = Raiz.animales.pendientes;
  const franja = Raiz.animales.resumen;
  const { montarHechas, abrirTareas, abrirFormularioTarea } = Raiz.animales.tareas;
  const { abrirFormulario } = Raiz.animales.formulario;
  const { abrirFicha } = Raiz.animales.ficha;
  const { movimientoEliminable } = Raiz.animales.historial;
  const { abrirMovimiento } = Raiz.animales.movimiento;
  const { abrirHuevos } = Raiz.animales.huevos;
  const { abrirRevision } = Raiz.animales.revision;
  const { abrirAplicacion } = Raiz.animales.aplicacion;
  const { abrirAlimento } = Raiz.animales.alimento;

  const volverAAnimales = () => location.replace("#/animales");

  // #/animales/LOT-01, …/editar, …/mover, …/revisar, …/aplicar, …/alimento y …/huevos (solo si anota huevos). Un lote terminado solo se puede ver.
  // …/revisar/<id>, …/aplicacion/<id>, …/mover/<id>, …/huevos/<id> y …/alimento/<id>: corregir un registro guardado. …/aplicar/<id>: desde el recordatorio de dosis de esa aplicación, que trae la clase y el producto puestos.
  // …/aplicar/mezcla: con la mezcla en curso de la calculadora; si no hay una para ese lote, sale el formulario normal
  async function abrirLote(fila, [accion, extra], animales, turno) {
    // El registro de esa lista que pide la ruta: undefined si no existe, null si no pide ninguno
    const guardado = (registros) => (extra ? registros.find((r) => r.id === extra) : null);
    if (extra && accion === "editar") {
      volverAAnimales();
      return;
    }
    if (!accion) {
      const detalle = await leerDetalle(fila);
      if (turnoVigente(turno)) abrirFicha(fila, detalle, animales.filas);
    } else if (accion === "editar" && !fila.lote.cierre) {
      abrirFormulario(fila);
    } else if (accion === "mover" && !fila.lote.cierre) {
      const [{ insumos }, retiros] = await Promise.all([leerDetalle(fila), leerParaRetiros()]);
      if (!turnoVigente(turno)) return;
      const movimiento = guardado(fila.movimientos);
      const lotes = new Map(animales.filas.map((f) => [f.lote.codigo, f.lote]));
      if (extra && !(movimiento && movimientoEliminable(movimiento, lotes))) volverAAnimales();
      else abrirMovimiento(fila, lotesDestino(animales, fila.lote), insumos, retiros, movimiento);
    } else if (accion === "revisar" && !fila.lote.cierre) {
      const guardada = guardado(fila.revisiones);
      if (extra && !guardada) volverAAnimales();
      else await abrirRevision(fila, guardada, () => turnoVigente(turno));
    } else if (accion === "aplicar" && !fila.lote.cierre) {
      const deMezcla = extra === "mezcla";
      const pendiente = extra && !deMezcla ? fila.recordatorios.find((r) => r.tipo === "dosis" && r.aplicacion.id === extra) : null;
      if (extra && !deMezcla && !pendiente) {
        location.replace(`#/animales/${encodeURIComponent(fila.lote.codigo)}/aplicar`);
        return;
      }
      const insumos = await listarInsumos();
      if (turnoVigente(turno)) abrirAplicacion(fila, insumos, pendiente && pendiente.aplicacion, null, deMezcla ? mezclaEnCurso.parteDe(fila.lote.codigo) : null);
    } else if (accion === "aplicacion" && !fila.lote.cierre) {
      const guardada = fila.aplicaciones.find((a) => a.id === extra);
      const insumos = await listarInsumos();
      if (!turnoVigente(turno)) return;
      if (guardada) abrirAplicacion(fila, insumos, null, guardada);
      else volverAAnimales();
    } else if (accion === "alimento" && !fila.lote.cierre) {
      const insumos = await listarInsumos();
      if (!turnoVigente(turno)) return;
      const registro = guardado(fila.alimentos);
      if (registro === undefined) volverAAnimales();
      else abrirAlimento(fila, insumos, registro);
    } else if (accion === "huevos" && !fila.lote.cierre && (extra || fila.lote.anotarHuevos)) {
      const [{ insumos }, retiros] = await Promise.all([leerDetalle(fila), leerParaRetiros()]);
      if (!turnoVigente(turno)) return;
      const postura = guardado(fila.posturas);
      if (postura === undefined) volverAAnimales();
      else abrirHuevos(fila, insumos, retiros, postura);
    } else {
      volverAAnimales();
    }
  }

  // #/animales/tareas, #/animales/tarea-nueva[/LOT-01] y #/animales/TAN-01/editar → true si la ruta era de tareas
  function abrirRutaDeTareas(animales, [codigo, accion, extra]) {
    const lote = (c) => animales.activos.find((f) => f.lote.codigo === c);
    if (codigo === "tareas" && !accion) abrirTareas(animales);
    else if (codigo === "tarea-nueva" && !extra && (!accion || lote(accion))) abrirFormularioTarea(null, animales, accion || null);
    else if (/^TAN-\d+$/.test(codigo)) {
      const tarea = animales.filas.flatMap((f) => f.tareas).concat(animales.tareasGenerales).find((t) => t.codigo === codigo);
      if (tarea && accion === "editar" && !extra) abrirFormularioTarea(tarea, animales);
      else volverAAnimales();
    } else return false;
    return true;
  }

  // Rutas: #/animales, #/animales/nuevo, las de tareas y las de un lote. Cualquier otra vuelve a #/animales
  async function renderizar(contenido, partes = []) {
    const turno = tomarTurno();
    const animales = await leerAnimales();
    if (!turnoVigente(turno)) return;

    contenido.innerHTML = `
      <header class="encabezado-lista">
        <h1 class="titulo-pantalla">${icono("gallina")}Animales</h1>
        <p class="contador">${escaparHtml(textoTotales(animales)).replace(/\d[\d.]*/g, "<strong>$&</strong>")}</p>
        <a class="boton" href="#/animales/tarea-nueva">+ Tarea</a>
        <a class="boton boton-primario" href="#/animales/nuevo">+ Nuevo lote</a>
      </header>
      ${franja.htmlResumen(animales, hoyIso())}
      ${animales.filas.length ? htmlPendientes(animales) : ""}
      ${htmlLotes(animales, hoyIso())}`;

    montarHechas(contenido);
    franja.montar(contenido);
    const [codigo, accion, extra] = partes;
    cerrarPanel();
    if (!codigo) return;
    if (codigo === "nuevo" && !accion) {
      abrirFormulario(null);
      return;
    }
    if (abrirRutaDeTareas(animales, partes)) return;
    const fila = animales.filas.find((f) => f.lote.codigo === codigo);
    if (fila && partes.length <= 3) await abrirLote(fila, [accion, extra], animales, turno);
    else volverAAnimales();
  }

  async function actualizarInsigniaMenu() {
    const total = await contarAlertas();
    ponerInsigniaMenu("animales", total, `${total} ${total === 1 ? "alerta" : "alertas"} en los animales`);
  }

  // "N" abre el formulario de lote nuevo
  registrarAtajo(["n", "N"], () => navegar("#/animales/nuevo"), "animales");

  // La insignia se refresca en cada cambio de ruta (en cualquier pantalla) y cuando cambia algo de lo que depende
  const CON_ALERTAS = ["lotes", "revisionesLote", "aplicaciones", "tareas"];
  alEnrutar(actualizarInsigniaMenu);
  alCambiar((almacenes) => {
    if (almacenes.some((a) => CON_ALERTAS.includes(a))) actualizarInsigniaMenu();
  });
  registrar("animales", { titulo: "Animales", icono: "gallina", renderizar });
})(window.Raiz = window.Raiz || {});

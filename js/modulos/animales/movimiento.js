/* js/modulos/animales/movimiento.js
   Registrar o corregir en el panel una entrada, una salida o un traslado a otro lote de la misma especie,
   con la advertencia del retiro de carne (no impide guardar), y eliminar uno sin dejar días con animales de menos. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso, fechaValida, formatearFecha } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel, confirmar } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { campoTexto, campoEnvoltura, leerFormulario, mostrarErrores, grupoOpciones } = Raiz.componentes;
  const { TIPOS_MOVIMIENTO, cantidadEn, retiroVigente, nombreProducto, saldoSinMovimiento, textoAnimales } = Raiz.animales.modelo;
  const { validarMovimiento } = Raiz.animales.validaciones;
  const { leerMovimientos, guardarMovimiento, eliminarMovimiento } = Raiz.animales.repositorio;
  const { hrefLote } = Raiz.animales.lista;
  const { confirmarEliminar } = Raiz.animales.historial;

  const SENTIDOS = { entrada: "Entrada", salida: "Salida", traslado: "Traslado" };

  // { clave: "Nombre" } de los tipos de un sentido
  const tiposDe = (sentido) => Object.fromEntries(Object.entries(TIPOS_MOVIMIENTO)
    .filter(([, tipo]) => tipo.sentido === sentido).map(([clave, tipo]) => [clave, tipo.nombre]));

  const tipo = (clave) => TIPOS_MOVIMIENTO[clave] || {};

  // destinos: lotes activos de la misma especie. Sin ninguno, el traslado solo se explica y no deja guardar
  function zonaDestino(destinos) {
    if (!destinos.length) {
      return `<p class="advertencia" id="sin-destinos">No hay otro lote activo de esta especie. Para trasladar, crea antes el lote que los recibe.</p>`;
    }
    return campoEnvoltura("loteDestino", "¿A qué lote van? *", `
      <select id="campo-loteDestino" name="loteDestino">
        <option value="">Elige el lote…</option>
        ${destinos.map((l) => `<option value="${escaparHtml(l.codigo)}">${escaparHtml(l.nombre)} · ${escaparHtml(l.codigo)}</option>`).join("")}
      </select>`, { ancho: true });
  }

  // Al editar no cambian el sentido ni los lotes de un traslado: solo el tipo, la cantidad, la fecha y lo demás
  const sentidoDe = (m) => (m.tipo === "traslado" ? "traslado" : tipo(m.tipo).sentido);
  const campoTipo = (sentido, elegido) => (sentido === "traslado" ? ""
    : grupoOpciones("tipo", sentido === "entrada" ? "¿Cómo llegaron? *" : "¿Por qué salieron? *", tiposDe(sentido), [elegido]));

  function formularioMovimiento({ lote, cantidad }, destinos, hoy, original) {
    const de = (campo) => (original && original[campo] !== null ? original[campo] : "");
    const hrefCerrar = hrefLote(lote.codigo);
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">${original ? `Editar ${SENTIDOS[sentidoDe(original)].toLowerCase()} del ${formatearFecha(original.fecha)}` : `Entrada o salida · ${escaparHtml(lote.nombre)}`}</h2>
      </header>
      <form id="formulario-movimiento" class="formulario formulario-rapido" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        <p class="ayuda">Hoy hay ${escaparHtml(textoAnimales(cantidad, lote))}.</p>
        ${original ? "" : grupoOpciones("sentido", "¿Qué pasó?", SENTIDOS)}
        <div id="zona-tipo">${original ? campoTipo(sentidoDe(original), original.tipo) : ""}</div>
        ${original && original.tipo === "traslado" ? `<p class="aviso-baja">Traslado de ${escaparHtml(original.codigoLote)} a ${escaparHtml(original.loteDestino)}. Cambia en los dos lotes.</p>` : ""}
        <div id="zona-destino" hidden>${original ? "" : zonaDestino(destinos)}</div>
        <div id="advertencia-retiro" aria-live="polite"></div>
        <fieldset>
          ${campoEnvoltura("cantidad", "¿Cuántos animales? *", `<input id="campo-cantidad" name="cantidad" type="number" min="1" step="1" inputmode="numeric" value="${de("cantidad")}">`)}
          ${campoEnvoltura("fecha", "Fecha *", `<input id="campo-fecha" name="fecha" type="date" max="${hoy}" value="${de("fecha") || hoy}">`)}
          <div id="zona-causa" class="campo-ancho" hidden>${campoTexto("causa", "Causa", de("causa"), { atributos: `autocomplete="off"`, ancho: true })}</div>
          <div id="zona-valor" hidden>
            ${campoEnvoltura("valorCop", "Valor total (pesos)", `<input id="campo-valorCop" name="valorCop" type="number" min="0" step="any" inputmode="decimal" value="${de("valorCop")}">`, { ayuda: "Opcional." })}
          </div>
          ${campoTexto("nota", "Nota (opcional)", de("nota"), { largo: true })}
        </fieldset>
        <div id="zona-terminar" hidden>
          <label class="interruptor">
            <input type="checkbox" id="campo-terminar" name="terminar" value="si" checked>
            <span class="interruptor-pista"></span><span>Terminar el lote</span>
          </label>
          <p class="ayuda">Con esta salida el lote queda sin animales. Terminado, sale de la pantalla principal y de los recordatorios; lo puedes reabrir.</p>
        </div>
        <div class="formulario-acciones">
          <a class="boton" href="${hrefCerrar}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Guardar</button>
        </div>
      </form>`;
  }

  // Venta, consumo o regalo durante el retiro de carne. retiros: { aplicaciones, movimientos }. insumos: Map código → insumo
  function htmlAdvertencia(codigo, clave, fecha, retiros, insumos) {
    if (!tipo(clave).avisaRetiro || !fechaValida(fecha)) return "";
    const retiro = retiroVigente(codigo, "carne", retiros, fecha);
    if (!retiro) return "";
    return `<p class="advertencia" role="alert">No consumir carne de estos animales hasta el ${formatearFecha(retiro.hasta)}, por la aplicación de
      ${escaparHtml(nombreProducto(retiro.aplicacion, insumos))} del ${formatearFecha(retiro.aplicacion.fecha)}. Si ya salieron, puedes guardarlo.</p>`;
  }

  // Los que quedan hoy si sale esa cantidad, o null si no es una salida
  function quedanHoy(formulario, codigo, movimientos) {
    const sentido = ($('input[name="sentido"]:checked', formulario) || {}).value;
    const cantidad = Number($("#campo-cantidad", formulario).value);
    if (!["salida", "traslado"].includes(sentido) || !Number.isInteger(cantidad) || cantidad < 1) return null;
    return cantidadEn(codigo, movimientos, hoyIso()) - cantidad;
  }

  function montarCampos(formulario, codigo, retiros, insumos, sinDestinos, original) {
    const valor = (nombre) => ($(`input[name="${nombre}"]:checked`, formulario) || {}).value || null;
    // Si la salida lo deja en cero, se ofrece terminarlo, ya marcado
    const ofrecerTerminar = () => { $("#zona-terminar", formulario).hidden = quedanHoy(formulario, codigo, retiros.movimientos) !== 0; };
    $("#campo-cantidad", formulario).addEventListener("input", ofrecerTerminar);
    const conectarTipos = () => $$('input[name="tipo"]', formulario).forEach((t) => t.addEventListener("change", alCambiarTipo));
    const advertir = () => {
      $("#advertencia-retiro", formulario).innerHTML = htmlAdvertencia(codigo, valor("tipo"), $("#campo-fecha", formulario).value, retiros, insumos);
    };
    // Lo que depende del tipo: la causa y el valor
    const alCambiarTipo = () => {
      $("#zona-causa", formulario).hidden = !tipo(valor("tipo")).conCausa;
      $("#zona-valor", formulario).hidden = !tipo(valor("tipo")).conValor;
      advertir();
    };
    $$('input[name="sentido"]', formulario).forEach((opcion) => opcion.addEventListener("change", () => {
      const sentido = opcion.value;
      $("#zona-tipo", formulario).innerHTML = campoTipo(sentido);
      conectarTipos();
      $("#zona-destino", formulario).hidden = sentido !== "traslado";
      $('button[type="submit"]', formulario).disabled = sentido === "traslado" && sinDestinos;
      ofrecerTerminar();
      alCambiarTipo();
    }));
    $("#campo-fecha", formulario).addEventListener("change", advertir);
    if (original) {
      conectarTipos();
      alCambiarTipo();
    }
  }

  async function guardarFormulario(formulario, lote, destinos, original) {
    const leidos = leerFormulario(formulario);
    const sentido = original ? sentidoDe(original) : leidos.sentido || null;
    const clave = sentido === "traslado" ? "traslado" : leidos.tipo || null;
    const datos = {
      sentido, tipo: clave, loteDestino: original ? original.loteDestino : sentido === "traslado" ? leidos.loteDestino || null : null,
      fecha: leidos.fecha, cantidad: leidos.cantidad,
      causa: tipo(clave).conCausa ? leidos.causa : null,
      valorCop: tipo(clave).conValor ? leidos.valorCop : null
    };
    // Los movimientos se leen de nuevo: otra pestaña pudo registrar una salida
    const movimientos = await leerMovimientos();
    const errores = validarMovimiento(datos, {
      codigo: original ? original.codigoLote : lote.codigo, hoy: hoyIso(), movimientos, original,
      destinos: original ? [original.loteDestino] : destinos.map((l) => l.codigo)
    });
    $$('input[type="number"], input[type="date"]', formulario).forEach((control) => {
      if (control.validity.badInput && !control.closest("[hidden]")) errores[control.name] = control.type === "date" ? "Fecha no válida." : "Escribe solo números.";
    });
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return;

    const ahora = ahoraIso();
    const { sentido: _, ...campos } = datos;
    // Se vuelve a contar con lo recién leído: solo se termina si de verdad queda en cero
    const terminar = leidos.terminar === "si" && !$("#zona-terminar", formulario).hidden && quedanHoy(formulario, lote.codigo, movimientos) === 0;
    await guardarMovimiento({
      ...(original || { id: `MOV:${ahora}:${lote.codigo}`, codigoLote: lote.codigo, inicial: false, creado: ahora }),
      ...campos,
      cantidad: Number(campos.cantidad), valorCop: campos.valorCop === null ? null : Number(campos.valorCop),
      nota: leidos.nota
    }, terminar ? { lote, cierre: { fecha: datos.fecha, motivo: "acabado", nota: null }, ahora } : {});
    navegar(hrefLote(lote.codigo));
  }

  // fila: un lote activo de leerAnimales. destinos: lotes a los que puede trasladar. insumos: Map código → insumo.
  // retiros: lo que devuelve leerParaRetiros. original: el registro que se corrige, o null
  function abrirMovimiento(fila, destinos, insumos, retiros, original = null) {
    const { lote } = fila;
    abrirPanel(formularioMovimiento(fila, destinos, hoyIso(), original), `${original ? "Editar entrada" : "Entrada"} o salida · ${lote.nombre} · Raíz`, hrefLote(lote.codigo));
    const formulario = $("#formulario-movimiento");
    montarCampos(formulario, lote.codigo, retiros, insumos, !destinos.length, original);
    $(original ? "#campo-cantidad" : 'input[name="sentido"]', formulario).focus();

    const guardar = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (guardar.disabled) return; // un doble toque no guarda dos veces
      guardar.disabled = true;
      try {
        await guardarFormulario(formulario, lote, destinos, original);
      } catch (error) {
        console.error("Raíz: no se pudo guardar la entrada o salida.", error);
        const general = $("#error-general", formulario);
        general.textContent = "No se pudo guardar. Intenta de nuevo.";
        general.hidden = false;
      } finally {
        guardar.disabled = false;
      }
    });
  }

  /* ---------- Eliminar ---------- */

  const avisar = (titulo, mensaje) => confirmar({ titulo, mensaje, textoAceptar: "Entendido", soloAceptar: true });

  // Se comprueba con los movimientos recién leídos que ningún día quede con animales de menos, en los dos lotes si es un traslado.
  // lotes: Map código → lote
  async function eliminarConComprobacion(codigo, movimiento, lotes) {
    const negativo = saldoSinMovimiento(await leerMovimientos(), movimiento);
    if (negativo) {
      const otro = negativo.codigo === codigo ? "este lote" : `${(lotes.get(negativo.codigo) || { nombre: negativo.codigo }).nombre} (${negativo.codigo})`;
      await avisar("No se puede eliminar",
        `Sin este registro, ${otro} quedaría con menos de cero animales el ${formatearFecha(negativo.fecha)}, por las salidas que vienen después. Elimina antes esas salidas. No se cambió nada.`);
      return;
    }
    const nombre = movimiento.tipo === "traslado" ? "el traslado" : `la ${tipo(movimiento.tipo).sentido} (${tipo(movimiento.tipo).nombre.toLowerCase()})`;
    confirmarEliminar(codigo, "¿Eliminar este registro?",
      `Se borrará ${nombre} del ${formatearFecha(movimiento.fecha)}, de ${movimiento.cantidad} ${movimiento.cantidad === 1 ? "animal" : "animales"}${movimiento.tipo === "traslado" ? ", en los dos lotes" : ""}. No se puede deshacer.`,
      () => eliminarMovimiento(movimiento));
  }

  // Conecta los botones "Eliminar" de las entradas y salidas de la ficha abierta
  function montarEliminarMovimientos(codigo, movimientos, lotes) {
    $$("[data-eliminar-movimiento]").forEach((boton) => boton.addEventListener("click", () =>
      eliminarConComprobacion(codigo, movimientos.find((m) => m.id === boton.dataset.eliminarMovimiento), lotes)));
  }

  Raiz.animales.movimiento = { abrirMovimiento, montarEliminarMovimientos };
})(window.Raiz = window.Raiz || {});

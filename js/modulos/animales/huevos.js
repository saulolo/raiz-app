/* js/modulos/animales/huevos.js
   Anotar los huevos de un lote en un día. Si ese día ya está anotado, trae los datos y los corrige (id LOT-01:AAAA-MM-DD).
   Más huevos que animales o el retiro de huevos solo advierten: los huevos sí se recogieron.
   Desde "Editar" (original) también se puede pasar a otro día que no esté anotado. */
(function (Raiz) {
  "use strict";
  const { $, $$, escaparHtml } = Raiz.utilidades;
  const { ahoraIso, hoyIso, fechaValida, formatearFecha } = Raiz.fechas;
  const { icono } = Raiz.iconos;
  const { abrirPanel } = Raiz.ui;
  const { navegar } = Raiz.router;
  const { campoTexto, campoEnvoltura, leerFormulario, mostrarErrores } = Raiz.componentes;
  const { cantidadEn, retiroVigente, nombreProducto, textoAnimales } = Raiz.animales.modelo;
  const { validarPostura } = Raiz.animales.validaciones;
  const { guardarPostura, moverPostura } = Raiz.animales.repositorio;
  const { hrefLote } = Raiz.animales.lista;

  const idPostura = (codigo, fecha) => `${codigo}:${fecha}`;
  const valorCampo = (n) => (n === null || n === undefined ? "" : String(n));

  function formularioHuevos({ lote }, hoy, original) {
    const hrefCerrar = hrefLote(lote.codigo);
    return `
      <header class="panel-encabezado">
        <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
        <h2 id="panel-titulo" class="panel-titulo">${original ? `Editar huevos del ${formatearFecha(original.fecha)}` : `Anotar huevos · ${escaparHtml(lote.nombre)}`}</h2>
      </header>
      <form id="formulario-huevos" class="formulario formulario-rapido" novalidate>
        <p class="error-general" id="error-general" role="alert" hidden></p>
        <p class="ayuda" id="ya-anotado" aria-live="polite"></p>
        <div id="advertencias-huevos" aria-live="polite"></div>
        <fieldset>
          ${campoEnvoltura("cantidad", "¿Cuántos huevos recogiste? *",
            `<input id="campo-cantidad" name="cantidad" type="number" min="0" step="1" inputmode="numeric">`, { ayuda: "Todos, también los rotos." })}
          ${campoEnvoltura("rotos", "¿Cuántos rotos?",
            `<input id="campo-rotos" name="rotos" type="number" min="0" step="1" inputmode="numeric">`, { ayuda: "Opcional." })}
          ${campoEnvoltura("fecha", "Fecha *", `<input id="campo-fecha" name="fecha" type="date" max="${hoy}" value="${original ? original.fecha : hoy}">`)}
          ${campoTexto("nota", "Nota (opcional)", null, { largo: true })}
        </fieldset>
        <div class="formulario-acciones">
          <a class="boton" href="${hrefCerrar}">Cancelar</a>
          <button type="submit" class="boton boton-primario">Guardar</button>
        </div>
      </form>`;
  }

  // retiros: { aplicaciones, movimientos }. insumos: Map código → insumo
  function htmlAdvertencias({ lote }, fecha, cantidad, retiros, insumos) {
    if (!fechaValida(fecha)) return "";
    const avisos = [];
    const animales = cantidadEn(lote.codigo, retiros.movimientos, fecha);
    if (Number.isInteger(cantidad) && cantidad > animales) {
      avisos.push(`Son más huevos que animales: ese día había ${escaparHtml(textoAnimales(animales, lote))}. Revisa la cantidad; si está bien, puedes guardarla.`);
    }
    const retiro = retiroVigente(lote.codigo, "huevos", retiros, fecha);
    if (retiro) {
      avisos.push(`No consumir estos huevos: el retiro va hasta el ${formatearFecha(retiro.hasta)}, por la aplicación de
        ${escaparHtml(nombreProducto(retiro.aplicacion, insumos))} del ${formatearFecha(retiro.aplicacion.fecha)}. Anótalos igual.`);
    }
    return avisos.map((a) => `<p class="advertencia" role="alert">${a}</p>`).join("");
  }

  // Al cambiar la fecha, trae lo ya anotado ese día (o deja el formulario en blanco).
  // Al editar, los datos son los del registro y la fecha solo lo cambia de día
  function montarCampos(formulario, fila, retiros, insumos, original) {
    const campo = (nombre) => $(`#campo-${nombre}`, formulario);
    const advertir = () => {
      const cantidad = campo("cantidad").value === "" ? null : Number(campo("cantidad").value);
      $("#advertencias-huevos", formulario).innerHTML = htmlAdvertencias(fila, campo("fecha").value, cantidad, retiros, insumos);
    };
    const cargarDia = () => {
      const anotada = original || fila.posturas.find((p) => p.fecha === campo("fecha").value) || null;
      campo("cantidad").value = valorCampo(anotada && anotada.cantidad);
      campo("rotos").value = valorCampo(anotada && anotada.rotos);
      campo("nota").value = valorCampo(anotada && anotada.nota);
      $("#ya-anotado", formulario).textContent = anotada && !original ? "Este día ya está anotado: guardar corrige lo que había." : "";
      advertir();
    };
    campo("fecha").addEventListener("change", original ? advertir : cargarDia);
    campo("cantidad").addEventListener("input", advertir);
    cargarDia();
  }

  async function guardarFormulario(formulario, { lote, posturas }, original) {
    const { fecha, cantidad, rotos, nota } = leerFormulario(formulario);
    const errores = validarPostura({ fecha, cantidad, rotos }, { hoy: hoyIso() });
    $$('input[type="number"], input[type="date"]', formulario).forEach((control) => {
      if (control.validity.badInput) errores[control.name] = control.type === "date" ? "Fecha no válida." : "Escribe solo números.";
    });
    const id = idPostura(lote.codigo, fecha);
    if (original && id !== original.id && !errores.fecha && posturas.some((p) => p.id === id)) {
      errores.fecha = "Ese día ya tiene huevos anotados. Edita ese registro o elimínalo antes.";
    }
    mostrarErrores(formulario, errores);
    if (Object.keys(errores).length) return;

    const ahora = ahoraIso();
    const anterior = original || posturas.find((p) => p.id === id);
    const postura = {
      id, codigoLote: lote.codigo, fecha, cantidad: Number(cantidad), rotos: rotos === null ? null : Number(rotos), nota,
      creado: anterior ? anterior.creado : ahora, actualizado: ahora
    };
    if (original && original.id !== id) await moverPostura(original, postura);
    else await guardarPostura(postura);
    navegar(hrefLote(lote.codigo));
  }

  // fila: un lote activo que anota huevos. insumos: Map código → insumo. retiros: lo que devuelve leerParaRetiros.
  // original: el registro que se corrige, o null
  function abrirHuevos(fila, insumos, retiros, original = null) {
    const { lote } = fila;
    abrirPanel(formularioHuevos(fila, hoyIso(), original), `${original ? "Editar" : "Anotar"} huevos · ${lote.nombre} · Raíz`, hrefLote(lote.codigo));
    const formulario = $("#formulario-huevos");
    montarCampos(formulario, fila, retiros, insumos, original);
    $("#campo-cantidad", formulario).focus();

    const guardar = $('button[type="submit"]', formulario);
    formulario.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (guardar.disabled) return; // un doble toque no guarda dos veces
      guardar.disabled = true;
      try {
        await guardarFormulario(formulario, fila, original);
      } catch (error) {
        console.error("Raíz: no se pudieron guardar los huevos.", error);
        const general = $("#error-general", formulario);
        general.textContent = "No se pudo guardar. Intenta de nuevo.";
        general.hidden = false;
      } finally {
        guardar.disabled = false;
      }
    });
  }

  Raiz.animales.huevos = { abrirHuevos };
})(window.Raiz = window.Raiz || {});

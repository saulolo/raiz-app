/* =========================================================
   Raíz · app de la finca
   HTML, CSS y JavaScript puro. Funciona con file:// y sin internet.
   ========================================================= */
"use strict";

/* =========================================================
   Utilidades
   ========================================================= */

const $ = (sel, raiz = document) => raiz.querySelector(sel);
const $$ = (sel, raiz = document) => Array.from(raiz.querySelectorAll(sel));

function escaparHtml(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const dosDigitos = (n) => String(n).padStart(2, "0");

// Fecha y hora local en ISO sin zona: "2026-12-14T10:00:00"
function ahoraIso(fecha = new Date()) {
  return `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}` +
    `T${dosDigitos(fecha.getHours())}:${dosDigitos(fecha.getMinutes())}:${dosDigitos(fecha.getSeconds())}`;
}

function icono(nombre, clase = "icono") {
  return `<svg class="${clase}" aria-hidden="true"><use href="#i-${nombre}"/></svg>`;
}

/* =========================================================
   Capa de datos (IndexedDB) — reutilizable por todos los módulos
   Base "raiz" v1. Almacenes: insumos (codigo), fotos (id), ajustes (clave).
   Si IndexedDB no abre, se trabaja en memoria y se muestra un aviso fijo.
   ========================================================= */

const BASE_NOMBRE = "raiz";
const BASE_VERSION = 1;
const ALMACENES = { insumos: "codigo", fotos: "id", ajustes: "clave" };

let baseDatos = null;      // IDBDatabase cuando IndexedDB funciona
let memoria = null;        // { almacen: Map } si IndexedDB falló

function abrirBase() {
  return new Promise((resolver, rechazar) => {
    if (!("indexedDB" in window)) {
      rechazar(new Error("IndexedDB no está disponible"));
      return;
    }
    let solicitud;
    try {
      solicitud = indexedDB.open(BASE_NOMBRE, BASE_VERSION);
    } catch (error) {
      rechazar(error);
      return;
    }
    solicitud.onupgradeneeded = () => {
      const db = solicitud.result;
      for (const [almacen, clave] of Object.entries(ALMACENES)) {
        if (!db.objectStoreNames.contains(almacen)) db.createObjectStore(almacen, { keyPath: clave });
      }
    };
    solicitud.onsuccess = () => resolver(solicitud.result);
    solicitud.onerror = () => rechazar(solicitud.error);
    solicitud.onblocked = () => rechazar(new Error("La base de datos está bloqueada por otra pestaña"));
  });
}

async function iniciarDatos() {
  try {
    baseDatos = await abrirBase();
  } catch (error) {
    console.warn("Raíz: no se pudo abrir IndexedDB, se usa memoria.", error);
    memoria = Object.fromEntries(Object.keys(ALMACENES).map((a) => [a, new Map()]));
    mostrarAviso("No se pudo abrir el almacenamiento del navegador. Los cambios no se guardarán al cerrar. Usa Chrome o Edge, fuera del modo privado.");
    return;
  }
  // Pedir almacenamiento persistente para que el navegador no borre los datos
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(() => {});
  }
}

function solicitudAPromesa(solicitud) {
  return new Promise((resolver, rechazar) => {
    solicitud.onsuccess = () => resolver(solicitud.result);
    solicitud.onerror = () => rechazar(solicitud.error);
  });
}

function almacen(nombre, modo = "readonly") {
  return baseDatos.transaction(nombre, modo).objectStore(nombre);
}

const copiar = (valor) => (valor === undefined ? undefined : structuredClone(valor));

async function listar(nombre) {
  if (memoria) return Array.from(memoria[nombre].values(), copiar);
  return solicitudAPromesa(almacen(nombre).getAll());
}

async function obtener(nombre, clave) {
  if (memoria) return copiar(memoria[nombre].get(clave));
  return solicitudAPromesa(almacen(nombre).get(clave));
}

async function guardar(nombre, registro) {
  if (memoria) {
    memoria[nombre].set(registro[ALMACENES[nombre]], copiar(registro));
    return registro;
  }
  await solicitudAPromesa(almacen(nombre, "readwrite").put(registro));
  return registro;
}

async function eliminar(nombre, clave) {
  if (memoria) {
    memoria[nombre].delete(clave);
    return;
  }
  await solicitudAPromesa(almacen(nombre, "readwrite").delete(clave));
}

async function leerAjuste(clave, porDefecto = null) {
  const ajuste = await obtener("ajustes", clave);
  return ajuste ? ajuste.valor : porDefecto;
}

function guardarAjuste(clave, valor) {
  return guardar("ajustes", { clave, valor });
}

// Reemplaza TODO el contenido de los almacenes en una sola transacción (importar respaldo)
async function reemplazarTodo(contenidoPorAlmacen) {
  if (memoria) {
    for (const [nombre, registros] of Object.entries(contenidoPorAlmacen)) {
      memoria[nombre] = new Map(registros.map((r) => [r[ALMACENES[nombre]], copiar(r)]));
    }
    return;
  }
  const nombres = Object.keys(contenidoPorAlmacen);
  await new Promise((resolver, rechazar) => {
    const tx = baseDatos.transaction(nombres, "readwrite");
    for (const nombre of nombres) {
      const almacenTx = tx.objectStore(nombre);
      almacenTx.clear();
      for (const registro of contenidoPorAlmacen[nombre]) almacenTx.put(registro);
    }
    tx.oncomplete = () => resolver();
    tx.onerror = () => rechazar(tx.error);
    tx.onabort = () => rechazar(tx.error || new Error("Importación cancelada"));
  });
}

/* ---------- Semilla: los 23 insumos reales, solo en el primer arranque ---------- */

// "fotos/INS-01.jpg" (ruta de la semilla) → "fotos/insumos/INS-01.jpg" (carpeta real)
function rutaFotoSemilla(foto) {
  if (!foto) return null;
  return foto.replace(/^fotos\/(?!insumos\/)/, "fotos/insumos/");
}

async function sembrarSiHaceFalta() {
  if (await leerAjuste("semillaCargada")) return;
  if (typeof INSUMOS_SEMILLA === "undefined" || !Array.isArray(INSUMOS_SEMILLA)) {
    console.warn("Raíz: no se encontró datos/insumos.js; no se sembraron insumos.");
    return;
  }
  const ahora = ahoraIso();
  for (const semilla of INSUMOS_SEMILLA) {
    await guardar("insumos", {
      ...semilla,
      foto: rutaFotoSemilla(semilla.foto),
      fotoId: null,
      creado: ahora,
      actualizado: ahora
    });
  }
  await guardarAjuste("semillaCargada", ahora);
}

function mostrarAviso(texto) {
  const aviso = $("#aviso");
  aviso.textContent = texto;
  aviso.hidden = false;
  document.body.classList.add("con-aviso");
  const ajustarAlto = () => document.body.style.setProperty("--alto-aviso", `${aviso.offsetHeight}px`);
  ajustarAlto();
  window.addEventListener("resize", ajustarAlto);
}

/* =========================================================
   Modal de confirmación propio (nunca confirm())
   confirmar({ titulo, mensaje, textoAceptar, peligro, soloAceptar }) → Promise<boolean>
   ========================================================= */

let modalAbierto = null; // función que cierra el modal actual (la usa Esc)

function confirmar({ titulo, mensaje, textoAceptar = "Aceptar", textoCancelar = "Cancelar", peligro = false, soloAceptar = false, html = false }) {
  if (modalAbierto) modalAbierto(false);
  const anterior = document.activeElement;
  const modal = document.createElement("div");
  modal.className = "modal";
  modal.innerHTML = `
    <div class="modal-fondo" data-cancelar></div>
    <div class="modal-caja tarjeta" role="alertdialog" aria-modal="true" aria-labelledby="modal-titulo" aria-describedby="modal-mensaje">
      <h2 id="modal-titulo">${escaparHtml(titulo)}</h2>
      <div id="modal-mensaje" class="modal-mensaje">${html ? mensaje : `<p>${escaparHtml(mensaje)}</p>`}</div>
      <div class="modal-acciones">
        ${soloAceptar ? "" : `<button type="button" class="boton" data-cancelar>${escaparHtml(textoCancelar)}</button>`}
        <button type="button" class="boton ${peligro ? "boton-peligro" : "boton-primario"}" data-aceptar>${escaparHtml(textoAceptar)}</button>
      </div>
    </div>`;
  document.body.appendChild(modal);

  return new Promise((resolver) => {
    const cerrar = (resultado) => {
      modal.remove();
      modalAbierto = null;
      document.removeEventListener("keydown", alTeclear, true);
      if (anterior && anterior.isConnected) anterior.focus();
      resolver(resultado);
    };
    // Tab queda dentro del modal; Esc cancela
    const alTeclear = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        cerrar(false);
      } else if (e.key === "Tab") {
        const botones = $$("button", modal);
        const i = botones.indexOf(document.activeElement);
        e.preventDefault();
        botones[(i + (e.shiftKey ? -1 : 1) + botones.length) % botones.length].focus();
      }
    };
    modalAbierto = cerrar;
    document.addEventListener("keydown", alTeclear, true);
    $$("[data-cancelar]", modal).forEach((el) => el.addEventListener("click", () => cerrar(false)));
    $("[data-aceptar]", modal).addEventListener("click", () => cerrar(true));
    // Foco en la opción segura
    $(soloAceptar ? "[data-aceptar]" : "button[data-cancelar]", modal).focus();
  });
}

/* =========================================================
   Módulos y navegación
   ========================================================= */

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

const RUTA_POR_DEFECTO = "insumos";

const moduloPorRuta = (ruta) => MODULOS.find((m) => m.ruta === ruta);

function construirNavegacion() {
  $("#menu-modulos").innerHTML = MODULOS.map((m) => `
    <li>
      <a class="menu-item" href="#/${m.ruta}" data-ruta="${m.ruta}">
        ${icono(m.icono)}
        <span>${m.nombre}</span>
        <span class="tecla">${m.tecla}</span>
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

function marcarActivo(ruta) {
  $$("[data-ruta]").forEach((el) => el.classList.toggle("activo", el.dataset.ruta === ruta));
  // En celular, "Más" queda activo si la ruta está dentro de su panel
  const enMas = BARRA_MAS.includes(ruta) || ruta === RESPALDO.ruta;
  $("#boton-mas").classList.toggle("activo", enMas);
}

/* =========================================================
   Router por hash: #/modulo/sub/accion
   ========================================================= */

function leerRuta() {
  const partes = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  return { modulo: partes[0] || "", partes: partes.slice(1) };
}

function navegar(hash) {
  if (location.hash === hash) enrutar();
  else location.hash = hash;
}

function enrutar() {
  const { modulo, partes } = leerRuta();
  const conocida = moduloPorRuta(modulo) || modulo === RESPALDO.ruta;
  if (!conocida) {
    location.replace(`#/${RUTA_POR_DEFECTO}`);
    return;
  }
  marcarActivo(modulo);
  alternarPanelMas(false);

  const contenido = $("#contenido");
  actualizarInsigniaMenu();
  turnoRender++; // invalida cualquier render asíncrono anterior
  cerrarPanel();
  if (modulo === "insumos") pantallaInsumos(contenido, partes);
  else if (modulo === RESPALDO.ruta) pantallaRespaldo(contenido);
  else pantallaProximamente(contenido, moduloPorRuta(modulo));
}

/* =========================================================
   Pantalla "Próximamente"
   ========================================================= */

function pantallaProximamente(contenido, m) {
  document.title = `${m.nombre} · Raíz`;
  contenido.innerHTML = `
    <section class="tarjeta proximamente">
      ${icono(m.icono)}
      <h1>${m.nombre}</h1>
      <p>Próximamente. Este módulo llegará en una próxima versión.</p>
    </section>`;
}

/* =========================================================
   Módulo Insumos
   ========================================================= */

const VEREDICTOS = {
  usar:          "Usar",
  ultimoRecurso: "Último recurso",
  soloCasa:      "Solo casa",
  soloPotreros:  "Solo potreros",
  noUsar:        "No usar"
};

const DIAS_POR_VENCER_DEFECTO = 30;

// Cada render asíncrono toma un turno; si otra ruta empezó después, no pinta
let turnoRender = 0;

/* ---------- Fechas y vencimiento ---------- */

// "AAAA-MM-DD" → Date local; "AAAA-MM" → último día de ese mes
function fechaVencimiento(valor) {
  if (!valor) return null;
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(valor);
  if (!m) return null;
  const anio = Number(m[1]);
  const mes = Number(m[2]);
  return m[3] ? new Date(anio, mes - 1, Number(m[3])) : new Date(anio, mes, 0);
}

function hoySinHora() {
  const h = new Date();
  return new Date(h.getFullYear(), h.getMonth(), h.getDate());
}

// "vencido" | "porVencer" | "vigente" | "sinFecha" (se calcula, no se guarda)
function estadoVencimiento(insumo, diasPorVencer, hoy = hoySinHora()) {
  const fecha = fechaVencimiento(insumo.vencimiento);
  if (!fecha) return "sinFecha";
  if (fecha < hoy) return "vencido";
  const limite = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + diasPorVencer);
  return fecha <= limite ? "porVencer" : "vigente";
}

// Formato colombiano: "2028-08-13" → "13/08/2028"; "2028-02" → "02/2028"
function formatearFecha(valor) {
  if (!valor) return "";
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(valor);
  if (!m) return valor;
  return m[3] ? `${m[3]}/${m[2]}/${m[1]}` : `${m[2]}/${m[1]}`;
}

function insigniaVencimiento(insumo, estado, texto = formatearFecha(insumo.vencimiento)) {
  let prefijo = { vencido: "Vencido", porVencer: "Por vencer" }[estado];
  if (estado === "sinFecha") return `<span class="insignia insignia-sinFecha">Sin fecha</span>`;
  // Si el texto de la etiqueta ya dice el estado ("Abril 2026 · VENCIDO"), no se repite
  if (prefijo && normalizar(texto).includes(normalizar(prefijo))) prefijo = null;
  const contenido = prefijo ? `${prefijo} · ${escaparHtml(texto)}` : escaparHtml(texto);
  return `<span class="insignia insignia-${estado}">${contenido}</span>`;
}

function chipVeredicto(veredicto) {
  const etiqueta = VEREDICTOS[veredicto] || veredicto || "—";
  return `<span class="chip chip-${escaparHtml(veredicto)}">${escaparHtml(etiqueta)}</span>`;
}

function textoBodega(insumo) {
  if (insumo.cantidadEnBodega === null || insumo.cantidadEnBodega === undefined) return "—";
  const cantidad = Number(insumo.cantidadEnBodega).toLocaleString("es-CO");
  return insumo.unidad ? `${cantidad} ${escaparHtml(insumo.unidad)}` : cantidad;
}

/* ---------- Fotos: fotoId (IndexedDB) → foto (ruta) → ícono de frasco ---------- */

const urlsFotos = new Map(); // fotoId → object URL

async function urlFotoInsumo(insumo) {
  if (insumo.fotoId) {
    if (urlsFotos.has(insumo.fotoId)) return urlsFotos.get(insumo.fotoId);
    const registro = await obtener("fotos", insumo.fotoId);
    if (registro && registro.blob) {
      const url = URL.createObjectURL(registro.blob);
      urlsFotos.set(insumo.fotoId, url);
      return url;
    }
  }
  return insumo.foto || null;
}

function htmlFoto(url, clase, alt) {
  const vacia = `<span class="${clase} foto-vacia" role="img" aria-label="Sin foto">${icono("frasco")}</span>`;
  if (!url) return vacia;
  return `<img class="${clase} foto-insumo" src="${escaparHtml(url)}" alt="${escaparHtml(alt)}" loading="lazy">`;
}

// Si la imagen no existe o falla, se reemplaza por el ícono de frasco (sin imagen rota)
document.addEventListener("error", (e) => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement) || !img.classList.contains("foto-insumo")) return;
  const vacia = document.createElement("span");
  vacia.className = img.className.replace("foto-insumo", "foto-vacia");
  vacia.setAttribute("role", "img");
  vacia.setAttribute("aria-label", "Sin foto");
  vacia.innerHTML = icono("frasco");
  img.replaceWith(vacia);
}, true);

/* ---------- Pantalla Insumos ---------- */

async function pantallaInsumos(contenido, partes = []) {
  const turno = ++turnoRender;
  document.title = "Insumos · Raíz";

  const [insumos, diasPorVencer] = await Promise.all([
    listar("insumos"),
    leerAjuste("diasPorVencer", DIAS_POR_VENCER_DEFECTO)
  ]);
  insumos.sort((a, b) => a.codigo.localeCompare(b.codigo, "es", { numeric: true }));
  const hoy = hoySinHora();
  const filas = await Promise.all(insumos.map(async (insumo) => ({
    insumo,
    estado: estadoVencimiento(insumo, diasPorVencer, hoy),
    urlFoto: await urlFotoInsumo(insumo)
  })));
  if (turno !== turnoRender) return;

  contenido.innerHTML = `
    <header class="encabezado-lista">
      <h1 class="titulo-pantalla">${icono("frasco")}Insumos</h1>
      <p class="contador" id="contador-insumos" aria-live="polite"></p>
      <a class="boton boton-primario" href="#/insumos/nuevo">+ Nuevo insumo</a>
    </header>
    ${barraFiltros()}
    <div id="resultados-insumos"></div>`;

  const pintar = () => pintarResultados(filas);
  const buscador = $("#buscar-insumos", contenido);
  buscador.addEventListener("input", () => {
    filtrosInsumos.texto = buscador.value;
    pintar();
  });
  $$("[data-veredicto]", contenido).forEach((boton) => boton.addEventListener("click", () => {
    filtrosInsumos.veredicto = boton.dataset.veredicto;
    $$("[data-veredicto]", contenido).forEach((b) => b.setAttribute("aria-pressed", String(b === boton)));
    pintar();
  }));
  const alerta = $("#solo-alerta", contenido);
  alerta.addEventListener("change", () => {
    filtrosInsumos.soloAlerta = alerta.checked;
    pintar();
  });
  pintar();

  // Subrutas: #/insumos/INS-04 (ficha), #/insumos/nuevo y #/insumos/INS-04/editar (formulario)
  const [codigo, accion] = partes;
  cerrarPanel();
  if (!codigo) {
    if (enfocarBusquedaPendiente) buscador.focus();
    enfocarBusquedaPendiente = false;
    return;
  }
  if (codigo === "nuevo") {
    abrirFormularioInsumo(null, insumos);
    return;
  }
  const fila = filas.find((f) => f.insumo.codigo === codigo);
  if (!fila || (accion && accion !== "editar")) {
    location.replace("#/insumos");
    return;
  }
  if (accion === "editar") {
    abrirFormularioInsumo(fila.insumo, insumos);
    return;
  }
  abrirPanel(fichaInsumo(fila), `${fila.insumo.nombre} · Insumos · Raíz`);
  $("#eliminar-insumo").addEventListener("click", () => confirmarEliminarInsumo(fila.insumo));
}

/* ---------- Eliminar insumo (con su foto) ---------- */

async function confirmarEliminarInsumo(insumo) {
  const aceptado = await confirmar({
    titulo: `¿Eliminar ${insumo.codigo}?`,
    mensaje: `Se borrará «${insumo.nombre}» y su foto guardada en la app. Esta acción no se puede deshacer, salvo que importes un respaldo.`,
    textoAceptar: "Eliminar",
    peligro: true
  });
  if (!aceptado) return;
  try {
    const idFoto = insumo.fotoId || `insumo:${insumo.codigo}`;
    await eliminar("fotos", idFoto);
    olvidarUrlFoto(idFoto);
    await eliminar("insumos", insumo.codigo);
  } catch (error) {
    console.error("Raíz: no se pudo eliminar el insumo.", error);
    await confirmar({ titulo: "No se pudo eliminar", mensaje: "Intenta de nuevo.", textoAceptar: "Entendido", soloAceptar: true });
    return;
  }
  navegar("#/insumos");
}

/* ---------- Panel lateral (escritorio) / pantalla completa (celular) ---------- */

function abrirPanel(html, titulo, hrefCerrar = "#/insumos") {
  const panel = document.createElement("div");
  panel.className = "panel";
  panel.id = "panel";
  panel.innerHTML = `
    <a class="panel-fondo" href="${hrefCerrar}" tabindex="-1" aria-hidden="true"></a>
    <aside class="panel-cuerpo" role="dialog" aria-modal="true" aria-labelledby="panel-titulo" tabindex="-1">
      ${html}
    </aside>`;
  document.body.appendChild(panel);
  document.body.classList.add("con-panel");
  if (titulo) document.title = titulo;
  $(".panel-cuerpo", panel).focus();
}

function cerrarPanel() {
  const panel = $("#panel");
  if (panel) panel.remove();
  document.body.classList.remove("con-panel");
}

/* ---------- Ficha de detalle ---------- */

const formatoCop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

function dato(etiqueta, valor, { html = false, ancho = false } = {}) {
  const vacio = valor === null || valor === undefined || valor === "";
  const contenido = vacio ? `<span class="sin-dato">Sin dato</span>` : (html ? valor : escaparHtml(valor));
  return `<div class="dato${ancho ? " dato-ancho" : ""}"><dt>${etiqueta}</dt><dd>${contenido}</dd></div>`;
}

function grupoFicha(titulo, datos) {
  return `
    <section class="grupo-ficha">
      <h3>${titulo}</h3>
      <dl>${datos.join("")}</dl>
    </section>`;
}

function fichaInsumo({ insumo, estado, urlFoto }) {
  const textoVencimiento = insumo.vencimientoTexto || formatearFecha(insumo.vencimiento);
  const cantidad = insumo.cantidadEnBodega === null || insumo.cantidadEnBodega === undefined ? null : textoBodega(insumo);
  return `
    <header class="panel-encabezado">
      <a class="boton-icono" href="#/insumos" aria-label="Cerrar ficha">${icono("cerrar")}</a>
      <span class="panel-codigo">${escaparHtml(insumo.codigo)}</span>
      <span class="panel-acciones">
        <a class="boton" href="#/insumos/${encodeURIComponent(insumo.codigo)}/editar">Editar</a>
        <button type="button" class="boton boton-peligro-suave" id="eliminar-insumo">Eliminar</button>
      </span>
    </header>
    <div class="ficha">
      ${htmlFoto(urlFoto, "foto-grande", insumo.nombre)}
      <div class="ficha-titulo">
        <h2 id="panel-titulo">${escaparHtml(insumo.nombre)}</h2>
        <div class="ficha-etiquetas">
          ${chipVeredicto(insumo.veredicto)}
          ${estado === "sinFecha" && !textoVencimiento
            ? `<span class="insignia insignia-sinFecha">Sin fecha de vencimiento</span>`
            : insigniaVencimiento(insumo, estado, textoVencimiento)}
        </div>
      </div>

      ${grupoFicha("Identificación", [
        dato("Código", insumo.codigo),
        dato("Presentación", insumo.presentacion),
        dato("Tipo", insumo.tipo),
        dato("Veredicto", VEREDICTOS[insumo.veredicto] || insumo.veredicto),
        dato("Composición", insumo.composicion, { ancho: true }),
        dato("Registro", insumo.registro),
        dato("Registro ICA", insumo.registroIca),
        dato("Vencimiento", insumo.vencimiento ? formatearFecha(insumo.vencimiento) : null),
        dato("Texto de la etiqueta", insumo.vencimientoTexto)
      ])}

      ${grupoFicha("Uso", [
        dato("Para qué sirve", insumo.paraQueSirve, { ancho: true }),
        dato("Controla o previene", insumo.controlaPreviene, { ancho: true }),
        dato("Dónde se usa", insumo.dondeSeUsa, { ancho: true })
      ])}

      ${grupoFicha("Aplicación y seguridad", [
        dato("Dosis (la de la etiqueta)", insumo.dosis, { ancho: true }),
        dato("Cómo aplicar", insumo.comoAplicar, { ancho: true }),
        dato("Carencia y reentrada", insumo.carenciaReentrada, { ancho: true }),
        dato("Precauciones", insumo.precauciones, { ancho: true })
      ])}

      ${grupoFicha("Bodega y compra", [
        dato("Cantidad en bodega", cantidad, { html: true }),
        dato("Fecha de compra", insumo.fechaCompra ? formatearFecha(insumo.fechaCompra) : null),
        dato("Precio", insumo.precioCop === null || insumo.precioCop === undefined ? null : formatoCop.format(insumo.precioCop)),
        dato("Lugar de compra", insumo.lugarCompra),
        dato("Notas", insumo.notas, { ancho: true })
      ])}

      <p class="ficha-pie">
        Creado ${escaparHtml(formatearFechaHora(insumo.creado))} · Actualizado ${escaparHtml(formatearFechaHora(insumo.actualizado))}
      </p>
    </div>`;
}

/* ---------- Formulario: crear y editar ---------- */

const UNIDADES = ["ml", "L", "g", "kg", "unidad"];

// Siguiente al mayor número existente: INS-23 → INS-24
function siguienteCodigo(insumos) {
  const mayor = insumos.reduce((max, i) => {
    const m = /^INS-(\d+)$/.exec(i.codigo);
    return m ? Math.max(max, Number(m[1])) : max;
  }, 0);
  return `INS-${dosDigitos(mayor + 1)}`;
}

// "AAAA-MM-DD" o "AAAA-MM", y que la fecha exista
function fechaValida(valor, { permitirMes = false } = {}) {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(valor);
  if (!m || (!m[3] && !permitirMes)) return false;
  const anio = Number(m[1]);
  const mes = Number(m[2]);
  if (mes < 1 || mes > 12) return false;
  if (!m[3]) return true;
  const dia = Number(m[3]);
  const fecha = new Date(anio, mes - 1, dia);
  return fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia;
}

function campoTexto(nombre, etiqueta, valor, { largo = false, ayuda = "", atributos = "", ancho = false } = {}) {
  const control = largo
    ? `<textarea id="campo-${nombre}" name="${nombre}" rows="3" ${atributos}>${escaparHtml(valor ?? "")}</textarea>`
    : `<input id="campo-${nombre}" name="${nombre}" type="text" value="${escaparHtml(valor ?? "")}" ${atributos}>`;
  return campoEnvoltura(nombre, etiqueta, control, { ayuda, ancho: ancho || largo });
}

function campoEnvoltura(nombre, etiqueta, control, { ayuda = "", ancho = false } = {}) {
  return `
    <div class="campo${ancho ? " campo-ancho" : ""}" data-campo="${nombre}">
      <label for="campo-${nombre}">${etiqueta}</label>
      ${control}
      ${ayuda ? `<small class="ayuda">${ayuda}</small>` : ""}
      <small class="error-campo" id="error-${nombre}" aria-live="polite"></small>
    </div>`;
}

function formularioInsumo(insumo, codigoPropuesto, urlFoto) {
  const nuevo = !insumo;
  const v = insumo || {};
  const hrefCerrar = nuevo ? "#/insumos" : `#/insumos/${encodeURIComponent(v.codigo)}`;
  const opcionesVeredicto = Object.entries(VEREDICTOS).map(([clave, etiqueta]) =>
    `<option value="${clave}" ${v.veredicto === clave ? "selected" : ""}>${etiqueta}</option>`).join("");
  const opcionesUnidad = [`<option value="">Sin unidad</option>`, ...UNIDADES.map((u) =>
    `<option value="${u}" ${v.unidad === u ? "selected" : ""}>${u}</option>`)].join("");

  return `
    <header class="panel-encabezado">
      <a class="boton-icono" href="${hrefCerrar}" aria-label="Cerrar sin guardar">${icono("cerrar")}</a>
      <h2 id="panel-titulo" class="panel-titulo">${nuevo ? "Nuevo insumo" : `Editar ${escaparHtml(v.codigo)}`}</h2>
    </header>
    <form id="formulario-insumo" class="formulario" novalidate>
      <p class="error-general" id="error-general" role="alert" hidden></p>

      <fieldset>
        <legend>Foto</legend>
        <div class="zona-foto campo-ancho" id="zona-foto">
          <div class="zona-foto-vista" id="vista-foto">${htmlFoto(urlFoto, "foto-formulario", "Foto del insumo")}</div>
          <div class="zona-foto-acciones">
            <p class="zona-foto-texto">Arrastra una foto aquí, o</p>
            <div class="zona-foto-botones">
              <label class="boton">
                ${icono("camara")}<span>Elegir o tomar foto</span>
                <input type="file" id="archivo-foto" accept="image/*" class="solo-lectores">
              </label>
              <button type="button" class="boton" id="quitar-foto" ${urlFoto ? "" : "hidden"}>Quitar foto</button>
            </div>
            <small class="ayuda" id="estado-foto" aria-live="polite">Se reduce a 1280 px como máximo al guardarla.</small>
          </div>
        </div>
      </fieldset>

      <fieldset>
        <legend>Identificación</legend>
        ${campoTexto("codigo", "Código *", nuevo ? codigoPropuesto : v.codigo, {
          ayuda: nuevo ? "Formato INS-NN. Después de crearlo no se puede cambiar." : "El código no se puede cambiar.",
          atributos: nuevo ? `required autocomplete="off"` : "readonly"
        })}
        ${campoTexto("nombre", "Nombre *", v.nombre, { atributos: `required autocomplete="off"` })}
        ${campoTexto("presentacion", "Presentación", v.presentacion, { ayuda: "Tamaño y marca" })}
        ${campoTexto("tipo", "Tipo", v.tipo)}
        ${campoEnvoltura("veredicto", "Veredicto *", `<select id="campo-veredicto" name="veredicto">${opcionesVeredicto}</select>`)}
        ${campoTexto("composicion", "Composición", v.composicion)}
        ${campoTexto("registro", "Registro", v.registro, { ayuda: "Tal como aparece en la etiqueta" })}
        ${campoTexto("registroIca", "Registro ICA", v.registroIca, { ayuda: "Solo el número" })}
        ${campoTexto("vencimiento", "Vencimiento", v.vencimiento, { ayuda: "AAAA-MM-DD, o AAAA-MM si la etiqueta solo da mes y año" , atributos: `placeholder="2028-08-13" inputmode="numeric"` })}
        ${campoTexto("vencimientoTexto", "Texto de la etiqueta", v.vencimientoTexto, { ayuda: "Lo que dice la etiqueta, p. ej. 13/08/2028" })}
      </fieldset>

      <fieldset>
        <legend>Uso</legend>
        ${campoTexto("paraQueSirve", "Para qué sirve", v.paraQueSirve, { largo: true })}
        ${campoTexto("controlaPreviene", "Controla o previene (plagas)", v.controlaPreviene, { largo: true })}
        ${campoTexto("dondeSeUsa", "Dónde se usa (cultivos)", v.dondeSeUsa, { largo: true })}
      </fieldset>

      <fieldset>
        <legend>Aplicación y seguridad</legend>
        ${campoTexto("dosis", "Dosis", v.dosis, { largo: true, ayuda: "Siempre la de la etiqueta. Si no la trae, escribe “Pendiente”." })}
        ${campoTexto("comoAplicar", "Cómo aplicar", v.comoAplicar, { largo: true })}
        ${campoTexto("carenciaReentrada", "Carencia y reentrada", v.carenciaReentrada, { largo: true })}
        ${campoTexto("precauciones", "Precauciones", v.precauciones, { largo: true })}
      </fieldset>

      <fieldset>
        <legend>Bodega y compra</legend>
        ${campoEnvoltura("cantidadEnBodega", "Cantidad en bodega",
          `<input id="campo-cantidadEnBodega" name="cantidadEnBodega" type="number" min="0" step="any" inputmode="decimal" value="${v.cantidadEnBodega ?? ""}">`)}
        ${campoEnvoltura("unidad", "Unidad", `<select id="campo-unidad" name="unidad">${opcionesUnidad}</select>`)}
        ${campoEnvoltura("fechaCompra", "Fecha de compra",
          `<input id="campo-fechaCompra" name="fechaCompra" type="date" value="${escaparHtml(v.fechaCompra ?? "")}">`)}
        ${campoEnvoltura("precioCop", "Precio (COP)",
          `<input id="campo-precioCop" name="precioCop" type="number" min="0" step="1" inputmode="numeric" value="${v.precioCop ?? ""}">`)}
        ${campoTexto("lugarCompra", "Lugar de compra", v.lugarCompra, { ancho: true })}
        ${campoTexto("notas", "Notas", v.notas, { largo: true })}
      </fieldset>

      <div class="formulario-acciones">
        <a class="boton" href="${hrefCerrar}">Cancelar</a>
        <button type="submit" class="boton boton-primario">Guardar</button>
      </div>
    </form>`;
}

async function abrirFormularioInsumo(insumo, insumos) {
  const nuevo = !insumo;
  const hrefCerrar = nuevo ? "#/insumos" : `#/insumos/${encodeURIComponent(insumo.codigo)}`;
  const urlFoto = nuevo ? null : await urlFotoInsumo(insumo);
  abrirPanel(formularioInsumo(insumo, siguienteCodigo(insumos), urlFoto),
    `${nuevo ? "Nuevo insumo" : `Editar ${insumo.nombre}`} · Raíz`, hrefCerrar);
  const formulario = $("#formulario-insumo");
  $(nuevo ? "#campo-codigo" : "#campo-nombre").focus();
  const foto = prepararZonaFoto(formulario);
  formulario.addEventListener("submit", async (e) => {
    e.preventDefault();
    await guardarFormularioInsumo(formulario, insumo, foto.cambio());
  });
}

function leerFormulario(formulario) {
  const datos = {};
  for (const [clave, valor] of new FormData(formulario).entries()) {
    const limpio = String(valor).trim();
    datos[clave] = limpio === "" ? null : limpio;
  }
  return datos;
}

function validarInsumo(datos, { nuevo, codigoExiste }) {
  const errores = {};
  if (nuevo) {
    if (!datos.codigo) errores.codigo = "Escribe un código.";
    else if (!/^INS-\d{2,}$/.test(datos.codigo)) errores.codigo = "Usa el formato INS-NN, por ejemplo INS-24.";
    else if (codigoExiste) errores.codigo = `Ya existe un insumo con el código ${datos.codigo}.`;
  }
  if (!datos.nombre) errores.nombre = "El nombre es obligatorio.";
  if (!VEREDICTOS[datos.veredicto]) errores.veredicto = "Elige un veredicto.";
  if (datos.vencimiento && !fechaValida(datos.vencimiento, { permitirMes: true })) {
    errores.vencimiento = "Fecha no válida. Usa AAAA-MM-DD o AAAA-MM.";
  }
  if (datos.fechaCompra && !fechaValida(datos.fechaCompra)) errores.fechaCompra = "Fecha no válida.";
  if (datos.cantidadEnBodega !== null) {
    const n = Number(datos.cantidadEnBodega);
    if (!Number.isFinite(n) || n < 0) errores.cantidadEnBodega = "Debe ser un número mayor o igual a 0.";
  }
  if (datos.precioCop !== null) {
    const n = Number(datos.precioCop);
    if (!Number.isInteger(n) || n < 0) errores.precioCop = "Debe ser un número entero mayor o igual a 0, sin puntos.";
  }
  if (datos.unidad && !UNIDADES.includes(datos.unidad)) errores.unidad = "Unidad no válida.";
  return errores;
}

function mostrarErrores(formulario, errores) {
  $$(".campo", formulario).forEach((campo) => {
    const nombre = campo.dataset.campo;
    const mensaje = errores[nombre] || "";
    campo.classList.toggle("con-error", Boolean(mensaje));
    $(`#error-${nombre}`, campo).textContent = mensaje;
    const control = $("input, select, textarea", campo);
    if (mensaje) control.setAttribute("aria-invalid", "true");
    else control.removeAttribute("aria-invalid");
  });
  const general = $("#error-general", formulario);
  const cantidad = Object.keys(errores).length;
  general.hidden = cantidad === 0;
  general.textContent = cantidad ? `Revisa ${cantidad === 1 ? "el campo marcado" : `los ${cantidad} campos marcados`}. No se guardó nada.` : "";
  if (cantidad) {
    const primero = $(`.campo.con-error input, .campo.con-error select, .campo.con-error textarea`, formulario);
    if (primero) primero.focus();
  }
}

async function guardarFormularioInsumo(formulario, original, cambioFoto = null) {
  const nuevo = !original;
  const datos = leerFormulario(formulario);
  if (datos.codigo) datos.codigo = datos.codigo.toUpperCase();
  if (!nuevo) datos.codigo = original.codigo;

  const codigoExiste = nuevo && datos.codigo ? Boolean(await obtener("insumos", datos.codigo)) : false;
  const errores = validarInsumo(datos, { nuevo, codigoExiste });
  // Texto que el navegador no entiende como número (p. ej. "45.000") llega vacío: se avisa en vez de perderlo
  $$('input[type="number"], input[type="date"]', formulario).forEach((control) => {
    if (control.validity.badInput) {
      errores[control.name] = control.type === "date" ? "Fecha no válida." : "Escribe solo números, sin puntos ni letras.";
    }
  });
  mostrarErrores(formulario, errores);
  if (Object.keys(errores).length) return;

  const ahora = ahoraIso();
  const insumo = {
    ...(original || { foto: null, fotoId: null, creado: ahora }),
    ...datos,
    cantidadEnBodega: datos.cantidadEnBodega === null ? null : Number(datos.cantidadEnBodega),
    precioCop: datos.precioCop === null ? null : Number(datos.precioCop),
    actualizado: ahora
  };
  try {
    const idFoto = `insumo:${insumo.codigo}`;
    if (cambioFoto && cambioFoto.blob) {
      await guardar("fotos", { id: idFoto, blob: cambioFoto.blob, fecha: ahora });
      olvidarUrlFoto(idFoto);
      insumo.fotoId = idFoto;
    } else if (cambioFoto && cambioFoto.quitar) {
      if (insumo.fotoId) {
        await eliminar("fotos", insumo.fotoId);
        olvidarUrlFoto(insumo.fotoId);
      }
      insumo.fotoId = null;
      insumo.foto = null;
    }
    await guardar("insumos", insumo);
  } catch (error) {
    console.error("Raíz: no se pudo guardar el insumo.", error);
    const general = $("#error-general", formulario);
    general.textContent = "No se pudo guardar. Intenta de nuevo.";
    general.hidden = false;
    return;
  }
  navegar(`#/insumos/${encodeURIComponent(insumo.codigo)}`);
}

/* ---------- Foto en el formulario: arrastrar, elegir o tomar, reducir y quitar ---------- */

const FOTO_LADO_MAXIMO = 1280;
const FOTO_CALIDAD = 0.8;

function olvidarUrlFoto(id) {
  if (urlsFotos.has(id)) {
    URL.revokeObjectURL(urlsFotos.get(id));
    urlsFotos.delete(id);
  }
}

// Reduce a un máximo de 1280 px por lado y la convierte en JPEG de calidad 0,8
function reducirFoto(archivo) {
  return new Promise((resolver, rechazar) => {
    const url = URL.createObjectURL(archivo);
    const imagen = new Image();
    imagen.onload = () => {
      URL.revokeObjectURL(url);
      const escala = Math.min(1, FOTO_LADO_MAXIMO / Math.max(imagen.naturalWidth, imagen.naturalHeight));
      const ancho = Math.max(1, Math.round(imagen.naturalWidth * escala));
      const alto = Math.max(1, Math.round(imagen.naturalHeight * escala));
      const lienzo = document.createElement("canvas");
      lienzo.width = ancho;
      lienzo.height = alto;
      const ctx = lienzo.getContext("2d");
      ctx.fillStyle = "#fff"; // fondo blanco para PNG con transparencia
      ctx.fillRect(0, 0, ancho, alto);
      ctx.drawImage(imagen, 0, 0, ancho, alto);
      lienzo.toBlob((blob) => (blob ? resolver({ blob, ancho, alto }) : rechazar(new Error("No se pudo convertir la foto"))),
        "image/jpeg", FOTO_CALIDAD);
    };
    imagen.onerror = () => {
      URL.revokeObjectURL(url);
      rechazar(new Error("El archivo no es una imagen que el navegador pueda abrir"));
    };
    imagen.src = url;
  });
}

// Devuelve { cambio() } → null (sin cambios) | { blob } (foto nueva) | { quitar: true }
function prepararZonaFoto(formulario) {
  const zona = $("#zona-foto", formulario);
  const vista = $("#vista-foto", formulario);
  const entrada = $("#archivo-foto", formulario);
  const quitar = $("#quitar-foto", formulario);
  const estado = $("#estado-foto", formulario);
  let cambio = null;
  let urlVista = null;

  const mostrar = (url) => {
    if (urlVista) URL.revokeObjectURL(urlVista);
    urlVista = url && url.startsWith("blob:") ? url : null;
    vista.innerHTML = htmlFoto(url, "foto-formulario", "Foto del insumo");
    quitar.hidden = !url;
  };

  const cargar = async (archivo) => {
    if (!archivo) return;
    if (archivo.type && !archivo.type.startsWith("image/")) {
      estado.textContent = "Ese archivo no es una imagen.";
      estado.classList.add("error-campo");
      return;
    }
    estado.classList.remove("error-campo");
    estado.textContent = "Procesando foto…";
    try {
      const { blob, ancho, alto } = await reducirFoto(archivo);
      cambio = { blob };
      mostrar(URL.createObjectURL(blob));
      estado.textContent = `Foto lista (${ancho} × ${alto} px). Se guarda al presionar Guardar.`;
    } catch (error) {
      console.warn("Raíz:", error);
      estado.textContent = "No se pudo leer la foto. Prueba con otra imagen.";
      estado.classList.add("error-campo");
    }
  };

  entrada.addEventListener("change", () => {
    cargar(entrada.files[0]);
    entrada.value = "";
  });
  quitar.addEventListener("click", () => {
    cambio = { quitar: true };
    mostrar(null);
    estado.classList.remove("error-campo");
    estado.textContent = "La foto se quitará al presionar Guardar.";
  });

  ["dragenter", "dragover"].forEach((tipo) => zona.addEventListener(tipo, (e) => {
    e.preventDefault();
    zona.classList.add("arrastrando");
  }));
  ["dragleave", "dragend"].forEach((tipo) => zona.addEventListener(tipo, (e) => {
    if (!zona.contains(e.relatedTarget)) zona.classList.remove("arrastrando");
  }));
  zona.addEventListener("drop", (e) => {
    e.preventDefault();
    zona.classList.remove("arrastrando");
    cargar(e.dataTransfer.files[0]);
  });

  return { cambio: () => cambio };
}

// Soltar una imagen fuera de la zona no debe abrirla en la pestaña (se perdería lo escrito)
["dragover", "drop"].forEach((tipo) => window.addEventListener(tipo, (e) => {
  if (!e.target.closest || !e.target.closest("#zona-foto")) e.preventDefault();
}));

// "2026-12-14T10:05:00" → "14/12/2026 10:05"
function formatearFechaHora(valor) {
  if (!valor) return "—";
  const [fecha, hora = ""] = valor.split("T");
  return `${formatearFecha(fecha)} ${hora.slice(0, 5)}`.trim();
}

/* ---------- Búsqueda y filtros (se mantienen al volver de la ficha) ---------- */

const filtrosInsumos = { texto: "", veredicto: "todos", soloAlerta: false };

const CAMPOS_BUSQUEDA = ["nombre", "tipo", "composicion", "controlaPreviene", "dondeSeUsa", "paraQueSirve"];

// Sin tildes y sin mayúsculas
function normalizar(texto) {
  return String(texto ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function pasaFiltros({ insumo, estado }) {
  const { texto, veredicto, soloAlerta } = filtrosInsumos;
  if (veredicto !== "todos" && insumo.veredicto !== veredicto) return false;
  if (soloAlerta && estado !== "vencido" && estado !== "porVencer") return false;
  const buscado = normalizar(texto).trim();
  if (!buscado) return true;
  return CAMPOS_BUSQUEDA.some((campo) => normalizar(insumo[campo]).includes(buscado));
}

function barraFiltros() {
  const { texto, veredicto, soloAlerta } = filtrosInsumos;
  const opciones = [["todos", "Todos"], ...Object.entries(VEREDICTOS)];
  return `
    <div class="filtros">
      <label class="buscador">
        <span class="solo-lectores">Buscar por plaga o cultivo</span>
        <input id="buscar-insumos" type="search" placeholder="Buscar por plaga o cultivo…  ( / )"
               value="${escaparHtml(texto)}" autocomplete="off">
      </label>
      <div class="chips-filtro" role="group" aria-label="Filtrar por veredicto">
        ${opciones.map(([clave, etiqueta]) => `
          <button type="button" class="chip-filtro chip-filtro-${clave}" data-veredicto="${clave}"
                  aria-pressed="${clave === veredicto}">${etiqueta}</button>`).join("")}
      </div>
      <label class="interruptor">
        <input id="solo-alerta" type="checkbox" ${soloAlerta ? "checked" : ""}>
        <span class="interruptor-pista" aria-hidden="true"></span>
        <span>Solo con alerta</span>
      </label>
    </div>`;
}

function pintarResultados(filas) {
  const visibles = filas.filter(pasaFiltros);
  $("#contador-insumos").textContent = `${visibles.length} de ${filas.length}`;
  const resultados = $("#resultados-insumos");
  if (!visibles.length) {
    resultados.innerHTML = `<p class="vacio tarjeta">${filas.length ? "Ningún insumo coincide con la búsqueda o los filtros." : "No hay insumos."}</p>`;
    return;
  }
  resultados.innerHTML = tablaInsumos(visibles) + tarjetasInsumos(visibles);
  $$("tr[data-codigo]", resultados).forEach((tr) => {
    const abrir = () => navegar(`#/insumos/${encodeURIComponent(tr.dataset.codigo)}`);
    tr.addEventListener("click", abrir);
    tr.addEventListener("keydown", (e) => { if (e.key === "Enter") abrir(); });
  });
}

function tablaInsumos(filas) {
  return `
    <div class="tabla-insumos tarjeta">
      <table>
        <thead>
          <tr>
            <th class="col-foto"><span class="solo-lectores">Foto</span></th>
            <th>Código</th>
            <th>Nombre</th>
            <th>Tipo</th>
            <th>Veredicto</th>
            <th>Vencimiento</th>
            <th class="col-bodega">Bodega</th>
          </tr>
        </thead>
        <tbody>
          ${filas.map(({ insumo, estado, urlFoto }) => `
            <tr data-codigo="${escaparHtml(insumo.codigo)}" tabindex="0" class="fila-${estado}">
              <td class="col-foto">${htmlFoto(urlFoto, "miniatura", insumo.nombre)}</td>
              <td class="col-codigo">${escaparHtml(insumo.codigo)}</td>
              <td class="col-nombre">${escaparHtml(insumo.nombre)}</td>
              <td class="col-tipo">${escaparHtml(insumo.tipo)}</td>
              <td>${chipVeredicto(insumo.veredicto)}</td>
              <td>${insigniaVencimiento(insumo, estado)}</td>
              <td class="col-bodega">${textoBodega(insumo)}</td>
            </tr>`).join("")}
        </tbody>
      </table>
    </div>`;
}

function tarjetasInsumos(filas) {
  return `
    <ul class="tarjetas-insumos">
      ${filas.map(({ insumo, estado, urlFoto }) => `
        <li>
          <a class="tarjeta tarjeta-insumo" href="#/insumos/${encodeURIComponent(insumo.codigo)}">
            ${htmlFoto(urlFoto, "miniatura", insumo.nombre)}
            <div class="tarjeta-insumo-cuerpo">
              <div class="tarjeta-insumo-titulo">
                <strong>${escaparHtml(insumo.nombre)}</strong>
                <span class="codigo">${escaparHtml(insumo.codigo)}</span>
              </div>
              <p class="tarjeta-insumo-tipo">${escaparHtml(insumo.tipo)}</p>
              <div class="tarjeta-insumo-etiquetas">
                ${chipVeredicto(insumo.veredicto)}
                ${insigniaVencimiento(insumo, estado)}
                <span class="bodega">Bodega: ${textoBodega(insumo)}</span>
              </div>
            </div>
          </a>
        </li>`).join("")}
    </ul>`;
}

/* =========================================================
   Respaldo y ajustes
   ========================================================= */

const RESPALDO_APP = "raiz";
const RESPALDO_VERSION = 1;

async function pantallaRespaldo(contenido) {
  const turno = ++turnoRender;
  document.title = "Respaldo y ajustes · Raíz";
  const [dias, ultimo, insumos, fotos] = await Promise.all([
    leerAjuste("diasPorVencer", DIAS_POR_VENCER_DEFECTO),
    leerAjuste("ultimoRespaldo"),
    listar("insumos"),
    listar("fotos")
  ]);
  if (turno !== turnoRender) return;

  contenido.innerHTML = `
    <h1 class="titulo-pantalla">${icono(RESPALDO.icono)}${RESPALDO.nombre}</h1>
    <div class="ajustes">
      <section class="tarjeta seccion-ajuste">
        <h2>Alertas de vencimiento</h2>
        <p>Un insumo sale “por vencer” cuando le faltan estos días o menos.</p>
        <form id="form-dias" class="fila-ajuste" novalidate>
          <label for="dias-por-vencer">Días de anticipación</label>
          <input id="dias-por-vencer" type="number" min="1" max="365" step="1" inputmode="numeric" value="${dias}">
          <button type="submit" class="boton boton-primario">Guardar</button>
          <small id="estado-dias" class="ayuda" aria-live="polite">Entre 1 y 365. Por defecto, 30.</small>
        </form>
      </section>

      <section class="tarjeta seccion-ajuste">
        <h2>Respaldo completo</h2>
        <p>Guarda en un archivo JSON todos los insumos, las fotos subidas en la app y los ajustes.
           Hoy hay ${insumos.length} insumos y ${fotos.length} ${fotos.length === 1 ? "foto subida" : "fotos subidas"}.</p>
        <p class="ayuda">Las fotos de la carpeta <code>fotos/</code> no van en el JSON: copia esa carpeta junto con el archivo.</p>
        <div class="fila-botones">
          <button type="button" class="boton boton-primario" id="exportar-json">${icono("descargar")}Exportar respaldo JSON</button>
          <label class="boton">
            ${icono("subir")}<span>Importar respaldo JSON</span>
            <input type="file" id="importar-json" accept=".json,application/json" class="solo-lectores">
          </label>
        </div>
        <p class="ayuda" id="ultimo-respaldo">${ultimo ? `Último respaldo exportado: ${escaparHtml(formatearFechaHora(ultimo))}.` : "Todavía no has exportado ningún respaldo."}</p>
        <p class="ayuda">Importar <strong>reemplaza todo</strong> lo que hay en la app por lo que traiga el archivo.</p>
      </section>

      <section class="tarjeta seccion-ajuste">
        <h2>Exportar insumos a Excel</h2>
        <p>Descarga un archivo CSV que Excel abre con columnas y tildes correctas. No incluye fotos.</p>
        <div class="fila-botones">
          <button type="button" class="boton" id="exportar-csv">${icono("descargar")}Exportar insumos CSV</button>
        </div>
      </section>
    </div>`;

  $("#form-dias").addEventListener("submit", async (e) => {
    e.preventDefault();
    const entrada = $("#dias-por-vencer");
    const estado = $("#estado-dias");
    const valor = Number(entrada.value);
    if (entrada.validity.badInput || !Number.isInteger(valor) || valor < 1 || valor > 365) {
      estado.textContent = "Escribe un número entero entre 1 y 365.";
      estado.className = "error-campo";
      entrada.setAttribute("aria-invalid", "true");
      return;
    }
    entrada.removeAttribute("aria-invalid");
    await guardarAjuste("diasPorVencer", valor);
    estado.textContent = `Guardado: ${valor} ${valor === 1 ? "día" : "días"}.`;
    estado.className = "ayuda exito";
    actualizarInsigniaMenu();
  });
  $("#exportar-json").addEventListener("click", exportarRespaldo);
  $("#exportar-csv").addEventListener("click", exportarCsv);
  const importar = $("#importar-json");
  importar.addEventListener("change", async () => {
    const archivo = importar.files[0];
    importar.value = "";
    if (archivo) await importarRespaldo(archivo);
  });
}


/* ---------- Descargas ---------- */

function fechaArchivo() {
  return ahoraIso().slice(0, 10);
}

function descargar(blob, nombreArchivo) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function blobABase64(blob) {
  return new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onload = () => resolver(String(lector.result).split(",")[1] || "");
    lector.onerror = () => rechazar(lector.error);
    lector.readAsDataURL(blob);
  });
}

function base64ABlob(base64, tipo) {
  const binario = atob(base64);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return new Blob([bytes], { type: tipo || "image/jpeg" });
}

/* ---------- Exportar respaldo JSON ---------- */

async function exportarRespaldo() {
  const exportado = ahoraIso();
  await guardarAjuste("ultimoRespaldo", exportado);
  const [insumos, fotos, ajustes] = await Promise.all([listar("insumos"), listar("fotos"), listar("ajustes")]);
  const respaldo = {
    app: RESPALDO_APP,
    version: RESPALDO_VERSION,
    exportado,
    insumos: insumos.sort((a, b) => a.codigo.localeCompare(b.codigo, "es", { numeric: true })),
    fotos: await Promise.all(fotos.map(async (f) => ({
      id: f.id,
      tipo: f.blob.type || "image/jpeg",
      fecha: f.fecha || null,
      base64: await blobABase64(f.blob)
    }))),
    ajustes
  };
  descargar(new Blob([JSON.stringify(respaldo, null, 2)], { type: "application/json" }), `raiz-respaldo-${fechaArchivo()}.json`);
  const ultimo = $("#ultimo-respaldo");
  if (ultimo) ultimo.textContent = `Último respaldo exportado: ${formatearFechaHora(exportado)}.`;
}

/* ---------- Importar respaldo JSON (reemplaza todo) ---------- */

function validarRespaldo(datos) {
  if (!datos || typeof datos !== "object") return "El archivo no tiene el formato de un respaldo.";
  if (datos.app !== RESPALDO_APP) return "Este archivo no es un respaldo de Raíz.";
  if (datos.version !== RESPALDO_VERSION) return `Este respaldo es de la versión ${datos.version} y la app solo lee la versión ${RESPALDO_VERSION}.`;
  if (!Array.isArray(datos.insumos) || !Array.isArray(datos.fotos) || !Array.isArray(datos.ajustes)) {
    return "Al respaldo le faltan insumos, fotos o ajustes.";
  }
  if (datos.insumos.some((i) => !i || typeof i.codigo !== "string" || !i.codigo)) return "Hay insumos sin código en el respaldo.";
  if (datos.fotos.some((f) => !f || typeof f.id !== "string" || typeof f.base64 !== "string")) return "Hay fotos dañadas en el respaldo.";
  if (datos.ajustes.some((a) => !a || typeof a.clave !== "string")) return "Hay ajustes dañados en el respaldo.";
  return null;
}

async function importarRespaldo(archivo) {
  let datos;
  try {
    datos = JSON.parse(await archivo.text());
  } catch {
    datos = null;
  }
  const error = validarRespaldo(datos);
  if (error) {
    await confirmar({ titulo: "No se puede importar", mensaje: `${error} No se cambió nada.`, textoAceptar: "Entendido", soloAceptar: true });
    return;
  }

  const dias = datos.ajustes.find((a) => a.clave === "diasPorVencer");
  const aceptado = await confirmar({
    titulo: "¿Reemplazar todo con este respaldo?",
    html: true,
    mensaje: `
      <p>Archivo <strong>${escaparHtml(archivo.name)}</strong>, exportado el ${escaparHtml(formatearFechaHora(datos.exportado))}. Trae:</p>
      <ul class="resumen-importacion">
        <li>${datos.insumos.length} insumos</li>
        <li>${datos.fotos.length} ${datos.fotos.length === 1 ? "foto" : "fotos"}</li>
        <li>${datos.ajustes.length} ajustes${dias ? ` (días de anticipación: ${escaparHtml(dias.valor)})` : ""}</li>
      </ul>
      <p>Todo lo que hay ahora en la app se borrará y se cambiará por esto.</p>`,
    textoAceptar: "Reemplazar todo",
    peligro: true
  });
  if (!aceptado) return;

  try {
    const fotos = datos.fotos.map((f) => ({ id: f.id, blob: base64ABlob(f.base64, f.tipo), fecha: f.fecha || datos.exportado || ahoraIso() }));
    const ajustes = datos.ajustes.map((a) => ({ clave: a.clave, valor: a.valor }));
    // Sin esta marca, el próximo arranque volvería a sembrar los 23 insumos encima
    if (!ajustes.some((a) => a.clave === "semillaCargada")) ajustes.push({ clave: "semillaCargada", valor: ahoraIso() });
    await reemplazarTodo({ insumos: datos.insumos, fotos, ajustes });
  } catch (e) {
    console.error("Raíz: no se pudo importar el respaldo.", e);
    await confirmar({ titulo: "No se pudo importar", mensaje: "El archivo tiene datos dañados. No se cambió nada.", textoAceptar: "Entendido", soloAceptar: true });
    return;
  }
  for (const id of Array.from(urlsFotos.keys())) olvidarUrlFoto(id);
  actualizarInsigniaMenu();
  await confirmar({
    titulo: "Respaldo importado",
    mensaje: `Se cargaron ${datos.insumos.length} insumos y ${datos.fotos.length} ${datos.fotos.length === 1 ? "foto" : "fotos"}.`,
    textoAceptar: "Ver insumos",
    soloAceptar: true
  });
  navegar("#/insumos");
}

/* ---------- Exportar insumos a CSV (Excel Colombia: UTF-8 con BOM y ";") ---------- */

const COLUMNAS_CSV = [
  ["codigo", "Código"], ["nombre", "Nombre"], ["presentacion", "Presentación"], ["tipo", "Tipo"],
  ["veredicto", "Veredicto"], ["composicion", "Composición"], ["registro", "Registro"], ["registroIca", "Registro ICA"],
  ["vencimiento", "Vencimiento"], ["vencimientoTexto", "Vencimiento (etiqueta)"], ["paraQueSirve", "Para qué sirve"],
  ["controlaPreviene", "Controla o previene"], ["dondeSeUsa", "Dónde se usa"], ["dosis", "Dosis"],
  ["comoAplicar", "Cómo aplicar"], ["carenciaReentrada", "Carencia y reentrada"], ["precauciones", "Precauciones"],
  ["cantidadEnBodega", "Cantidad en bodega"], ["unidad", "Unidad"], ["fechaCompra", "Fecha de compra"],
  ["precioCop", "Precio (COP)"], ["lugarCompra", "Lugar de compra"], ["notas", "Notas"],
  ["creado", "Creado"], ["actualizado", "Actualizado"]
];

function celdaCsv(valor) {
  if (valor === null || valor === undefined) return "";
  // Excel en Colombia usa coma decimal
  const texto = typeof valor === "number" ? String(valor).replace(".", ",") : String(valor);
  return /[;"\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

async function exportarCsv() {
  const insumos = (await listar("insumos")).sort((a, b) => a.codigo.localeCompare(b.codigo, "es", { numeric: true }));
  const filas = [
    COLUMNAS_CSV.map(([, titulo]) => celdaCsv(titulo)).join(";"),
    ...insumos.map((insumo) => COLUMNAS_CSV.map(([clave]) =>
      celdaCsv(clave === "veredicto" ? (VEREDICTOS[insumo.veredicto] || insumo.veredicto) : insumo[clave])).join(";"))
  ];
  const contenido = "\uFEFF" + filas.join("\r\n") + "\r\n";
  descargar(new Blob([contenido], { type: "text/csv;charset=utf-8" }), `raiz-insumos-${fechaArchivo()}.csv`);
}

/* =========================================================
   Alertas en el menú y atajos de teclado
   ========================================================= */

// Insignia con el número de insumos vencidos o por vencer en el ítem Insumos
async function actualizarInsigniaMenu() {
  const [insumos, dias] = await Promise.all([listar("insumos"), leerAjuste("diasPorVencer", DIAS_POR_VENCER_DEFECTO)]);
  const hoy = hoySinHora();
  const total = insumos.filter((i) => {
    const estado = estadoVencimiento(i, dias, hoy);
    return estado === "vencido" || estado === "porVencer";
  }).length;
  $$('[data-ruta="insumos"]').forEach((item) => {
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
    insignia.title = `${total} ${total === 1 ? "insumo vencido o por vencer" : "insumos vencidos o por vencer"}`;
    insignia.setAttribute("aria-label", insignia.title);
  });
}

let enfocarBusquedaPendiente = false;

function esCampoDeTexto(el) {
  if (!el) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === "TEXTAREA" || el.tagName === "SELECT") return true;
  if (el.tagName !== "INPUT") return false;
  return !["checkbox", "radio", "button", "submit", "reset", "file", "range", "color"].includes(el.type);
}

function alPresionarTecla(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
  if (modalAbierto) return; // el modal maneja sus propias teclas

  if (e.key === "Escape") {
    if (!$("#panel-mas").hidden) {
      alternarPanelMas(false);
    } else if ($("#panel")) {
      e.preventDefault();
      navegar($("#panel .panel-fondo").getAttribute("href"));
    } else if (esCampoDeTexto(document.activeElement)) {
      document.activeElement.blur();
    }
    return;
  }
  if (esCampoDeTexto(document.activeElement)) return;

  const modulo = MODULOS.find((m) => m.tecla === e.key);
  if (modulo) {
    e.preventDefault();
    navegar(`#/${modulo.ruta}`);
  } else if (e.key === "/") {
    e.preventDefault();
    const buscador = $("#buscar-insumos");
    if (buscador && !$("#panel") && leerRuta().modulo === "insumos") {
      buscador.focus();
      buscador.select();
    } else {
      enfocarBusquedaPendiente = true;
      navegar("#/insumos");
    }
  } else if (e.key === "n" || e.key === "N") {
    e.preventDefault();
    navegar("#/insumos/nuevo");
  }
}

/* =========================================================
   Arranque
   ========================================================= */

async function iniciar() {
  construirNavegacion();
  await iniciarDatos();
  await sembrarSiHaceFalta();
  window.addEventListener("hashchange", enrutar);
  document.addEventListener("keydown", alPresionarTecla);
  enrutar();
}

iniciar();

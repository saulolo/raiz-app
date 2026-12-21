/* ci/revisar-navegador.js
   Abre Chrome sin ventana y lo maneja por CDP: corre pruebas/index.html y revisa que la app arranque con la semilla.
   Uso: node ci/revisar-navegador.js [carpeta | http(s)://…] [--solo-app]   (sin dirección, usa la carpeta del proyecto) */
"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
const { pathToFileURL } = require("url");

const ESPERA_PRUEBAS_MS = 60000;
const ESPERA_APP_MS = 30000;
const CALMA_FINAL_MS = 1500; // después de pintar, por si llega un error tarde

// Errores de carga que se esperan: las fotos no están en el repositorio y no hay favicon.ico.
const RECURSOS_PERMITIDOS = [/\/fotos\//, /\/favicon\.ico(\?|$)/];

/* ---------- argumentos ---------- */

const argumentos = process.argv.slice(2);
const soloApp = argumentos.includes("--solo-app");
const base = argumentos.find((a) => !a.startsWith("--")) || path.resolve(__dirname, "..");
const esWeb = /^https?:\/\//i.test(base);

function direccion(relativa) {
  if (esWeb) return new URL(relativa, base.endsWith("/") ? base : `${base}/`).href;
  return pathToFileURL(path.resolve(base, relativa)).href;
}

/* ---------- Chrome ---------- */

function buscarChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const candidatos = [];
  if (process.platform === "win32") {
    for (const carpeta of [process.env.PROGRAMFILES, process.env["PROGRAMFILES(X86)"], process.env.LOCALAPPDATA]) {
      if (!carpeta) continue;
      candidatos.push(path.join(carpeta, "Google", "Chrome", "Application", "chrome.exe"));
      candidatos.push(path.join(carpeta, "Microsoft", "Edge", "Application", "msedge.exe"));
    }
  } else if (process.platform === "darwin") {
    candidatos.push("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome");
  } else {
    const nombres = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"];
    for (const carpeta of (process.env.PATH || "").split(path.delimiter)) {
      for (const nombre of nombres) candidatos.push(path.join(carpeta, nombre));
    }
  }
  const encontrado = candidatos.find((ruta) => fs.existsSync(ruta));
  if (!encontrado) throw new Error("no encontré Chrome. Indica la ruta en la variable de entorno CHROME");
  return encontrado;
}

const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

async function abrirChrome() {
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "raiz-ci-"));
  const banderas = [
    "--headless=new",
    "--remote-debugging-port=0",
    `--user-data-dir=${perfil}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-gpu",
    "--window-size=1280,900",
  ];
  // En Ubuntu 24 (Actions) el sandbox de Chrome no arranca sin permisos extra.
  if (process.platform === "linux" && process.env.CI) banderas.push("--no-sandbox");
  const proceso = spawn(buscarChrome(), [...banderas, "about:blank"], { stdio: "ignore" });

  // Con el puerto 0, Chrome elige uno libre y lo escribe en DevToolsActivePort.
  const archivoPuerto = path.join(perfil, "DevToolsActivePort");
  let puerto = null;
  for (let intento = 0; intento < 100 && !puerto; intento++) {
    await esperar(100);
    if (fs.existsSync(archivoPuerto)) puerto = fs.readFileSync(archivoPuerto, "utf8").split("\n")[0].trim() || null;
  }
  if (!puerto) {
    proceso.kill();
    throw new Error("Chrome no abrió el puerto de depuración en 10 segundos");
  }

  const pestanas = await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json();
  const pagina = pestanas.find((p) => p.type === "page");
  return { proceso, perfil, ws: pagina.webSocketDebuggerUrl };
}

async function cerrarChrome({ proceso, perfil }) {
  proceso.kill();
  await new Promise((resolver) => { proceso.once("exit", resolver); setTimeout(resolver, 3000); });
  fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}

/* ---------- CDP: mensajes por WebSocket ---------- */

function conectar(urlWs) {
  return new Promise((resolver, rechazar) => {
    const ws = new WebSocket(urlWs);
    const pendientes = new Map();
    const oyentes = [];
    let siguienteId = 1;

    ws.addEventListener("message", (evento) => {
      const mensaje = JSON.parse(evento.data);
      if (mensaje.id && pendientes.has(mensaje.id)) {
        const { ok, falla } = pendientes.get(mensaje.id);
        pendientes.delete(mensaje.id);
        if (mensaje.error) falla(new Error(`${mensaje.error.message} (${mensaje.error.code})`));
        else ok(mensaje.result);
      } else if (mensaje.method) {
        oyentes.forEach((oyente) => oyente(mensaje.method, mensaje.params));
      }
    });
    ws.addEventListener("error", () => rechazar(new Error("no se pudo conectar con Chrome por CDP")));
    ws.addEventListener("open", () => resolver({
      enviar(metodo, parametros = {}) {
        const id = siguienteId++;
        ws.send(JSON.stringify({ id, method: metodo, params: parametros }));
        return new Promise((ok, falla) => pendientes.set(id, { ok, falla }));
      },
      escuchar(oyente) { oyentes.push(oyente); },
      cerrar() { ws.close(); },
    }));
  });
}

async function evaluar(cdp, expresion) {
  const { result, exceptionDetails } = await cdp.enviar("Runtime.evaluate", { expression: expresion, returnByValue: true });
  if (exceptionDetails) return undefined;
  return result.value;
}

/* Repite la consulta hasta que cumpla la condición o se acabe el tiempo. Devuelve el último valor. */
async function esperarHasta(cdp, expresion, cumple, ms) {
  const limite = Date.now() + ms;
  let valor;
  do {
    valor = await evaluar(cdp, expresion);
    if (cumple(valor)) return { valor, cumplio: true };
    await esperar(250);
  } while (Date.now() < limite);
  return { valor, cumplio: false };
}

/* ---------- errores de la página ---------- */

function registrarErrores(cdp) {
  const errores = [];
  cdp.escuchar((metodo, p) => {
    if (metodo === "Runtime.exceptionThrown") {
      const d = p.exceptionDetails;
      const texto = (d.exception && d.exception.description) || d.text;
      errores.push(`excepción: ${texto.split("\n")[0]}${d.url ? ` (${d.url}:${d.lineNumber + 1})` : ""}`);
    } else if (metodo === "Runtime.consoleAPICalled" && (p.type === "error" || p.type === "assert")) {
      const texto = p.args.map((a) => (a.value !== undefined ? a.value : a.description)).join(" ");
      errores.push(`console.${p.type}: ${texto}`);
    } else if (metodo === "Log.entryAdded" && p.entry.level === "error") {
      const url = p.entry.url || "";
      if (RECURSOS_PERMITIDOS.some((patron) => patron.test(url))) return;
      errores.push(`${p.entry.source}: ${p.entry.text}${url ? ` (${url})` : ""}`);
    }
  });
  return errores;
}

/* ---------- revisiones ---------- */

async function revisarPruebas(cdp) {
  const url = direccion("pruebas/index.html");
  console.log(`· Pruebas: ${url}`);
  await cdp.enviar("Page.navigate", { url });
  const { valor: titulo, cumplio } = await esperarHasta(
    cdp, "document.title", (t) => typeof t === "string" && /^[✓✗]/.test(t), ESPERA_PRUEBAS_MS
  );
  if (!cumplio) return [`pruebas: no terminaron en ${ESPERA_PRUEBAS_MS / 1000} s (título: "${titulo}")`];
  if (!titulo.startsWith("✓")) {
    const fallidas = await evaluar(cdp, `Array.from(document.querySelectorAll("li.mal"))
      .slice(0, 10).map((e) => e.textContent.trim().replace(/\\s+/g, " ")).join("\\n    ")`);
    return [`pruebas: ${titulo}${fallidas ? `\n    ${fallidas}` : ""}`];
  }
  console.log(`  ${titulo}`);
  return [];
}

async function revisarApp(cdp, errores) {
  const url = direccion("index.html");
  console.log(`· App: ${url}`);
  errores.length = 0; // lo de la página de pruebas no cuenta para la app
  await cdp.enviar("Page.navigate", { url });

  const consulta = `({
    esperadas: typeof INSUMOS_SEMILLA === "undefined" ? null : INSUMOS_SEMILLA.length,
    filas: document.querySelectorAll("tr[data-codigo]").length,
    ruta: location.hash
  })`;
  const { valor, cumplio } = await esperarHasta(
    cdp, consulta, (v) => v && v.esperadas !== null && v.filas === v.esperadas, ESPERA_APP_MS
  );
  await esperar(CALMA_FINAL_MS);

  const problemas = [];
  if (!valor || valor.esperadas === null) problemas.push("app: no cargó la semilla de insumos (INSUMOS_SEMILLA no existe)");
  else if (!cumplio) problemas.push(`app: pintó ${valor.filas} filas de insumos y se esperaban ${valor.esperadas}`);
  else console.log(`  ${valor.filas} insumos en ${valor.ruta}`);
  errores.forEach((error) => problemas.push(`app: ${error}`));
  return problemas;
}

async function revisar() {
  console.log(`Revisando ${esWeb ? "la web" : "la carpeta"} ${base}${soloApp ? " (solo la app)" : ""}\n`);
  const chrome = await abrirChrome();
  let problemas = [];
  try {
    const cdp = await conectar(chrome.ws);
    const errores = registrarErrores(cdp);
    await cdp.enviar("Runtime.enable");
    await cdp.enviar("Log.enable");
    await cdp.enviar("Page.enable");

    if (!soloApp) problemas = problemas.concat(await revisarPruebas(cdp));
    problemas = problemas.concat(await revisarApp(cdp, errores));
    cdp.cerrar();
  } finally {
    await cerrarChrome(chrome);
  }

  if (problemas.length) {
    console.error(`\n✗ ${problemas.length} problema(s) en el navegador:\n`);
    problemas.forEach((problema) => console.error(`  - ${problema}`));
    process.exitCode = 1;
  } else {
    console.log("\n✓ El navegador no encontró problemas.");
  }
}

revisar().catch((error) => {
  console.error(`✗ No se pudo revisar en el navegador: ${error.message}`);
  process.exitCode = 1;
});

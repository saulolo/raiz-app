/* ci/revisar-reglas.js
   Revisa las reglas del proyecto en js/ (sin contar comentarios) e index.html (sin módulos ES y sin archivos que falten).
   Uso: node ci/revisar-reglas.js   → termina en 0 si todo cumple y en 1 si algo no. */
"use strict";

const fs = require("fs");
const path = require("path");

const RAIZ = path.resolve(__dirname, "..");
const MAXIMO_LINEAS = 300;

// Llamadas prohibidas, por palabra completa: Raiz.ui.confirmar() no es confirm().
const LLAMADAS_PROHIBIDAS = /(?<![\w$])(alert|confirm|prompt|fetch)\s*\(/g;
// import y export como palabra de código (no como propiedad: x.import).
const MODULOS_ES = /(?<![\w$.])(import|export)(?![\w$])/g;

// Palabras después de las cuales un "/" empieza una expresión regular y no es una división.
const ANTES_DE_REGEX = new Set([
  "return", "typeof", "instanceof", "in", "of", "new", "delete", "void",
  "throw", "case", "do", "else", "yield", "await",
]);

function relativa(ruta) {
  return path.relative(RAIZ, ruta).split(path.sep).join("/");
}

function buscarJs(carpeta) {
  return fs.readdirSync(carpeta, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = path.join(carpeta, entrada.name);
    if (entrada.isDirectory()) return buscarJs(ruta);
    return entrada.name.endsWith(".js") ? [ruta] : [];
  });
}

/* Devuelve el código con los comentarios y el texto de las cadenas cambiados por espacios.
   Conserva los saltos de línea (para dar el número de línea) y el código dentro de ${…}. */
function soloCodigo(codigo) {
  const salida = [];
  const plantillas = []; // por cada ${ abierto, cuántas llaves había al abrirlo
  let llaves = 0;
  let ultimoSigno = "";   // último carácter de código que no es espacio
  let ultimaPalabra = "";
  let i = 0;

  const blanco = (c) => (c === "\n" ? "\n" : " ");
  const permiteRegex = () =>
    ultimoSigno === "" || "(,=:[!&|?{};+-*%<>~^".includes(ultimoSigno) ||
    (/[\w$]/.test(ultimoSigno) && ANTES_DE_REGEX.has(ultimaPalabra));

  /* Recorre el texto de una plantilla `…` desde i. Termina en la comilla de cierre o en un ${. */
  function leerPlantilla() {
    while (i < codigo.length) {
      const c = codigo[i];
      if (c === "\\") { salida.push(" ", blanco(codigo[i + 1] || "")); i += 2; continue; }
      if (c === "`") { salida.push("`"); i++; ultimoSigno = "`"; return; }
      if (c === "$" && codigo[i + 1] === "{") {
        salida.push("${"); i += 2;
        plantillas.push(llaves); llaves++;
        ultimoSigno = "{";
        return;
      }
      salida.push(blanco(c)); i++;
    }
  }

  while (i < codigo.length) {
    const c = codigo[i];
    const siguiente = codigo[i + 1];

    if (c === "/" && siguiente === "/") {
      while (i < codigo.length && codigo[i] !== "\n") { salida.push(" "); i++; }
      continue;
    }
    if (c === "/" && siguiente === "*") {
      const fin = codigo.indexOf("*/", i + 2);
      const hasta = fin === -1 ? codigo.length : fin + 2;
      for (; i < hasta; i++) salida.push(blanco(codigo[i]));
      continue;
    }
    if (c === "'" || c === '"') {
      salida.push(c); i++;
      while (i < codigo.length && codigo[i] !== c && codigo[i] !== "\n") {
        if (codigo[i] === "\\") { salida.push(" "); i++; }
        salida.push(blanco(codigo[i] || "")); i++;
      }
      if (i < codigo.length) { salida.push(codigo[i]); i++; }
      ultimoSigno = c;
      continue;
    }
    if (c === "`") {
      salida.push("`"); i++;
      leerPlantilla();
      continue;
    }
    if (c === "/" && permiteRegex()) {
      salida.push("/"); i++;
      let enClase = false;
      while (i < codigo.length && codigo[i] !== "\n") {
        const r = codigo[i];
        if (r === "\\") { salida.push("  "); i += 2; continue; }
        if (r === "[") enClase = true;
        else if (r === "]") enClase = false;
        else if (r === "/" && !enClase) break;
        salida.push(" "); i++;
      }
      if (i < codigo.length && codigo[i] === "/") { salida.push("/"); i++; }
      ultimoSigno = "/";
      ultimaPalabra = "";
      continue;
    }
    if (c === "{") llaves++;
    if (c === "}") {
      llaves--;
      if (plantillas.length && plantillas[plantillas.length - 1] === llaves) {
        plantillas.pop();
        salida.push("}"); i++;
        leerPlantilla();
        continue;
      }
    }

    if (/[\w$]/.test(c)) {
      let palabra = "";
      while (i < codigo.length && /[\w$]/.test(codigo[i])) { palabra += codigo[i]; i++; }
      salida.push(palabra);
      ultimaPalabra = palabra;
      ultimoSigno = palabra[palabra.length - 1];
      continue;
    }

    salida.push(c); i++;
    if (!/\s/.test(c)) { ultimoSigno = c; ultimaPalabra = ""; }
  }
  return salida.join("");
}

function numeroDeLinea(texto, indice) {
  return texto.slice(0, indice).split("\n").length;
}

function contarLineas(texto) {
  if (texto === "") return 0;
  const lineas = texto.split(/\r?\n/);
  return lineas[lineas.length - 1] === "" ? lineas.length - 1 : lineas.length;
}

function revisarJs(errores) {
  const archivos = buscarJs(path.join(RAIZ, "js")).sort();
  for (const ruta of archivos) {
    const nombre = relativa(ruta);
    const texto = fs.readFileSync(ruta, "utf8");
    const codigo = soloCodigo(texto);

    const lineas = contarLineas(texto);
    if (lineas > MAXIMO_LINEAS) {
      errores.push(`${nombre}: tiene ${lineas} líneas (máximo ${MAXIMO_LINEAS}). Pártelo en dos archivos`);
    }
    for (const encontrado of codigo.matchAll(LLAMADAS_PROHIBIDAS)) {
      const ayuda = encontrado[1] === "fetch"
        ? "no funciona con file://; los datos van en datos/*.js"
        : "usa Raiz.ui.confirmar() o Raiz.ui.mostrarAviso()";
      errores.push(`${nombre}:${numeroDeLinea(codigo, encontrado.index)}: usa ${encontrado[1]}() (${ayuda})`);
    }
    for (const encontrado of codigo.matchAll(MODULOS_ES)) {
      errores.push(
        `${nombre}:${numeroDeLinea(codigo, encontrado.index)}: usa ${encontrado[1]} ` +
        "(los módulos ES no abren con file://; registra la API en window.Raiz)"
      );
    }
  }
  return archivos.length;
}

/* true si la ruta existe con esas mismas mayúsculas (Windows no las distingue; Linux sí). */
function existeExacto(rutaRelativa) {
  let carpeta = RAIZ;
  for (const parte of rutaRelativa.split("/")) {
    if (!fs.existsSync(carpeta) || !fs.statSync(carpeta).isDirectory()) return false;
    if (!fs.readdirSync(carpeta).includes(parte)) return false;
    carpeta = path.join(carpeta, parte);
  }
  return true;
}

function revisarIndex(errores) {
  const texto = fs.readFileSync(path.join(RAIZ, "index.html"), "utf8");
  // Los comentarios HTML se cambian por espacios para no contar lo que está apagado.
  const html = texto.replace(/<!--[\s\S]*?-->/g, (comentario) => comentario.replace(/[^\n]/g, " "));

  for (const encontrado of html.matchAll(/type\s*=\s*["']?module\b/gi)) {
    errores.push(`index.html:${numeroDeLinea(html, encontrado.index)}: tiene type="module" (no abre con file://)`);
  }

  const rutas = [];
  for (const encontrado of html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
    const valor = encontrado[1].trim();
    if (/^(#|[a-z][a-z0-9+.-]*:|\/\/)/i.test(valor)) continue; // anclas, http:, data:, mailto:…
    const ruta = decodeURIComponent(valor.replace(/[?#].*$/, "")).replace(/^\.\//, "");
    rutas.push(ruta);
    if (!existeExacto(ruta)) {
      errores.push(`index.html:${numeroDeLinea(html, encontrado.index)}: no existe "${ruta}" (revisa el nombre y las mayúsculas)`);
    }
  }
  return rutas.length;
}

function revisar() {
  const errores = [];
  const totalJs = revisarJs(errores);
  const totalRutas = revisarIndex(errores);

  if (errores.length) {
    console.error(`✗ ${errores.length} regla(s) sin cumplir:\n`);
    errores.forEach((error) => console.error(`  - ${error}`));
    process.exitCode = 1;
  } else {
    console.log(`✓ ${totalJs} archivos de js/ cumplen las reglas (máximo ${MAXIMO_LINEAS} líneas, sin alert/confirm/prompt/fetch ni import/export).`);
    console.log(`✓ index.html no usa módulos ES y existen los ${totalRutas} archivos que nombra.`);
  }
}

revisar();

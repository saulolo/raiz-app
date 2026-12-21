/* ci/revisar-datos.js
   Revisa que cada .json de datos/ tenga el mismo contenido que su .js (la copia que carga la app).
   Uso: node ci/revisar-datos.js   → termina en 0 si todo coincide y en 1 si algo no. */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const RAIZ = path.resolve(__dirname, "..");
const CARPETA_DATOS = path.join(RAIZ, "datos");

/* Todos los .json de una carpeta y sus subcarpetas. */
function buscarJson(carpeta) {
  return fs.readdirSync(carpeta, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = path.join(carpeta, entrada.name);
    if (entrada.isDirectory()) return buscarJson(ruta);
    return entrada.name.endsWith(".json") ? [ruta] : [];
  });
}

/* Ruta relativa a la raíz, con "/" también en Windows, para los mensajes. */
function relativa(ruta) {
  return path.relative(RAIZ, ruta).split(path.sep).join("/");
}

/* Ejecuta el .js aparte (sin navegador) y devuelve el valor de su variable global. */
function leerVariable(rutaJs) {
  const codigo = fs.readFileSync(rutaJs, "utf8");
  const declaracion = codigo.match(/^\s*(?:const|let|var)\s+([A-Z][A-Z0-9_]*)\s*=/m);
  if (!declaracion) {
    throw new Error("no declara una variable en MAYÚSCULAS (const NOMBRE = …)");
  }
  const nombre = declaracion[1];
  // "const" no queda en el contexto: se pide el valor al final del mismo script.
  const valor = vm.runInNewContext(`${codigo}\n;${nombre}`, {}, { filename: rutaJs });
  return { nombre, valor };
}

function tipoDe(valor) {
  if (valor === null) return "null";
  if (Array.isArray(valor)) return "array";
  return typeof valor;
}

function mostrar(valor) {
  if (valor === undefined) return "(no existe)";
  const texto = JSON.stringify(valor);
  return texto.length > 80 ? `${texto.slice(0, 77)}...` : texto;
}

/* Devuelve la primera diferencia como { ruta, enJson, enJs } o null si son iguales. */
function primeraDiferencia(a, b, ruta) {
  if (tipoDe(a) !== tipoDe(b)) return { ruta, enJson: a, enJs: b };

  if (Array.isArray(a)) {
    const largo = Math.max(a.length, b.length);
    for (let i = 0; i < largo; i++) {
      const diferencia = primeraDiferencia(a[i], b[i], `${ruta}[${i}]`);
      if (diferencia) return diferencia;
    }
    return null;
  }

  if (tipoDe(a) === "object") {
    const claves = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const clave of claves) {
      const diferencia = primeraDiferencia(a[clave], b[clave], `${ruta}.${clave}`);
      if (diferencia) return diferencia;
    }
    return null;
  }

  return Object.is(a, b) ? null : { ruta, enJson: a, enJs: b };
}

function revisar() {
  const archivos = buscarJson(CARPETA_DATOS).sort();
  const errores = [];

  for (const rutaJson of archivos) {
    const rutaJs = rutaJson.replace(/\.json$/, ".js");
    const nombreJson = relativa(rutaJson);
    const nombreJs = relativa(rutaJs);

    if (!fs.existsSync(rutaJs)) {
      errores.push(`${nombreJson}: falta su copia ${nombreJs}`);
      continue;
    }

    let datosJson;
    try {
      datosJson = JSON.parse(fs.readFileSync(rutaJson, "utf8"));
    } catch (error) {
      errores.push(`${nombreJson}: no es JSON válido (${error.message})`);
      continue;
    }

    let variable;
    try {
      variable = leerVariable(rutaJs);
    } catch (error) {
      errores.push(`${nombreJs}: no se pudo leer (${error.message})`);
      continue;
    }

    const diferencia = primeraDiferencia(datosJson, variable.valor, variable.nombre);
    if (diferencia) {
      errores.push(
        `${nombreJson} y ${nombreJs} no coinciden en ${diferencia.ruta}\n` +
        `    en el .json: ${mostrar(diferencia.enJson)}\n` +
        `    en el .js:   ${mostrar(diferencia.enJs)}`
      );
    } else {
      console.log(`✓ ${nombreJson} = ${nombreJs} (${variable.nombre})`);
    }
  }

  if (archivos.length === 0) errores.push("datos/: no hay ningún .json para revisar");

  if (errores.length) {
    console.error(`\n✗ ${errores.length} problema(s) en los datos:\n`);
    errores.forEach((error) => console.error(`  - ${error}`));
    console.error("\nSi cambiaste un .json, copia el mismo contenido en su .js (o al revés).");
    process.exitCode = 1;
  } else {
    console.log(`\n✓ Los ${archivos.length} pares .json y .js coinciden.`);
  }
}

revisar();

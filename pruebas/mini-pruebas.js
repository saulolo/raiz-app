/* pruebas/mini-pruebas.js
   Mini corredor de pruebas sin librerías: describir / probar / esperarQue. Pinta los resultados al cargar la página. */
(function () {
  "use strict";

  const resultados = []; // { grupo, nombre, ok, error }
  let grupoActual = "";

  function describir(nombre, fn) {
    const anterior = grupoActual;
    grupoActual = anterior ? `${anterior} › ${nombre}` : nombre;
    fn();
    grupoActual = anterior;
  }

  function probar(nombre, fn) {
    try {
      fn();
      resultados.push({ grupo: grupoActual, nombre, ok: true });
    } catch (error) {
      resultados.push({ grupo: grupoActual, nombre, ok: false, error: error.message });
    }
  }

  const mostrar = (valor) => {
    if (valor instanceof Date) return `Date(${valor.toString()})`;
    return typeof valor === "string" ? JSON.stringify(valor) : JSON.stringify(valor) ?? String(valor);
  };

  // Igualdad profunda para arreglos, objetos y fechas
  function iguales(a, b) {
    if (a === b) return true;
    if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
    if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    const claves = Object.keys(a);
    if (claves.length !== Object.keys(b).length) return false;
    return claves.every((k) => iguales(a[k], b[k]));
  }

  function esperarQue(real) {
    const fallar = (mensaje) => { throw new Error(mensaje); };
    return {
      sea: (esperado) => real === esperado || fallar(`Se esperaba ${mostrar(esperado)} y llegó ${mostrar(real)}`),
      seaIgualA: (esperado) => iguales(real, esperado) || fallar(`Se esperaba ${mostrar(esperado)} y llegó ${mostrar(real)}`),
      seaNulo: () => real === null || fallar(`Se esperaba null y llegó ${mostrar(real)}`),
      seaVerdadero: () => real === true || fallar(`Se esperaba true y llegó ${mostrar(real)}`),
      seaFalso: () => real === false || fallar(`Se esperaba false y llegó ${mostrar(real)}`),
      contenga: (parte) => (real != null && real.includes(parte)) || fallar(`${mostrar(real)} no contiene ${mostrar(parte)}`),
      noContenga: (parte) => (real != null && !real.includes(parte)) || fallar(`${mostrar(real)} contiene ${mostrar(parte)}`)
    };
  }

  const escapar = (texto) => String(texto).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  // Resumen en el título (sirve para revisarlo sin abrir la página) y detalle por grupo
  function pintar() {
    const fallidas = resultados.filter((r) => !r.ok);
    const resumen = `${resultados.length - fallidas.length} de ${resultados.length} pruebas pasan`;
    document.title = `${fallidas.length ? "✗" : "✓"} ${resumen} · Pruebas · Raíz`;
    const grupos = [...new Set(resultados.map((r) => r.grupo))];
    document.querySelector("#resultados").innerHTML = `
      <p class="resumen ${fallidas.length ? "mal" : "bien"}">${fallidas.length ? `✗ ${fallidas.length} fallan · ` : "✓ "}${resumen}</p>
      ${grupos.map((grupo) => `
        <section>
          <h2>${escapar(grupo)}</h2>
          <ul>
            ${resultados.filter((r) => r.grupo === grupo).map((r) => `
              <li class="${r.ok ? "bien" : "mal"}">${r.ok ? "✓" : "✗"} ${escapar(r.nombre)}
                ${r.ok ? "" : `<div class="error">${escapar(r.error)}</div>`}</li>`).join("")}
          </ul>
        </section>`).join("")}`;
    if (fallidas.length) console.error("Pruebas que fallan:", fallidas);
  }

  window.MiniPruebas = { describir, probar, esperarQue, resultados };
  window.addEventListener("load", pintar);
})();

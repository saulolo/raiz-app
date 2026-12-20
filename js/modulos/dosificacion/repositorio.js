/* js/modulos/dosificacion/repositorio.js
   Lo que Dosificación lee de la base, y las mezclas favoritas (un ajuste). Calcular una mezcla no guarda nada. */
(function (Raiz) {
  "use strict";
  const { listar, leerAjuste, guardarAjuste } = Raiz.datos;
  const { conBodega } = Raiz.insumos.bodega;
  const { filasHistorial } = Raiz.dosificacion.modelo;

  // Copias de los insumos con lo que queda en bodega, por código
  async function leerInsumos() {
    const [insumos, aplicaciones, alimentos] = await Promise.all(["insumos", "aplicaciones", "alimentos"].map((a) => listar(a)));
    return conBodega(insumos, aplicaciones, alimentos).sort((a, b) => a.codigo.localeCompare(b.codigo, "es", { numeric: true }));
  }

  // { arboles, cultivos, camas, lotes }, para elegir dónde se usó la mezcla
  async function leerLugares() {
    const almacenes = ["arboles", "cultivos", "camas", "lotes"];
    const listas = await Promise.all(almacenes.map((a) => listar(a)));
    return Object.fromEntries(almacenes.map((a, i) => [a, listas[i]]));
  }

  // Todas las aplicaciones de los tres módulos, con su insumo y su lugar
  async function leerHistorial() {
    const [aplicaciones, insumos, lugares] = await Promise.all([listar("aplicaciones"), listar("insumos"), leerLugares()]);
    return filasHistorial({ aplicaciones, insumos, ...lugares });
  }

  const leerFavoritas = () => leerAjuste("mezclasFavoritas", []);
  // Parten de la lista como está ahora en la base, por si otra pestaña la cambió
  const guardarFavorita = async (favorita) => guardarAjuste("mezclasFavoritas", [...await leerFavoritas(), favorita]);
  const eliminarFavorita = async (id) => guardarAjuste("mezclasFavoritas", (await leerFavoritas()).filter((f) => f.id !== id));

  Raiz.dosificacion.repositorio = { leerInsumos, leerLugares, leerHistorial, leerFavoritas, guardarFavorita, eliminarFavorita };
})(window.Raiz = window.Raiz || {});

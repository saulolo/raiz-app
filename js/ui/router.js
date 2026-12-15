/* js/ui/router.js
   Router por hash (#/modulo/sub/accion) con registro de pantallas. No conoce los módulos. */
(function (Raiz) {
  "use strict";
  const { $ } = Raiz.utilidades;

  const pantallas = new Map();  // ruta → { titulo, icono, renderizar(contenedor, partes) }
  const oyentes = [];           // funciones que corren en cada cambio de ruta, antes de pintar
  let rutaPorDefecto = null;
  let turno = 0;                // cada cambio de ruta y cada render asíncrono toma un turno

  // Registra la pantalla de una ruta. { porDefecto: true } la usa para rutas desconocidas
  function registrar(ruta, pantalla) {
    pantallas.set(ruta, pantalla);
    if (pantalla.porDefecto) rutaPorDefecto = ruta;
  }

  // fn(modulo) corre en cada cambio de ruta (marcar el menú, cerrar el panel, insignias…)
  function alEnrutar(fn) {
    oyentes.push(fn);
  }

  function leerRuta() {
    const partes = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
    return { modulo: partes[0] || "", partes: partes.slice(1) };
  }

  // Cambia de pantalla; si el hash es el mismo, vuelve a pintar
  function navegar(hash) {
    if (location.hash === hash) enrutar();
    else location.hash = hash;
  }

  function enrutar() {
    const { modulo, partes } = leerRuta();
    const pantalla = pantallas.get(modulo);
    if (!pantalla) {
      if (rutaPorDefecto) location.replace(`#/${rutaPorDefecto}`);
      return;
    }
    turno++; // invalida cualquier render asíncrono anterior
    oyentes.forEach((fn) => fn(modulo));
    if (pantalla.titulo) document.title = `${pantalla.titulo} · Raíz`;
    pantalla.renderizar($("#contenido"), partes);
  }

  // Un render asíncrono toma un turno al empezar y, antes de pintar, revisa que siga vigente
  const tomarTurno = () => ++turno;
  const turnoVigente = (t) => t === turno;

  function iniciar() {
    window.addEventListener("hashchange", enrutar);
    enrutar();
  }

  Raiz.router = { registrar, alEnrutar, leerRuta, navegar, enrutar, tomarTurno, turnoVigente, iniciar };
})(window.Raiz = window.Raiz || {});

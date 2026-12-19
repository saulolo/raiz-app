/* js/componentes/zoom-foto.js
   Zoom de una foto dentro de su marco (pantalla completa o flotante): rueda, pellizco, doble clic o doble toque, y arrastrar. Las cuentas están en vista-zoom.js. */
(function (Raiz) {
  "use strict";
  const { VISTA_INICIAL, acercarVista, moverVista } = Raiz.componentes;

  const ZOOM_DOBLE = 2.5;      // el del doble clic
  const DOBLE_MS = 350;        // entre los dos toques
  const DOBLE_PX = 30;
  const ARRASTRE_PX = 6;       // menos que esto es un clic con la mano temblorosa
  const PIXELES_POR_LINEA = 16; // Firefox mide la rueda en líneas

  // visor: el marco de la foto, que va centrada en él. alTocarFondo(): un clic por fuera de la foto.
  // alTocarFoto(): un clic en ella; si se pasa, reemplaza el doble clic. → función que desconecta todo
  function montarZoom(visor, img, { alTocarFondo = () => {}, alTocarFoto = null } = {}) {
    const abiertoEn = performance.now();
    const punteros = new Map(); // pointerId → { x, y }
    let vista = VISTA_INICIAL;
    let inicio = null;          // dónde empezó el gesto
    let arrastro = false;       // el gesto movió o pellizcó: su "click" no cuenta
    let ultimoClic = null;      // { x, y, momento }

    const foto = () => ({ ancho: img.offsetWidth, alto: img.offsetHeight }); // sin la escala
    const ventana = () => ({ ancho: visor.clientWidth, alto: visor.clientHeight });
    function desdeElCentro({ x, y }) {
      const marco = visor.getBoundingClientRect();
      return { x: x - marco.left - marco.width / 2, y: y - marco.top - marco.height / 2 };
    }
    const lugar = (e) => ({ x: e.clientX, y: e.clientY });

    function pintar(nueva) {
      vista = nueva;
      img.style.transform = vista.escala === 1 ? "" : `translate(${vista.x}px, ${vista.y}px) scale(${vista.escala})`;
      visor.classList.toggle("con-zoom", vista.escala > 1);
    }
    const acercar = (escala, punto) => pintar(acercarVista(vista, escala, desdeElCentro(punto), foto(), ventana()));

    function alRodar(e) {
      e.preventDefault(); // tampoco el zoom de la página con Ctrl o con el panel táctil
      const pixeles = e.deltaMode === 1 ? e.deltaY * PIXELES_POR_LINEA : e.deltaY;
      acercar(vista.escala * Math.exp(-pixeles * (e.ctrlKey ? 0.01 : 0.002)), lugar(e));
    }

    // Centro y separación de los dedos (con uno solo, la separación es 0)
    function medir() {
      const [a, b = a] = [...punteros.values()];
      return { centro: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, separacion: Math.hypot(a.x - b.x, a.y - b.y) };
    }

    function alBajar(e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (e.target.closest("button")) return;
      if (!punteros.size) {
        arrastro = false;
        inicio = lugar(e);
      }
      punteros.set(e.pointerId, lugar(e));
      if (punteros.size > 1) arrastro = true;
    }

    function alMover(e) {
      if (!punteros.has(e.pointerId)) return;
      const antes = medir();
      punteros.set(e.pointerId, lugar(e));
      if (!arrastro && Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) < ARRASTRE_PX) return;
      arrastro = true;
      visor.classList.add("arrastrando");
      const ahora = medir();
      pintar(moverVista(vista, ahora.centro.x - antes.centro.x, ahora.centro.y - antes.centro.y, foto(), ventana()));
      if (punteros.size > 1 && antes.separacion > 0) acercar(vista.escala * ahora.separacion / antes.separacion, ahora.centro);
    }

    function alSoltar(e) {
      punteros.delete(e.pointerId);
      if (!punteros.size) visor.classList.remove("arrastrando");
    }

    function alHacerClic(e) {
      if (arrastro || e.target.closest("button")) return;
      const momento = performance.now();
      if (e.target !== img) {
        // El segundo clic de un doble clic al abrir no la cierra
        if (momento - abiertoEn > DOBLE_MS) alTocarFondo();
        return;
      }
      if (alTocarFoto) return alTocarFoto();
      const doble = ultimoClic && momento - ultimoClic.momento < DOBLE_MS
        && Math.hypot(e.clientX - ultimoClic.x, e.clientY - ultimoClic.y) < DOBLE_PX;
      ultimoClic = doble ? null : { ...lugar(e), momento };
      if (doble) acercar(vista.escala > 1 ? 1 : ZOOM_DOBLE, lugar(e));
    }

    const reiniciar = () => pintar(VISTA_INICIAL); // al girar el celular cambia el tamaño de la foto

    visor.addEventListener("wheel", alRodar, { passive: false });
    visor.addEventListener("pointerdown", alBajar);
    visor.addEventListener("click", alHacerClic);
    visor.addEventListener("dragstart", (e) => e.preventDefault());
    // En window: el arrastre puede terminar por fuera
    const globales = [["pointermove", alMover], ["pointerup", alSoltar], ["pointercancel", alSoltar], ["resize", reiniciar]];
    globales.forEach(([tipo, fn]) => window.addEventListener(tipo, fn));
    return () => globales.forEach(([tipo, fn]) => window.removeEventListener(tipo, fn));
  }

  Raiz.componentes.montarZoom = montarZoom;
})(window.Raiz = window.Raiz || {});

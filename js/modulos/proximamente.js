/* js/modulos/proximamente.js
   Pantalla "Próximamente" para cada módulo del menú. Se carga antes que los demás módulos:
   el módulo que llegue después y se registre con la misma ruta la reemplaza. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;
  const { icono } = Raiz.iconos;
  const { MODULOS } = Raiz.ui;
  const { registrar } = Raiz.router;

  function pantallaProximamente(contenido, modulo) {
    contenido.innerHTML = `
      <section class="tarjeta proximamente">
        ${icono(modulo.icono)}
        <h1>${escaparHtml(modulo.nombre)}</h1>
        <p>Próximamente. Este módulo llegará en una próxima versión.</p>
      </section>`;
  }

  MODULOS.forEach((modulo) => registrar(modulo.ruta, {
    titulo: modulo.nombre,
    icono: modulo.icono,
    renderizar: (contenido) => pantallaProximamente(contenido, modulo)
  }));
})(window.Raiz = window.Raiz || {});

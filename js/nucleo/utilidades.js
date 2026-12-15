/* js/nucleo/utilidades.js
   Utilidades generales: selectores del DOM, escape de HTML, normalización de texto y relleno con ceros. */
(function (Raiz) {
  "use strict";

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

  // Sin tildes y sin mayúsculas
  function normalizar(texto) {
    return String(texto ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  }

  const dosDigitos = (n) => String(n).padStart(2, "0");

  Raiz.utilidades = { $, $$, escaparHtml, normalizar, dosDigitos };
})(window.Raiz = window.Raiz || {});

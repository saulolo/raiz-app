/* js/componentes/zona-foto.js
   Zona de foto del formulario: arrastrar, elegir o tomar, reducir a 1280 px (JPEG 0,8) y quitar. */
(function (Raiz) {
  "use strict";
  const { $ } = Raiz.utilidades;
  const { icono } = Raiz.iconos;
  const { htmlFoto } = Raiz.componentes;

  const FOTO_LADO_MAXIMO = 1280;
  const FOTO_CALIDAD = 0.8;

  // opciones: texto alternativo de la foto e ícono cuando no hay. Las mismas van a montarZonaFoto
  const OPCIONES = { alt: "Foto del insumo", iconoVacia: "frasco" };

  function htmlZonaFoto(urlFoto, { alt, iconoVacia } = OPCIONES) {
    return `
      <div class="zona-foto campo-ancho" id="zona-foto">
        <div class="zona-foto-vista" id="vista-foto">${htmlFoto(urlFoto, "foto-formulario", alt, iconoVacia)}</div>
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
      </div>`;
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

  // Conecta los eventos. Devuelve { cambio(), lista() }.
  // cambio() → null (sin cambios) | { blob } (foto nueva) | { quitar: true }. lista() → promesa: la foto elegida ya se procesó
  function montarZonaFoto(contenedor, { alt, iconoVacia } = OPCIONES) {
    const zona = $("#zona-foto", contenedor);
    const vista = $("#vista-foto", contenedor);
    const entrada = $("#archivo-foto", contenedor);
    const quitar = $("#quitar-foto", contenedor);
    const estado = $("#estado-foto", contenedor);
    let cambio = null;
    let pendiente = Promise.resolve();
    let urlVista = null;

    const mostrar = (url) => {
      if (urlVista) URL.revokeObjectURL(urlVista);
      urlVista = url && url.startsWith("blob:") ? url : null;
      vista.innerHTML = htmlFoto(url, "foto-formulario", alt, iconoVacia);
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
      pendiente = cargar(entrada.files[0]);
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
      pendiente = cargar(e.dataTransfer.files[0]);
    });

    return { cambio: () => cambio, lista: () => pendiente };
  }

  // Soltar una imagen fuera de la zona no debe abrirla en la pestaña (se perdería lo escrito)
  ["dragover", "drop"].forEach((tipo) => window.addEventListener(tipo, (e) => {
    if (!e.target.closest || !e.target.closest("#zona-foto")) e.preventDefault();
  }));

  Raiz.componentes = Raiz.componentes || {};
  Object.assign(Raiz.componentes, { htmlZonaFoto, montarZonaFoto, reducirFoto });
})(window.Raiz = window.Raiz || {});

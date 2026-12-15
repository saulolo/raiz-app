/* js/ui/descargas.js
   Descargar un blob como archivo y convertir blobs a base64 y de vuelta (fotos del respaldo). */
(function (Raiz) {
  "use strict";

  function descargar(blob, nombreArchivo) {
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = nombreArchivo;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function blobABase64(blob) {
    return new Promise((resolver, rechazar) => {
      const lector = new FileReader();
      lector.onload = () => resolver(String(lector.result).split(",")[1] || "");
      lector.onerror = () => rechazar(lector.error);
      lector.readAsDataURL(blob);
    });
  }

  function base64ABlob(base64, tipo) {
    const binario = atob(base64);
    const bytes = new Uint8Array(binario.length);
    for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
    return new Blob([bytes], { type: tipo || "image/jpeg" });
  }

  Raiz.ui = Raiz.ui || {};
  Object.assign(Raiz.ui, { descargar, blobABase64, base64ABlob });
})(window.Raiz = window.Raiz || {});

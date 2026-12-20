# Spec: Guía del huerto elevado dentro de Raíz

Raíz · 20 de diciembre de 2026 · Para guardar en `specs/spec-huerta-guia.md`

## Objetivo

Llenar la pestaña **Guía** de la página **Huerto elevado (HOR-ELE)**, que ya existe vacía desde `spec-huerta-estructura.md`, con el manual del huerto elevado. Debe verse y leerse **igual que el PDF** `manual-huerto-elevado.pdf`, pero como pantalla de la app (con scroll, no como páginas), y con los colores y tipografías de Raíz.

## Qué trae este paquete

| Archivo | Para qué |
| --- | --- |
| `manual-huerto-elevado.pdf` | Cómo debe verse. Es la referencia visual |
| `manual-referencia.html` | Todo el texto, tablas, pasos, recuadros y etiquetas del manual. **Es la fuente del contenido**: no resumir ni cambiar el texto |
| `imagenes/*.jpg` | Ilustraciones 3D con fondo crema (como en el PDF) |
| `imagenes/*-transparente.png` | Las mismas ilustraciones con fondo transparente, para fondos de otro color |
| `etiquetas/*.json` | Para cada imagen, la posición de cada punto etiquetado, en fracción del ancho y alto (0 a 1). Sirve para poner las etiquetas encima de la imagen |
| `fuentes-tipograficas/` | Fraunces y Nunito, usadas en el PDF. Úsalas solo si Raíz no tiene ya sus fuentes |

## Dónde va en la app

- Copiar `imagenes/` a `fotos/huerta/guia/huerto-elevado/`.
- Copiar `etiquetas/` a `datos/guias/huerto-elevado/etiquetas/`.
- Convertir el contenido de `manual-referencia.html` a `datos/guias/huerto-elevado.json` (secciones → bloques: párrafo, tabla, lista, paso, recomendación, advertencia, figura con etiquetas, rotación, lista de chequeo, fuentes). La pestaña Guía se dibuja desde ese JSON, para que después otros tipos de huerto usen el mismo formato.

## Cómo se ve

- Portada de la guía: banda verde con el título "Huerto elevado", subtítulo y la imagen `portada-transparente.png` encima.
- Índice lateral fijo (en celular, un menú desplegable arriba) con las 12 secciones + Fuentes. Al tocar, baja a la sección.
- Cada sección con su círculo numerado y título, como en el PDF.
- **Figuras**: la imagen con sus etiquetas encima (recuadro blanco con punto naranja y línea al punto), usando `etiquetas/*.json`. En las figuras de capas y corte, las etiquetas van en columna a un lado. Las etiquetas deben ser HTML/SVG, no parte de la imagen, para que se lean bien en celular.
- **Pasos**: tarjetas blancas con número naranja, título en negrilla y texto. Cada paso de construcción con una casilla "Hecho".
- **Recuadros**: verde para "Recomendación para la finca", naranja para advertencias.
- **Citas** `F1`…`F12`: etiquetas pequeñas; al tocarlas muestran la fuente.
- Tablas legibles en celular (desplazables de lado si no caben).
- La lista de chequeo de la sección 12 debe ser interactiva y guardar lo marcado (con el patrón de guardado que ya usa la app).
- Botón "Descargar PDF" que abre `manual-huerto-elevado.pdf` (copiarlo a `docs/guias/`).

## Reglas

- HTML, CSS y JS puro, mismo estilo y patrones de Raíz. Respaldo antes de empezar.
- No cambiar el texto del manual. Si algo no cabe, se ajusta el diseño, no el contenido.
- No tocar los demás módulos ni las pestañas Calculadora y Mis bancales (siguen "En construcción").

## Criterios de aceptación

- Huerta → Horizontales → Huerto elevado → Guía muestra las 12 secciones y Fuentes, con las 12 ilustraciones y sus etiquetas en el sitio correcto.
- Comparada lado a lado con el PDF, tiene el mismo contenido y el mismo orden.
- Se ve bien en computador y en celular.
- Las casillas de los pasos y de la lista de chequeo quedan guardadas al recargar.

# SPEC 10 — Guía de la mesa de cultivo

> **Estado:** Implementado (Parte 1: guía de la mesa de cultivo · Parte 2: asociaciones de cultivos)
> **Depende de:** SPEC 02, SPEC 07 y SPEC 09 (implementadas)
> **Fecha:** 2026-12-20
> **Objetivo:** Abrir la mesa de cultivo en el catálogo de Huerta y llenar su pestaña Guía con el manual del huerto elevado sobre patas, con su texto exacto, sus figuras etiquetadas y un índice por secciones.

## Antes de empezar

SPEC 09 ya está fusionada en `main` (PR #9). La rama `spec-10-guia-mesa-cultivo` sale de `main`.

## Lo que encontré al leer el proyecto

- **El manual que se usa es la versión 2**, de `references/guia-huerto-elevado-patas/`. Es un cajón sobre patas, que en el catálogo es el subtipo `mesa-cultivo`. La versión 1 (`references/guia-huerto-elevado/`, bancal a ras de piso) no se usa.
- **El texto del PDF y el del HTML es el mismo**, palabra por palabra, salvo los números de página. Hay una excepción: el PDF corta "tierra + compost + cascarilla · 16 cm" en la figura de capas, que se sale de la página. Manda el HTML.
- **El manual tiene** portada, contenido, 12 secciones y Fuentes. Son 11 figuras más la imagen de la portada, hechas con 11 archivos (`corte.jpg` sale dos veces), 4 tablas, 15 pasos, 7 recomendaciones, 3 advertencias, 1 nota neutra, 81 citas dentro del texto y 46 etiquetas.
- **F12 está en Fuentes, pero ningún texto la cita.** Se copia igual: Fuentes lleva las 12.
- **Los `.json` de etiquetas solo traen puntos, no textos.** Los textos y la posición de los recuadros están en los SVG de `manual-referencia.html`.
- **Hay 12 puntos que el manual no usa:** `centro` en `bases`; `ancho_a`, `ancho_b`, `cintura` y `pata` en `medidas`; `listones` en `armado`; `luz` en `fondo`; `patas` en `capas`; `norte` en `siembra`; y `restos`, `lombrices` y `fondo` en `torre`. No tienen texto y no se copian. El LEEME del paquete no cuenta `listones` de `armado` ni `patas` de `capas`.
- **La página de un subtipo de SPEC 09 sirve sin cambios.** Ya existe la ilustración de `mesa-cultivo`, y sus pestañas son las mismas del bancal.
- **Las pruebas de SPEC 09 suponen que solo `bancal-madera` está disponible.** Hay que ajustarlas.
- **A 390 px, las etiquetas del PDF quedarían con letra de unos 8 px.** Hay que mostrarlas de otra forma.
- **El blanco sobre `--ambar` no se lee bien** (contraste 2,4). El texto oscuro sí (5,8).

## Alcance

**Entra:**

- `mesa-cultivo` disponible en el catálogo, con las mismas pestañas del bancal: Guía, Calculadora y Mis bancales.
- El contenido completo del manual en la pestaña Guía de la mesa, en el mismo orden.
- La guía como dato: `datos/guias/mesa-cultivo.json` y su copia `.js`.
- Las 11 imágenes `.jpg` en una carpeta versionada.
- Etiquetas en HTML y SVG sobre las figuras, adaptadas al celular.
- Figuras ampliables a pantalla completa.
- Fuentes `F1` a `F12` solo al final, en su sección. El texto no lleva códigos de fuente.
- Índice de secciones, con una ruta por sección.
- Pruebas de las funciones puras y documentos al día.

**Fuera de alcance (specs futuras):**

- Una guía para `bancal-madera`. Su pestaña Guía sigue "En construcción".
- Casillas "Hecho" en los pasos, y marcar la lista de compras o la de chequeo. Llegan con Mis bancales, por bancal.
- Calculadora y Mis bancales, que siguen "En construcción" en los dos subtipos.
- Guías de otros subtipos. El formato queda listo para ellas.
- Buscar dentro de la guía, imprimirla o editarla desde la app.
- Ver las etiquetas con la figura ampliada.
- El PDF del manual. No va en el proyecto ni se enlaza: la guía ya trae todo su contenido.

## Excepción al texto exacto

Solo estas. Todo lo demás se copia sin resumir ni reescribir.

| Dónde | El manual dice | La app muestra |
| --- | --- | --- |
| Portada | "Módulo Huerta · Horizontales" | "Módulo Huerta · " y el nombre del tipo en `TIPOS_HUERTO` ("Huerto elevado") |
| Pie de la portada | "Finca El Filo · Vereda Zarcitos, Montebello, Antioquia" y "Clima frío · Versión 2 · diciembre de 2026" | Nada |
| Todo el texto | Códigos de fuente (`F3`) después de cada dato | Sin códigos. Las fuentes solo van en Fuentes |
| "Cómo leer este manual" | Una línea que explica los códigos de fuente | Nada |
| Sección 2, junto a "Dónde ubicarlo" | Recomendación "Para otra estatura" | Nada. "Dónde ubicarlo" ocupa todo el ancho |
| Sección 3, "Madera: elige una" | Tabla de 3 maderas | Tabla de 6 maderas de la zona (pátula, ciprés, eucalipto, guadua, maderas finas y pino sin tratar), con la recomendación "Ciprés o pátula inmunizado para el cajón, y eucalipto inmunizado para las patas." debajo |
| Orden de las secciones | 5 Relleno por capas, 6 Torre de lombrices | 5 Torre de lombrices, 6 Relleno por capas. Las referencias "(sección 6)" pasan a "(sección 5)" |
| Sección 4, paso 3 | "con la lista de la página anterior" | "con la lista de la sección 3" |
| Sección 6, lista de indicaciones | Empieza en "Moja cada capa" | Antes, "Con la torre ya fijada en el centro, rellena las capas alrededor, sin tapar su boca." |
| Sección 10, entre la rutina y las babosas y la rotación | Nada | Subtítulo "Cuidado de la madera": párrafo (barniz y sol), pasos "Acabado inicial (color nogal)" (prepara, tiñe con nogalina, protege con lasur), lista "Mantenimiento" (cada 2 a 3 años, cada año, al cambiar de ciclo), nota "Alternativa" (linaza cocida) y la advertencia "Por dentro, donde toca la tierra, no uses barniz, lasur, pintura con plomo, ACPM ni aceite quemado. Ahí va el forro." |
| Sección 10, debajo de los 4 grupos de rotación | Nada | Párrafo "Rota en cada ciclo de cultivo…": cuándo rotar, la vuelta completa en cerca de un año y cómo hacerlo con un solo bancal |
| Sección 3, debajo de esa recomendación | Nada | Recuadro "Cómo inmunizar la madera": lo mejor, 7 pasos para hacerlo uno mismo y una advertencia (ACPM, aceite quemado y creosota) |

No se copian los encabezados repetidos de cada página, los números de página ni la columna de páginas del contenido. En una pantalla con scroll no significan nada.

## Modelo de datos

No hay almacenes nuevos. `BASE_VERSION` sigue en 4 y `RESPALDO_VERSION` en 5. La guía no va en el respaldo.

### Catálogo

En `datos/tipos-huerto.json` y su `.js`, un solo cambio: `mesa-cultivo` pasa a `"disponible": true`. Su nombre y su descripción no cambian.

### Guía

```js
// datos/guias/mesa-cultivo.js: mismo contenido que datos/guias/mesa-cultivo.json
const GUIA_MESA_CULTIVO = {
  subtipo: "mesa-cultivo",                      // clave en TIPOS_HUERTO
  carpetaImagenes: "imagenes/guias/mesa-cultivo/",
  portada: {
    titulo: "Huerto elevado",
    subtitulo: "Sobre patas, a la altura de la cintura · Manual paso a paso",
    imagen: { /* … */ }                         // sin pie
  },
  introduccion: [ /* bloques: "Cómo leer este manual" y "El bancal de referencia" */ ],
  secciones: [
    {
      clave: "cubierta",                        // única; va en la ruta
      numero: 8,                                // null en Fuentes
      titulo: "Cubierta con arcos",
      tituloIndice: "Cubierta con arcos (mini invernadero)", // solo si cambia; si no, null
      bloques: [ /* … */ ]
    }
  ],
  fuentes: [{ codigo: "F3", texto: "Bomba de Agua, \"Huerto elevado: guía paso a paso\". bombadeagua.es" }]
};
```

**Claves de las secciones, en orden:** `que-es`, `medidas`, `materiales`, `construccion`, `lombrices`, `relleno`, `riego`, `cubierta`, `siembra`, `mantenimiento`, `peso`, `chequeo`, `referencias` y `fuentes`.

### Bloques

| `tipo` | Campos | Uso |
| --- | --- | --- |
| `parrafo` | `texto`, `estilo`: `normal`, `principal` o `pequeno` | Texto |
| `subtitulo` | `texto` | "Ventajas", "Rutina"… |
| `tabla` | `columnas`, `filas` | Las 4 tablas |
| `lista` | `estilo`: `puntos`, `compras` o `numerada`; `items`; `titulo` opcional | Listas, compras, "Evita esto" y "Mantenimiento" |
| `pasos` | `items: [{ numero, titulo, parrafos }]`; `titulo` opcional | Los 19 pasos ("Acabado inicial (color nogal)" lleva título) |
| `recomendacion`, `advertencia`, `nota` | `titulo`, `texto` | Recuadro verde, ámbar y neutro |
| `figura` | Ver abajo | Imagen con etiquetas |
| `fichas` | `estilo`: `herramientas` o `cultivos`; `items` | Herramientas y "Mejor para 30 cm de tierra" |
| `rotacion` | `grupos: [{ titulo, texto }]` | Los 4 grupos |
| `chequeo` | `titulo`, `encabezado`, `items` | Lista de chequeo |
| `referencia` | `titulo`, `datos: [{ valor, nombre }]`, `texto` | "El bancal de referencia" |
| `leyenda` | `items: [{ muestra, texto }]` | "Cómo leer este manual" |
| `fuentes` | Ninguno | Pinta `fuentes` de la guía |
| `enlaces` | Ninguno | Las Referencias que guarda el usuario (ajuste `enlacesGuias`) |
| `grupo` | `bloques`; con `plegable: true`, también `titulo` | Tarjeta con varios bloques: "Babosas". Plegable: desplegable cerrado por defecto, que abre su título ("Cómo inmunizar la madera") |
| `columnas` | `columnas`: dos listas de bloques | Las partes a dos columnas del PDF |

### Texto con marcas

Los textos no llevan HTML. Usan dos marcas: `**negrilla**` y `*cursiva*`. El asterisco no aparece en el manual. El texto se escapa y después se pintan las marcas.

### Figura

```js
{
  tipo: "figura",
  imagen: "armado.jpg", ancho: 1360, alto: 935,
  alt: "Estructura del cajón sobre patas, sin las paredes",
  pie: null,
  estilo: "recuadros",                          // "recuadros" | "columna" | "medidas"
  etiquetas: [
    { titulo: "Pata 9 × 9 cm", detalle: "de 90 cm, sobre el bloque",
      punto: [0.283, 0.4632],                   // exacto, de etiquetas/armado.json
      recuadro: [0.0287, 0.5326] }              // esquina superior izquierda; del SVG del manual
  ]
}
```

- Las posiciones son fracciones del ancho y del alto de la imagen completa, sin recortar.
- **`punto` nunca se cambia.** `recuadro` se puede mover si tapa otra etiqueta o la parte que señala.
- **`columna`** la usan `capas` (a la derecha) y `corte` en la sección 6 (a la izquierda). Lleva `lado` en la figura y no lleva `recuadro`.
- **`medidas`** la usa solo la figura de la sección 2. Tiene 4 cotas y 2 recuadros. Una cota lleva `texto`, `desde` y `hasta`, y se dibuja como línea punteada con la medida en el centro. Un recuadro es igual que en el estilo `recuadros`.

### Figuras del manual

| Sección | Imagen | Estilo | Etiquetas |
| --- | --- | --- | --- |
| Portada | `portada.jpg` | Ninguno | 0 |
| 1 | `corte.jpg` | Ninguno | 0 |
| 2 | `medidas.jpg` | `medidas` | Cotas "1,70 m", "95 cm", "2,4 m" y "30 cm"; recuadros "Codo ~1,07 m" y "Repisa" |
| 4 | `bases.jpg` | `recuadros` | 3 |
| 4 | `armado.jpg` | `recuadros` | 5 |
| 4 | `fondo.jpg` | `recuadros` | 3 |
| 5 | `torre.jpg` | `recuadros` | 4 |
| 6 | `capas.jpg` | `columna`, derecha | 7 |
| 6 | `corte.jpg` | `columna`, izquierda | 7 |
| 7 | `riego.jpg` | `recuadros` | 3 |
| 8 | `arcos.jpg` | `recuadros` | 3 |
| 9 | `siembra.jpg` | `recuadros` | 5 |

En total son 51 etiquetas, contando las 4 cotas (5 de ellas en `drenaje.jpg`, desde la versión 2.1). Las cotas toman sus dos puntos de `etiquetas/medidas.json`: `pers`, `borde`, `largo` y `prof`, cada uno con su `_a` y su `_b`.

## Pantalla

### Rutas

| Ruta | Pantalla |
| --- | --- |
| `#/huerta/tipos/elevado/mesa-cultivo` y `…/guia` | La guía, desde arriba |
| `…/mesa-cultivo/guia/riego` | La guía, en esa sección |
| `…/mesa-cultivo/calculadora`, `…/mesa-cultivo/bancales` | "En construcción", como en el bancal |
| `#/huerta/tipos/elevado/bancal-madera/guia` | "En construcción", sin cambios |

- Una sección que no existe vuelve a `#/huerta/tipos`, como las demás rutas de SPEC 09. También una sección en las otras pestañas, o en un subtipo sin guía.
- Pasar de una sección a otra **no vuelve a pintar** la guía: solo baja y lleva el foco al título.
- Atrás vuelve a la sección anterior del índice.
- Bajar con el scroll marca la sección actual en el índice, pero no cambia la ruta.
- Tocar de nuevo la sección de la ruta actual vuelve a llevar a ella.

### Catálogo

- En `#/huerta/tipos/elevado`, la tarjeta "Mesa de cultivo" es un enlace, sin "Próximamente".
- "Bancal de piedra o bloque" sigue en "Próximamente".

### Orden

1. El camino, el encabezado y las pestañas de SPEC 09, sin cambios.
2. Portada: banda verde con el título y el subtítulo del manual, y `portada.jpg` debajo.
3. Índice.
4. "Cómo leer este manual" y "El bancal de referencia".
5. Las 12 secciones, cada una con su número en un círculo.
6. Fuentes, con las dos notas finales y el cierre "Raíz · Finca El Filo".

### Índice

- **Ventana de 1100 px o más:** columna a la izquierda que se queda fija al bajar, con scroll propio si no cabe.
- **Menos de 1100 px:** desplegable "Contenido", fijo arriba. Cerrado muestra la sección actual. Se cierra al elegir una.
- Trae las 12 secciones y Fuentes. La actual lleva `aria-current="true"`.
- Al bajar a una sección, el título queda visible: ni el índice ni el aviso fijo de la app lo tapan.

### Figuras

Depende del ancho de la figura, no del de la ventana, porque el menú y el índice también ocupan espacio.

| Estilo | Figura de 560 px o más | Figura de menos de 560 px |
| --- | --- | --- |
| `recuadros` | Recuadro sobre la imagen, línea y punto | Puntos numerados sobre la imagen y lista numerada debajo |
| `columna` | Textos en columna a un lado, línea y punto | Igual que arriba |
| `medidas` | Cotas y recuadros como en el PDF | Cotas sobre la imagen con letra de 12 px; los 2 recuadros, como `recuadros` |

- Cada etiqueta está una sola vez en el HTML. Así un lector de pantalla no la repite.
- El espacio de la imagen se reserva con `ancho` y `alto`. Si no, la página saltaría al cargar las imágenes y el índice llevaría al lugar equivocado.
- **Ampliar:** tocar la figura, o una etiqueta, abre la imagen limpia a pantalla completa con el zoom de SPEC 07. `foto-ampliada.js` no cambia. La foto flotante que sale al pasar el mouse no se usa aquí, porque estorba al leer.
- **Imagen que falta:** sale el ícono `brote`, sin etiquetas encima. La lista de etiquetas se sigue leyendo.

### Fuentes

- El texto no lleva códigos de fuente, para no cortar la lectura.
- Las 12 fuentes van solo al final, en la sección Fuentes, con su código y su texto.

### Tablas, listas y recuadros

- **Tablas:** si no caben, se desplazan de lado dentro de su marco. La página no.
- **Fila "Total" de la tabla de peso:** va en negrilla, como en el manual.
- **Compras y chequeo:** viñetas, sin casillas. No parecen botones ni reciben el foco.
- **"Cajón: ____ Fecha: ____"** se muestra como texto, igual que en el manual.

### Colores y tipografía

| Elemento | Variables |
| --- | --- |
| Portada y círculos de sección | `--hoja`, texto blanco |
| Recomendación | `--hoja-claro` con borde `--hoja` e ícono `casa` |
| Advertencia | `--ambar-claro` con borde `--ambar` |
| Número de los pasos, de las etiquetas y las cotas | `--ambar` con `--texto` |
| Encabezado de las tablas y códigos de Fuentes | `--tierra`, texto blanco |
| Los 4 grupos de rotación | Tarjeta clara con franja `--terracota`, `--ambar`, `--hoja` y `--tierra`, en ese orden |

- La letra es la de la app. No se usan fuentes web.
- No se agregan colores a `:root`. Los íconos salen del sprite que ya existe.
- El manual dice "Los recuadros naranja son advertencias". El texto se deja igual, aunque el recuadro sea ámbar.
- Bajar a una sección no se anima con `prefers-reduced-motion`.

## Archivos

**Nuevos:**

| Archivo | Contenido |
| --- | --- |
| `datos/guias/mesa-cultivo.json` | Referencia. La app no la lee |
| `datos/guias/mesa-cultivo.js` | Copia como `const GUIA_MESA_CULTIVO = {...}` |
| `imagenes/guias/mesa-cultivo/*.jpg` | Las 11 imágenes (1,8 MB) |
| `js/modulos/huerta/guia-modelo.js` | PURO: `partirTexto`, `clavesSecciones` y `textoPlano` |
| `js/modulos/huerta/guia-figura.js` | HTML de una figura con sus etiquetas |
| `js/modulos/huerta/guia-bloques.js` | HTML de cada tipo de bloque |
| `js/modulos/huerta/guia-vista.js` | Portada, índice, secciones, scroll y sección actual |
| `css/modulos/guia-huerto.css` | Estilos de la guía |
| `pruebas/guia-huerto.prueba.js` | Pruebas |

**Cambian:**

| Archivo | Cambio |
| --- | --- |
| `datos/tipos-huerto.json`, `datos/tipos-huerto.js` | `mesa-cultivo` disponible |
| `js/modulos/huerta/tipos-modelo.js` | `leerRutaTipos` acepta una sección después de `guia`. Las secciones llegan por parámetro |
| `js/modulos/huerta/tipos-vistas.js` | En la pestaña Guía, si el subtipo tiene guía, la pinta |
| `pruebas/tipos-huerto.prueba.js` | Dos subtipos disponibles, `bancal-piedra` como ejemplo sin página, y casos de la ruta con sección |
| `index.html` | El dato, el CSS y los cuatro `.js`, antes de `tipos-vistas.js` |
| `pruebas/index.html` | El dato, el modelo y la prueba |
| `CLAUDE.md`, `README.md` | Archivos, rutas, tabla de specs y uso. El README ya no dice que solo se abre el bancal |

Los demás archivos de Huerta y los demás módulos no cambian.

## Plan de implementación

Cada paso deja la app funcionando.

1. **Catálogo.** `mesa-cultivo` disponible y pruebas de SPEC 09 ajustadas. Su Guía dice "En construcción", como el bancal.
2. **Contenido y modelo.** Los dos archivos de la guía, `guia-modelo.js` y sus pruebas. Comparar el texto con `manual-referencia.html` con un script temporal. La app no cambia.
3. **Guía de solo texto.** `guia-bloques.js`, `guia-vista.js` y estilos: portada, secciones, tablas, listas, pasos y recuadros. Las figuras salen sin etiquetas. Incluye copiar las imágenes.
4. **Etiquetas de las figuras.** `guia-figura.js` con los tres estilos y sus dos tamaños, y ampliar. Comparar cada figura con el PDF.
5. **Índice y rutas.** `leerRutaTipos` con sección, índice lateral y desplegable, sección actual y foco.
6. **Fuentes.** Quitar los códigos del texto; las fuentes quedan solo al final.
7. **Documentación y revisión final.** Pasa al final, como paso 13, para cubrir también la Parte 2 (ver [Parte 2](#parte-2--asociaciones-de-cultivos)).

## Criterios de aceptación

**Catálogo**

- [x] `bancal-madera` y `mesa-cultivo` son los únicos subtipos disponibles, en el `.json` y en el `.js`.
- [x] En `#/huerta/tipos/elevado`, Mesa de cultivo se abre, y Bancal de piedra o bloque dice "Próximamente".
- [x] La Guía del bancal de madera sigue "En construcción", con su frase.
- [x] `#/huerta/tipos/elevado/bancal-piedra` vuelve a `#/huerta/tipos`.

**Contenido**

- [x] `mesa-cultivo.json` y `mesa-cultivo.js` tienen el mismo contenido.
- [x] Comparado con `manual-referencia.html`, el texto de la guía solo difiere en las excepciones de la tabla [Excepción al texto exacto](#excepción-al-texto-exacto) y en los encabezados, números y columna de páginas.
- [x] Salen la portada, la introducción, las 12 secciones y Fuentes, en el orden del PDF.
- [x] Hay 12 figuras más la imagen de la portada, 4 tablas, 19 pasos, 8 recomendaciones, 6 advertencias, 2 notas, 21 renglones de compras, 18 de chequeo, 9 errores y 12 fuentes.
- [x] Ningún texto lleva códigos de fuente, y Fuentes trae las 12.
- [x] La portada dice "Módulo Huerta · Huerto elevado", sin pie y sin botón del PDF.
- [x] El proyecto no tiene el PDF del manual (`docs/guias/` ni `references/`).
- [x] La capa de cultivo de la figura de capas dice "tierra + compost + cascarilla · 16 cm".

**Figuras**

- [x] Hay 51 etiquetas, contando las 4 cotas. Cada `punto`, `desde` y `hasta` es igual al de `etiquetas/*.json`, y cada etiqueta señala lo mismo que en el PDF.
- [x] En escritorio ningún recuadro tapa a otro ni se sale de la figura.
- [x] A 390 px, las figuras `recuadros` y `columna` y los 2 recuadros de `medidas` muestran puntos numerados y una lista debajo con los mismos números.
- [x] A 390 px, las 4 cotas siguen sobre la imagen, y ningún texto de etiqueta mide menos de 12 px.
- [x] Cada etiqueta aparece una sola vez en el HTML.
- [x] Tocar una figura la abre a pantalla completa con zoom, y Atrás la cierra sin cambiar de sección.
- [x] Pasar el mouse por una figura no abre la foto flotante.
- [x] Con una imagen borrada sale el ícono, sin errores en la consola distintos al del archivo que falta.

**Índice y rutas**

- [x] A 1280 px el índice queda fijo a la izquierda. A 390 px es un desplegable fijo arriba, que se cierra al elegir.
- [x] Cada una de las 13 entradas lleva a su sección, con el título visible.
- [x] Abrir o recargar `…/mesa-cultivo/guia/peso` muestra Peso y seguridad, también con la caché vacía (revisado con un perfil nuevo de Chrome en `file://`).
- [x] Atrás vuelve a la sección anterior, sin pintar de nuevo la guía.
- [x] Bajar con el scroll marca la sección actual.
- [x] `…/mesa-cultivo/guia/nada`, `…/mesa-cultivo/calculadora/riego` y `…/bancal-madera/guia/riego` vuelven a `#/huerta/tipos`.

**Fuentes**

- [x] La guía no muestra códigos `F1`…`F12` en el texto. La sección Fuentes los trae todos, con su texto.
- [x] "Cómo leer este manual" ya no habla de los códigos de fuente.

**Sin regresiones**

- [x] Calculadora y Mis bancales siguen "En construcción" en los dos subtipos, con sus frases.
- [x] Las pantallas de tipos y subtipos funcionan igual, salvo la tarjeta de la mesa.
- [x] `git diff` no muestra cambios en otros módulos, en `js/componentes/`, en `js/datos/` ni en `js/ui/`.
- [x] La guía no escribe en IndexedDB.
- [x] Todas las pruebas de `pruebas/index.html` pasan.

**General**

- [x] La app abre con doble clic, sin internet y sin errores en la consola.
- [x] A 390 px no hay desplazamiento horizontal de la página. Las tablas anchas se desplazan dentro de su marco.
- [x] La app no carga nada de `references/`.
- [x] Todo texto de la guía pasa por `escaparHtml()`.
- [x] El CSS de la guía solo usa colores de `:root`, blanco y transparencias, y el texto tiene contraste de 4,5 o más.
- [x] Ningún archivo de `js/` pasa de ~300 líneas.

## Decisiones

**Del usuario (2026-12-20):**

- **Sí:** el manual v2, del cajón sobre patas. **No:** el v1, del bancal a ras de piso.
- **Sí:** la guía va en `mesa-cultivo`, que pasa a disponible con las mismas pestañas. **No:** ponerla en `bancal-madera`, que es otra forma de construir. El bancal queda con su Guía "En construcción".
- **Sí:** fusionar SPEC 09 antes. **No:** partir de su rama, que mezclaría los dos PR.
- **Sí:** texto exacto y mismo orden del manual.
- **Sí:** el tipo real en la portada. **No:** "Horizontales", que no existe en la app.
- **Sí:** puntos numerados y lista en celular. **No:** recuadros que tapan el dibujo, ni figuras con scroll lateral.
- **Sí:** viñetas. **No:** casillas que no se pueden marcar o que olvidan lo marcado.
- **Sí:** una ruta por sección.
- **Sí:** ampliar las figuras, sin etiquetas.
- **Sí:** solo `.jpg`, y la letra y los colores de Raíz.
- **Sí:** las cotas de la sección 2 con el estilo `medidas`, y sus dos recuadros como los demás.

**Del usuario (2026-12-20, después del paso 6):**

- **Sí:** quitar el PDF del proyecto y el botón **Abrir PDF**: la guía ya trae todo el contenido. Se borran `docs/guias/mesa-cultivo.pdf` y `references/guia-huerto-elevado-patas/manual-huerto-elevado-patas.pdf`.
- **Sí:** quitar el pie de la portada (finca, vereda, clima, versión y fecha).
- **Sí:** las fuentes solo al final, en su sección. **No:** códigos `F1`…`F12` dentro del texto, que cortan la lectura. Se quitan las 81 citas, su botón, su globo (`guia-citas.js`) y la línea de la leyenda que los explicaba.
- **Sí:** quitar la recomendación "Para otra estatura" de la sección 2. Quedan 6 recomendaciones.
- **Sí:** reemplazar la tabla "Madera: elige una" por la de 6 maderas de la zona, con el texto exacto que dio el usuario, y su recomendación debajo. Vuelven a ser 7 recomendaciones.
- **Sí:** agregar debajo el recuadro "Cómo inmunizar la madera", con el texto exacto que dio el usuario. Es un `grupo` plegable, cerrado por defecto, con el título "Cómo inmunizar la madera": dos párrafos, lista numerada de 7 pasos y una advertencia. Quedan 4 advertencias.
- **Sí:** la torre de lombrices pasa a ser la sección 5 y el relleno la 6, porque la torre se ubica antes de rellenar. Se ajustan los números, el índice y las referencias cruzadas, y el relleno empieza por la torre. Las claves de las rutas no cambian.
- **Sí:** debajo de los 4 grupos de rotación, el párrafo de cuándo rotar, con el texto exacto que dio el usuario.
- **Sí:** en Mantenimiento y rotación, el subtítulo "Cuidado de la madera" con su lista de 3 puntos y una advertencia, con el texto exacto que dio el usuario. Va después de la rutina y las babosas, antes de la rotación. Quedan 5 advertencias.
- **Sí:** el punto de la rutina "Cada 6 meses: aprieta pernos y tornillos, revisa que las patas no estén blandas en la base y que no se haya ladeado." pasa, tal cual, a ser el cuarto punto de "Cuidado de la madera", porque se cruzaba con él. La rutina queda con 5 puntos.

**Del usuario (2026-12-20, cuidado de la madera):**

- **Sí:** reemplazar todo "Cuidado de la madera" por el texto exacto que dio el usuario: un párrafo, los pasos "Acabado inicial (color nogal)" (3), la lista "Mantenimiento" (3 puntos), una nota y la advertencia. Quedan 18 pasos, 5 advertencias y 2 notas. Reemplaza las dos decisiones anteriores.
- **Sí:** el punto "Cada 6 meses: aprieta pernos y tornillos, revisa que las patas no estén blandas en la base y que no se haya ladeado." vuelve, tal cual, al final de la rutina, para no perderlo. La rutina queda con 6 puntos.
- **Sí:** en Materiales, la línea de las tablas de las paredes pasa a "4 tablas de 15 cm × 4 cm × 2,4 m y 4 de 15 cm × 4 cm × 0,96 m (paredes, 2 hileras). Mínimo 2,5 cm de grueso; 4 cm no se pandea con la tierra mojada.", con los números en negrilla como el resto de la lista. El paso 6, "Fondo y paredes", dice "tablas de 15 cm × 4 cm de grueso".
- **Sí:** `lista` y `pasos` aceptan un `titulo` opcional, pintado como `<h4 class="guia-bloque-titulo">` antes del bloque.
- **Definido al cargarlo:** en los pasos, lo que iba en negrilla ("Prepara", "Tiñe con nogalina", "Protege con lasur") es el título del paso, sin los dos puntos, y el texto que sigue empieza con mayúscula. La nota lleva el título "Alternativa" y su texto empieza en "Linaza cocida…"; la advertencia, el título "Advertencia", como las demás.

**Ajuste del 21 dic (versión 2.1 del manual, `references/guia-huerto-elevado-patas-v2-1/CAMBIOS.md`):**

- **Sí:** solo se reemplazan imágenes y se agrega lo que dice `CAMBIOS.md`. Lo que ya estaba (orden de las secciones, inmunizar la madera, nogalina, lasur, tablas de 4 cm y asociaciones) no se toca, ni se duplica lo que ya existía.
- **Imágenes:** cambian `portada`, `medidas`, `fondo`, `capas`, `corte`, `riego`, `arcos` y `siembra`, y se agrega `drenaje.jpg`. La portada pasa a 1360 × 935. Los puntos de las etiquetas no se movieron; las cotas de `medidas` sí (`largo`, `borde` y `prof`), y se tomaron de las etiquetas nuevas. Los recuadros siguen igual.
- **Construcción:** después del paso 8, la figura `drenaje.jpg` (5 etiquetas, con los textos y recuadros del SVG; el punto `gotas` del paquete no se usa), el paso 9 "Instala la bandeja de drenaje" y, a dos columnas, la advertencia "La repisa se moja sin bandeja" y la recomendación "Aprovecha el lixiviado".
- **Textos:** en Qué es, la repisa de Ventajas y el punto "El agua que sobra cae por debajo"; en Materiales, el renglón del drenaje, al final de la lista de estructura; en Riego, la viñeta "Riega hasta humedecer…", después de "Con 30 cm…", y la recomendación nueva; en Peso, 740 kg, la fila de madera y bandeja y el total; en Chequeo, "Bandeja de drenaje y balde", después de "Prueba de carga".
- **No:** el PDF del paquete. Se borra `manual-huerto-elevado-patas.pdf` del paquete, como los de la versión 2: la guía ya trae todo el contenido.
- Quedan 12 figuras, 19 pasos, 8 recomendaciones, 6 advertencias, 21 renglones de compras, 18 de chequeo y 51 etiquetas.

**Del usuario (2026-12-20, Referencias):**

- **Sí:** una sección **Referencias** antes de Fuentes, que sigue siendo la última, sin número y en el índice (`…/guia/referencias`). Es lo único editable de la guía: el usuario guarda videos y páginas con nombre y enlace, y los puede editar y eliminar. **No:** mezclarlos con Fuentes, que son las del manual.
- **Datos:** el ajuste `enlacesGuias` = `{ subtipo: [{ id, titulo, url, creado }] }`. **No:** un almacén nuevo, que obligaría a subir la versión de la base y del respaldo. Como ajuste ya va en el respaldo JSON, y un respaldo viejo lo reemplaza como a los demás ajustes.
- **Reglas** (`guia-modelo.js`, puras): el nombre es obligatorio, de hasta 120 caracteres; sin `http(s)://` se le pone `https://`; solo se aceptan `http` y `https` con dominio (nada de `javascript:` ni `file:`); no se repite un enlace en la misma guía; el `id` es el mayor más uno. Un enlace dañado que llegue de un respaldo se muestra como texto, sin enlace.
- **Vista** (`guia-enlaces.js`): bloque `enlaces` en los datos; cada enlace abre en otra pestaña (`noopener`), con ícono de video para YouTube y Vimeo y su dominio debajo. Agregar y editar en un modal con campos (`confirmar` con `alAceptar`); eliminar pide confirmación. Guardar vuelve a leer el ajuste, para no pisar lo de otra pestaña.

**Técnicas:**

- **Sí:** marcas cortas en el texto. **No:** HTML dentro de los datos, que no se podría escapar.
- **Sí:** etiquetas según el ancho de la figura, con `@container`. **No:** según la ventana: en una de 800 px la figura mide la mitad.
- **Sí:** las etiquetas en el mismo dato que la figura. **No:** un archivo aparte por imagen, como en el paquete.
- **Sí:** imágenes completas. **No:** los recortes del PDF, que obligarían a recalcular cada punto.
- **Sí:** el texto del HTML donde el PDF lo corta.

**Definido al escribir la spec, sin preguntarlo:**

- `imagenes/guias/mesa-cultivo/` como carpeta de las imágenes, y los nombres de las claves.
- El bloque de "El bancal de referencia" se llama `referencia`, para no confundirlo con el estilo `medidas` de las figuras.
- El índice pasa a desplegable por debajo de 1100 px, no de 768: con el menú lateral, el texto quedaría muy angosto.
- `portada.jpg` va debajo de la banda verde, no encima: su fondo crema se vería como un recuadro.
- Las cotas de la sección 2 se quedan sobre la imagen también en celular, porque son muy cortas.
- Los textos `alt` son nuevos. No se ven en pantalla y el manual no los trae.
- "Goteo bajo la paja" es una nota neutra, como en el PDF.
- En las pruebas, `bancal-piedra` reemplaza a `mesa-cultivo` como ejemplo de subtipo sin página.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Un error al pasar el texto a datos cambia una medida o un peso | Comparación automática con el HTML en el paso 2, y conteos en las pruebas |
| El `.json` y el `.js` quedan distintos | La app lee solo el `.js`. Se comparan en los criterios y `CLAUDE.md` pide regenerarlo |
| Los recuadros no caben en anchos intermedios | El cambio a lista depende del ancho de la figura. Se revisa a 390, 768, 1024 y 1280 px |
| "Mis bancales" de la mesa y del bancal pueden terminar registrando lo mismo | Aquí las dos pestañas están vacías. La spec del registro decide si son uno solo |
| El repositorio crece unos 1,8 MB | Es una sola vez. Los paquetes de `references/` no se copian enteros |

## Lo que **no** entra en esta spec

- La guía del bancal de madera.
- Casillas "Hecho" ni listas que se puedan marcar.
- La calculadora y el registro de bancales.
- Guías de otros tipos de huerto.
- Cambios en las camas, los cultivos, las tareas o los demás módulos.

Cada uno, si llega, va en su propia spec.

## Preguntas abiertas

Ninguna.

---

# Parte 2 — Asociaciones de cultivos

> **Estado:** Implementado
> **Pedido:** `references/asociaciones-cultivos/PROMPT-spec-asociaciones.md` (2026-12-20). El usuario pidió hacerla dentro de esta spec y esta rama, en vez de una SPEC 11 aparte.
> **Objetivo:** Una guía de consulta en Huerta para planear los bancales con control biológico y manejo orgánico: qué cultivos se ayudan, cuáles evitar, qué plantas protegen, 10 bancales de ejemplo cuadro por cuadro, sucesiones, rotación y qué está probado.

Antes de escribirla se hizo un respaldo del proyecto, fuera del repositorio: `../respaldos/raiz-app-antes-de-asociaciones-2026-12-20-1802.tar.gz`.

## Lo que encontré al leer el proyecto

- **Los datos están limpios.** Revisado con un script:
  - el `.json` trae 60 plantas, 10 bancales, 4 sucesiones, 7 efectos, 10 grupos de rotación, 8 filas de evidencia y 9 fuentes;
  - todas las claves de `vecinos`, `evitar`, `cuadros`, `sucesiones` y `grupoRotacion` existen;
  - no hay claves repetidas, ni un par que sea vecino y "evitar" a la vez;
  - ningún bancal de ejemplo pone juntas, ni en diagonal, dos plantas que se evitan.
- **Las relaciones no son simétricas en el dato.** 92 vecinos están anotados en una sola de las dos plantas, por eso la app debe mirar los dos lados.
- **Los pares de plantas**, con la regla del pedido:
  - 314 se ayudan, 17 se evitan y 38 se evitan solo por tradición; los 1401 restantes no tienen relación conocida;
  - en 6 pares un lado marca "tradición" y el otro no (`papa` con `pimenton`, `aji` y `pepino`). Ahí gana "Evitar".
- **Plantas que ocupan varios cuadros.** El calabacín (`porCuadro: 0.25`) ocupa 2 × 2 cuadros: la esquina de arriba a la izquierda lleva `plantas: 1` y los otros tres, `plantas: 0`. En el bancal 4 hay dos calabacines, en 1A y en 4A.
- **Totales por bancal:** de 89 a 203 plantas.
- **Fuentes:**
  - F1 y F9 no tienen `url`;
  - el "evitar" de `eneldo` con `tomate` es de tradición y no tiene `fuente`;
  - los textos no traen códigos de fuente: la fuente va en un campo aparte (`fuente`).
- **Especies de Huerta.** Las 28 `especieHuerta` existen en `ESPECIES_HUERTA`. Solo `otra` no tiene planta. Esta parte no usa ese cruce: queda para la spec que conecte con los cultivos `CUL-NN`.
- **La cabecera de Huerta** ya tiene el botón "Tipos de huerto" (`huerta/pantalla.js`), y su ruta `tipos` se pinta aparte, a pantalla completa. Asociaciones sigue el mismo camino.

## Alcance

**Entra:**

- El botón **Asociaciones** en la cabecera de Huerta, al lado de "Tipos de huerto".
- La página `#/huerta/asociaciones`, con 7 pestañas: Cultivos, Compatibilidad, Bancales, Protectoras, Sucesiones, Manejo y Qué está probado.
- Los datos como catálogo de solo lectura: `datos/asociaciones-cultivos.json` y su copia `.js`.
- Las reglas en funciones puras, con sus pruebas.

**Fuera de alcance (specs futuras):**

- Un planificador para armar bancales propios.
- Avisar, en la ficha de un cultivo `CUL-NN`, qué tiene al lado.
- Conectar esto con la calculadora y con "Mis bancales" de los tipos de huerto.
- Imprimir los bancales de ejemplo.

## Texto exacto

Los textos del `.json` salen tal cual: sin resumir, sin inventar cultivos, vecinos ni textos. La app solo agrega rótulos de interfaz ("Buenos vecinos", "Evitar", "Tradición", "Cuadros"…) y nombres de valores tomados del mismo dato (`valoresPlastico`, `nivelesEvidencia`, `gruposRotacion`).

**Sobre los códigos de fuente**, siguiendo la decisión de la Parte 1 de no cortar la lectura:

- Los textos corridos no muestran códigos de fuente.
- La pestaña **Qué está probado** trae la tabla de evidencia con su columna "Fuente", y al final la lista F1–F9 con sus enlaces.

## Modelo de datos

No hay almacenes nuevos: `BASE_VERSION` sigue en 4 y `RESPALDO_VERSION` en 5. El catálogo no va en IndexedDB ni en el respaldo.

| Archivo | Qué es |
| --- | --- |
| `datos/asociaciones-cultivos.json` | Copia exacta de `references/asociaciones-cultivos/asociaciones-cultivos.json`. Referencia: la app no la lee |
| `datos/asociaciones-cultivos.js` | `const ASOCIACIONES_CULTIVOS = { … }`, con el mismo contenido. Es lo que lee la app |

**Agregar una planta o un bancal es solo editar el `.json` y su `.js`.** Para eso:

- ningún archivo de código nombra plantas, familias ni bancales;
- los filtros salen de los valores que hay en los datos;
- no hay colores por familia: una familia nueva no necesita CSS;
- las pruebas revisan que lo nuevo sea coherente.

### Reglas (`js/modulos/huerta/asociaciones-modelo.js`, PURO)

| Función | Qué hace |
| --- | --- |
| `relacion(datos, a, b)` | Devuelve `{ tipo, motivos }`. `tipo` es `ayudan`, `evitar`, `evitarTradicion` o `sinRelacion`. Si `a` o `b` tiene al otro en `evitar`, gana evitar: es `evitarTradicion` si todas esas marcas son de tradición, y `evitar` si no. Si no, se ayudan cuando cualquiera tiene al otro en `vecinos`. `motivos` lista los `evitar` de los dos lados. Vale igual con `a` y `b` al revés. Con `a === b` es `sinRelacion` |
| `vecinosDe(datos, clave)`, `evitarDe(datos, clave)` | Los dos lados juntos, sin repetidos, ordenados por nombre. `evitarDe` trae `{ planta, motivo, tradicion }` |
| `buscarPlantas(plantas, { texto, familia, plastico, ciclo })` | Busca en nombre, familia y nota, sin tildes ni mayúsculas (`normalizar`). Un filtro `null` no filtra. Con `ciclo: "sinCiclo"` devuelve las de `ciclo: null` |
| `opcionesFiltros(plantas)` | Las familias, valores de plástico y ciclos que existen, en orden de aparición |
| `celdasBancal(bancal, plantas)` | Las celdas para dibujar: `{ fila, columna, alto, ancho, planta, plantas, variedad }`. Una planta con `porCuadro` menor que 1 ocupa un bloque de `1/√porCuadro` cuadros por lado (2 × 2 con 0,25), desde su esquina de arriba a la izquierda. Los cuadros con `plantas: 0` no salen solos |
| `totalesBancal(bancal, plantas)` | `[{ planta, variedad, plantas }]` en orden de aparición, y el total. Las variedades se cuentan aparte (tomate cherry y tomate chonto) |
| `conflictosBancal(datos, bancal)` | Los pares de cuadros vecinos, también en diagonal, con `relacion` de tipo `evitar` o `evitarTradicion` |
| `protectoras(plantas)` | `{ dentro, fuera }`: las que tienen el rol `protectora`, separadas por `dentroDelBancal` |
| `ordenSucesion(datos, sucesion)` | Los pasos en orden de cosecha, con sus `diasCosechaAprox` (un `null` va al final) |
| `revisarDatos(datos)` | La lista de problemas: claves que no existen, bancales que no tienen 8 × 3, o un `plantas: 0` que no cae en el bloque de una planta grande. Vacía si todo está bien |

## Pantallas

### Rutas

| Ruta | Pantalla |
| --- | --- |
| `#/huerta/asociaciones` y `…/cultivos` | Cultivos |
| `#/huerta/asociaciones/cultivos/<clave>` | Cultivos, con la ficha de esa planta en el panel |
| `#/huerta/asociaciones/compatibilidad`, `…/compatibilidad/<a>`, `…/compatibilidad/<a>/<b>` | Compatibilidad, vacía, con una planta elegida (desde la ficha, "Comparar con otra planta") o con las dos |
| `#/huerta/asociaciones/bancales`, `…/bancales/<clave>` | Lista de bancales de ejemplo, o uno dibujado |
| `#/huerta/asociaciones/protectoras`, `…/sucesiones`, `…/manejo`, `…/evidencia` | Las demás pestañas |

- Una pestaña, planta o bancal que no existe vuelve a `#/huerta/asociaciones`.
- Atrás funciona entre pestañas, fichas y bancales.

### Marco

- Va a pantalla completa, como Tipos de huerto. Arriba lleva el camino "Huerta / Asociaciones de cultivos", un encabezado con la descripción del `.json` y las 7 pestañas.
- A 390 px, las pestañas se desplazan de lado dentro de su barra, y la página no.

### Cultivos

- Arriba, un buscador y tres listas: familia, plástico y ciclo.
- Un contador del tipo "12 de 60 plantas".
- Las tarjetas muestran nombre, familia, plástico, ciclo, por cuadro y una marca "Protectora".
- Los filtros se conservan al volver de una ficha.
- **Ficha**, en el panel lateral (pantalla completa en el celular):
  - por cuadro de 30 × 30 cm: "4 por cuadro", "1 cada 4 cuadros" o "Va fuera del bancal";
  - ciclo y días aproximados a cosecha, con `notaCiclos`;
  - raíz y grupo de rotación;
  - **Buenos vecinos**, como enlaces a sus fichas;
  - **Evitar**, como enlaces, con su motivo y la marca "Tradición" donde corresponda;
  - la nota, y si es protectora, su función y dónde va.

### Compatibilidad

- Dos listas con las 60 plantas, ordenadas por nombre, y un botón para intercambiarlas.
- El resultado sale en grande, con su color:

| Resultado | Color |
| --- | --- |
| Se ayudan | `--hoja` |
| Evitar | `--terracota` |
| Evitar (tradición) | `--ambar` con `--texto` |
| Sin relación conocida | neutro |

- Debajo van los motivos, si los hay.
- La elección queda en la ruta, para volver o compartirla.

### Bancales de ejemplo

- **Lista:** 10 tarjetas con número, nombre, plástico y grupo de rotación.
- **Un bancal:**
  - la cuadrícula de 3 columnas (A, B, C) × 8 filas, vista desde arriba, con "Norte" arriba y la nota de `cuadricula`;
  - cada cuadro lleva el nombre de la planta, su variedad si tiene, y el número de plantas;
  - el calabacín ocupa sus 4 cuadros como una sola celda;
  - debajo: la lista de lo que lleva con su total, el plástico, el grupo de rotación y la nota.
- **En escritorio**, la cuadrícula a la izquierda (máximo unos 420 px) y la lista a la derecha. **En el celular**, una debajo de la otra, sin desplazamiento horizontal.
- Las plantas protectoras llevan un borde `--hoja` en su cuadro. Los nombres largos se parten sin salirse.

### Protectoras

Dos grupos, **Dentro del bancal** y **Fuera del bancal**. Cada planta trae su función y dónde va, con enlace a su ficha.

### Sucesiones

- Cada sucesión con sus cultivos en orden de cosecha y sus días, y su texto.
- Antes, los 7 efectos de `efectosAsociacion`, con nombre y texto.

### Manejo

Tres bloques, con los textos tal cual:

- **Rotación:** los 6 pasos de `rotacion`, los grupos y `notaRotacion`.
- **Babosas:** la lista.
- **Manejo bajo plástico:** tema y texto.

### Qué está probado

- La tabla de `evidencia`: efecto, texto, nivel (con el nombre de `nivelesEvidencia` y su color) y fuente.
- Debajo, las fuentes F1–F9. Las que tienen `url` son enlaces (`target="_blank"`, `rel="noopener"`); F1 y F9 van como texto.

## Archivos

**Nuevos:**

- `datos/asociaciones-cultivos.json` y `datos/asociaciones-cultivos.js`.
- `js/modulos/huerta/asociaciones-modelo.js` (PURO).
- `js/modulos/huerta/asociaciones-cultivos.js`: catálogo y ficha.
- `js/modulos/huerta/asociaciones-compatibilidad.js`: compatibilidad (aparte, para que ningún archivo pase de ~300 líneas).
- `js/modulos/huerta/asociaciones-bancales.js`: lista y cuadrícula.
- `js/modulos/huerta/asociaciones-textos.js`: protectoras, sucesiones, manejo y evidencia.
- `js/modulos/huerta/asociaciones-vista.js`: marco, pestañas y rutas, y estado de los filtros.
- `css/modulos/asociaciones.css`.
- `pruebas/asociaciones.prueba.js`.

**Cambian:**

- `js/modulos/huerta/pantalla.js`: el botón y `partes[0] === "asociaciones"`.
- `index.html` y `pruebas/index.html`: cargan los datos, los scripts y el CSS.
- `CLAUDE.md` y `README.md`, en el paso 13.

## Plan de implementación (sigue la numeración de la Parte 1)

7. **Datos y modelo.** Los dos archivos de datos, `asociaciones-modelo.js` y sus pruebas. La app no cambia.
8. **Entrada y marco.** El botón, las rutas, el camino y las 7 pestañas. Cada pestaña dice "En construcción" hasta su paso.
9. **Cultivos.** El catálogo con buscador y filtros, y la ficha en el panel.
10. **Compatibilidad.**
11. **Bancales de ejemplo.** La lista y la cuadrícula, en escritorio y en celular.
12. **Protectoras, sucesiones, manejo y qué está probado.**
13. **Documentación y revisión final.** `CLAUDE.md` y `README.md` de las dos partes, y todos los criterios con `file://` en Chrome. Reemplaza al antiguo paso 7.

## Criterios de aceptación

**Datos y reglas**

- [x] El `.json` de `datos/` es igual al de `references/`, y el `.js` tiene el mismo contenido.
- [x] `revisarDatos` no encuentra problemas: todas las claves de `vecinos`, `evitar`, `cuadros` y `sucesiones` existen, y cada bancal tiene 8 filas de 3 cuadros.
- [x] Ningún bancal de ejemplo tiene dos plantas que se evitan en cuadros vecinos, también en diagonal.
- [x] Compatibilidad:
  - tomate y albahaca, "Se ayudan";
  - tomate y papa, "Evitar";
  - tomate y pepino, "Evitar (tradición)";
  - papa y pimentón, "Evitar" (un lado no es tradición);
  - tomate y tomillo, "Sin relación conocida";
  - cada caso da lo mismo con las plantas al revés.
- [x] Buscar "frijol" encuentra los dos fríjoles, y "CALABACIN", el calabacín.
- [x] Los totales de los 10 bancales son 113, 99, 155, 105, 112, 89, 124, 203, 162 y 123.
- [x] Una planta o un bancal nuevo en el `.json` y el `.js` sale en la app sin tocar código. Se prueba con una copia de los datos.

**Pantallas**

- [x] El botón "Asociaciones" abre `#/huerta/asociaciones`, y las 7 pestañas abren su contenido.
- [x] La ficha muestra los vecinos y lo que hay que evitar como enlaces, y la marca "Tradición" donde corresponde.
- [x] Una ruta que no existe vuelve a `#/huerta/asociaciones`.
- [x] El bancal 4 dibuja los dos calabacines, cada uno en un bloque de 2 × 2.
- [x] Todos los bancales tienen el norte arriba y los números de cada cuadro.
- [x] A 390 px, ninguna pestaña desborda la página y la cuadrícula se ve completa.
- [x] Las fuentes con `url` abren en otra pestaña, y F1 y F9 salen como texto.
- [x] Los textos salen iguales al `.json`, sin códigos de fuente salvo en la tabla de evidencia.

**Sin regresiones**

- [x] La Huerta, Tipos de huerto y la guía de la mesa funcionan igual.
- [x] Nada se escribe en IndexedDB ni va al respaldo.
- [x] Todas las pruebas pasan, y la consola queda sin errores.
- [x] Ningún archivo de `js/` pasa de ~300 líneas, y todo texto de datos pasa por `escaparHtml()`.

## Decisiones

**Del usuario (2026-12-20):**

- Va dentro de la SPEC 10 y su rama, no en una SPEC 11.
- Respaldo antes de tocar nada.
- **Sin códigos de fuente en la ficha** ni en ningún texto corrido: solo en "Qué está probado".
- **El botón se llama "Asociaciones".**
- **Cultivos es la primera pestaña**, la que abre `#/huerta/asociaciones`.

**Propuestas, sin preguntar:**

- Siete pestañas, juntando rotación, babosas y plástico en "Manejo".
- La ficha va en el panel, como en los demás módulos. Al abrirla o cerrarla, la lista no se vuelve a pintar: se conservan los filtros, el scroll y el foco.
- La ficha trae el botón "Comparar con otra planta", que abre Compatibilidad con esa planta ya elegida (`…/compatibilidad/<a>`, ruta agregada en el paso 9).
- En las listas de los filtros, los valores salen en el orden en que aparecen en los datos, con mayúscula inicial ("Largo", "Sin ciclo").
- La tecla `/` lleva al buscador de Cultivos.
- **Compatibilidad** (paso 10): cambiar una planta reemplaza la ruta en vez de sumar otra al historial, así Atrás sale de la pestaña. Si solo se elige la segunda planta, la ruta no cambia hasta elegir la primera. Con la misma planta en las dos listas dice "Es la misma planta: elige otra." Debajo del resultado van los motivos de los dos lados, sin repetir, con la marca "Tradición".
- **Bancales** (paso 11): cada cuadro de la cuadrícula es un enlace a la ficha de su planta, y la lista "Lo que lleva" también. Las tarjetas de la lista dicen cuántas plantas lleva el bancal. Al pie de un bancal hay botones al anterior y al siguiente. La cuadrícula mide hasta 420 px de ancho en escritorio y la lista va a su derecha; por debajo de 900 px van una debajo de la otra.
- **Protectoras, Sucesiones, Manejo y Qué está probado** (paso 12): cada grupo de Protectoras dice cuántas plantas tiene. Sucesiones abre con los 7 efectos ("Cómo se ayudan las plantas") y explica los días con `notaCiclos`. En Manejo, debajo de la rotación va "Qué planta va en cada grupo", con los enlaces a las plantas de cada uno de los 10 grupos. En Qué está probado, los niveles van arriba como leyenda; el código de la tabla baja a esa fuente en la lista, sin cambiar la ruta; una fila sin fuente dice "Sin dato", y en el celular la tabla pasa a una tarjeta por fila. Solo los `url` que empiezan por `http://` o `https://` son enlaces.
- La compatibilidad queda en la ruta.
- La cuadrícula es vertical también en escritorio, con el norte arriba, como el dato (fila 1 = norte).
- Sin colores por familia, para que una familia nueva no exija CSS.

## Preguntas abiertas

Ninguna. Las tres se respondieron el 2026-12-20 (ver Decisiones).

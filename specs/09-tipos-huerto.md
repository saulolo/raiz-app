# SPEC 09 — Estructura de Huerta por tipos de huerto

> **Estado:** Implementada
> **Depende de:** SPEC 02 y SPEC 04 (implementadas)
> **Fecha:** 2026-12-20
> **Objetivo:** Agregar a Huerta un catálogo visual de tipos y subtipos de huerto que lleve hasta la página del bancal de madera, con sus tres pestañas "En construcción".

## Por qué existe esta spec

El usuario quiere documentar en la app, de forma gráfica y paso a paso, cómo hará sus huertas de ahora en adelante. Empieza por las elevadas. Esta spec hace solo la estructura donde irá esa documentación. El contenido llega en las specs siguientes.

## Lo que encontré al leer el proyecto

- **Huerta ya existe** en `#/huerta`, con camas, cultivos y tareas. Lo nuevo entra como una sección aparte, dentro del mismo módulo.
- **La app no puede leer un `.json` con `file://`.** Se sigue la convención de Insumos y Árboles: `datos/tipos-huerto.json` es la referencia y `datos/tipos-huerto.js` es la copia que carga la app.
- **`js/modulos/huerta/pantalla.js` trata lo que sigue a `#/huerta/` como un código o una acción**, y lo desconocido vuelve a `#/huerta`. Hay que atender `tipos` antes.

## Alcance

**Entra:**

- Catálogo `datos/tipos-huerto.json` con 5 tipos y 12 subtipos, y su copia `.js`.
- Pantalla de tipos de huerto.
- Pantalla de subtipos de un tipo.
- Página del subtipo "Bancal de madera" con las pestañas **Guía**, **Calculadora** y **Mis bancales**, todas "En construcción".
- Una ilustración SVG propia por tipo y por subtipo.
- Etiqueta "Próximamente" en lo que todavía no tiene página.
- Botón "Tipos de huerto" en el encabezado de Huerta.
- Pruebas del catálogo y de sus funciones puras, y documentos al día.

**Fuera de alcance (specs futuras):**

- La guía paso a paso para hacer un huerto elevado.
- La calculadora de materiales y de tierra.
- El registro de bancales.
- La página de los demás tipos y subtipos.
- Crear o editar tipos desde la app.
- Relacionar un tipo de huerto con las camas `CAM-NN`.
- Cualquier cambio en los demás módulos.

## Cambios en lo que ya existe

El usuario pidió no modificar los módulos existentes. La única excepción es `js/modulos/huerta/pantalla.js`, con dos cambios:

1. El botón "Tipos de huerto" en el encabezado.
2. Si la ruta empieza por `tipos`, entrega el dibujo a la sección nueva y termina.

Las camas, los cultivos, las tareas, los filtros, la insignia y los atajos quedan igual.

## Modelo de datos

No hay almacenes nuevos. `BASE_VERSION` sigue en 4 y `RESPALDO_VERSION` en 5. El catálogo es de solo lectura: no se copia a IndexedDB ni va en el respaldo.

```js
// datos/tipos-huerto.js: mismo contenido que datos/tipos-huerto.json
const TIPOS_HUERTO = [
  {
    clave: "elevado",                  // única; va en la ruta y elige la ilustración
    nombre: "Huerto elevado",
    descripcion: "Se siembra por encima del suelo, en un cajón o una mesa con tierra preparada.",
    subtipos: [
      {
        clave: "bancal-madera",        // única en todo el catálogo
        nombre: "Bancal de madera",
        descripcion: "Cajón de tablas apoyado en el suelo y lleno de tierra preparada.",
        disponible: true               // true = tiene página
      }
    ]
  }
];
```

- Las claves van en minúsculas, sin tildes y en kebab-case.
- **Un tipo no guarda `disponible`.** Se puede abrir si al menos uno de sus subtipos está disponible.
- El orden de la lista es el orden en pantalla.

### Contenido inicial

| Tipo (`clave`) | Subtipo (`clave`) | Descripción | Disponible |
| --- | --- | --- | --- |
| **Huerto elevado** (`elevado`) | | Se siembra por encima del suelo, en un cajón o una mesa con tierra preparada. | |
| | Bancal de madera (`bancal-madera`) | Cajón de tablas apoyado en el suelo y lleno de tierra preparada. | Sí |
| | Mesa de cultivo (`mesa-cultivo`) | Cajón con patas, para trabajar de pie. | No |
| | Bancal de piedra o bloque (`bancal-piedra`) | Muro bajo de piedra, ladrillo o bloque, lleno de tierra preparada. | No |
| **Huerto en suelo** (`suelo`) | | Se siembra directamente en la tierra del terreno. | |
| | Surcos (`surcos`) | Hileras de tierra levantada, con un canal entre ellas. | No |
| | Eras (`eras`) | Franjas anchas de tierra suelta, con caminos a los lados. | No |
| **Huerto en recipientes** (`recipientes`) | | Cada planta o grupo crece en un recipiente que se puede mover. | |
| | Macetas (`macetas`) | Materas de barro o plástico. | No |
| | Canecas (`canecas`) | Canecas o baldes reutilizados, con huecos para el drenaje. | No |
| | Sacos (`sacos`) | Costales o bolsas de tela llenos de tierra. | No |
| **Huerto vertical** (`vertical`) | | Aprovecha la altura cuando hay poco espacio. | |
| | Pared (`pared`) | Bolsillos, canales o materas sobre un muro. | No |
| | Torre (`torre`) | Columna con huecos para sembrar alrededor. | No |
| **Huerto protegido** (`protegido`) | | Una cubierta cuida las plantas de la lluvia y del frío. | |
| | Invernadero (`invernadero`) | Estructura cubierta de plástico a la que se puede entrar. | No |
| | Microtúnel (`microtunel`) | Arcos bajos cubiertos de plástico o malla sobre la siembra. | No |

## Pantallas

### Rutas

| Ruta | Pantalla |
| --- | --- |
| `#/huerta/tipos` | Tipos de huerto |
| `#/huerta/tipos/elevado` | Subtipos del huerto elevado |
| `#/huerta/tipos/elevado/bancal-madera` | Bancal de madera, en la pestaña Guía |
| `#/huerta/tipos/elevado/bancal-madera/guia`, `/calculadora`, `/bancales` | Bancal de madera, en esa pestaña |

- Un tipo, un subtipo o una pestaña que no existe vuelve a `#/huerta/tipos`. También un tipo o subtipo sin página.
- Son pantallas completas, no abren en el panel.
- "Huerta" sigue activo en el menú.
- El título de la pestaña del navegador es el de la pantalla, por ejemplo "Bancal de madera · Raíz".

### Tipos de huerto

1. Enlace "← Huerta".
2. Título "Tipos de huerto" y una frase: "Elige un tipo para ver cómo se hace".
3. Una tarjeta por tipo, con ilustración, nombre, descripción y número de subtipos ("3 subtipos").

Las tarjetas van en cuadrícula en escritorio y en una columna en celular.

### Subtipos

1. Camino "Huerta / Tipos de huerto / Huerto elevado", con enlaces en los dos primeros.
2. Título y descripción del tipo.
3. Una tarjeta por subtipo, con ilustración, nombre y descripción.

### Tarjetas

- **Disponible:** toda la tarjeta es un enlace. Se resalta al pasar el mouse y con el foco del teclado.
- **Sin página:** atenuada, con la etiqueta "Próximamente". No es un enlace, no recibe el foco y no hace nada al tocarla.

### Página del bancal de madera

1. Camino "Huerta / Tipos de huerto / Huerto elevado / Bancal de madera".
2. Encabezado con la ilustración, el nombre y la descripción.
3. Tres pestañas, que son enlaces a su ruta. La activa lleva `aria-current="page"`.
4. El contenido de la pestaña: su ícono, "En construcción" y una frase.

| Pestaña | Frase |
| --- | --- |
| Guía | "Aquí irá el paso a paso, con gráficos, para hacer el bancal." |
| Calculadora | "Aquí irá el cálculo de los materiales y la tierra según las medidas." |
| Mis bancales | "Aquí irá el registro de los bancales de la finca." |

### Diseño

- **Ilustraciones:** dibujos SVG escritos a mano dentro del código, con las variables de color de `css/base.css`. Todas usan el mismo `viewBox` y el mismo estilo plano.
- Son decorativas: llevan `aria-hidden="true"`, porque el nombre está al lado.
- Los íconos de las pestañas salen del sprite que ya existe. No se agregan colores a `:root`.
- El resaltado de las tarjetas no se anima si el sistema pide menos movimiento (`prefers-reduced-motion`).

## Archivos

**Nuevos:**

| Archivo | Contenido |
| --- | --- |
| `datos/tipos-huerto.json` | Catálogo de referencia. La app no lo lee |
| `datos/tipos-huerto.js` | Copia como `const TIPOS_HUERTO = [...]` |
| `js/modulos/huerta/tipos-modelo.js` | PURO: `PESTANAS_HUERTO`, `buscarTipo`, `buscarSubtipo`, `tipoDisponible`, `leerRutaTipos` |
| `js/modulos/huerta/tipos-ilustraciones.js` | `ilustracionHuerto(clave)`: los 17 dibujos SVG |
| `js/modulos/huerta/tipos-vistas.js` | Pantallas de tipos, de subtipos y página con pestañas |
| `css/modulos/tipos-huerto.css` | Tarjetas, camino, encabezado y pestañas |
| `pruebas/tipos-huerto.prueba.js` | Pruebas del catálogo y de las funciones puras |

Si `tipos-ilustraciones.js` pasa de 300 líneas, se parte en dos: tipos y subtipos.

**Cambian:**

| Archivo | Cambio |
| --- | --- |
| `js/modulos/huerta/pantalla.js` | Botón y ruta `tipos` |
| `index.html` | Cargar el catálogo, el CSS y los tres `.js`, antes de `huerta/pantalla.js` |
| `pruebas/index.html` | Cargar el catálogo, el modelo y la prueba |
| `CLAUDE.md`, `README.md` | Archivos, rutas, tabla de specs y uso |

## Plan de implementación

Cada paso deja la app funcionando.

1. **Catálogo y modelo.** `tipos-huerto.json`, `tipos-huerto.js`, `tipos-modelo.js` y sus pruebas. Prueba: `pruebas/index.html` en verde. La app no cambia.
2. **Ilustraciones de tipos y pantalla de tipos.** Ruta `#/huerta/tipos` y botón en Huerta. Elevado se ve disponible y los demás en "Próximamente". Hasta el paso 3, `#/huerta/tipos/elevado` vuelve a los tipos.
3. **Ilustraciones de subtipos y pantalla de subtipos.** Hasta el paso 4, el bancal de madera vuelve a los tipos.
4. **Página del bancal de madera.** Camino, encabezado y tres pestañas.
5. **Documentación.** `CLAUDE.md` y `README.md`.

Al terminar se entrega la lista de archivos creados y cambiados, y cómo probar.

## Criterios de aceptación

**Catálogo**

- [x] `datos/tipos-huerto.json` y `datos/tipos-huerto.js` tienen el mismo contenido.
- [x] El catálogo tiene 5 tipos y 12 subtipos, sin claves repetidas.
- [x] Solo `bancal-madera` está disponible, y `tipoDisponible` da verdadero solo para `elevado`.
- [x] Cada tipo y cada subtipo tiene su ilustración.

**Navegación**

- [x] El botón "Tipos de huerto" de `#/huerta` abre `#/huerta/tipos`.
- [x] La pantalla muestra 5 tarjetas: Huerto elevado se abre y las otras 4 dicen "Próximamente".
- [x] `#/huerta/tipos/elevado` muestra 3 tarjetas: Bancal de madera se abre y las otras 2 dicen "Próximamente".
- [x] Tocar una tarjeta "Próximamente" no cambia la ruta, y Tab no se detiene en ella.
- [x] El bancal de madera abre en Guía, y cada pestaña cambia la ruta y muestra "En construcción" con su frase.
- [x] Recargar en `/calculadora` conserva esa pestaña.
- [x] Atrás vuelve a la pantalla anterior, y cada enlace del camino lleva a la suya.
- [x] `#/huerta/tipos/suelo`, `#/huerta/tipos/nada`, `#/huerta/tipos/elevado/mesa-cultivo` y `#/huerta/tipos/elevado/bancal-madera/nada` vuelven a `#/huerta/tipos`.
- [x] "Huerta" sigue activo en el menú en todas estas rutas.

**Sin regresiones**

- [x] En Huerta, crear una cama, un cultivo y una tarea, y abrir sus fichas, funciona igual que antes.
- [x] Un código desconocido, como `#/huerta/CUL-99`, sigue volviendo a `#/huerta`.
- [x] `git diff` no muestra cambios en otros módulos de `js/modulos/` ni en otros archivos de Huerta que ya existían.
- [x] Todas las pruebas de `pruebas/index.html` pasan.

**General**

- [x] La app abre con doble clic, sin internet y sin errores en la consola.
- [x] A 390 px no hay desplazamiento horizontal en ninguna de las pantallas nuevas ni en `#/huerta`.
- [x] Todo texto del catálogo pasa por `escaparHtml()`.
- [x] Ningún archivo de `js/` pasa de ~300 líneas.

## Decisiones

**Del usuario (2026-12-20):**

- **Sí:** dentro del módulo Huerta, con un botón en el encabezado. **No:** un ítem nuevo en el menú, ni cambiar lo que abre `#/huerta`.
- **Sí:** tipos por sistema de cultivo. **No:** Elevado como subtipo, ni un catálogo solo con Elevado.
- **Sí:** las pestañas van en el subtipo Bancal de madera, porque cada subtipo se construye distinto. **No:** una sola página para todos los elevados.
- **Sí:** pestañas Guía, Calculadora y Mis bancales.
- **Sí:** mostrar lo que falta con "Próximamente". **No:** ocultarlo ni dejar abrirlo.
- **Sí:** ilustraciones SVG propias. **No:** fotos ni solo íconos.
- **Sí:** solo la estructura. La guía, la calculadora y el registro van después.

**Técnicas:**

- **Sí:** el catálogo como constante. **No:** guardarlo en IndexedDB: nadie lo edita, y obligaría a cambiar la base y el respaldo.
- **Sí:** calcular si un tipo está disponible. **No:** guardarlo, porque se puede contradecir con sus subtipos.
- **Sí:** cada pestaña con su ruta. Funcionan Atrás, recargar y los enlaces directos.
- **Sí:** dibujos dentro del código. **No:** archivos `.svg` con `<img>`, que no pueden usar las variables de color.

**Definido al escribir la spec, sin preguntarlo:**

- Huerto elevado va de primero en la lista, por ser en el que se trabaja ahora.
- Los textos de las descripciones y de las pestañas.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El `.json` y el `.js` quedan distintos | La app lee solo el `.js`. Se comparan en los criterios y `CLAUDE.md` pide regenerarlo |
| "Mis bancales" y las camas `CAM-NN` pueden terminar registrando lo mismo | Aquí la pestaña está vacía. La spec del registro debe decidir si un bancal es una cama |
| El botón nuevo aprieta el encabezado de Huerta en celular | El encabezado ya pasa a varias líneas. Se revisa a 390 px |

## Lo que **no** entra en esta spec

- La guía, la calculadora y el registro de bancales.
- Páginas para los demás tipos y subtipos.
- Cambios en las camas, los cultivos, las tareas o los demás módulos.

Cada uno, si llega, va en su propia spec.

## Preguntas abiertas

Ninguna. Falta que el usuario revise la tabla de [contenido inicial](#contenido-inicial).

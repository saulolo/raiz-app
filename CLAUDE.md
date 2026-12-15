# CLAUDE.md — Raíz

Documentación técnica de Raíz, la app de gestión de una finca en Montebello (Antioquia). Va dirigida a quien desarrolla, sea persona o agente. La guía de uso está en [`README.md`](README.md); el contexto de los datos, en [`datos/LEEME.md`](datos/LEEME.md).

## Restricciones que no se negocian

- **HTML, CSS y JavaScript puro.** Sin frameworks, sin librerías, sin CDN, sin fuentes web y sin paso de build.
- **Abre con doble clic (`file://`) y sin internet.** De ahí salen cuatro consecuencias:
  - No usar `fetch()` ni `import` de archivos locales: el navegador los bloquea en `file://`. Los datos de semilla van como variables globales en `datos/*.js`, cargados con `<script>`.
  - **No usar módulos ES** (`<script type="module">`, `import`/`export`): Chrome los bloquea en `file://`. Cada archivo es un script clásico que se registra en `window.Raiz` (ver [Arquitectura](#arquitectura)).
  - No hay service worker ni PWA.
  - El canvas no puede leer imágenes cargadas desde `file://` (queda "tainted"). Por eso las fotos de la semilla se referencian por ruta y no se copian a IndexedDB.
- **Todo en español de Colombia**: textos de la interfaz, nombres de archivos, variables y funciones, claves de datos y comentarios.
- **Nunca usar `alert()`, `confirm()` ni `prompt()`.** Para confirmar, usar `Raiz.ui.confirmar()`.
- **Las dosis son siempre las de la etiqueta.** La app nunca calcula ni sugiere dosis.

## Archivos

| Ruta | Qué es |
| --- | --- |
| `index.html` | Esqueleto: sprite SVG de íconos, menú lateral, barra inferior, panel "Más" y carga de `css/` y `js/` **en orden** |
| `css/` | Estilos de lo general a lo particular (ver [Estilos](#estilos)). Punto de quiebre móvil: `max-width: 768px` |
| `js/` | Todo el código, un archivo por responsabilidad (ver [Estructura de `js/`](#estructura-de-js)) |
| `pruebas/` | Página de pruebas de las funciones puras, sin librerías (ver [Cómo probar](#cómo-probar)) |
| `datos/insumos.json` | Fuente de referencia del usuario (23 insumos). La app **no** la lee |
| `datos/insumos.js` | Copia de `insumos.json` como `const INSUMOS_SEMILLA = [...]`. Solo se usa en el primer arranque |
| `datos/arboles.json` | 14 frutales, para la futura spec de Árboles |
| `fotos/insumos/`, `fotos/arboles/` | Fotos por código (`INS-01.jpg`, `ARB-01.jpg`). **No van al repositorio** (`.gitignore`): solo se versionan las carpetas con `.gitkeep`. Al clonar no hay fotos y la app muestra el ícono de reemplazo |
| `.gitignore` | Fotos, respaldos y CSV exportados (datos personales), IDE, sistema operativo y archivos de prueba |
| `specs/` | Specs numeradas y `.spec-config.yml` |

Si cambias `datos/insumos.json`, regenera `datos/insumos.js` con el mismo contenido. Ten en cuenta que no afecta a usuarios que ya sembraron.

## Arquitectura

### Espacio de nombres y plantilla de archivo

Los archivos se comunican solo por **un global, `window.Raiz`**, con un subespacio fijo por carpeta. El otro global de la app es `INSUMOS_SEMILLA` (de `datos/insumos.js`).

| Subespacio | Carpeta |
| --- | --- |
| `Raiz.utilidades`, `Raiz.fechas`, `Raiz.iconos` | `js/nucleo/` |
| `Raiz.datos` | `js/datos/` |
| `Raiz.ui`, `Raiz.router` | `js/ui/` |
| `Raiz.componentes` | `js/componentes/` |
| `Raiz.insumos.*`, `Raiz.respaldo.*` | `js/modulos/<modulo>/` |

Cada archivo es una función autoejecutable que **toma sus dependencias al inicio** (si falta una, el error salta al cargar y no a mitad de uso) y registra su API pública:

```js
/* js/componentes/chip-veredicto.js
   Chip de color con la etiqueta del veredicto de un insumo. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;

  function chipVeredicto(veredicto, etiqueta) { /* … */ }

  Raiz.componentes = Raiz.componentes || {};
  Raiz.componentes.chipVeredicto = chipVeredicto;
})(window.Raiz = window.Raiz || {});
```

Los archivos **puros** (`modelo.js`, `exportar-csv.js`, `respaldo-json.js`) cierran con `globalThis.Raiz` en vez de `window.Raiz`, para no depender del navegador.

### Reglas

- **Dependencias en una sola dirección:** `nucleo` ← `datos` ← `ui` y `componentes` ← `modulos` ← `app.js`. Un archivo solo usa lo que se cargó antes que él.
- **Los módulos no se llaman entre sí.** Se comunican por el router (rutas) y por la base (`Raiz.datos.alCambiar`). Única excepción: un módulo puede **leer constantes puras** del modelo de otro (Respaldo lee `VEREDICTOS` y `DIAS_POR_VENCER_DEFECTO` de `Raiz.insumos.modelo`). Nunca vistas ni funciones con efectos.
- **Funciones puras** en `modelo.js` y en las partes puras de respaldo: reciben datos y devuelven datos. No tocan el DOM, la base ni la fecha del sistema: "hoy" llega por parámetro. Son las que se prueban en `pruebas/`.
- **Componentes de interfaz:** una función que devuelve HTML (siempre con `escaparHtml`) y, si tiene eventos, una función `montar…(contenedor)` que los conecta. No guardan estado global.
- **Pantallas:** cada módulo se registra con `Raiz.router.registrar(ruta, { titulo, icono, renderizar(contenedor, partes), porDefecto? })`. El router no conoce los módulos.
- **Tamaño:** ningún archivo de `js/` pasa de ~300 líneas. Si crece, se parte.
- **Nombres:** archivos en español y kebab-case (`insignia-vencimiento.js`); funciones y variables en español y camelCase.
- **Encabezado:** cada archivo empieza con un comentario de una o dos líneas que dice qué contiene.

### Estructura de `js/` y orden de carga

`index.html` carga los scripts **en este orden** (el orden importa):

```
datos/insumos.js            INSUMOS_SEMILLA (global)
js/nucleo/
  utilidades.js             $, $$, escaparHtml, normalizar, dosDigitos
  fechas.js                 ahoraIso, hoySinHora, formatearFecha, formatearFechaHora, fechaValida, fechaArchivo
  iconos.js                 icono(nombre)
js/datos/
  base.js                   IndexedDB y memoria de respaldo (ver Capa de datos)
  semilla.js                sembrarSiHaceFalta
js/ui/
  aviso.js                  mostrarAviso
  modal.js                  confirmar, hayModalAbierto
  panel.js                  abrirPanel, cerrarPanel, hrefCerrarPanel
  descargas.js              descargar, blobABase64, base64ABlob
  navegacion.js             MODULOS, RESPALDO, menú, barra inferior, "Más", marcarActivo, ponerInsigniaMenu
  router.js                 Raiz.router: registrar, alEnrutar, navegar, enrutar, leerRuta, tomarTurno, turnoVigente
  atajos.js                 1–8 y Esc fijos; registrarAtajo para los demás
js/componentes/
  chip-veredicto.js         chipVeredicto(veredicto, etiqueta)
  insignia-vencimiento.js   insigniaVencimiento(insumo, estado, texto?)
  foto.js                   htmlFoto y reemplazo por ícono si la imagen falla
  campo.js                  campoTexto, campoEnvoltura, mostrarErrores
  zona-foto.js              htmlZonaFoto, montarZonaFoto, reducirFoto (después de foto.js)
js/modulos/
  proximamente.js           registra "Próximamente" en los 8 módulos; los que cargan después la reemplazan
  insumos/
    modelo.js               PURO: VEREDICTOS, UNIDADES, DIAS_POR_VENCER_DEFECTO, CAMPOS_BUSQUEDA,
                            fechaVencimiento, estadoVencimiento, tieneAlerta, siguienteCodigo, validarInsumo, pasaFiltros
    repositorio.js          listarConEstado, contarAlertas, existeCodigo, guardarConFoto, eliminarConFoto, urlFoto
    estado.js               filtros activos y foco pendiente del buscador
    lista.js                tabla (escritorio), tarjetas (celular), pintarResultados
    filtros.js              barraFiltros, montarFiltros
    ficha.js                abrirFicha (con Eliminar)
    formulario.js           abrirFormulario (crear y editar)
    pantalla.js             orquesta según la ruta; se registra; insignia del menú; atajos / y N
  respaldo/
    respaldo-json.js        PURO: validarRespaldo, armarRespaldo, prepararImportacion
                            + base: leerParaRespaldo, importarEnLaBase
    exportar-csv.js         PURO: COLUMNAS_CSV, celdaCsv, armarCsv(insumos, etiquetasVeredicto)
    pantalla.js             pantalla Respaldo y ajustes; se registra
js/app.js                   solo arranque: alEnrutar (menú, "Más", panel) → construirNavegacion → abrir base →
                            sembrar → atajos → Raiz.router.iniciar()
```

### Cómo agregar un módulo

Ejemplo: Árboles (`#/arboles`), que hoy muestra "Próximamente".

1. **Spec aprobada** con el alcance del módulo.
2. **Modelo puro** en `js/modulos/arboles/modelo.js`: constantes y reglas sin DOM, sin base y con "hoy" por parámetro. Cierra con `globalThis.Raiz`.
3. **Pruebas** en `pruebas/modelo-arboles.prueba.js`, y cargar el modelo y la prueba en `pruebas/index.html`.
4. **Datos:** si necesita un almacén nuevo, ver [Almacenes nuevos](#capa-de-datos). Un `repositorio.js` propio concentra el acceso a la base.
5. **Vistas** (`lista.js`, `ficha.js`, `formulario.js`…) usando `Raiz.componentes` y `Raiz.ui`.
6. **`pantalla.js`** que termina con `Raiz.router.registrar("arboles", { titulo: "Árboles", icono: "arbol", renderizar })`. Como carga después de `proximamente.js`, reemplaza esa pantalla. **El router no se edita.**
7. **Estilos** en `css/modulos/arboles.css`, con las variables de `:root`.
8. **`index.html`:** agregar el `<link>` del CSS y los `<script>` del módulo después de los módulos existentes y antes de `js/app.js`, en orden de dependencias.
9. Si otro módulo debe reaccionar a sus cambios, que se suscriba con `Raiz.datos.alCambiar`, no que lo llame.
10. **Actualizar este archivo** (estructura y tabla de specs) y, si cambia el uso, `README.md`.

## Estilos

`index.html` los carga en este orden, de lo general a lo particular:

| Archivo | Contenido |
| --- | --- |
| `css/base.css` | Tokens de `:root` (paleta y medidas), reset, tipografía, `.icono`, `.solo-lectores` |
| `css/layout.css` | Aviso fijo, contenido, menú lateral, barra inferior y "Más", panel lateral, insignia del menú |
| `css/componentes.css` | Título de pantalla, tarjeta, "Próximamente", chips, insignias, fotos, interruptor, botones, campos, zona de foto, modal |
| `css/modulos/insumos.css` | Lista, tabla y tarjetas, filtros, ficha |
| `css/modulos/respaldo.css` | Respaldo y ajustes |

Un archivo posterior puede sobrescribir a uno anterior con la misma especificidad: no cambies el orden sin revisar.

## Capa de datos

Base IndexedDB `raiz`, versión `1` (`js/datos/base.js`):

| Almacén | `keyPath` | Contenido |
| --- | --- | --- |
| `insumos` | `codigo` | Un registro por insumo |
| `fotos` | `id` | `{ id: "insumo:INS-04", blob, fecha }` (fotos subidas desde la app) |
| `ajustes` | `clave` | `{ clave, valor }`: `diasPorVencer`, `semillaCargada`, `ultimoRespaldo` |

API genérica en `Raiz.datos`, para que todos los módulos la reutilicen:

```js
await abrir()                        // → { enMemoria } (quien llama muestra el aviso)
await listar(almacen)                // → array
await obtener(almacen, clave)        // → registro | undefined
await guardar(almacen, registro)     // put
await eliminar(almacen, clave)
await leerAjuste(clave, porDefecto)  // → valor
await guardarAjuste(clave, valor)
await reemplazarTodo({ insumos: [...], fotos: [...], ajustes: [...] }) // una transacción; la usa importar
alCambiar((almacenes) => …)          // después de cada guardar, eliminar o reemplazarTodo
alReemplazarTodo(() => …)            // solo después de reemplazarTodo
```

- **Respaldo en memoria:** si IndexedDB no abre (modo privado, Firefox en `file://`), la app usa `Map`s en memoria y el arranque muestra un aviso fijo. La API es la misma.
- **Almacenamiento persistente:** se pide con `navigator.storage.persist()` después de abrir la base.
- **Avisos de cambio:** la insignia del menú de Insumos se refresca con `alCambiar` (por ejemplo, cuando Respaldo cambia `diasPorVencer`); el repositorio de Insumos olvida las URLs de fotos con `alReemplazarTodo`.
- **Almacenes nuevos:** un módulo que necesite otro almacén sube `BASE_VERSION` y lo crea en `onupgradeneeded`, sin borrar los existentes. Además, se incluye en el respaldo (`respaldo-json.js`) y en `reemplazarTodo`.

## Modelo y convenciones

- **Claves:** en español y camelCase. Un dato que falta es `null`, nunca `""` ni `undefined`. Los formularios convierten los vacíos en `null`.
- **Insumo:** tiene los campos de `datos/insumos.json` más `fotoId`, `creado` y `actualizado`. El modelo completo está en `specs/01-base-e-insumos.md`.
- **Código:** `INS-NN` (NN de 2 o más dígitos), único. Un insumo nuevo recibe el siguiente al mayor (`siguienteCodigo`). Se puede editar al crear y no después.
- **Veredictos:** `usar | ultimoRecurso | soloCasa | soloPotreros | noUsar`. Las etiquetas están en `VEREDICTOS` (`modelo.js`).
- **Unidades:** `ml | L | g | kg | unidad | null`.
- **Fechas:**
  - Se guardan en ISO y hora local, sin zona (`ahoraIso()` → `2026-12-14T10:00:00`).
  - `vencimiento` acepta `AAAA-MM-DD` o `AAAA-MM`. Este último **vence el último día del mes**.
  - En pantalla van en formato colombiano (`13/08/2028`, `08/2027`).
- **Dinero:** `Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 })`.
- **Estado de vencimiento:** se calcula, nunca se guarda (`estadoVencimiento(insumo, dias, hoy)`, con `hoy` obligatorio). Devuelve `vencido | porVencer | vigente | sinFecha`. `vencimientoTexto` es el texto de la etiqueta: la ficha lo muestra y la lista usa `vencimiento`.
- **Foto, en este orden de prioridad:**
  1. `fotoId` (blob en IndexedDB; la URL se cachea en `repositorio.js`).
  2. `foto` (ruta relativa).
  3. Ícono de frasco. El listener global de `error` (fase de captura, en `foto.js`) reemplaza cualquier `img.foto-insumo` rota.
- **Fotos subidas:** se reducen a un máximo de 1280 px por lado, en JPEG de calidad 0,8 (`reducirFoto`). Se escriben solo al guardar el formulario.
- **Búsqueda:** `normalizar()` quita tildes y mayúsculas. Los campos buscados están en `CAMPOS_BUSQUEDA`.
- **Semilla:** se siembra solo si no existe el ajuste `semillaCargada`. Reescribe `fotos/INS-NN.jpg` como `fotos/insumos/INS-NN.jpg`.

## Rutas

Router por hash (`#/modulo/sub/accion`). Una ruta sin pantalla registrada redirige a la pantalla `porDefecto` (`#/insumos`).

| Ruta | Pantalla | Archivo |
| --- | --- | --- |
| `#/inicio`, `#/arboles`, `#/huerta`, `#/animales`, `#/aplicaciones`, `#/cronograma`, `#/visitas` | "Próximamente" | `modulos/proximamente.js` |
| `#/insumos` | Lista | `modulos/insumos/pantalla.js` |
| `#/insumos/INS-04` | Ficha en el panel | |
| `#/insumos/nuevo` | Formulario nuevo | |
| `#/insumos/INS-04/editar` | Formulario de edición | |
| `#/respaldo` | Respaldo y ajustes | `modulos/respaldo/pantalla.js` |

- El router pone el título de la pestaña con el `titulo` registrado; la pantalla puede sobrescribirlo (la ficha lo hace).
- Cada cambio de ruta toma un turno. Un render asíncrono toma el suyo con `tomarTurno()` y, antes de pintar, revisa `turnoVigente(turno)`: si otra ruta empezó después, no pinta.
- `alEnrutar(fn)` corre en cada cambio de ruta antes de pintar (menú activo, "Más" cerrado, panel cerrado, insignia).
- Para cambiar de pantalla desde el código, usar `Raiz.router.navegar(hash)`, que también re-renderiza si el hash es el mismo.

## Patrones de interfaz

- **Panel:** `abrirPanel(html, titulo, hrefCerrar)` y `cerrarPanel()`. En escritorio es un panel lateral derecho sobre la lista; en celular ocupa la pantalla completa. Se cierra navegando a `hrefCerrar` (con la X, un clic en el fondo o `Esc`).
- **Confirmación:** `await confirmar({ titulo, mensaje, textoAceptar, peligro, soloAceptar, html })` → `true | false`. El foco empieza en la opción segura, Tab queda dentro del modal y `Esc` cancela. Con `soloAceptar: true` sirve como aviso.
- **Errores de formulario:** se muestran en cada campo (`mostrarErrores`) y en un resumen arriba. Si hay errores, no se guarda nada. Un número que el navegador no entiende (`validity.badInput`) es error, no `null`.
- **Atajos:** `1`–`8` y `Esc` son fijos en `atajos.js`; cada módulo agrega los suyos con `registrarAtajo(teclas, fn)` (Insumos: `/` y `N`). Se ignoran dentro de campos de texto (salvo `Esc`) y cuando hay un modal abierto.
- **Insignia del menú:** la calcula Insumos (`contarAlertas`) y la pinta con `ponerInsigniaMenu(ruta, total, titulo)`. Se refresca en cada cambio de ruta y con `alCambiar` de insumos o ajustes.
- **Íconos:** se agregan como `<symbol id="i-nombre">` en el sprite de `index.html` y se usan con `icono("nombre")`. Son de trazo, en una retícula de 24 × 24.
- **Colores:** siempre con las variables de `:root` (`css/base.css`). Cada veredicto tiene su color:

| Veredicto | Variable |
| --- | --- |
| usar | `--hoja` |
| ultimoRecurso | `--ambar` |
| soloCasa | `--tierra` |
| soloPotreros | `--oliva` |
| noUsar | `--terracota` |

- **Vencimiento:** vencido usa `--terracota` y por vencer usa `--ambar`.
- **Seguridad:** todo texto que venga de datos pasa por `escaparHtml()` antes de entrar a `innerHTML`.

## Respaldo y CSV

- **JSON:** se guarda como `raiz-respaldo-AAAA-MM-DD.json` con esta forma:
  ```js
  { app: "raiz", version: 1, exportado, insumos, fotos: [{ id, tipo, fecha, base64 }], ajustes }
  ```
  - Las fotos de `fotos/` no se incluyen, porque viven en disco.
  - Importar valida `app` y `version` y la forma de los datos (`validarRespaldo`). Luego muestra un resumen y **reemplaza todo**.
  - Si el respaldo no trae `semillaCargada`, se agrega, para que el próximo arranque no vuelva a sembrar.
  - Cambiar el formato exige subir `RESPALDO_VERSION` (`respaldo-json.js`) y decidir qué hacer con los respaldos viejos.
- **CSV:** se guarda como `raiz-insumos-AAAA-MM-DD.csv`, pensado para Excel en Colombia.
  - UTF-8 con BOM, separador `;`, fin de línea `\r\n` y coma decimal en los números.
  - Comillas dobles escapadas y sin fotos.
  - Las columnas están en `COLUMNAS_CSV` (`exportar-csv.js`).
  - Solo se exporta; importar CSV está fuera de alcance.

## Cómo probar

- **Prueba principal:** doble clic en `index.html` en Chrome o Edge (navegador objetivo), con la consola sin errores.
- **Pruebas de funciones puras:** doble clic en `pruebas/index.html`. El título de la pestaña dice "✓ N de N pruebas pasan" o cuántas fallan; la página muestra el detalle.
  - Corredor propio en `pruebas/mini-pruebas.js`: `describir`, `probar`, `esperarQue(x).sea / seaIgualA / seaNulo / seaVerdadero / seaFalso / contenga / noContenga`.
  - Una prueba nueva va en `pruebas/<tema>.prueba.js` y se carga en `pruebas/index.html` después del código que prueba.
  - Las pruebas fijan "hoy" en 2026-12-14 y usan `INSUMOS_SEMILLA`, como los criterios de SPEC 01.
- **Pruebas automáticas:** Playwright y la extensión Claude in Chrome **no abren `file://`**. Para automatizar, levanta un servidor temporal y apágalo al terminar:
  ```
  python -m http.server 8765 --bind 127.0.0.1
  ```
  - En `http://` aparece un 404 de `favicon.ico` que con `file://` no existe.
  - El navegador cachea los `.js`: después de editar un archivo, recarga sin caché (o `fetch(url, { cache: "reload" })`) antes de volver a probar.
- **Navegador preferido:** el usuario prefiere que las pruebas se hagan en **Chrome** (Claude in Chrome) en vez de Playwright.
- **Datos de prueba:** IndexedDB es por origen. Borra lo que crees al probar (insumos, fotos y ajustes) y deja la base como estaba: 23 insumos, 0 fotos y `diasPorVencer = 30`.
- **Descargas:** para revisar el JSON o el CSV sin bajar archivos, intercepta `HTMLAnchorElement.prototype.click` y lee el `href` (blob) del enlace con `download`. Reemplazar `Raiz.ui.descargar` no sirve: las pantallas toman la función al cargar. Al leer el CSV con `text()` el BOM desaparece; revisa los bytes si lo necesitas.
- **Celular:** para verlo sin cambiar el tamaño de la ventana, usa un `<iframe>` de 390 px con la misma URL.

## Flujo de trabajo con specs

- Cada cambio grande va en una spec de `specs/NN-slug.md`. Estados posibles: Borrador → En revisión → Aprobado → Implementado.
- Solo se implementa una spec **Aprobada**, en la rama `spec-NN-slug`, paso a paso según su plan, con pausa para revisar cada paso.
- Lo que no está en la spec no se implementa en su rama: se anota para una spec siguiente. Los cambios de alcance se escriben primero en la spec.
- **Nunca se hace commit automáticamente;** el commit lo pide el usuario.

| Spec | Contenido | Estado |
| --- | --- | --- |
| 01 | Base de la app + Insumos + Respaldo | Implementada |
| 02 | Arquitectura modular por componentes (`js/`, `css/`, espacio de nombres `Raiz`, pruebas en el navegador). Sin cambios visibles | Implementándose |
| Próximas | Inicio con resumen, Árboles (semilla `datos/arboles.json`), Huerta, Animales, Aplicaciones (descuenta `cantidadEnBodega`), Cronograma, Visitas | — |

En el contexto de la finca, la plaga principal es la arriera en los cítricos. El manejo es orgánico y lo químico se usa solo como último recurso. El detalle está en `datos/LEEME.md`.

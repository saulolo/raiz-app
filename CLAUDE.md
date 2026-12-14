# CLAUDE.md — Raíz

Documentación técnica de Raíz, la app de gestión de una finca en Montebello (Antioquia). Va dirigida a quien desarrolla, sea persona o agente. La guía de uso está en [`README.md`](README.md); el contexto de los datos, en [`datos/LEEME.md`](datos/LEEME.md).

## Restricciones que no se negocian

- **HTML, CSS y JavaScript puro.** Sin frameworks, sin librerías, sin CDN, sin fuentes web y sin paso de build.
- **Abre con doble clic (`file://`) y sin internet.** De ahí salen tres consecuencias:
  - No usar `fetch()` ni `import` de archivos locales: el navegador los bloquea en `file://`. Los datos de semilla van como variables globales en `datos/*.js`, cargados con `<script>`.
  - No hay service worker ni PWA.
  - El canvas no puede leer imágenes cargadas desde `file://` (queda "tainted"). Por eso las fotos de la semilla se referencian por ruta y no se copian a IndexedDB.
- **Un solo `app.js`**, dividido en secciones comentadas por módulo. Partirlo es una decisión de una spec futura.
- **Todo en español de Colombia**: textos de la interfaz, nombres de variables y funciones, claves de datos y comentarios.
- **Nunca usar `alert()`, `confirm()` ni `prompt()`.** Para confirmar, usar `confirmar()`.
- **Las dosis son siempre las de la etiqueta.** La app nunca calcula ni sugiere dosis.

## Archivos

| Archivo | Qué es |
| --- | --- |
| `index.html` | Esqueleto: sprite SVG de íconos, menú lateral, barra inferior, panel "Más" y carga de scripts (`datos/insumos.js` antes de `app.js`) |
| `estilos.css` | Paleta (variables en `:root`), layout y componentes. Punto de quiebre móvil: `max-width: 768px` |
| `app.js` | Toda la lógica |
| `datos/insumos.json` | Fuente de referencia del usuario (23 insumos). La app **no** la lee |
| `datos/insumos.js` | Copia de `insumos.json` como `const INSUMOS_SEMILLA = [...]`. Solo se usa en el primer arranque |
| `datos/arboles.json` | 14 frutales, para la futura spec de Árboles |
| `fotos/insumos/`, `fotos/arboles/` | Fotos por código (`INS-01.jpg`, `ARB-01.jpg`). **No van al repositorio** (`.gitignore`): solo se versionan las carpetas con `.gitkeep`. Al clonar no hay fotos y la app muestra el ícono de reemplazo |
| `.gitignore` | Fotos, respaldos y CSV exportados (datos personales), IDE, sistema operativo y archivos de prueba |
| `specs/` | Specs numeradas y `.spec-config.yml` |

Si cambias `datos/insumos.json`, regenera `datos/insumos.js` con el mismo contenido. Ten en cuenta que no afecta a usuarios que ya sembraron.

## Secciones de `app.js` (en orden)

1. **Utilidades:** `$`, `$$`, `escaparHtml`, `dosDigitos`, `ahoraIso`, `icono`.
2. **Capa de datos (IndexedDB):** ver abajo. Incluye la semilla (`sembrarSiHaceFalta`) y `mostrarAviso`.
3. **Modal de confirmación:** `confirmar()`.
4. **Módulos y navegación:** `MODULOS`, `BARRA_PRINCIPAL`, `BARRA_MAS`, `construirNavegacion`, `marcarActivo`.
5. **Router por hash:** `leerRuta`, `navegar`, `enrutar`.
6. **Pantalla "Próximamente".**
7. **Módulo Insumos:**
   - Fechas y vencimiento.
   - Fotos.
   - Pantalla (lista).
   - Eliminar.
   - Panel lateral.
   - Ficha.
   - Formulario.
   - Foto en el formulario.
   - Búsqueda y filtros.
8. **Respaldo y ajustes:** pantalla, descargas, exportar e importar JSON, exportar CSV.
9. **Alertas en el menú y atajos de teclado:** `actualizarInsigniaMenu`, `alPresionarTecla`.
10. **Arranque:** `iniciar()` abre la base, siembra si hace falta, registra `hashchange` y `keydown`, y enruta.

Un módulo nuevo agrega su propia sección con el mismo formato de encabezado, y su rama en `enrutar()`.

## Capa de datos

Base IndexedDB `raiz`, versión `1`:

| Almacén | `keyPath` | Contenido |
| --- | --- | --- |
| `insumos` | `codigo` | Un registro por insumo |
| `fotos` | `id` | `{ id: "insumo:INS-04", blob, fecha }` (fotos subidas desde la app) |
| `ajustes` | `clave` | `{ clave, valor }`: `diasPorVencer`, `semillaCargada`, `ultimoRespaldo` |

API genérica, para que las specs futuras la reutilicen:

```js
await listar(almacen)                // → array
await obtener(almacen, clave)        // → registro | undefined
await guardar(almacen, registro)     // put
await eliminar(almacen, clave)
await leerAjuste(clave, porDefecto)  // → valor
await guardarAjuste(clave, valor)
await reemplazarTodo({ insumos: [...], fotos: [...], ajustes: [...] }) // una transacción; la usa importar
```

- **Respaldo en memoria:** si IndexedDB no abre (modo privado, Firefox en `file://`), la app usa `Map`s en memoria y `mostrarAviso()` muestra un aviso fijo. La API es la misma.
- **Almacenamiento persistente:** se pide con `navigator.storage.persist()` después de abrir la base.
- **Almacenes nuevos:** un módulo futuro que necesite otro almacén sube `BASE_VERSION` y lo crea en `onupgradeneeded`, sin borrar los existentes. Además, se incluye en el respaldo y en `reemplazarTodo`.

## Modelo y convenciones

- **Claves:** en español y camelCase. Un dato que falta es `null`, nunca `""` ni `undefined`. Los formularios convierten los vacíos en `null`.
- **Insumo:** tiene los campos de `datos/insumos.json` más `fotoId`, `creado` y `actualizado`. El modelo completo está en `specs/01-base-e-insumos.md`.
- **Código:** `INS-NN` (NN de 2 o más dígitos), único. Un insumo nuevo recibe el siguiente al mayor (`siguienteCodigo`). Se puede editar al crear y no después.
- **Veredictos:** `usar | ultimoRecurso | soloCasa | soloPotreros | noUsar`. Las etiquetas están en `VEREDICTOS`.
- **Unidades:** `ml | L | g | kg | unidad | null`.
- **Fechas:**
  - Se guardan en ISO y hora local, sin zona (`ahoraIso()` → `2026-12-14T10:00:00`).
  - `vencimiento` acepta `AAAA-MM-DD` o `AAAA-MM`. Este último **vence el último día del mes**.
  - En pantalla van en formato colombiano (`13/08/2028`, `08/2027`).
- **Dinero:** `Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 })`.
- **Estado de vencimiento:** se calcula, nunca se guarda (`estadoVencimiento(insumo, dias, hoy)`). Devuelve `vencido | porVencer | vigente | sinFecha`. `vencimientoTexto` es el texto de la etiqueta: la ficha lo muestra y la lista usa `vencimiento`.
- **Foto, en este orden de prioridad:**
  1. `fotoId` (blob en IndexedDB; la URL se cachea en `urlsFotos`).
  2. `foto` (ruta relativa).
  3. Ícono de frasco. El listener global de `error` (fase de captura) reemplaza cualquier `img.foto-insumo` rota.
- **Fotos subidas:** se reducen a un máximo de 1280 px por lado, en JPEG de calidad 0,8 (`reducirFoto`). Se escriben solo al guardar el formulario.
- **Búsqueda:** `normalizar()` quita tildes y mayúsculas. Los campos buscados están en `CAMPOS_BUSQUEDA`.
- **Semilla:** se siembra solo si no existe el ajuste `semillaCargada`. Reescribe `fotos/INS-NN.jpg` como `fotos/insumos/INS-NN.jpg`.

## Rutas

Router por hash (`#/modulo/sub/accion`). Una ruta desconocida redirige a `#/insumos`.

| Ruta | Pantalla |
| --- | --- |
| `#/inicio`, `#/arboles`, `#/huerta`, `#/animales`, `#/aplicaciones`, `#/cronograma`, `#/visitas` | "Próximamente" |
| `#/insumos` | Lista |
| `#/insumos/INS-04` | Ficha en el panel |
| `#/insumos/nuevo` | Formulario nuevo |
| `#/insumos/INS-04/editar` | Formulario de edición |
| `#/respaldo` | Respaldo y ajustes |

- Cada cambio de ruta incrementa `turnoRender`. Un render asíncrono que termina tarde se descarta.
- Para cambiar de pantalla desde el código, usar `navegar(hash)`, que también re-renderiza si el hash es el mismo.

## Patrones de interfaz

- **Panel:** `abrirPanel(html, titulo, hrefCerrar)` y `cerrarPanel()`. En escritorio es un panel lateral derecho sobre la lista; en celular ocupa la pantalla completa. Se cierra navegando a `hrefCerrar` (con la X, un clic en el fondo o `Esc`).
- **Confirmación:** `await confirmar({ titulo, mensaje, textoAceptar, peligro, soloAceptar, html })` → `true | false`. El foco empieza en la opción segura, Tab queda dentro del modal y `Esc` cancela. Con `soloAceptar: true` sirve como aviso.
- **Errores de formulario:** se muestran en cada campo (`mostrarErrores`) y en un resumen arriba. Si hay errores, no se guarda nada. Un número que el navegador no entiende (`validity.badInput`) es error, no `null`.
- **Atajos:** `1`–`8`, `/`, `N` y `Esc`, en `alPresionarTecla`. Se ignoran dentro de campos de texto (salvo `Esc`) y cuando hay un modal abierto.
- **Insignia del menú:** `actualizarInsigniaMenu()` corre en cada `enrutar()` y al cambiar `diasPorVencer`.
- **Íconos:** se agregan como `<symbol id="i-nombre">` en el sprite de `index.html` y se usan con `icono("nombre")`. Son de trazo, en una retícula de 24 × 24.
- **Colores:** siempre con las variables de `:root`. Cada veredicto tiene su color:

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
  - Importar valida `app` y `version` y la forma de los datos. Luego muestra un resumen y **reemplaza todo**.
  - Si el respaldo no trae `semillaCargada`, se agrega, para que el próximo arranque no vuelva a sembrar.
  - Cambiar el formato exige subir `RESPALDO_VERSION` y decidir qué hacer con los respaldos viejos.
- **CSV:** se guarda como `raiz-insumos-AAAA-MM-DD.csv`, pensado para Excel en Colombia.
  - UTF-8 con BOM, separador `;`, fin de línea `\r\n` y coma decimal en los números.
  - Comillas dobles escapadas y sin fotos.
  - Las columnas están en `COLUMNAS_CSV`.
  - Solo se exporta; importar CSV está fuera de alcance.

## Cómo probar

- **Prueba principal:** doble clic en `index.html` en Chrome o Edge (navegador objetivo), con la consola sin errores.
- **Pruebas automáticas:** Playwright y la extensión Claude in Chrome **no abren `file://`**. Para automatizar, levanta un servidor temporal y apágalo al terminar:
  ```
  python -m http.server 8765 --bind 127.0.0.1
  ```
  Ten en cuenta que en `http://` aparece un 404 de `favicon.ico` que con `file://` no existe.
- **Navegador preferido:** el usuario prefiere que las pruebas se hagan en **Chrome** (Claude in Chrome) en vez de Playwright.
- **Datos de prueba:** IndexedDB es por origen. Borra lo que crees al probar (insumos, fotos y ajustes) y deja la base como estaba: 23 insumos, 0 fotos y `diasPorVencer = 30`.
- **Descargas:** para revisar el JSON o el CSV sin bajar archivos, reemplaza temporalmente `descargar` y captura el blob.
- **Celular:** para verlo sin cambiar el tamaño de la ventana, usa un `<iframe>` de 390 px con la misma URL.

## Flujo de trabajo con specs

- Cada cambio grande va en una spec de `specs/NN-slug.md`. Estados posibles: Borrador → En revisión → Aprobado → Implementado.
- Solo se implementa una spec **Aprobada**, en la rama `spec-NN-slug`, paso a paso según su plan, con pausa para revisar cada paso.
- Lo que no está en la spec no se implementa en su rama: se anota para una spec siguiente. Los cambios de alcance se escriben primero en la spec.
- **Nunca se hace commit automáticamente;** el commit lo pide el usuario.

| Spec | Contenido | Estado |
| --- | --- | --- |
| 01 | Base de la app + Insumos + Respaldo | Implementándose |
| 02 | Arquitectura modular por componentes (`js/`, `css/`, espacio de nombres `Raiz`, pruebas en el navegador). Sin cambios visibles | Borrador |
| Próximas | Inicio con resumen, Árboles (semilla `datos/arboles.json`), Huerta, Animales, Aplicaciones (descuenta `cantidadEnBodega`), Cronograma, Visitas | — |

En el contexto de la finca, la plaga principal es la arriera en los cítricos. El manejo es orgánico y lo químico se usa solo como último recurso. El detalle está en `datos/LEEME.md`.

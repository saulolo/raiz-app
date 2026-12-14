# SPEC 01 — Base de la app y módulo Insumos

> **Estado:** Implementado
> **Depende de:** ninguna
> **Fecha:** 2026-12-14
> **Objetivo:** Montar el esqueleto offline de Raíz (navegación, guardado en IndexedDB y respaldos) con el módulo Insumos completo, cargado desde los 23 insumos reales.

## Por qué existe esta spec

Raíz tiene 8 módulos. Construirlos juntos produce un plan inmanejable. Esta spec fija lo que todos los demás reutilizan: la estructura de archivos, el estilo, la navegación, la capa de datos y el respaldo. Insumos va primero porque ya tiene datos reales y porque Aplicaciones (spec futura) descuenta de su inventario.

## Alcance

**Entra:**

- `index.html`, `estilos.css` y `app.js` con HTML, CSS y JavaScript puro. Sin frameworks, sin librerías ni CDN. Funciona abriendo `index.html` con doble clic (`file://`) y sin internet.
- Navegación con hash (`#/insumos`, `#/arboles`…). En escritorio, un menú lateral fijo con los 8 módulos. En celular (≤ 768 px), una barra inferior con Inicio, Insumos, Árboles, Aplicaciones y "Más". "Más" abre Huerta, Animales, Cronograma y Visitas.
- Los 7 módulos que no son Insumos muestran una pantalla "Próximamente" con su ícono.
- Paleta, tipografía e íconos SVG propios del estilo campestre.
- Capa de datos en IndexedDB, reutilizable por las specs futuras.
- Carga inicial (semilla) de los 23 insumos en el primer arranque, desde `datos/insumos.js`.
- Módulo Insumos con:
  - Lista: tabla en escritorio y tarjetas en celular.
  - Búsqueda por plaga o cultivo.
  - Filtro por veredicto y filtro "solo con alerta de vencimiento".
  - Ficha de detalle.
  - Crear, editar y eliminar insumos.
  - Foto por insumo.
- Alertas visuales de insumos vencidos o por vencer. Los días de anticipación se configuran en la app y por defecto son 30.
- Pantalla "Respaldo y ajustes":
  - Exportar todo a JSON, con fotos, e importarlo.
  - Exportar Insumos a CSV para Excel.
  - Ajustar los días de anticipación.
- Atajos: `1`–`8` para cambiar de módulo, `/` para buscar, `N` para nuevo insumo y `Esc` para cerrar.
- Documentación en la raíz del proyecto:
  - `README.md`: guía general de uso de la app para quien la usa en la finca.
  - `CLAUDE.md`: documentación técnica para quien la desarrolla (personas o agentes).

**Fuera de alcance (specs futuras):**

- Inicio con resumen (próximas tareas, revisiones vencidas, insumos por vencer, última visita).
- Árboles, con la semilla de `datos/arboles.json`.
- Huerta, Animales, Aplicaciones (con descuento de inventario), Cronograma y Visitas.
- Importar CSV.
- Exportar `.xlsx` real (requiere librería).
- Gráficos.
- Sincronización en la nube, varios usuarios o PWA instalable.
- Restaurar la semilla después del primer arranque. Para volver al estado inicial se importa un respaldo JSON.

## Mapa de pantallas (app completa)

| Tecla | Ruta | Pantalla | En SPEC 01 |
| --- | --- | --- | --- |
| 1 | `#/inicio` | Resumen: tareas, alertas, última visita | Próximamente |
| 2 | `#/insumos` | Lista + ficha + formulario | **Completa** |
| 3 | `#/arboles` | Lista + ficha con historial de revisiones | Próximamente |
| 4 | `#/huerta` | Camas, siembras y cosechas | Próximamente |
| 5 | `#/animales` | Gallinas: postura, alimento, vacunas, limpieza | Próximamente |
| 6 | `#/aplicaciones` | Registro de aplicaciones | Próximamente |
| 7 | `#/cronograma` | Calendario y tareas recurrentes | Próximamente |
| 8 | `#/visitas` | Bitácora | Próximamente |
| — | `#/respaldo` | Respaldo y ajustes (enlace al pie del menú) | **Completa** |

- Ruta por defecto en SPEC 01: `#/insumos`. Una ruta desconocida redirige ahí.
- Subrutas de Insumos:
  - `#/insumos` muestra la lista.
  - `#/insumos/INS-04` abre la ficha.
  - `#/insumos/nuevo` y `#/insumos/INS-04/editar` abren el formulario.
- Escritorio: la ficha y el formulario abren en un panel lateral derecho sobre la lista.
- Celular: la ficha y el formulario ocupan la pantalla completa.

## Paleta y estilo

```css
:root {
  --hoja: #4F7A3A;        /* verde principal: menú activo, botones, veredicto usar */
  --hoja-claro: #E3EDD8;
  --oliva: #7A8450;       /* secundarios, veredicto soloPotreros */
  --tierra: #8B5E3C;      /* bordes de énfasis, veredicto soloCasa */
  --cafe: #5A3E2B;        /* fondo del menú lateral */
  --crema: #F7F1E3;       /* fondo general */
  --superficie: #FFFDF7;  /* tarjetas, tablas, paneles */
  --borde: #E4DCC8;
  --texto: #2E2A24;
  --texto-suave: #6B6357;
  --ambar: #D99A2B;       /* por vencer, veredicto ultimoRecurso */
  --ambar-claro: #FBEFD6;
  --terracota: #C0573E;   /* vencido, veredicto noUsar, eliminar */
  --terracota-claro: #F6E0DA;
  --radio: 12px;
}
```

- Tipografía: `ui-rounded, "SF Pro Rounded", "Segoe UI", system-ui, sans-serif`. Sin fuentes web, para funcionar offline.
- Íconos: un sprite SVG en línea en `index.html`, sin CDN. Incluye hoja, árbol, gota, gallina, casa, frasco (insumos), brote (huerta), calendario, libreta (visitas), descargar, subir y cámara.
- Tarjetas con borde de 1 px `--borde`, radio `--radio` y sombra suave.
- La tabla de insumos tiene encabezado fijo.

## Modelo de datos

```js
// IndexedDB: base "raiz", versión 1
// Almacenes:
//   "insumos"  keyPath "codigo"
//   "fotos"    keyPath "id"
//   "ajustes"  keyPath "clave"

// Insumo: los mismos campos de datos/insumos.json, más tres propios de la app
const insumo = {
  codigo: "INS-04",            // único, formato INS-NN (NN ≥ 2 dígitos)
  nombre: "Trompa SB",         // obligatorio
  presentacion: "500 g · V&P Management",
  tipo: "Hormiguicida químico en cebo",
  veredicto: "ultimoRecurso",  // "usar" | "ultimoRecurso" | "soloCasa" | "soloPotreros" | "noUsar"
  composicion: "Abamectina 0,5 g/kg, cebo en trozos",
  registro: "ICA 1474 · categoría III",
  registroIca: "1474",         // o null
  vencimiento: "2028-08-13",   // "AAAA-MM-DD", "AAAA-MM" o null
  vencimientoTexto: "13/08/2028",
  paraQueSirve: "…",
  controlaPreviene: "…",       // plagas: se busca aquí
  dondeSeUsa: "…",             // cultivos: se busca aquí
  dosis: "…",                  // siempre la de la etiqueta; la app nunca la inventa
  comoAplicar: "…",
  carenciaReentrada: "…",
  precauciones: "…",
  cantidadEnBodega: null,      // número ≥ 0 o null
  unidad: null,                // "ml" | "L" | "g" | "kg" | "unidad" | null
  fechaCompra: null,           // "AAAA-MM-DD" o null
  precioCop: null,             // entero ≥ 0 o null
  lugarCompra: null,
  notas: null,
  foto: "fotos/insumos/INS-04.jpg", // ruta relativa de la semilla, o null
  fotoId: null,                // "insumo:INS-04" si el usuario subió foto en la app
  creado: "2026-12-14T10:00:00", // propio de la app
  actualizado: "2026-12-14T10:00:00" // propio de la app
};

// Foto subida desde la app
const foto = { id: "insumo:INS-04", blob: Blob /* image/jpeg */, fecha: "2026-12-14T10:00:00" };

// Ajustes
const ajustes = [
  { clave: "diasPorVencer", valor: 30 },
  { clave: "semillaCargada", valor: "2026-12-14T10:00:00" } // existe = no volver a sembrar
];

// Estado de vencimiento: se calcula, no se guarda
// "vencido" | "porVencer" | "vigente" | "sinFecha"
// "AAAA-MM" se interpreta como el último día de ese mes.
// Ejemplo: "2026-12" vence el 2026-12-31.

// Respaldo JSON (archivo raiz-respaldo-AAAA-MM-DD.json)
const respaldo = {
  app: "raiz",
  version: 1,
  exportado: "2026-12-14T10:00:00",
  insumos: [/* insumo */],
  fotos: [/* { id, tipo: "image/jpeg", base64 } */],
  ajustes: [/* { clave, valor } */]
};
```

Convenciones:

- Claves en español y camelCase, igual que `datos/LEEME.md`. Se usa `null` cuando falta el dato.
- Fechas ISO en hora local. Pantalla en formato colombiano (`13/08/2028`). Dinero con `Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 })`.
- Etiquetas de veredicto en pantalla: Usar, Último recurso, Solo casa, Solo potreros, No usar.
- Prioridad de la foto: `fotoId` (IndexedDB) → `foto` (ruta) → ícono de frasco si no existe la ruta o la imagen falla (`onerror`).
- Código nuevo: el siguiente al mayor número existente (`INS-24`…). Se puede editar al crear, pero no después. Si se repite, no se guarda.
- Búsqueda: texto sin tildes y sin mayúsculas. Recorre `nombre`, `tipo`, `composicion`, `controlaPreviene`, `dondeSeUsa` y `paraQueSirve`.

## Semilla

- `datos/insumos.json` se queda como fuente de referencia del usuario.
- `datos/insumos.js` se crea copiando su contenido así: `const INSUMOS_SEMILLA = [ … ];`. Se carga con `<script src="datos/insumos.js">` antes de `app.js`.
- En el primer arranque se siembran los 23 insumos, solo si no existe el ajuste `semillaCargada`.
- Al sembrar, `foto: "fotos/INS-01.jpg"` se reescribe como `fotos/insumos/INS-01.jpg`, la carpeta real.
- La carpeta `fotos/insumos/` hoy está vacía. Las fichas muestran el ícono de reemplazo hasta que el usuario copie ahí `INS-01.jpg` … `INS-23.jpg`.

## Plan de implementación

1. Crear `index.html`, `estilos.css` y `app.js` con el layout:
   - Menú lateral con los 8 módulos y un enlace a Respaldo.
   - Barra inferior en ≤ 768 px, con el panel "Más".
   - Sprite SVG y paleta.
   - Router por hash con pantallas "Próximamente".
   - Prueba manual: con doble clic, cada enlace cambia de pantalla y marca el activo.
2. En `app.js`, agregar la capa de datos IndexedDB:
   - Abrir `raiz` v1 con sus 3 almacenes.
   - Funciones genéricas `listar`, `obtener`, `guardar`, `eliminar`, `leerAjuste` y `guardarAjuste`.
   - Llamar a `navigator.storage.persist()`.
   - Si IndexedDB falla, mostrar un aviso fijo.
3. Crear `datos/insumos.js` desde `datos/insumos.json` y sembrar en el primer arranque, con la reescritura de rutas de foto. Prueba manual: en DevTools → IndexedDB hay 23 insumos; al recargar, siguen siendo 23.
4. Crear la lista de Insumos:
   - Tabla en escritorio con miniatura, código, nombre, tipo, veredicto (chip de color), vencimiento (insignia) y bodega.
   - Tarjetas en celular.
   - Contador "N de 23" y orden por código.
5. Agregar búsqueda y filtros:
   - Campo de búsqueda por plaga o cultivo.
   - Chips de veredicto (Todos + 5).
   - Interruptor "Solo con alerta".
   - Los filtros se combinan y se mantienen al volver de la ficha.
6. Crear la ficha de detalle (`#/insumos/INS-NN`):
   - Todos los campos agrupados: Identificación, Uso, Aplicación y seguridad, Bodega y compra.
   - Foto grande e insignia de vencimiento con `vencimientoTexto`.
7. Crear el formulario de crear y editar:
   - Validación: `nombre` obligatorio, `codigo` único, números ≥ 0 y fechas válidas.
   - `unidad` como lista desplegable.
   - Al guardar, actualizar `actualizado` y volver a la ficha.
8. Agregar fotos en el formulario:
   - Zona para arrastrar y soltar más un botón de archivo con `accept="image/*"`. En el celular, ese botón ofrece la cámara.
   - Reducir a un máximo de 1280 px de lado con JPEG de calidad 0,8 en `<canvas>`.
   - Guardar en `fotos` y poner `fotoId`.
   - Botón "Quitar foto".
9. Agregar eliminar insumo:
   - Modal propio de confirmación, nunca `confirm()`.
   - Borra también su foto de IndexedDB.
10. Crear la pantalla Respaldo y ajustes:
    - Campo `diasPorVencer` (1–365).
    - Exportar JSON con fotos en base64.
    - Importar JSON: valida `app === "raiz"` y `version === 1`, muestra un resumen de lo que trae y, tras confirmar en el modal, reemplaza todo.
    - Exportar CSV de insumos: UTF-8 con BOM, separador `;`, comillas escapadas, sin fotos y archivo `raiz-insumos-AAAA-MM-DD.csv`.
11. Agregar alertas y atajos:
    - Insignia con el número de insumos vencidos o por vencer en el ítem Insumos del menú.
    - Atajos `1`–`8`, `/`, `N` y `Esc`, inactivos mientras el foco está en un campo de texto (salvo `Esc`).
12. Crear la documentación:
    - `README.md`: qué es Raíz, cómo abrirla, cómo usar Insumos, atajos, respaldo y restauración, exportar a Excel, dónde viven los datos y problemas frecuentes.
    - `CLAUDE.md`: restricciones técnicas, estructura de archivos, secciones de `app.js`, capa de datos, modelo y convenciones, rutas, patrones de interfaz, formato del respaldo, cómo probar y flujo de trabajo con specs.

## Criterios de aceptación

- [x] Abrir `index.html` con doble clic, sin internet, carga la app sin errores en la consola.
- [x] En el primer arranque aparecen exactamente 23 insumos, INS-01 a INS-23. Recargar no los duplica.
- [x] Ancho ≥ 1024 px: menú lateral fijo con 8 módulos visible, sin barra inferior.
- [x] Ancho ≤ 768 px: barra inferior con 5 íconos, sin menú lateral. "Más" muestra Huerta, Animales, Cronograma y Visitas.
- [x] Los 7 módulos distintos de Insumos muestran "Próximamente".
- [x] Buscar "arriera" muestra INS-01, INS-03, INS-04, INS-12 e INS-15.
- [x] Buscar "lulo" muestra INS-02, INS-05 e INS-14.
- [x] El filtro "No usar" muestra exactamente INS-03, INS-07, INS-08, INS-09 e INS-15.
- [x] Con fecha 2026-12-14 y 30 días, INS-09, INS-10 e INS-11 aparecen como vencidos (terracota). INS-14 (`2026-12`) aparece como por vencer (ámbar).
- [x] Cambiar `diasPorVencer` a 365 marca además como por vencer a INS-12, INS-13, INS-19 e INS-20, sin recargar. INS-06 (`2027-12`) sigue vigente.
- [x] Sin archivos en `fotos/insumos/`, cada ficha muestra el ícono de reemplazo, sin imagen rota.
- [x] Crear un insumo propone el código `INS-24`. Guardarlo con un código repetido muestra un error y no guarda.
- [x] Subir una foto de 4000 px la guarda en IndexedDB con un lado mayor ≤ 1280 px. Se sigue viendo al recargar.
- [x] Arrastrar una imagen sobre la zona de foto la carga igual que el botón.
- [x] Eliminar pide confirmación en un modal propio. Al aceptar, el insumo y su foto desaparecen de IndexedDB.
- [x] Exportar JSON, borrar los datos del sitio e importar ese archivo restaura insumos, fotos y ajustes idénticos.
- [x] Importar un JSON con `app` distinto de `"raiz"` muestra un error y no cambia nada.
- [x] El CSV abierto en Excel (Colombia) muestra columnas separadas y tildes correctas.
- [x] `2` va a Insumos, `/` enfoca la búsqueda, `N` abre "nuevo" y `Esc` cierra la ficha. Escribir "2" en la búsqueda no cambia de módulo.
- [x] Todos los textos de la interfaz están en español de Colombia.
- [x] `README.md` explica cómo abrir, usar y respaldar la app sin conocimientos técnicos. `CLAUDE.md` describe la arquitectura y las convenciones vigentes del código.

## Decisiones

- **Sí:** dividir en varias specs. SPEC 01 es la base más Insumos. Ocho módulos en una spec no caben en un objetivo de una frase.
- **Sí:** IndexedDB para datos y fotos. **No:** localStorage, porque su límite de ~5 MB no aguanta fotos.
- **Sí:** semilla en `datos/insumos.js` como variable global. **No:** `fetch("datos/insumos.json")`, que el navegador bloquea en `file://`. **No:** servidor local, porque la app debe abrir con doble clic.
- **Sí:** las fotos de la semilla se referencian por ruta. **No:** copiarlas a IndexedDB, porque en `file://` el canvas queda bloqueado y no se pueden leer. Por eso el respaldo JSON no incluye esas fotos: viven en `fotos/insumos/`.
- **Sí:** 5 veredictos (`usar`, `ultimoRecurso`, `soloCasa`, `soloPotreros`, `noUsar`). El pedido inicial nombraba 3, pero los datos reales usan 5.
- **Sí:** cantidad como número + `unidad`, para que Aplicaciones pueda descontar después. **No:** texto libre.
- **Sí:** respaldo completo en JSON (exporta e importa) + CSV de Insumos solo para exportar. **No:** `.xlsx` real, porque exige librería. **No:** importar CSV en esta spec.
- **Sí:** el CSV usa UTF-8 con BOM y `;`. Así Excel en configuración regional de Colombia lo abre sin pasos extra.
- **Sí:** menú lateral en escritorio y barra inferior de 5 en celular. **No:** las dos a la vez.
- **Sí:** la importación reemplaza todo. **No:** fusionar, porque los conflictos por código complican sin necesidad.
- **Sí:** "AAAA-MM" vence el último día del mes. Es la lectura más conservadora de una etiqueta con solo mes y año.
- **Sí:** un solo `app.js`, como pidió el usuario, y aparte solo `datos/insumos.js`.
- **No:** fuentes web ni íconos por CDN, porque la app debe funcionar sin internet.
- **Sí:** `README.md` (uso) y `CLAUDE.md` (técnica) entran en esta spec, a pedido del usuario durante la implementación. Las specs futuras los actualizan cuando cambien el uso o la arquitectura.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El navegador borra IndexedDB (limpieza, poco espacio) | `navigator.storage.persist()` y respaldo JSON a un clic. La pantalla Respaldo muestra la fecha del último export. |
| Firefox restringe IndexedDB en `file://` o en modo privado | Probar en Chrome/Edge (navegador objetivo). Si falla la apertura, aviso fijo que explica que los cambios no se guardarán. |
| `datos/insumos.json` se edita y `datos/insumos.js` queda desactualizado | La semilla solo se usa en el primer arranque. Lo dice un comentario al inicio de `insumos.js`. |
| El respaldo JSON no trae las fotos de la semilla | Documentado: hay que copiar la carpeta `fotos/` junto con el JSON. |
| `app.js` crece demasiado con 8 módulos | Secciones comentadas por módulo desde esta spec. Partirlo es decisión de una spec futura. |

## Lo que **no** entra en esta spec

- Inicio, Árboles, Huerta, Animales, Aplicaciones, Cronograma y Visitas funcionales.
- Descuento de inventario por aplicaciones.
- Importar CSV y exportar `.xlsx`.
- Gráficos.
- Nube, sincronización y PWA.

Cada uno, si llega, va en su propia spec.

# SPEC 06 — Insumos por categoría, códigos nuevos y campos unificados

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02, SPEC 03, SPEC 04 y SPEC 05 (implementadas)
> **Fecha:** 2026-12-17
> **Objetivo:** Ordenar los insumos por categoría y subtipo, con códigos por categoría (`FIT-001`), y migrar los insumos actuales en su lugar sin perder ningún dato ni ninguna referencia.

## Lo que encontré al leer el proyecto

- **Los datos reales viven en el IndexedDB del Chrome del usuario (`file://`).** Ni el agente ni Claude in Chrome pueden abrirlos. Por eso la migración es código de la app, que corre la primera vez que se abre la versión nueva. Los registros que no están en la semilla, como "Gallinaza agrícola", solo se pueden ver en un respaldo exportado.
- **El código del insumo es la llave del almacén `insumos` (`keyPath: "codigo"`).** Cambiar el código obliga a escribir el registro con la llave nueva y borrar el de la llave vieja. Se hace en una sola transacción, con todos sus campos, su `creado` y su foto.
- **El código viejo aparece fuera de Insumos:**
  - `INSUMO_BANDA = "INS-01"` en `js/modulos/arboles/modelo.js`.
  - `codigoInsumo` en el almacén `aplicaciones`, que usan Árboles, Huerta y Animales (también las entradas de alimento de Animales, en `alimentos`).
  - Los ids de fotos `insumo:INS-NN` en el almacén `fotos`.
  - La ruta `foto` de cada insumo (`fotos/insumos/INS-NN.jpg`) y los archivos de esa carpeta.
  - Los textos `dondeSeUsa` y `comoAplicar` de la semilla, que nombran árboles e insumos por número.
  - Las pruebas, `datos/insumos.json`, `datos/insumos.js`, `datos/LEEME.md`, `README.md` y `CLAUDE.md`.
- **En la semilla, "Registro ICA" siempre está escrito dentro de "Registro".** Quitarlo no pierde datos.
- **"Texto de la etiqueta" es `vencimientoTexto`.** En la semilla casi siempre repite el vencimiento ("Agosto 2027"); la excepción es INS-16, con "Empacada 06/03/2025". En los datos reales (paso 1), el usuario lo usó en 7 insumos para la fecha de elaboración o el lote (INS-10, 14, 16, 18, 19, 20 y 24).
- **Datos reales del paso 1** (`C:\Users\Pc\Downloads\raiz-respaldo-2026-12-17.json`, versión 4): 23 insumos. Gallinaza es **INS-24** (con foto guardada `insumo:INS-24`). **INS-08 (Ácido sulfónico) fue borrado.** INS-21 se llama ahora "Mezcla Producción". Hay 3 aplicaciones (INS-01 ×2, INS-03) y ninguna entrada de alimento.
- **Las demás fechas de la app ya usan calendario (`type="date"`).** Solo el vencimiento de Insumos es texto, porque acepta `AAAA-MM`. En la semilla, 7 insumos tienen ese formato.
- **Hoy "Tipo" es una descripción libre** ("Fungicida químico sistémico"). La categoría y el subtipo ya cubren esa información, así que "Tipo" pasa a ser la forma física del producto.

## Alcance

**Entra:**

- Respaldo completo antes de migrar, de dos formas. El usuario lo exporta a mano en el paso 1, y la app descarga otro sola justo antes de migrar.
- Campos nuevos: `categoria` y `subtipo`. Los dos son obligatorios. No hay campo de estado: el veredicto ya dice si un insumo se usa (ver Decisiones).
- Código por categoría: prefijo y consecutivo de 3 dígitos (`FER-001`). Lo asigna la app y nunca se reutiliza.
- Migración automática de los insumos actuales según la tabla de esta spec. Los registros se modifican en su lugar y conservan todos sus datos.
- Cambio del código viejo por el nuevo en aplicaciones, alimento, fotos guardadas, rutas de foto, banda de Sáfertac, textos de la semilla y archivos de `fotos/insumos/`.
- "Registro ICA" desaparece y queda solo "Registro".
- "Texto de la etiqueta" se reemplaza por "Fecha de elaboración / lote", un campo de texto libre.
- Vencimiento con calendario: siempre día, mes y año (`AAAA-MM-DD`), y en pantalla `dd/mm/aaaa`.
- "Tipo" como selector con una lista fija.
- "Dónde se usa" con los códigos de árboles e insumos en lugar de números, y enlaces en la ficha.
- Lista agrupada por categoría, con un color y un ícono por categoría, y filtros por categoría, subtipo y veredicto.
- En el formulario, el subtipo cambia según la categoría.
- ALI y VET listos para Animales: en "Aplicar" de Animales, los insumos VET salen primero.
- Respaldo JSON versión 5, importación de respaldos viejos con la misma migración, y CSV de insumos con las columnas nuevas.

**Fuera de alcance (specs futuras):**

- Conectar el alimento de Animales con los insumos ALI (que la entrada de alimento ofrezca primero los ALI o descuente de la bodega).
- Cambiar la categoría de un insumo ya creado.
- Un campo de estado del insumo ("Activo", "No usar", "Para entregar"). Se quitó durante la implementación por ser redundante con el veredicto.
- Convertir en códigos los nombres genéricos de "Dónde se usa" ("Cítricos", "huerta", "potreros").
- Un selector múltiple de árboles y cultivos para "Dónde se usa".
- Calendario propio: se usa el `<input type="date">` del navegador.
- Cambiar otros campos de fecha de la app, que ya usan calendario.

## Modelo de datos

La base `raiz` **sigue en la versión 4**: no hay almacenes nuevos. Cambia la forma del registro de `insumos` y se agregan dos ajustes.

```js
const insumo = {
  codigo: "FIT-001",            // ^(FER|FIT|ALI|VET|DES|SEM)-\d{3}$ — antes INS-01
  categoria: "FIT",             // nuevo, obligatorio, no se cambia después de crear
  subtipo: "insecticida",       // nuevo, obligatorio, clave de SUBTIPOS[categoria]
  nombre: "Sáfertac",
  presentacion: "1 L · Sáfer Agrobiológicos",
  tipo: "adhesivo",             // antes texto libre; ahora clave de TIPOS_INSUMO o null
  veredicto: "usar",            // sin cambios
  composicion: "…",
  registro: "No requiere registro ICA (lo dice la etiqueta)",
  // registroIca: eliminado
  vencimiento: null,            // solo "AAAA-MM-DD" o null; ya no acepta "AAAA-MM"
  // vencimientoTexto: eliminado
  elaboracionLote: null,        // nuevo, texto libre: "Empacada 06/03/2025", "Lote L2025-034"
  paraQueSirve: "…", controlaPreviene: "…",
  dondeSeUsa: "Cítricos ARB-01, ARB-03, ARB-05, ARB-07, ARB-09, ARB-12 · aguacates ARB-08, ARB-14 · huerta (trampas)",
  dosis: "…", comoAplicar: "…", carenciaReentrada: "…", precauciones: "…",
  cantidadEnBodega: null, unidad: null, fechaCompra: null, precioCop: null, lugarCompra: null,
  notas: "Tipo anterior: Adhesivo atrapa insectos",
  foto: "fotos/insumos/FIT-001.jpg",
  fotoId: null, creado: "…", actualizado: "…"
};
```

Ajustes nuevos (almacén `ajustes`):

| Clave | Valor | Para qué |
| --- | --- | --- |
| `ultimosCodigosInsumo` | `{ FER: 8, FIT: 11, DES: 5 }` | El mayor número usado en cada categoría. Así, un código que se borró no se vuelve a dar |
| `migracionInsumos` | `"2026-12-17T10:00:00"` | Cuándo se migró. Si existe, la migración no vuelve a correr |

### Constantes (`js/modulos/insumos/modelo.js`)

```js
const CATEGORIAS = {
  FER: { nombre: "Fertilizantes y abonos", icono: "saco" },
  FIT: { nombre: "Fitosanitarios", icono: "gota" },
  ALI: { nombre: "Alimento animal", icono: "gallina" },
  VET: { nombre: "Salud animal", icono: "huella" },
  DES: { nombre: "Desinfección y control en casa", icono: "casa" },
  SEM: { nombre: "Semillas y material vegetal", icono: "brote" }
};
const SUBTIPOS = {
  FER: { quimico: "Químico", organico: "Orgánico", enmienda: "Enmienda" },
  FIT: { insecticida: "Insecticida", hormiguicida: "Hormiguicida", fungicida: "Fungicida", herbicida: "Herbicida", coadyuvante: "Coadyuvante" },
  ALI: { concentrado: "Concentrado", grano: "Grano", suplemento: "Suplemento", salMineral: "Sal mineral" },
  VET: { vacuna: "Vacuna", medicamento: "Medicamento", vitamina: "Vitamina", desparasitante: "Desparasitante" },
  DES: { desinfectante: "Desinfectante", insecticidaDomestico: "Insecticida doméstico", otro: "Otro" },
  SEM: { semilla: "Semilla", plantula: "Plántula", esqueje: "Esqueje" }
};
const TIPOS_INSUMO = {
  liquido: "Líquido", polvo: "Polvo", granulado: "Granulado", cebo: "Cebo",
  adhesivo: "Adhesivo, atrapa insectos", gelPasta: "Gel o pasta", aerosol: "Aerosol",
  tabletaBloque: "Tableta o bloque", inyectable: "Inyectable", pelletHarina: "Pellet o harina",
  abonoSolido: "Abono sólido", materialVivo: "Material vivo", otro: "Otro"
};
```

- **Orden de las categorías** en la lista y los filtros: FER, FIT, ALI, VET, DES, SEM.
- **Colores:** variables nuevas en `:root` (`css/base.css`): `--cat-fer: #8A6D3B`, `--cat-fit: #3E7C8C`, `--cat-ali: #C08A2E`, `--cat-vet: #9B4F6B`, `--cat-des: #5C6B7A` y `--cat-sem: #5E8C3A`. No se reutilizan los colores de los veredictos, para que una categoría no se confunda con un veredicto.
- **Ícono nuevo** en el sprite: `i-saco`, para FER. Los demás ya existen.
- **Código siguiente:** `siguienteCodigo(categoria, insumos, ultimosCodigos)` → el mayor entre los insumos de esa categoría y `ultimosCodigos[categoria]`, más 1, con 3 dígitos (`FIT-012`). Si pasa de 999, usa 4 dígitos.
- **Búsqueda:** `CAMPOS_BUSQUEDA` busca también en las etiquetas de la categoría, el subtipo y el tipo, no en sus claves.

## Migración

### Tabla (código viejo → nuevo · subtipo · tipo)

| Viejo | Palabra clave del nombre | Nuevo | Subtipo | Tipo | Etiqueta → elaboración |
| --- | --- | --- | --- | --- | --- |
| INS-01 | safertac | FIT-001 | insecticida | adhesivo | |
| INS-02 | alisin | FIT-002 | insecticida | liquido | |
| INS-03 | arrieritas | FIT-003 | hormiguicida | cebo | |
| INS-04 | trompa | FIT-004 | hormiguicida | cebo | |
| INS-05 | divino | FIT-005 | fungicida | liquido | |
| INS-06 | deltaforce | DES-001 | insecticidaDomestico | granulado | |
| INS-07 | cipermetrina | DES-002 | insecticidaDomestico | liquido | |
| INS-08 | acido sulfonico | DES-003 | otro | liquido | |
| INS-09 | creso | DES-004 | desinfectante | liquido | |
| INS-10 | potenzol 900 | FIT-006 | coadyuvante | liquido | sí |
| INS-11 | potenzol 3000 | FIT-007 | coadyuvante | liquido | |
| INS-12 | lorsban | FIT-008 | hormiguicida | polvo | |
| INS-13 | metsulfuron | FIT-009 | herbicida | granulado | |
| INS-14 | manzate | FIT-010 | fungicida | polvo | sí |
| INS-15 | arriera kill | FIT-011 | hormiguicida | liquido | |
| INS-16 | diatomeas | FER-001 | enmienda | polvo | sí |
| INS-17 | creolina | DES-005 | desinfectante | liquido | |
| INS-18 | lumus | FER-002 | organico | abonoSolido | sí |
| INS-19 | hidrofollaje | FER-003 | quimico | polvo | sí |
| INS-20 | forza | FER-004 | quimico | granulado | sí |
| INS-21 | mezcla | FER-005 | quimico | granulado | |
| INS-22 | urea | FER-006 | quimico | granulado | |
| INS-23 | triple 15 | FER-007 | quimico | granulado | |
| INS-24 | gallinaza | FER-008 | organico | abonoSolido | sí |

- **Cómo se reconoce cada registro:** por su código viejo, y además su nombre normalizado (`normalizar`) debe contener la palabra clave. La clave de INS-21 es "mezcla": sirve para el nombre de la semilla ("Mezcla granulada del vivero") y para el real ("Mezcla Producción").
- **Un código de la tabla que no está en los datos** (como INS-08 en los datos reales) no es un error: simplemente no se migra. Su código nuevo queda reservado y no se reutiliza (DES-003).
- **Registro desconocido:** un insumo que no está en la tabla, o cuyo nombre no coincide, **detiene toda la migración**. No se cambia nada. Un aviso fijo lista el código y el nombre de cada registro desconocido, y pide completar la tabla.
- **`ultimosCodigosInsumo`** queda en `{ FER: 8, FIT: 11, DES: 5 }` después de migrar, aunque falten registros de la tabla. Una instalación nueva lo guarda en `{ FER: 7, FIT: 11, DES: 5 }`: la semilla no trae Gallinaza y DES-003 queda reservado.

### Qué se hace con cada campo

| Campo | Regla |
| --- | --- |
| `codigo`, `categoria`, `subtipo`, `tipo` | Los de la tabla |
| `tipo` viejo (texto) | Se agrega al inicio de `notas` como `Tipo anterior: <texto>` (con un salto de línea si ya había notas) |
| `registroIca` | Si no es `null` y `registro` no lo contiene (`normalizar`), se agrega a `registro` como ` · ICA <número>`. Luego se elimina el campo |
| `vencimiento` `AAAA-MM` | Pasa al último día del mes: `2028-02` → `2028-02-29`, `2027-12` → `2027-12-31` |
| `vencimientoTexto` | Si la columna "Etiqueta → elaboración" dice "sí", o si no hay `vencimiento`, el texto (si lo hay) pasa a `elaboracionLote` (INS-16 de la semilla → "Empacada 06/03/2025"; INS-20 real → "03-08-2025 Lote 143"). En los demás se descarta porque repite el vencimiento. Luego se elimina el campo |
| `foto` | `fotos/insumos/INS-NN.jpg` → `fotos/insumos/<nuevo>.jpg` |
| `fotoId` | `insumo:INS-NN` → `insumo:<nuevo>`. El blob se copia con el id nuevo y se borra el viejo |
| `dondeSeUsa`, `comoAplicar` | Solo si el texto es **igual** al de la semilla, se reemplaza por el texto nuevo de la tabla siguiente. Si el usuario lo editó, se deja tal cual |
| `creado` | Sin cambios |
| `actualizado` | La hora de la migración |
| Los demás | Sin cambios |

Textos de la semilla que cambian:

| Insumo | Campo | Texto nuevo |
| --- | --- | --- |
| FIT-001 | `dondeSeUsa` | Cítricos ARB-01, ARB-03, ARB-05, ARB-07, ARB-09, ARB-12 · aguacates ARB-08, ARB-14 · huerta (trampas) |
| FIT-005 | `dondeSeUsa` | Tomate de árbol ARB-06 · lulo ARB-10 · tomate, uchuva, ají, pimentón, berenjena. No está para cítricos ni aguacate |
| DES-004 | `dondeSeUsa` | Ninguno. Lo reemplaza la creolina (DES-005) |
| FIT-010 | `dondeSeUsa` | Tomate, uchuva, lulo ARB-10, tomate de árbol ARB-06 · aguacates ARB-08, ARB-14 y mango · cebolla |
| FER-002 | `comoAplicar` | Rinde poco: reservarlo para trasplantes, semilleros y los árboles débiles (ARB-03, ARB-05, ARB-12). En la zona de goteo, tapado con hojarasca |

### Fuera del almacén `insumos`

- `aplicaciones`: cada `codigoInsumo` viejo pasa al nuevo, también en las aplicaciones de Árboles, Huerta y Animales.
- `alimentos`: lo mismo en las entradas de alimento que tengan `codigoInsumo`.
- `INSUMO_BANDA` pasa a `"FIT-001"`.
- `fotos/insumos/INS-NN.jpg` se renombran a mano, con el código nuevo, en el paso de la semilla. Son archivos que no se versionan.

### Cómo corre

1. `app.js`, después de sembrar, llama a `migrarInsumosSiHaceFalta()`. Si no queda ningún código `INS-` en `insumos`, `aplicaciones` ni `alimentos`, no hace nada. Si existe `migracionInsumos` pero aún queda alguno, por ejemplo uno escrito por otra pestaña vieja, vuelve a migrar.
2. Arma el plan con la función pura `planearMigracion(datos)` → `{ guardar, eliminar, ultimosCodigos, desconocidos }`.
3. Si hay `desconocidos`, muestra el aviso fijo y se detiene.
4. Si no hay, descarga un respaldo completo (`raiz-respaldo-antes-de-migrar-AAAA-MM-DD-HHMM.json`, en la carpeta de descargas del navegador) y aplica todo en **una sola transacción** con `cambiarVarios`, que es nueva en `base.js`. Esa transacción incluye `insumos`, `aplicaciones`, `alimentos`, `fotos` y `ajustes`.
5. Muestra un aviso: "Se migraron N insumos a los códigos nuevos. Quedó un respaldo en Descargas". Luego llama a `olvidarUrlFoto` para cada foto movida.

Una instalación nueva siembra la semilla, que ya viene con el formato nuevo, y guarda `migracionInsumos` sin migrar nada.

## Pantallas

### Lista (`#/insumos`)

- La lista se agrupa por categoría, en el orden fijo. Cada grupo tiene un encabezado con su ícono, su nombre y cuántos insumos tiene, y una franja a la izquierda con el color de su categoría. Una categoría sin insumos visibles no se muestra.
- Dentro de cada grupo, los insumos se ordenan por código.
- Cada fila y cada tarjeta muestran el código, el nombre, el subtipo, la etiqueta del tipo, el chip del veredicto y la insignia de vencimiento,, como hoy.
- Los filtros, en este orden:
  - el buscador;
  - chips de categoría ("Todas" y las 6, con su ícono y su color);
  - el selector de subtipo (solo aparece con una categoría elegida, y empieza en "Todos");
  - el selector de veredicto (antes eran chips);
  - el interruptor "Solo con alerta".
- Al cambiar de categoría, el subtipo vuelve a "Todos".

### Ficha (`#/insumos/FIT-001`)

- Arriba: categoría (ícono y nombre) y subtipo.
- Se muestran "Tipo" (su etiqueta), "Registro", "Vencimiento" (`dd/mm/aaaa`) y "Fecha de elaboración / lote".
- Ya no aparecen "Registro ICA" ni "Texto de la etiqueta".
- "Dónde se usa" convierte cada código que exista en un enlace:
  - `ARB-NN` → `#/arboles/ARB-NN`;
  - `CUL-NN` y `CAM-NN` → `#/huerta/…`;
  - `FER-`, `FIT-`, `ALI-`, `VET-`, `DES-` y `SEM-NNN` → `#/insumos/…`.
  - Un código que no existe queda como texto. Todo el texto pasa por `escaparHtml` antes de armar los enlaces.

### Formulario (`#/insumos/nuevo`, `#/insumos/FIT-001/editar`)

- **Categoría \***: selector. Al crear empieza sin elegir. Al editar se ve, pero no se puede cambiar.
- **Subtipo \***: selector. Se vuelve a llenar cuando cambia la categoría, y empieza sin elegir.
- **Código**: solo lectura. Al crear dice "Se asigna al guardar" mientras no hay categoría, y luego muestra el que propone (`FIT-012`). El código definitivo se calcula de nuevo al guardar.
- **Tipo**: selector con "Sin tipo" y `TIPOS_INSUMO`.
- **Registro**: un solo campo de texto. Desaparece "Registro ICA".
- **Vencimiento**: `<input type="date">`. Su ayuda dice "Si la etiqueta solo trae mes y año, elige el último día del mes".
- **Fecha de elaboración / lote**: texto libre, en lugar de "Texto de la etiqueta". Ayuda: "Tal como aparece en la etiqueta".
- **Dónde se usa (cultivos)**: texto. Ayuda: "Usa los códigos de los árboles y cultivos (ARB-01, CUL-03) para que queden enlazados".
- Errores nuevos:
  - "Elige una categoría."
  - "Elige un subtipo."
  - "Ese subtipo no es de la categoría elegida."
  - "Fecha no válida." (cuando el vencimiento no es `AAAA-MM-DD`).
- Al guardar un insumo nuevo, `ultimosCodigosInsumo[categoria]` se actualiza en la misma transacción.

### Animales: Aplicar

- El selector de insumo de "Aplicar" muestra dos grupos (`<optgroup>`): primero "Salud animal" (VET) y después "Otros insumos". Cada grupo va ordenado por nombre.
- Lo demás no cambia. El alimento de Animales no cambia en esta spec.

### Resumen en el encabezado (agregado durante la implementación)

Debajo del título de cada módulo, una franja de resumen: tarjetas pequeñas con un número, y en Insumos una barra con los colores de las categorías. Los números cuentan todo el módulo, no solo lo filtrado.

- **Insumos:**
  - Tarjetas **Vencidos** (terracota), **Por vencer** (ámbar) y **Último recurso**: al tocar una, la lista se filtra por ella; al tocarla de nuevo, se quita el filtro. La tarjeta del filtro activo queda marcada.
  - Tarjeta **Invertido en insumos**: la suma de `precioCop` de los que lo tienen, en pesos colombianos. No filtra; al pasar el mouse dice cuántos insumos tienen precio.
  - Barra de categorías: un tramo por categoría con insumos, de ancho proporcional y en su color, con el nombre y la cuenta. Al tocar un tramo se filtra por esa categoría.
  - Filtro nuevo en `pasaFiltros`: `vencimiento` (`"todos" | "vencido" | "porVencer"`). `resumirInsumos(filas)` (puro) da las cuentas y el valor de compra.
- **Árboles y Huerta:** tarjetas Bueno, Regular y Malo (de los activos, según la última revisión) y Con alerta. Cada una filtra la lista tocando el mismo control de su barra de filtros.
- **Animales** (solo para leer, porque la pantalla no tiene filtros): animales activos, huevos de los últimos 7 días (si algún lote anota huevos), días de alimento del lote que se acaba primero (si se sabe) y lotes con alerta.
- **Efectos:** los números suben de 0 a su valor al abrir la pantalla y la tarjeta se levanta un poco al pasar el mouse. Sin animación si el sistema pide reducir el movimiento.
- Componente común `js/componentes/resumen.js`, sin librerías.

## Persistencia y respaldo

- **JSON versión 5** (`RESPALDO_VERSION = 5`). Trae los insumos con la forma nueva y los ajustes `ultimosCodigosInsumo` y `migracionInsumos`.
- **Importar un respaldo de versión 1 a 4:** antes de `reemplazarTodo`, `prepararImportacion` le aplica `planearMigracion`. Si hay desconocidos, la importación no sigue y el aviso los lista. Las reglas de cada versión sobre qué se conserva siguen igual.
- `validarRespaldo` en versión 5 exige que cada insumo tenga `categoria` y `subtipo` válidos y un código con el formato nuevo.
- **CSV de insumos:**
  - Se quitan "Registro ICA" y "Vencimiento (etiqueta)".
  - Se agregan "Categoría", "Subtipo" y "Fecha de elaboración / lote".
  - "Tipo" lleva la etiqueta, no la clave.
  - El orden queda: Código, Nombre, Categoría, Subtipo, Presentación, Tipo, Veredicto…

## Archivos

| Archivo | Cambio |
| --- | --- |
| `js/modulos/insumos/modelo.js` | Constantes nuevas, `siguienteCodigo(categoria, …)`, `validarInsumo`, `pasaFiltros`, `fechaVencimiento` solo `AAAA-MM-DD` |
| `js/modulos/insumos/migracion.js` | **Nuevo, PURO:** `TABLA_MIGRACION`, `TEXTOS_SEMILLA`, `planearMigracion(datos, ahora)` |
| `js/modulos/insumos/repositorio.js` | Lee y guarda `ultimosCodigosInsumo` |
| `js/modulos/insumos/estado.js` | Filtros `categoria`, `subtipo` y `veredicto` |
| `js/modulos/insumos/filtros.js` | Chips de categoría y selectores |
| `js/modulos/insumos/lista.js` | Grupos por categoría |
| `js/modulos/insumos/ficha.js` | Campos nuevos y enlaces en "Dónde se usa" |
| `js/modulos/insumos/formulario.js` | Selectores, código automático, fecha con calendario |
| `js/modulos/insumos/enlaces.js` | **Nuevo:** `textoConEnlaces(texto, existentes)`. Si `ficha.js` cabe en 300 líneas, va dentro de `ficha.js` |
| `js/modulos/respaldo/migrar-insumos.js` | **Nuevo:** `migrarInsumosSiHaceFalta()` (respaldo previo, transacción y avisos) |
| `js/modulos/respaldo/respaldo-json.js` | Versión 5 y migración al importar versiones 1 a 4 |
| `js/modulos/respaldo/exportar-csv.js` | Columnas nuevas |
| `js/datos/base.js` | `cambiarVarios({ guardar: [...], eliminar: [...] })` en una sola transacción |
| `js/datos/semilla.js` | La semilla nueva ya trae la ruta `fotos/insumos/`. Guarda `migracionInsumos` y `ultimosCodigosInsumo` |
| `js/modulos/arboles/modelo.js` | `INSUMO_BANDA = "FIT-001"` |
| `js/modulos/animales/aplicacion.js` (o `componentes/aplicaciones.js`) | Grupo VET primero |
| `js/app.js` | Llama a `migrarInsumosSiHaceFalta()` después de sembrar |
| `datos/insumos.json`, `datos/insumos.js` | Formato y códigos nuevos (22 insumos: sin Gallinaza y sin el Ácido sulfónico, DES-003) |
| `fotos/insumos/*.jpg` | Renombradas con el código nuevo (no se versionan) |
| `css/base.css`, `css/modulos/insumos.css` | Variables `--cat-*`, grupos y chips de categoría |
| `index.html` | Símbolo `i-saco` y `<script>` de `migracion.js` y `migrar-insumos.js` |
| `pruebas/modelo-insumos.prueba.js`, `pruebas/migracion-insumos.prueba.js` (nueva), `pruebas/respaldo.prueba.js`, `pruebas/modelo-arboles.prueba.js`, `pruebas/index.html` | Códigos nuevos y pruebas de la migración |
| `CLAUDE.md`, `README.md`, `datos/LEEME.md` | Modelo, códigos, rutas de foto y tabla de specs |

## Plan de implementación

1. **Respaldo y revisión de los datos reales.** No se cambia código. El usuario abre la app y exporta el respaldo desde Respaldo. El archivo queda como `raiz-respaldo-2026-12-17.json` en Descargas, y el usuario dice la ruta exacta. El agente lee el respaldo y lista los insumos que no están en la tabla, con su código y su nombre. El usuario confirma el código viejo de Gallinaza y decide qué pasa con cualquier otro. La tabla de esta spec se actualiza antes de seguir.
2. **Modelo puro.** Constantes, `siguienteCodigo(categoria, insumos, ultimos)`, `validarInsumo` con los campos nuevos y `pasaFiltros` con los filtros nuevos. Se agregan sus pruebas. La pantalla todavía no los usa.
3. **Migración pura.** Se crea `js/modulos/insumos/migracion.js` con la tabla, los textos de la semilla y `planearMigracion`. Sus pruebas cubren:
   - los 23 de la semilla más una Gallinaza de ejemplo;
   - aplicaciones de árbol, cultivo y lote;
   - una entrada de alimento con insumo;
   - fotos guardadas;
   - un texto editado por el usuario, que no se toca;
   - un registro desconocido, que detiene todo.
4. **`cambiarVarios` y migración en el arranque.** Se crean `base.js` → `cambiarVarios` y `migrar-insumos.js`, y se agrega la llamada en `app.js`. En el mismo paso:
   - la semilla nueva (`datos/insumos.json` y `.js`, generada con `planearMigracion` y revisada);
   - `INSUMO_BANDA = "FIT-001"`;
   - el cambio de nombre de `fotos/insumos/`;
   - las pruebas existentes con los códigos nuevos.

   Desde aquí, la lista ya muestra los códigos nuevos.
5. **Respaldo versión 5 y CSV.** Exportar, validar e importar las versiones 1 a 4 con la migración, y las columnas nuevas del CSV. Se ajustan las pruebas de respaldo.
6. **Formulario.** Selectores de categoría, subtipo y tipo, código automático, un solo "Registro", vencimiento con calendario, "Fecha de elaboración / lote" y ayuda de "Dónde se usa".
7. **Ficha.** Categoría, subtipo y campos nuevos, y enlaces en "Dónde se usa".
8. **Lista y filtros.** Grupos por categoría, color e ícono (`i-saco`), chips de categoría, selectores de subtipo y veredicto.
9. **Animales.** Grupo "Salud animal" primero en el selector de "Aplicar".
10. **Documentación.** Se actualizan `CLAUDE.md` (modelo, constantes, estructura, respaldo versión 5 y tabla de specs), `README.md` y `datos/LEEME.md`.
11. **Resumen de Insumos.** Componente `resumen.js`, tarjetas y barra de categorías, filtro `vencimiento`, `resumirInsumos` y sus pruebas.
12. **Resumen de Árboles, Huerta y Animales.** La misma franja con los números de cada módulo, y documentación.

## Criterios de aceptación

Las pruebas fijan "hoy" en 2026-12-14, como las de Insumos.

**Respaldo y migración**

- [x] El paso 1 deja un respaldo exportado por el usuario, con su ruta escrita en la conversación, antes de cualquier cambio de código.
- [x] Al abrir la versión nueva con los datos viejos, se descarga `raiz-respaldo-antes-de-migrar-AAAA-MM-DD-HHMM.json` antes de migrar, y ese archivo se puede importar.
- [x] Después de migrar, hay los mismos insumos que antes, ni uno más ni uno menos. Cada uno tiene el código, el subtipo y el tipo de la tabla.
- [x] INS-01 queda como FIT-001, con el mismo `creado`, la misma dosis, las mismas precauciones y la misma foto.
- [x] Ningún registro de `insumos`, `aplicaciones` ni `alimentos` conserva un código `INS-`.
- [x] Ninguna foto guardada conserva un id `insumo:INS-`.
- [x] Una aplicación de banda de Sáfertac creada antes de migrar aparece en la ficha del árbol con el enlace a FIT-001.
- [x] Una banda nueva crea una aplicación de FIT-001.
- [x] La ficha de FIT-004 muestra la foto `fotos/insumos/FIT-004.jpg`.
- [x] Si un insumo no está en la tabla, no cambia ningún dato y un aviso fijo muestra su código y su nombre.
- [x] Al recargar después de migrar, la migración no vuelve a correr ni descarga otro respaldo.
- [x] Una instalación nueva, con el sitio borrado, siembra 22 insumos con códigos nuevos (sin DES-003) y no descarga ningún respaldo.
- [x] FIT-005 tiene vencimiento `2028-02-29` y la ficha muestra `29/02/2028`.
- [x] FER-001 tiene "Fecha de elaboración / lote" = "Empacada 06/03/2025" al migrar la semilla vieja, y "2025-03-06" en los datos reales.
- [x] En los datos reales, los 7 insumos marcados "sí" conservan su texto de etiqueta en "Fecha de elaboración / lote" (FER-004 → "03-08-2025 Lote 143", FER-008 → "17/12/2026").
- [x] Sin INS-08 en los datos, la migración no se detiene y el siguiente DES es DES-006.
- [x] FIT-002 tiene registro "ICA registro de venta 4356 · categoría IV" y no tiene `registroIca`.
- [x] FIT-001 tiene notas que empiezan con "Tipo anterior: Adhesivo atrapa insectos".
- [x] El `dondeSeUsa` de FIT-001 es el texto nuevo de la tabla.
- [x] Un `dondeSeUsa` que el usuario había editado queda tal cual.

**Códigos**

- [x] Un insumo nuevo de FIT recibe FIT-012, y uno de ALI recibe ALI-001.
- [x] Si se borra FIT-012 y se crea otro FIT, este recibe FIT-013.
- [x] Al editar un insumo, la categoría y el código no se pueden cambiar.

**Formulario**

- [x] Elegir FER deja en el subtipo solo Químico, Orgánico y Enmienda. Cambiar a VET deja solo Vacuna, Medicamento, Vitamina y Desparasitante.
- [x] Guardar sin categoría o sin subtipo muestra el error en ese campo y no guarda.
- [x] El vencimiento se elige con el calendario del navegador. Una fecha incompleta muestra "Fecha no válida." y no guarda.
- [x] "Tipo" es un selector con las 13 opciones de `TIPOS_INSUMO` y "Sin tipo".
- [x] En el formulario y en la ficha ya no existen "Registro ICA" ni "Texto de la etiqueta".

**Lista y ficha**

- [x] Con los datos reales, la lista muestra los grupos FER (8 con Gallinaza), FIT (11) y DES (4, sin DES-003), en ese orden, cada uno con su ícono y su color. No aparecen ALI, VET ni SEM.
- [x] Con el filtro FIT y el subtipo "Hormiguicida", la lista muestra FIT-003, FIT-004, FIT-008 y FIT-011.
- [x] Con el veredicto "No usar", la lista muestra FIT-003, FIT-011, DES-002 y DES-004.
- [x] Buscar "hormiguicida" encuentra los 4 hormiguicidas.
- [x] En la ficha de FIT-001, "ARB-08" es un enlace que abre la ficha del árbol ARB-08.
- [x] En la ficha de DES-004, "DES-005" es un enlace a la creolina.
- [x] En el celular (iframe de 390 px), los grupos y los filtros se ven sin desplazamiento horizontal.

**Respaldo, CSV y Animales**

- [x] El JSON exportado tiene `version: 5` e insumos con `categoria` y `subtipo`, sin `estado`.
- [x] Importar el respaldo de versión 4 del paso 1 deja los mismos datos que la migración automática.
- [x] El CSV de insumos trae las columnas Categoría, Subtipo y "Fecha de elaboración / lote", y no trae "Registro ICA".
- [x] En "Aplicar" de un lote, el selector muestra primero el grupo "Salud animal" y después "Otros insumos".

**Resumen en el encabezado**

- [x] Con la semilla y "hoy" en 2026-12-14, la barra de Insumos muestra FER 7, FIT 11 y DES 4, en sus colores.
- [x] Tocar "Vencidos" deja en la lista solo los vencidos; tocarla otra vez los muestra todos.
- [x] Tocar "Último recurso" pone ese veredicto en el selector y filtra la lista.
- [x] Tocar el tramo FIT de la barra marca el chip "Fitosanitarios" y filtra la lista.
- [x] Tocar "Regular" en Árboles marca el chip "Regular" y deja solo esos árboles; "Con alerta" activa "Solo con alerta".
- [x] En Animales, con un lote de 60 gallinas, 40 kg de alimento y 6 kg por día, la franja dice 60 animales y los días que alcanza el alimento.
- [x] En el celular (390 px) la franja no causa desplazamiento horizontal en ningún módulo.

**General**

- [x] `pruebas/index.html` dice "✓ N de N pruebas pasan".
- [x] `index.html` abre en Chrome sin errores en la consola.
- [x] Ningún archivo de `js/` pasa de ~300 líneas.

## Decisiones

- **Sí:** migración automática al abrir, con respaldo previo descargado. El usuario no puede olvidarla y siempre queda una copia.
- **No:** botón de migrar en Respaldo. Obliga a la app a convivir con dos formatos hasta que se pulse.
- **Sí:** cambiar la llave del registro con escribir y borrar en una sola transacción. IndexedDB no permite cambiar la llave en su lugar. Se conserva todo el contenido y el `creado`, así que para el usuario es el mismo registro.
- **Sí:** un registro desconocido detiene toda la migración. El usuario pidió que no se toque lo que no está en la tabla, y una migración a medias dejaría dos formatos de código.
- **Sí:** reconocer cada registro por su código y por una palabra de su nombre. Evita migrar a ciegas un INS-05 que el usuario hubiera reemplazado.
- **Sí:** la categoría no se cambia después de crear. Así el código y la categoría nunca se contradicen. Si quedó mal, se elimina y se crea de nuevo.
- **Sí:** `ultimosCodigosInsumo` en ajustes, para que un código borrado no se reutilice.
- **No:** un campo de estado (Activo, No usar, Para entregar) junto al veredicto. Se planeó y se quitó durante la implementación, a pedido del usuario: el veredicto ya dice si un insumo se usa. En la semilla, los cuatro que iban a tener estado "No usar" o "Para entregar" ya tienen el veredicto "No usar". En los datos reales, Arrieritas (FIT-003) y Arriera Kill (FIT-011) tienen el veredicto "Usar": la migración no lo cambia, y el usuario lo corrige en la app si hace falta. Lo de entregar queda escrito en "Cómo aplicar" ("Entregar en Campo Limpio", "Entregar como residuo químico").
- **Sí:** la lista corta y simple de tipos (opción A), con dos agregados: "Abono sólido", porque Lumus y Gallinaza no caben en las otras, y "Gel o pasta". "Tableta o bloque" sirve también para la sal mineral y "Material vivo" para SEM.
- **No:** las listas con siglas de etiqueta (EC, SL, WG…). Son más exactas, pero más difíciles de leer.
- **Sí:** el tipo viejo pasa a Notas. No se pierde nada.
- **Sí:** "Fecha de elaboración / lote" es un solo campo de texto, como lo pidió el usuario.
- **No:** dos campos (fecha con calendario y lote).
- **Sí:** el vencimiento `AAAA-MM` pasa al último día del mes. Hoy ya vencía ese día, así que las alertas no cambian y queda un solo formato.
- **Sí:** "Dónde se usa" sigue como texto, con códigos y enlaces. Conserva las notas ("solo con prueba previa").
- **No:** selector múltiple de árboles y cultivos.
- **Sí:** solo se reescriben los textos de la semilla que el usuario no ha editado. Un texto editado puede tener información que la tabla no conoce.
- **Sí:** las categorías usan colores propios (`--cat-*`), no los de los veredictos. El color de un veredicto ya tiene significado en la lista.
- **Sí:** el veredicto pasa de chips a selector. Las categorías se quedan con los chips, porque son el filtro principal y dos filas de chips no caben en el celular.
- **Sí:** ALI y VET existen desde ya, y VET sale primero en "Aplicar". La conexión del alimento con ALI va en otra spec.
- **No:** subir `BASE_VERSION`. No hay almacenes nuevos.
- **Sí:** respaldo versión 5. Cambió la forma del insumo.

- **Sí (ajustes pedidos durante la implementación):** en la ficha y el formulario, Veredicto junto a Registro, Composición a todo lo ancho y las dos fechas juntas; más aire en el encabezado de la ficha. Fuera de Insumos: el menú lateral ya no muestra los números 1–8; los atajos siguen funcionando y el número sale al pasar el mouse. El contador del encabezado de Insumos, Árboles, Huerta y Animales es una cápsula con el número destacado y el nombre de lo que cuenta ("23 productos", "4 de 23 productos"), con `htmlContador` (`js/componentes/contador.js`).

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| La migración falla a mitad de camino | Todo va en una sola transacción de `cambiarVarios`: o se aplica completa o no cambia nada. Además, queda el respaldo descargado antes |
| El navegador bloquea la descarga automática del respaldo | Si `descargar` falla, la migración no corre y el aviso pide exportar desde Respaldo. Además, el respaldo manual del paso 1 ya existe |
| Gallinaza u otro registro no se reconoce | El paso 1 lee el respaldo real antes de escribir código. Si aun así aparece uno, la migración se detiene y lo lista |
| Las fotos de disco no se renombran en otro equipo | Las fotos no van al repositorio. Si falta una, la ficha muestra el ícono de reemplazo, como hoy |
| Otra pestaña abierta con la versión vieja escribe con códigos `INS-` | El aviso de base bloqueada no aplica, porque la base no cambia de versión. Por eso el aviso final de la migración pide cerrar y reabrir las otras pestañas de Raíz. Lo escrito después con `INS-` se puede migrar de nuevo, porque la migración corre mientras quede algún código `INS-` |
| El calendario del navegador muestra el formato según el idioma del sistema | En Chrome con español de Colombia se ve `dd/mm/aaaa`. La ficha y la lista siempre muestran `dd/mm/aaaa` con `formatearFecha` |

## Lo que **no** entra en esta spec

- Conectar el alimento de Animales con los insumos ALI.
- Cambiar la categoría de un insumo ya creado.
- Códigos para los nombres genéricos de "Dónde se usa" y un selector múltiple.
- Un calendario propio y cambios en las demás fechas de la app.
- Descontar de la bodega, que corresponde a Aplicaciones.

Cada uno, si llega, va en su propia spec.

## Preguntas abiertas

Ninguna. El paso 1 las resolvió (2026-12-17):

- Gallinaza es INS-24 → FER-008.
- INS-21 se reconoce por "mezcla".
- INS-08 fue borrado: DES-003 queda reservado y sale de la semilla nueva.
- El texto de etiqueta de INS-10, 14, 16, 18, 19, 20 y 24 pasa a "Fecha de elaboración / lote".

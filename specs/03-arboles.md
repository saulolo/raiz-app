# SPEC 03 — Módulo Árboles

> **Estado:** Implementado
> **Depende de:** SPEC 01 y SPEC 02 (ambas implementadas)
> **Fecha:** 2026-12-15
> **Objetivo:** Llevar los 14 frutales en Raíz, con su estado, revisiones, tratamientos y alertas, para saber cada día qué árbol hay que atender.

## Lo que encontré al leer el proyecto

Estos puntos no coinciden con el pedido o condicionan el diseño:

- **Inicio todavía no funciona.** `#/inicio` muestra "Próximamente". Hoy solo están completos Insumos y Respaldo. Esta spec no depende de Inicio.
- **`arboles.json` no trae `especie`, `notas`, fecha de siembra ni plagas activas.** Trae `nombre`, `variedad`, `estadoDetalle`, `prioridad`, `alturaCm`, `diagnostico`, `tratamiento`, `ultimaRevision` y `proximaRevision`. La sección [Migración](#migración-desde-arbolesjson) dice qué se hace con cada campo.
- **El estado y la urgencia son datos distintos:** `estado` (bueno, regular, malo) y `prioridad` (normal, alta, urgente). Se conservan los dos.
- **El árbol 7 no es urgente en el archivo:** tiene prioridad `alta`. Esta spec sigue tu pedido y lo pasa a `urgente`.
- **`tratamiento` es lo que se recomienda hacer, no lo que ya se hizo.** Se muestra como "Manejo recomendado" y no entra al historial de tratamientos.
- **No hay fechas de bandas.** La app empieza sin bandas registradas.
- **Cada navegador tiene su propia base y no hay sincronización.** Por ahora no importa: Raíz se usa en un solo equipo, el computador, abierta desde la carpeta local.

## Alcance

**Entra:**

- Lista con tabla (escritorio) y tarjetas (celular), buscador, filtros por estado y especie, e interruptor "Solo con alerta".
- Ficha con foto grande, datos, historial de revisiones, historial de tratamientos e insumos aplicados con enlace a Insumos.
- Revisión rápida en pocos toques o clics. Se diseña para el computador y se adapta a pantallas pequeñas, para cuando la app pase al celular.
- Registro de tratamientos: con un insumo o como labor (poda, plateo…).
- Seguimiento de las bandas de Sáfertac.
- Alertas y contador naranja en el ítem Árboles.
- Crear, editar, dar de baja y reactivar árboles.
- Semilla de los 14 frutales, también para quien ya usa la app con sus insumos.
- Árboles, revisiones y tratamientos en el respaldo JSON, y un CSV de árboles.
- Copia de lo que hay en la app antes de importar cualquier respaldo.

**Fuera de alcance (specs futuras):**

- Descontar de la bodega lo que se gasta en un tratamiento. Corresponde a Aplicaciones.
- Pantalla Aplicaciones, Cronograma e Inicio con resumen.
- Usar Raíz en el celular (cómo abrirla allá), sincronizar equipos y combinar respaldos.
- Notificaciones del sistema, mapa de la finca, cosechas, códigos QR y gráficos.
- Mostrar en la ficha de un insumo los árboles donde se aplicó.

## Modelo de datos

La base `raiz` sube de la versión 1 a la **2**. Se agregan tres almacenes y no se toca ninguno de los existentes.

| Almacén nuevo | `keyPath` | Contenido |
| --- | --- | --- |
| `arboles` | `codigo` | Datos fijos del árbol |
| `revisiones` | `id` | Cada visita al árbol |
| `aplicaciones` | `id` | Cada tratamiento hecho |

```js
const arbol = {
  codigo: "ARB-05",            // único, formato ARB-NN; el mismo de la placa
  nombre: "Naranjo",           // nombre común, obligatorio
  especie: "naranjo",          // clave de ESPECIES, obligatoria
  variedad: "Naranja dulce, variedad por confirmar (falta fruto)",
  ubicacion: "Junto a la cerca de madera y malla",
  fechaSiembra: null,          // "AAAA-MM-DD", "AAAA-MM" o null
  alturaCm: 130,               // entero > 0 o null
  diagnostico: "…",
  tratamiento: "…",            // en pantalla: "Manejo recomendado"
  notas: "Inventario del 03/12/2026: ~1,30 m, injertado.",
  foto: "fotos/arboles/ARB-05.jpg",
  fotoId: null,                // "arbol:ARB-05" si se subió desde la app
  baja: null,                  // o { fecha: "2026-12-15", motivo: "Se secó" }
  creado: "2026-12-15T10:00:00",
  actualizado: "2026-12-15T10:00:00"
};

const revision = {
  id: "ARB-05:2026-12-15T10:00:00", // código + momento de creación
  codigoArbol: "ARB-05",
  fecha: "2026-12-15",
  estado: "malo",              // "bueno" | "regular" | "malo"
  prioridad: "urgente",        // "normal" | "alta" | "urgente"
  plagas: ["arriera", "pulgon"], // claves de PLAGAS; [] = sin plaga
  otraPlaga: null,             // texto libre si se marca "Otra"
  banda: null,                 // null | "puesta" | "bien" | "cambiada" | "quitada"
  nota: null,
  fotoId: null,                // "revision:<id>"
  proximaRevision: "2026-12-19", // o null
  origen: "app",               // "app" | "inventario" | "alta"
  creado: "2026-12-15T10:00:00"
};

// Mismos campos que propone datos/LEEME.md para Aplicaciones, más id, labor, revisionId y creado
const aplicacion = {
  id: "APL:2026-12-15T10:00:00:ARB-05",
  fecha: "2026-12-15",
  arbolOCultivo: "ARB-05",
  codigoInsumo: "INS-01",      // null si es una labor
  labor: null,                 // "Poda", "Plateo"… null si es con insumo
  plagaOMotivo: "Arriera",
  dosisUsada: null,            // texto que escribe el usuario
  cantidadGastada: null,
  unidad: null,                // UNIDADES de Insumos
  aguaLitros: null,
  quienAplico: null,
  observaciones: null,
  revisionId: null,            // revisión que la creó (bandas), o null
  creado: "2026-12-15T10:00:00"
};
```

### Lo que se calcula y no se guarda

- **Estado, prioridad, plagas activas y próxima revisión de un árbol son los de su última revisión.** La última es la de `fecha` mayor; si empatan, la de `creado` mayor. Así la lista nunca contradice el historial.
- **Banda:** se recorren las revisiones por fecha.
  - `puesta` y `cambiada` reinician la fecha de cambio y la de revisión.
  - `bien` reinicia solo la de revisión.
  - `quitada` deja el árbol sin banda.
- **Alertas y próxima tarea:** ver [Alertas](#alertas).

### Constantes (`js/modulos/arboles/modelo.js`)

| Constante | Valores |
| --- | --- |
| `ESTADOS` | Bueno, Regular, Malo |
| `PRIORIDADES` | Normal, Alta, Urgente |
| `ESPECIES` | Limón, Naranjo, Mandarina, Guayabo, Aguacate, Lulo, Tomate de árbol, Papayo, Plátano, Otra |
| `PLAGAS` | Arriera, Otras hormigas, Pulgón, Minador, Picudo, Cucarroncito, Ácaros, Escamas, Mosca blanca, Barrenador, Manchas u hongos, Otra |
| `LABORES` | Poda, Plateo, Abono, Tutor, Limpieza, Control manual, Otra |
| `DIAS_REVISION` | urgente 4, alta 7, normal 14 |
| `DIAS_REVISAR_BANDA` | 3 |
| `DIAS_CAMBIAR_BANDA` | 30 |

Los días de `DIAS_REVISION` salen del inventario: los árboles urgentes tienen 4 días entre fechas, casi todos los de prioridad alta 7 y casi todos los normales 14.

Se mantienen las convenciones de `CLAUDE.md`: claves en español, `null` si falta el dato, fechas ISO locales y pantalla en formato colombiano.

## Migración desde `arboles.json`

1. Se completa `datos/arboles.json` con `especie`, `plagasActivas`, `fechaSiembra: null` y `notas`. También se limpian los nombres según la tabla de abajo. Lo que estaba entre paréntesis en el nombre pasa a `notas`.
2. Se crea `datos/arboles.js` con el mismo contenido: `const ARBOLES_SEMILLA = [ … ];`. No se puede usar `fetch()` en `file://`.
3. Al arrancar, si no existe el ajuste `semillaArbolesCargada`, se siembran los 14 árboles. Este ajuste es aparte de `semillaCargada`, para que también funcione en navegadores que ya tienen insumos.
4. Por cada árbol se crea una revisión con `origen: "inventario"`.

| Campo de `arboles.json` | Destino |
| --- | --- |
| `codigo`, `nombre`, `especie`, `variedad`, `ubicacion`, `fechaSiembra`, `alturaCm`, `diagnostico`, `tratamiento`, `notas`, `foto` | Árbol, igual |
| `numero` | No se guarda: sale del código |
| `estado`, `prioridad`, `plagasActivas`, `proximaRevision` | Revisión del inventario |
| `ultimaRevision` | `fecha` de esa revisión (2026-12-03) |
| `estadoDetalle` | `nota` de esa revisión |

| Código | Nombre limpio | Especie | Plagas activas | Pasa a notas |
| --- | --- | --- | --- | --- |
| ARB-01 | Limón aguardientero | Limón | — | — |
| ARB-02 | Guayabo | Guayabo | — | — |
| ARB-03 | Limón mandarino | Limón | — | adulto, ~3,5 m |
| ARB-04 | Guayabo | Guayabo | Cucarroncito | — |
| ARB-05 | Naranjo | Naranjo | Arriera, Pulgón | ~1,30 m, injertado |
| ARB-06 | Tomate de árbol | Tomate de árbol | — | ~50 cm, ~2 meses |
| ARB-07 | Limón Tahití | Limón | Arriera | ~1,50 m, injertado |
| ARB-08 | Aguacate | Aguacate | — | ~1,20 m, injertado |
| ARB-09 | Mandarina | Mandarina | — | ~70 cm, ~2 meses |
| ARB-10 | Lulo | Lulo | — | ~1 m |
| ARB-11 | Plátano | Plátano | — | ~1,70 m |
| ARB-12 | Naranjo Washington | Naranjo | Arriera | ombligona |
| ARB-13 | Papayo | Papayo | — | ~1,30 m, ~3 meses |
| ARB-14 | Aguacate | Aguacate | — | ~1,20 m |

Solo se marca como activa la plaga que el inventario da por presente, más la arriera del árbol 7, que `datos/LEEME.md` cuenta entre los más afectados. Lo que dice "posible", "sospecha" o "por confirmar" queda en el diagnóstico.

## Pantallas

### Rutas

| Ruta | Pantalla |
| --- | --- |
| `#/arboles` | Lista |
| `#/arboles/ARB-05` | Ficha |
| `#/arboles/nuevo` | Formulario nuevo |
| `#/arboles/ARB-05/editar` | Formulario de edición |
| `#/arboles/ARB-05/revisar` | Revisión rápida |
| `#/arboles/ARB-05/tratar` | Registrar tratamiento |

Un código o una acción que no existe redirige a `#/arboles`. Todo lo que no es la lista abre en el panel: lateral en escritorio y pantalla completa en celular.

### Lista

- **Tabla:** foto, código, nombre (con la ubicación debajo), estado, última revisión y próxima tarea. Orden por código.
- **Estado:** chip de color. Si la prioridad es urgente, lleva al lado una insignia "Urgente".
- **Próxima tarea:** texto y fecha, por ejemplo "Revisar árbol · 17/12/2026". Atrasada en terracota, para hoy en ámbar, futura sin color.
- **Tarjeta en celular:** los mismos datos y un botón "Revisar" de ancho completo.
- **Buscador:** sin tildes ni mayúsculas. Recorre código, nombre, especie, variedad, ubicación, diagnóstico, notas y plagas activas. No recorre el manejo recomendado: allí "arriera" aparece como precaución en árboles sanos.
- **Filtro de estado:** chips Todos, Bueno, Regular, Malo y Dados de baja.
- **Filtro de especie:** lista desplegable con las especies que existen.
- **"Solo con alerta":** igual que en Insumos.
- Los filtros se combinan y se mantienen al volver de la ficha. Los árboles dados de baja solo salen con su filtro y no suman en "N de 14".

### Ficha

En este orden:

1. Encabezado con el código, "Editar" y "Dar de baja".
2. Foto grande, nombre, chip de estado, insignia de urgente y plagas activas.
3. Alertas del árbol, una por línea.
4. Botones "Revisar" y "Registrar tratamiento".
5. **Datos:** especie, variedad, ubicación, fecha de siembra, altura y notas.
6. **Diagnóstico y manejo:** diagnóstico y manejo recomendado.
7. **Banda de Sáfertac:** fecha en que se puso, última revisión y próximo cambio, o "Sin banda".
8. **Insumos aplicados:** un renglón por insumo con enlace a `#/insumos/INS-NN`, número de veces y última fecha. Si el insumo ya no existe, se muestra el código sin enlace y "ya no está en Insumos".
9. **Revisiones:** de la más reciente a la más antigua, con fecha, estado, plagas, banda, nota y foto.
10. **Tratamientos:** de lo más reciente a lo más antiguo, con fecha, insumo o labor, motivo y dosis usada.

Cada revisión y cada tratamiento se puede eliminar con confirmación. La revisión del inventario o de alta no se elimina, porque el árbol quedaría sin estado.

### Revisión rápida

Una sola pantalla con botones de al menos 44 px de alto y "Guardar" siempre visible abajo:

1. **Estado:** tres botones. Viene marcado el de la última revisión.
2. **Plaga vista:** chips que se marcan y desmarcan. Vienen marcadas las activas. "Sin plaga" las desmarca todas y "Otra" abre un campo de texto.
3. **Banda de Sáfertac:** no viene nada marcado, para no dar por revisada una banda que no se miró.
   - Con banda: "Sigue bien", "La cambié", "La quité".
   - Sin banda: "Puse banda".
4. **Prioridad:** tres botones, con la actual marcada.
5. **Foto** (opcional): se arrastra o se elige un archivo; en un celular, el mismo botón ofrece la cámara. Se reduce como las demás fotos de la app.
6. **Nota** (opcional).
7. **Más opciones** (cerrado): fecha de la revisión (hoy por defecto, nunca futura) y próxima revisión. La próxima se calcula con `DIAS_REVISION` y se puede cambiar o vaciar.

Al guardar se vuelve a la ficha, con la revisión nueva de primera. Si todo sigue igual, desde la ficha son **dos clics**: "Revisar" y "Guardar". En pantallas pequeñas, la tarjeta de la lista tiene su propio botón "Revisar".

"Puse banda" y "La cambié" crean también una aplicación de INS-01 (Sáfertac) con motivo "Arriera". Si se borra la revisión, se borra esa aplicación.

### Registrar tratamiento

- Se elige "Con insumo" o "Labor".
- **Con insumo:** lista de Insumos con su veredicto. Al elegir uno se muestra, solo para leer, la dosis y las precauciones **de la etiqueta**. La app no calcula ni llena la dosis usada.
- Si el insumo está en "No usar" o vencido, sale una advertencia. No impide guardar, porque el registro debe reflejar lo que pasó.
- **Labor:** se elige de `LABORES`.
- Campos: fecha (hoy por defecto), motivo, dosis usada, cantidad gastada, unidad, litros de agua, quién aplicó y observaciones. Solo son obligatorios la fecha y el insumo o la labor.
- Un texto fijo aclara: "Esto no descuenta de la bodega".

### Crear, editar y dar de baja

- **Crear:** propone el código siguiente al mayor, contando los dados de baja (`ARB-15`). Pide estado, prioridad y plagas, y con eso crea la primera revisión (`origen: "alta"`).
- **Editar:** cambia los datos del árbol y su foto. No cambia el código ni el estado; un texto enlaza a "Revisar" para eso.
- **Dar de baja:** modal propio con el motivo (obligatorio) y la fecha. El árbol sale de la lista, de las alertas y del contador, y conserva su historial. Su código no se reutiliza.
- **Reactivar:** botón en la ficha de un árbol dado de baja.

### Diseño

- Se usa la paleta de `css/base.css` y los mismos componentes de Insumos. No hay colores nuevos.

| Valor | Variable |
| --- | --- |
| Bueno | `--hoja` |
| Regular | `--ambar` |
| Malo, urgente, atrasada | `--terracota` |
| Para hoy | `--ambar` |

- Una foto que falta muestra el ícono de árbol, no el de frasco.
- Se diseña primero para escritorio. Hasta 768 px, la tabla pasa a tarjetas y el panel ocupa toda la pantalla, como en Insumos.

## Alertas

| Alerta | Cuándo | Deja de salir |
| --- | --- | --- |
| Urgente | La prioridad es `urgente` | Con una revisión que baje la prioridad |
| Revisión | `proximaRevision` es hoy o ya pasó | Con una revisión nueva |
| Revisar banda | Pasaron 3 días o más desde la última vez que se miró | Con "Sigue bien", "La cambié" o "La quité" |
| Cambiar banda | Pasaron 30 días o más desde que se puso o se cambió | Con "La cambié" o "La quité" |

- Si toca cambiar la banda, no se muestra además "Revisar banda".
- **Próxima tarea:** la de fecha más cercana entre revisar el árbol, revisar la banda y cambiar la banda. Si empatan, gana cambiar banda y luego revisar árbol.
- **Contador del menú:** número de **árboles** activos con al menos una alerta, no número de alertas. Es el mismo criterio de Insumos. Se ve en el menú lateral y en la barra del celular.
- Se refresca en cada cambio de ruta y cuando cambian `arboles` o `revisiones`.

## Persistencia y respaldo

- **Misma capa de Insumos:** `Raiz.datos` sobre IndexedDB, con memoria de respaldo si no abre.
- **Función nueva `guardarVarios([{ almacen, registro }])`:** escribe en una sola transacción. Una revisión toca hasta tres almacenes (foto, revisión y aplicación) y no puede quedar a medias. `eliminarVarios` hace lo mismo al borrar.
- **Fotos:** van al almacén `fotos`, con ids `arbol:…` y `revision:…`.
- **Paso a la versión 2 con otra pestaña abierta:** hoy ese caso deja la app en memoria con un aviso genérico. El aviso pasa a decir "Cierra las otras pestañas de Raíz y recarga".
- **Respaldo JSON `version: 2`:** agrega `arboles`, `revisiones` y `aplicaciones`.
- **Los respaldos de versión 1 se siguen importando.** Como no traen árboles, reemplazan insumos, fotos de insumos y ajustes, y dejan los árboles, su historial y sus fotos como están. El resumen lo avisa antes de confirmar.
- **Copia antes de importar**, con cualquier versión de respaldo:
  1. El resumen del archivo avisa que se reemplazará lo que hay. Su botón dice "Guardar copia y continuar".
  2. La app descarga lo que hay en ese momento como `raiz-respaldo-antes-de-importar-AAAA-MM-DD-HHMM.json`. Es un respaldo normal, que se puede volver a importar.
  3. Un segundo aviso dice el nombre del archivo, pide comprobar que está en Descargas y ofrece "Reemplazar todo" o "Cancelar". Hace falta porque el navegador no le confirma a la app que la descarga se guardó.
  4. Si la copia no se puede crear, no se importa nada.
- **CSV nuevo `raiz-arboles-AAAA-MM-DD.csv`:** una fila por árbol, incluidos los dados de baja, con su estado actual, última revisión y próxima tarea. Mismo formato del CSV de Insumos. Se agrega `raiz-arboles-*.csv` a `.gitignore`, porque son datos personales.

## Archivos

**Nuevos:**

```
datos/arboles.js
js/componentes/ficha.js          dato y grupoFicha (salen de insumos/ficha.js)
js/modulos/arboles/
  modelo.js                      PURO: constantes, última revisión, banda, alertas, próxima tarea,
                                 código siguiente, validaciones, filtros
  repositorio.js                 lectura y escritura en la base, fotos, contar alertas
  estado.js                      filtros activos
  lista.js  filtros.js  ficha.js  historial.js
  formulario.js                  crear y editar
  revision.js                    revisión rápida
  tratamiento.js                 registrar tratamiento
  baja.js                        dar de baja y reactivar
  pantalla.js                    rutas, contador y atajos
css/modulos/arboles.css
pruebas/modelo-arboles.prueba.js
```

**Cambian:**

| Archivo | Cambio |
| --- | --- |
| `index.html`, `pruebas/index.html` | Cargar los archivos nuevos en orden |
| `js/datos/base.js` | Versión 2, tres almacenes, `guardarVarios`, `eliminarVarios` |
| `js/datos/semilla.js` | Sembrar árboles con su propio ajuste |
| `js/app.js` | Aviso de base bloqueada por otra pestaña |
| `js/nucleo/fechas.js` | `sumarDias` y `diasEntre` |
| `js/componentes/foto.js`, `zona-foto.js` | Ícono y texto alternativo por parámetro |
| `js/ui/atajos.js` | Atajos por módulo. Hoy `/` y `N` son globales de Insumos |
| `js/modulos/insumos/*` | Usar las piezas compartidas, sin cambio visible |
| `js/modulos/respaldo/*` | Versión 2, importar versión 1, copia antes de importar, CSV de árboles |
| `css/componentes.css`, `css/modulos/insumos.css` | Mover a componentes los estilos de lista, filtros y ficha que se comparten |
| `datos/arboles.json`, `datos/LEEME.md` | Campos nuevos y nombres limpios |
| `pruebas/respaldo.prueba.js` | Casos de versión 1 y 2 |
| `.gitignore`, `README.md`, `CLAUDE.md` | CSV de árboles, uso y arquitectura |

Árboles lee los insumos con `Raiz.datos.listar("insumos")` y las constantes puras de `Raiz.insumos.modelo`. Respaldo lee las de `Raiz.arboles.modelo`. Se respeta la regla de que los módulos no se llaman entre sí.

## Plan de implementación

Cada paso deja la app funcionando y se puede guardar en un commit propio.

1. **Piezas compartidas.** Mover los estilos comunes y `ficha.js` a componentes, poner parámetros en `foto.js` y `zona-foto.js`, y hacer los atajos por módulo. Prueba manual: Insumos se ve y funciona igual.
2. **Modelo puro y pruebas.** Agregar `sumarDias` y `diasEntre`, crear `modelo.js` y sus pruebas con "hoy" fijo. Prueba: `pruebas/index.html` en verde.
3. **Base versión 2.** Almacenes nuevos, `guardarVarios`, `eliminarVarios` y el aviso de pestaña bloqueada. Prueba manual: una base con insumos editados los conserva.
4. **Semilla.** Completar `arboles.json`, crear `arboles.js` y sembrar. Prueba manual: 14 árboles y 14 revisiones; recargar no los duplica.
5. **Respaldo versión 2.** Exportar e importar los almacenes nuevos, aceptar la versión 1 y guardar la copia antes de importar. Va antes de las pantallas para que ningún dato nuevo quede sin respaldo.
6. **Lista.** `repositorio.js`, `estado.js`, `lista.js` y `pantalla.js`, que reemplaza "Próximamente".
7. **Buscador, filtros y atajos** `/` y `N` dentro de Árboles.
8. **Ficha** con datos, banda, insumos aplicados e historiales.
9. **Revisión rápida** con foto y banda.
10. **Contador del menú** y alertas en la ficha.
11. **Registrar tratamiento**, y eliminar revisiones y tratamientos.
12. **Crear y editar** árboles, con foto.
13. **Dar de baja y reactivar.**
14. **CSV de árboles** y línea en `.gitignore`.
15. **Documentación:** `README.md`, `CLAUDE.md` y `datos/LEEME.md`.

Si prefieres entregas más cortas, el corte natural es después del paso 10: hasta ahí ya puedes revisar árboles y ver alertas.

## Criterios de aceptación

Los que dependen de la fecha usan **hoy = 2026-12-15** y la semilla recién cargada.

**Datos**

- [x] Abrir `index.html` con doble clic, sin internet, no muestra errores en la consola.
- [x] En un navegador que ya tenía insumos aparecen 14 árboles, ARB-01 a ARB-14, y los insumos no cambian.
- [x] Recargar no duplica árboles ni revisiones.
- [x] Cada árbol empieza con una revisión del 03/12/2026.

**Lista**

- [x] `#/arboles` muestra "14 de 14" y las columnas foto, código, nombre, estado, última revisión y próxima tarea.
- [x] Filtro Malo: ARB-05 y ARB-12. Filtro Regular: ARB-02, ARB-03, ARB-04 y ARB-08. Filtro Bueno: los otros 8.
- [x] Especie Aguacate: ARB-08 y ARB-14.
- [x] Buscar "arriera" muestra ARB-03, ARB-05, ARB-07 y ARB-12. Buscar "gallinera" muestra ARB-10 y ARB-11.
- [x] "Solo con alerta" muestra ARB-02, 03, 04, 05, 07, 08, 12 y 14.
- [x] Abrir una ficha y volver conserva la búsqueda y los filtros.
- [x] Sin el archivo de la foto se ve el ícono de árbol, no una imagen rota.

**Revisión y alertas**

- [x] El contador de Árboles marca 8 en el menú lateral y en la barra del celular.
- [x] Con todo igual, se guarda una revisión desde la ficha con dos clics.
- [x] En 390 px de ancho, la lista, la ficha y la revisión se usan sin desplazamiento horizontal, y la tarjeta tiene el botón "Revisar".
- [x] Recién sembrada, ninguna ficha tiene banda: todas dicen "Sin banda" y no hay alertas de banda.
- [x] Revisar ARB-02 sin cambiar la prioridad (alta) deja la próxima revisión en 22/12/2026 y baja el contador a 7.
- [x] Revisar ARB-05 sin bajar la prioridad deja la próxima revisión en 19/12/2026 y el contador no baja.
- [x] "Puse banda" en ARB-05 muestra la próxima tarea "Revisar banda · 18/12/2026" y el cambio para el 14/01/2027.
- [x] Esa banda aparece en los tratamientos de ARB-05 como Sáfertac, con un enlace que abre `#/insumos/INS-01`.
- [x] Guardar una revisión sin tocar la banda no reinicia los días de la banda.
- [x] Una revisión con foto la muestra en el historial después de recargar.
- [x] Registrar una revisión con fecha anterior a la última no cambia el estado actual del árbol.
- [x] Eliminar la última revisión devuelve el árbol al estado de la anterior.

**Tratamientos**

- [x] Elegir INS-04 muestra la dosis de la etiqueta y deja vacía la dosis usada.
- [x] Elegir un insumo "No usar" muestra una advertencia y permite guardar.
- [x] Guardar un tratamiento no cambia `cantidadEnBodega` del insumo.

**Crear, editar y dar de baja**

- [x] "Nuevo árbol" propone ARB-15. Un código repetido muestra un error y no guarda.
- [x] Dar de baja exige un motivo. El árbol sale de la lista y del contador, y aparece en "Dados de baja" con su historial.
- [x] Con ARB-15 dado de baja, el siguiente código propuesto es ARB-16.
- [x] Reactivar lo devuelve a la lista.

**Respaldo**

- [x] Exportar, borrar los datos del sitio e importar restaura árboles, revisiones, tratamientos y fotos idénticos.
- [x] Importar un respaldo de versión 1 reemplaza los insumos y no cambia los árboles, su historial ni sus fotos.
- [x] Al importar, se descarga primero la copia `raiz-respaldo-antes-de-importar-…json`, y los datos no cambian hasta aceptar el segundo aviso.
- [x] Cancelar en cualquiera de los dos avisos deja todos los insumos, árboles y fotos como estaban.
- [x] Importar esa copia devuelve la app a como estaba antes de importar.
- [x] El CSV de árboles abre en Excel (Colombia) con columnas y tildes correctas.

**Sin regresiones**

- [x] `/` y `N` actúan sobre Árboles cuando se está en Árboles y sobre Insumos en las demás pantallas.
- [x] Insumos se ve y se comporta igual que antes.
- [x] `pruebas/index.html` pasa completo y ningún archivo de `js/` supera las 300 líneas.

## Decisiones

- **Sí:** el estado del árbol sale de su última revisión. **No:** guardarlo también en el árbol, porque los dos datos terminarían contradiciéndose.
- **Sí:** los tratamientos van en un almacén `aplicaciones` con los campos de `datos/LEEME.md`. Cuando llegue ese módulo, los encuentra ahí. **No:** un historial propio de Árboles, que obligaría a migrarlo después.
- **Sí:** la banda se maneja dentro de la revisión. Quien mira la banda ya está frente al árbol. **No:** un registro aparte, que duplicaría los toques.
- **Sí:** mirar la banda también cuenta como revisión del árbol y mueve su próxima fecha.
- **Sí:** revisar la banda cada 3 días, el máximo de tu rango "2–3 días", para no llenar de alertas.
- **Sí:** un árbol se da de baja. **No:** borrarlo, porque se pierde el historial y la placa queda sin dueño. Uno creado por error se da de baja con ese motivo.
- **Sí:** días de revisión y de banda como constantes. **No:** ajustes en pantalla hasta que haga falta cambiarlos.
- **Sí:** importar respaldos de versión 1 sin tocar los árboles. **No:** rechazarlos, porque son los únicos que tienes hoy.
- **Sí:** el computador es el equipo principal y el único por ahora. **No:** sincronizar o combinar respaldos en esta spec; queda para una versión futura.
- **Sí:** copia automática antes de importar, con un segundo aviso. **No:** importar apenas se lanza la descarga, porque la app no puede saber si se guardó.
- **Sí:** la app arranca sin bandas. Se registran al instalarlas, empezando por los árboles 5, 7 y 12. **No:** sembrar bandas con fechas supuestas.
- **Sí:** las dudas quedan al final de este documento y no en una ronda previa de preguntas, como pediste.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Importar un respaldo viejo borra lo registrado después | Copia automática y segundo aviso antes de reemplazar. |
| Abrir `index.html` como archivo en un celular puede no cargar los `css/` y `js/` | No afecta esta versión. Se comprueba cuando la app pase al celular. |
| Muchas fotos de revisión vuelven pesado el respaldo JSON | La foto es opcional y se reduce. Respaldo ya muestra cuántas fotos hay. |
| Con varias bandas, el contador queda encendido casi siempre | Cuenta árboles, no alertas. Si aun así cansa, se cambia `DIAS_REVISAR_BANDA`. |
| La versión nueva se abre con otra pestaña vieja abierta | Aviso que pide cerrar las otras pestañas y recargar. |

## Lo que **no** entra en esta spec

- Descuento de bodega y pantalla Aplicaciones.
- Inicio con resumen y Cronograma.
- Uso en el celular, sincronización entre equipos y combinación de respaldos.
- Notificaciones, mapa, cosechas, QR y gráficos.

Cada uno, si llega, va en su propia spec.

## Preguntas

**Resueltas (2026-12-15)**

- **Equipo principal:** el computador, con Raíz abierta desde la carpeta local. Por ahora no hay celular.
- **Bandas:** la app arranca sin bandas y se registran al instalarlas, empezando por los árboles 5, 7 y 12. Si alguna ya está puesta, se registra con "Puse banda" y su fecha real en "Más opciones".
- **Ubicación de la spec:** `specs/03-arboles.md`, junto a las demás.

**Abiertas**

Todas tienen una propuesta que ya está en la spec. Aprobar la spec es aceptarlas.

1. **¿El árbol 7 es urgente?** El archivo dice `alta`. Propuesta: `urgente`, como dijiste.
2. **¿Están bien las plagas activas de la tabla de migración?** Revisa sobre todo el 3 (el archivo dice "arriera o picudo") y el 4.
3. **¿Sirven estos días entre revisiones: urgente 4, alta 7, normal 14?** Los deduje del inventario.
4. **¿Sabes la fecha de siembra de alguno?** Propuesta: dejarlas vacías. El inventario da edades aproximadas de los árboles 2, 6, 9 y 13.
5. **¿Basta con el CSV de árboles, o quieres también uno con el historial de revisiones?** Propuesta: solo árboles; el historial completo va en el JSON.

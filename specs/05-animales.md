# SPEC 05 — Módulo Animales

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02 y SPEC 03 (implementadas) y SPEC 04 (aprobada, en implementación)
> **Fecha:** 2026-12-16
> **Objetivo:** Llevar los animales de la finca por lotes en Raíz, con sus movimientos, salud, huevos, alimento y tareas, para saber cada día cuántos hay y qué toca hacer.

## Lo que encontré al leer el proyecto

- **La Huerta (SPEC 04) no está terminada.** Animales usa sus piezas y sube la base desde su versión 3. Esta spec se implementa cuando la 04 esté en `main`.
- **No hay datos de animales.** `datos/LEEME.md` solo habla de un corral en construcción para 60 gallinas, siempre en galpón. El módulo arranca vacío.
- **Ningún insumo es alimento, vacuna ni medicamento.** Por eso se puede elegir un insumo o escribir el nombre del producto.
- **Ningún módulo descuenta de la bodega.** Animales tampoco lo hace.
- **El almacén `aplicaciones` sirve para los lotes.** Su campo `arbolOCultivo` acepta el código de un lote.
- **El almacén `tareas` también sirve, con un cuidado.** En Huerta, `referencia: null` significa "toda la huerta". Las tareas generales de Animales necesitan su propia marca.
- **Importar un respaldo de versión 3 reemplazaría todas las tareas y aplicaciones.** Sin una regla especial, borraría las de Animales. Ver [Persistencia y respaldo](#persistencia-y-respaldo).

## Alcance

**Entra:**

- Lotes de cualquier especie. Un animal solo, como el conejo, es un lote de 1.
- Entradas y salidas: compras, nacimientos, regalos, muertes, ventas, consumo en casa y pérdidas.
- Traslado de animales entre lotes de la misma especie.
- Cantidad actual calculada con los movimientos.
- Revisión rápida del lote: estado, prioridad, síntomas, animales afectados, foto y nota.
- Vacunas, medicamentos y otros productos aplicados, con fecha opcional de la próxima dosis.
- Días de retiro de huevos y de carne, escritos por el usuario, con sus avisos.
- Huevos por día y lote, con porcentaje de postura y promedio de 7 días.
- Alimento: ración diaria, entradas de alimento, conteo de lo que queda y fecha hasta la que alcanza.
- Valor en pesos, opcional, en compras, ventas y entradas de alimento.
- Recordatorios de revisar, próxima dosis y anotar los huevos, y tareas escritas con repetición opcional.
- Terminar y reabrir lotes.
- Contador en el ítem Animales, respaldo JSON versión 4 y CSV de animales.

**Fuera de alcance (specs futuras):**

- Descontar de la bodega el alimento o los productos aplicados. Corresponde a Aplicaciones.
- Recordatorio de comprar alimento. La fecha se ve en la ficha, pero no genera alerta.
- Ficha por animal: sexo, peso, padres o número de identificación.
- Venta de huevos, totales de dinero, balances y ganancias.
- Huevos por tamaño y varias recogidas en un mismo día.
- Planes de vacunación sugeridos, diagnósticos y raciones recomendadas.
- Gráficos, buscador y notificaciones del sistema.
- Pantallas Aplicaciones, Cronograma e Inicio.

## Modelo de datos

La base `raiz` sube de la versión 3 a la **4**. Se agregan cinco almacenes y no se toca ninguno de los existentes.

| Almacén nuevo | `keyPath` | Contenido |
| --- | --- | --- |
| `lotes` | `codigo` | Un grupo de animales de una especie |
| `movimientos` | `id` | Cada entrada, salida o traslado |
| `revisionesLote` | `id` | Cada revisión de un lote |
| `posturas` | `id` | Los huevos de un lote en un día |
| `alimentos` | `id` | Cada entrada de alimento y cada conteo de lo que queda |

```js
const lote = {
  codigo: "LOT-01",              // único, formato LOT-NN, asignado por la app
  nombre: "Gallinas del galpón", // obligatorio
  especie: "gallina",            // clave de ESPECIES_ANIMALES
  otraEspecie: null,             // texto, obligatorio si especie es "otra"
  raza: null,
  lugar: "Galpón",
  fechaNacimiento: null,         // "AAAA-MM-DD" aproximada, o null; nunca futura
  anotarHuevos: true,            // si se registra su postura
  raciones: [                    // ordenadas por desde, una por fecha; [] = sin ración
    { desde: "2026-12-16", kgDia: 6 }
  ],
  notas: null,
  fotoId: null,                  // "lote:LOT-01"
  cierre: null,                  // o { fecha, motivo, nota }; motivo: clave de MOTIVOS_CIERRE_LOTE
  creado: "2026-12-16T10:00:00",
  actualizado: "2026-12-16T10:00:00"
};

const movimiento = {
  id: "MOV:2026-12-16T10:00:00:LOT-01",
  codigoLote: "LOT-01",          // en un traslado, el lote de origen
  loteDestino: null,             // "LOT-02" solo en un traslado
  fecha: "2026-12-16",           // nunca futura
  tipo: "compra",                // clave de TIPOS_MOVIMIENTO
  cantidad: 60,                  // entero > 0
  causa: null,                   // texto; solo en "muerte" y "perdida"
  valorCop: null,                // total en pesos, ≥ 0; solo en "compra" y "venta"
  nota: null,
  inicial: true,                 // el que se creó con el lote
  creado: "2026-12-16T10:00:00"
};

const revisionLote = {
  id: "LOT-01:2026-12-16T10:00:00",
  codigoLote: "LOT-01",
  fecha: "2026-12-16",
  estado: "regular",             // ESTADOS de Árboles
  prioridad: "alta",             // PRIORIDADES de Árboles
  problemas: ["respiratorio"],   // claves de PROBLEMAS_ANIMALES; [] = sin problemas
  otroProblema: null,
  afectados: 3,                  // entero > 0 o null
  nota: null,
  fotoId: null,                  // "revisionLote:<id>"
  proximaRevision: "2026-12-19", // o null
  origen: "app",                 // "app" | "alta"
  creado: "2026-12-16T10:00:00"
};

const postura = {
  id: "LOT-01:2026-12-16",       // uno por lote y día
  codigoLote: "LOT-01",
  fecha: "2026-12-16",
  cantidad: 45,                  // todos los recogidos, entero ≥ 0
  rotos: 2,                      // incluidos en cantidad, o null
  nota: null,
  creado: "2026-12-16T10:00:00",
  actualizado: "2026-12-16T10:00:00"
};

const alimento = {
  id: "ALI:2026-12-16T10:00:00:LOT-01",
  codigoLote: "LOT-01",
  fecha: "2026-12-16",           // nunca futura
  tipo: "entrada",               // "entrada" | "conteo"
  kg: 40,                        // > 0 en una entrada; ≥ 0 en un conteo
  codigoInsumo: null,            // solo en "entrada": un insumo o un nombre escrito
  producto: "Concentrado ponedoras",
  valorCop: null,                // solo en "entrada"
  nota: null,
  creado: "2026-12-16T10:00:00"
};
```

**Aplicaciones:** se reutiliza el almacén `aplicaciones`. `arbolOCultivo` lleva `LOT-NN` y se agregan estos campos. Los demás módulos no los llevan, y leerlos ausentes equivale a `null`.

| Campo | Contenido |
| --- | --- |
| `clase` | Clave de `CLASES_APLICACION` |
| `producto` | Nombre escrito si no se eligió un insumo. Va uno de los dos: `codigoInsumo` o `producto` |
| `diasRetiroHuevos` | Entero ≥ 0 o `null` |
| `diasRetiroCarne` | Entero ≥ 0 o `null` |
| `proximaDosis` | `"AAAA-MM-DD"` posterior a la fecha de la aplicación, o `null` |

**Tareas:** se reutiliza el almacén `tareas`, con dos precisiones:

- El código es `TAN-NN`, no `TAR-NN`. Así no choca con las de Huerta al importar respaldos viejos.
- `referencia` lleva `LOT-NN`, o `"animales"` si es de todos. Nunca `null`, que es de Huerta.

### Lo que se calcula y no se guarda

- **Cantidad en un día:** entradas menos salidas con fecha hasta ese día inclusive. Un traslado resta en el origen y suma en el destino.
- **La cantidad nunca queda negativa en ningún día.** Se comprueba al registrar, al corregir y al eliminar un movimiento, en los dos lotes si es un traslado.
- **Estado, prioridad, problemas y próxima revisión:** salen de la última revisión, igual que en Árboles.
- **Edad:** desde `fechaNacimiento`, en semanas hasta completar un año y después en años y meses.
- **Porcentaje de postura:** huevos del día entre la cantidad de animales de ese día.
- **Promedio de 7 días:** de los días anotados entre hoy y los 6 anteriores. Un día sin anotar no cuenta como cero.
- **Retiro de huevos y de carne:** la mayor `fecha` más sus días de retiro, por separado. Ese día ya se puede consumir.
- **El retiro viaja con los animales.** Un lote que recibe un traslado hereda el retiro que el lote de origen tenía vigente ese día, también si ese lo había heredado.
- **Alimento que queda**, día por día:
  1. Cada entrada suma sus kilos el día de su fecha.
  2. Cada día resta la ración vigente, también el día de la entrada. Nunca baja de cero.
  3. Un conteo reemplaza la cuenta con lo que queda al terminar ese día. Una entrada de la misma fecha suma encima solo si se registró después del conteo.
- **Alcanza hasta:** el último día con la ración completa. Sin ración o sin entradas no se muestra.
- **Gramos por animal:** ración entre la cantidad actual.

### Constantes (`js/modulos/animales/modelo.js`)

| Constante | Valores |
| --- | --- |
| `ESPECIES_ANIMALES` | Gallina, Pollo, Codorniz, Pato, Pavo, Conejo, Curí, Cerdo, Cabra, Oveja, Vaca, Caballo, Otra. Cada una con singular, plural y si es ave |
| `TIPOS_MOVIMIENTO` | Entradas: Ya estaban, Compra, Nacimiento, Regalo recibido, Otra entrada. Salidas: Muerte, Venta, Consumo en casa, Pérdida o robo, Regalo entregado, Otra salida. Además, Traslado |
| `PROBLEMAS_ANIMALES` | Decaimiento, Respiratorio, Diarrea, Ácaros o piojos, Parásitos internos, Picaje, Pérdida de plumas o pelo, Heridas o cojera, Huevos blandos o sin cáscara, Baja de postura, No come, Otro |
| `CLASES_APLICACION` | Vacuna, Medicamento, Desparasitante, Vitaminas, Desinfección, Otro |
| `MOTIVOS_CIERRE_LOTE` | Se acabó el lote, Registrado por error, Otro |
| `DIAS_REVISION_ANIMALES` | urgente 1, alta 3, normal 7 |
| `DIAS_PROXIMOS` | 7, el de Huerta |

Agregar una especie es agregar un renglón a `ESPECIES_ANIMALES`. Ninguna regla depende de una especie concreta. Que sea ave solo decide si "Anotar huevos" viene marcado al crear y qué ícono se usa sin foto.

`ESTADOS` y `PRIORIDADES` se toman de `Raiz.arboles.modelo`. Las reglas puras de tareas se toman de `Raiz.huerta.modelo`. Se mantienen las convenciones de `CLAUDE.md`.

## Pantallas

### Rutas

| Ruta | Pantalla |
| --- | --- |
| `#/animales` | Lotes y "Lo que toca hacer" |
| `#/animales/nuevo` | Formulario de lote |
| `#/animales/tareas` | Todas las tareas de Animales |
| `#/animales/tarea-nueva`, `#/animales/tarea-nueva/LOT-01` | Formulario de tarea, con su lote elegido en el segundo caso |
| `#/animales/LOT-01` | Ficha del lote |
| `#/animales/LOT-01/editar` | Edición del lote |
| `#/animales/LOT-01/huevos` | Anotar huevos |
| `#/animales/LOT-01/mover` | Entrada, salida o traslado |
| `#/animales/LOT-01/revisar` | Revisión rápida |
| `#/animales/LOT-01/aplicar` | Vacuna, medicamento u otro producto |
| `#/animales/LOT-01/alimento` | Ración, entrada de alimento o conteo |
| `#/animales/TAN-01/editar` | Edición de la tarea |

- Un código o una acción que no existe redirige a `#/animales`. Todo lo que no es la pantalla principal abre en el panel.
- Un lote terminado solo permite ver la ficha y reabrirlo.
- `/huevos` solo vale si el lote tiene `anotarHuevos`.

### Pantalla principal

1. **Encabezado:** "Animales", total por especie ("58 gallinas · 1 conejo") y botones "+ Nuevo lote" y "+ Tarea".
2. **Lo que toca hacer:** lo atrasado, lo de hoy y lo de los próximos 7 días, en ese orden.
   - Cada renglón muestra qué es, el lote, la fecha y un botón con su acción: "Anotar", "Aplicar", "Revisar" o "Hecha".
   - Un lote urgente sin nada atrasado ni para hoy sale de primero como "Lote urgente". El recordatorio de huevos no lo quita.
   - Sin pendientes dice "No hay nada pendiente esta semana".
   - Un enlace lleva a todas las tareas.
3. **Lotes:** una tarjeta por lote activo, por código.
   - Foto, nombre, especie, cantidad, chip de estado, insignia "Urgente" y próxima tarea.
   - Si anota huevos: los de hoy, o "Sin anotar hoy", y el promedio de 7 días.
   - Si tiene ración y entradas: "Alimento hasta el 21/12/2026".
   - Con retiro vigente: "No consumir huevos hasta el 26/12/2026" en terracota.
   - Botones "Anotar huevos", si aplica, y "Revisar".
4. **Lotes terminados:** al final, en un bloque cerrado. Solo aparece si hay alguno.

**Sin lotes:** un texto explica qué es un lote y que un animal solo también lo es, con el botón "Crear el primer lote".

### Ficha del lote

1. Encabezado con el código, "Editar" y "Terminar lote".
2. Foto, nombre, cantidad, estado, insignia de urgente y problemas activos.
3. Alertas y retiros vigentes, por separado para huevos y carne.
4. Botones "Anotar huevos", "Entrada o salida", "Revisar", "Aplicar" y "Alimento".
5. **Datos:** especie, raza, lugar, edad y notas.
6. **Huevos:** hoy, porcentaje de postura, promedio de 7 días, total del mes y los últimos 30 días anotados, con "Ver todos".
7. **Alimento:** ración, gramos por animal, gasto estimado en 30 días, lo que queda, hasta cuándo alcanza, e historial de entradas y conteos. Un texto dice que es un estimado.
8. **Entradas y salidas:** totales por tipo y lista. Un traslado muestra el otro lote con enlace.
9. **Tareas** del lote y enlace "+ Tarea".
10. **Vacunas y tratamientos**, con enlace a `#/insumos/INS-NN` si salió de Insumos.
11. **Revisiones.**

- El bloque Huevos sale si el lote tiene `anotarHuevos` o ya tiene registros.
- Todo registro de las listas se puede eliminar con confirmación, salvo el movimiento inicial y la revisión de alta.
- Eliminar un movimiento que dejaría una cantidad negativa muestra un aviso y no cambia nada.
- Un traslado solo se puede eliminar si los dos lotes están activos.

### Formularios

- **Lote nuevo:**
  - Nombre, especie (con "Otra" se escribe el nombre), raza, lugar, nacimiento aproximado, "Anotar huevos", foto y notas.
  - Cantidad, cómo llegaron ("Ya estaban" por defecto), fecha y, en una compra, valor. Con eso se crea el movimiento inicial.
  - Estado, prioridad y problemas vienen en Bueno, Normal y Sin problemas. Con eso se crea la primera revisión (`origen: "alta"`), con la fecha de hoy.
  - Lote, movimiento, revisión y foto se guardan en una sola transacción.
- **Editar lote:** corrige sus datos y los del movimiento inicial. La especie no se puede cambiar si el lote tiene traslados. No cambia el estado; un texto enlaza a "Revisar".
- **Terminar lote:** modal con motivo, fecha y nota opcional. Con animales todavía en el lote solo acepta "Registrado por error"; con otro motivo pide registrar antes la salida. "Reabrir" lo deshace.

### Anotar huevos

- Fecha (hoy por defecto, nunca futura), huevos recogidos, rotos y nota. Solo la cantidad es obligatoria, y cero es válido.
- Si el día ya está anotado, el formulario trae esos datos y guardar los corrige. No se crea un segundo registro.
- Más huevos que animales muestra una advertencia y permite guardar.
- Durante el retiro de huevos sale una advertencia con el producto y la fecha. Permite guardar, porque los huevos sí se recogieron.
- Desde la ficha son dos clics y un número: "Anotar huevos", la cantidad y "Guardar".

### Entrada o salida

- Se elige "Entrada", "Salida" o "Traslado" y después el tipo.
- Campos: fecha (hoy por defecto, nunca futura), cantidad, causa, valor y nota. Causa y valor solo aparecen en los tipos que los usan.
- **Traslado:** lista de los demás lotes activos de la misma especie. Si no hay, lo explica y no deja guardar.
- Una cantidad mayor que la disponible en esa fecha muestra un error y no guarda.
- "Venta", "Consumo en casa" y "Regalo entregado" durante el retiro de carne muestran una advertencia. No impiden guardar.
- Si la salida deja el lote en cero, aparece marcada la opción "Terminar el lote". El movimiento y el cierre se guardan juntos.

### Revisar

Igual que en Árboles, sin la banda. "Problemas" reemplaza a las plagas, y al marcar alguno aparece "¿Cuántos afectados?", opcional y nunca mayor que la cantidad del lote en esa fecha. La próxima revisión sale de `DIAS_REVISION_ANIMALES` y se puede cambiar o vaciar. La app no diagnostica.

### Aplicar

- **Clase**, y **"¿Qué se aplicó?"**: "De Insumos" o "Otro producto", donde se escribe el nombre.
- Con un insumo se muestran, solo para leer, la dosis, las precauciones y la carencia de la etiqueta, y las advertencias de "No usar" y vencido.
- Campos: fecha, motivo, dosis usada, cantidad gastada, unidad, quién aplicó y observaciones.
- **"Días sin consumir huevos"** y **"Días sin consumir carne":** vacíos y opcionales. La ayuda dice "Escribe los de la etiqueta o los que dio el veterinario. La app no los calcula". El de huevos solo aparece si el lote los anota.
- **"Próxima dosis":** fecha opcional.
- Un texto fijo aclara: "Esto no descuenta de la bodega".

### Alimento

Una pantalla con tres opciones:

| Opción | Campos |
| --- | --- |
| Entró alimento | Fecha, insumo o nombre escrito, kilos, valor y nota. Trae el producto de la última entrada |
| Quedan X kg | Fecha y kilos que quedan al terminar ese día |
| Cambiar la ración | Kilos al día para todo el lote y desde qué fecha, nunca futura |

- Cambiar la ración agrega un renglón a `raciones` y no altera el gasto de los días anteriores. Si ya hay una ración de esa fecha, la reemplaza.
- La cuenta de kilos es una sola por lote, aunque cambie de producto.
- Un texto fijo aclara: "Esto no descuenta de la bodega".

### Tareas

Mismo funcionamiento de Huerta: texto, fecha, "Repetir cada __ días", a qué corresponde (todos los animales o un lote) y "Hecha". Las tareas de un lote terminado no salen en pendientes ni en alertas, y vuelven si se reabre.

### Diseño

- Misma paleta y mismos componentes de Árboles y Huerta, sin colores nuevos.
- Sin foto, las aves usan el ícono `gallina` y los demás uno nuevo, `huella`.
- Se diseña primero para escritorio. Hasta 768 px, las tarjetas van en una columna y el panel ocupa toda la pantalla.
- Atajo `N` (lote nuevo) dentro de Animales.

## Alertas

| Alerta | Cuándo | Deja de salir | Suma al contador |
| --- | --- | --- | --- |
| Urgente | La prioridad es `urgente` | Con una revisión que la baje | Sí |
| Próxima dosis | Llegó `proximaDosis` | Al aplicar de nuevo el mismo producto, o con "Ya no toca" | Sí |
| Tarea | Llegó su `fecha` | Con "Hecha" | Sí |
| Revisar | Llegó `proximaRevision` | Con una revisión nueva | Sí |
| Anotar huevos | El lote los anota, tiene animales y falta el registro de hoy | Al anotar los de hoy | **No** |

- "Llegó" quiere decir que es hoy o ya pasó.
- **Mismo producto:** el mismo `codigoInsumo`, o el mismo `producto` sin distinguir tildes ni mayúsculas. Vale la aplicación más reciente del lote, por `fecha` y luego `creado`.
- **"Aplicar"** en un pendiente de dosis abre el formulario con la clase y el producto ya puestos. La dosis usada y los días de retiro quedan vacíos.
- **"Ya no toca"** está en el historial y vacía `proximaDosis`, con confirmación.
- **Los huevos solo se recuerdan hoy.** Los días anteriores sin anotar no se acumulan como atrasos.
- **Próxima tarea de un lote:** la de fecha más cercana, sin contar los huevos. Si empatan, gana en el orden Próxima dosis, Tarea, Revisar.
- **Contador del menú:** lotes activos con al menos una alerta que suma, más las tareas de todos los animales para hoy o atrasadas.
- Se refresca en cada cambio de ruta y cuando cambian `lotes`, `revisionesLote`, `aplicaciones` o `tareas`.

## Persistencia y respaldo

- **Misma capa de datos,** con `guardarVarios` y `eliminarVarios` cuando una acción toca varios registros.
- **Respaldo JSON `version: 4`:** agrega `lotes`, `movimientos`, `revisionesLote`, `posturas` y `alimentos`.
- **Los respaldos de versión 1, 2 y 3 se siguen importando sin tocar Animales.** Quedan como están:
  - Sus cinco almacenes.
  - Sus fotos (`lote:…` y `revisionLote:…`).
  - Las aplicaciones cuyo `arbolOCultivo` empieza por `LOT-`.
  - Las tareas cuya `referencia` empieza por `LOT-` o es `"animales"`.
- Se mantienen las reglas de SPEC 03 y SPEC 04 para Árboles y Huerta. El resumen avisa antes de confirmar qué no cambia.
- **Sin semilla:** no hay ajuste nuevo ni archivos en `datos/`.
- **CSV nuevo `raiz-animales-AAAA-MM-DD.csv`:** una fila por lote, incluidos los terminados. Trae especie, cantidad, totales por tipo de movimiento, estado, problemas, próxima tarea, huevos de los últimos 7 y 30 días, ración y cierre. Mismo formato de los otros CSV.
- Se agrega `raiz-animales-*.csv` a `.gitignore`.

## Archivos

**Nuevos:**

```
js/componentes/
  tareas.js              lista y formulario de tareas (salen de huerta/tareas.js y huerta/formulario-tarea.js)
js/modulos/animales/
  modelo.js              PURO: constantes, cantidades, resumen del lote, retiros, alertas y pendientes
  produccion.js          PURO: postura, promedios, ración y cuenta del alimento
  validaciones.js        PURO: validar lote, movimiento, revisión, aplicación, postura, alimento y cierre
  repositorio.js         lectura y escritura en la base, fotos, contar alertas
  pendientes.js          "Lo que toca hacer"
  lista.js               tarjetas de lotes
  ficha.js  historial.js
  formulario.js          crear y editar lotes
  movimiento.js  revision.js  aplicacion.js  huevos.js  alimento.js
  cierre.js              terminar y reabrir
  tareas.js              tareas de Animales, con el componente compartido
  pantalla.js            rutas, contador y atajo
css/modulos/animales.css
pruebas/modelo-animales.prueba.js
pruebas/produccion-animales.prueba.js
```

**Cambian:**

| Archivo | Cambio |
| --- | --- |
| `index.html` | Cargar los archivos nuevos, Animales después de Huerta y antes de Respaldo. Ícono `huella` |
| `pruebas/index.html` | Cargar los modelos y las pruebas nuevas |
| `js/datos/base.js` | Versión 4 y cinco almacenes |
| `js/componentes/aplicaciones.js` | Aceptar un producto escrito, la clase, los retiros y la próxima dosis, por parámetro |
| `js/componentes/opciones.js` | Textos de "Sin plaga" y "Otra" por parámetro |
| `js/modulos/huerta/tareas.js`, `formulario-tarea.js` | Usar el componente compartido, sin cambio visible |
| `js/modulos/respaldo/*` | Versión 4, importar versiones 1 a 3 y CSV de animales |
| `css/componentes.css`, `css/modulos/huerta.css` | Mover a componentes los estilos que se comparten |
| `pruebas/respaldo.prueba.js` | Casos de las versiones 1 a 4 |
| `.gitignore`, `README.md`, `CLAUDE.md`, `datos/LEEME.md` | CSV, uso, arquitectura y contexto |

Animales solo usa constantes y funciones puras de los modelos de Insumos, Árboles y Huerta. Los componentes reciben todo por parámetro y no dependen de los módulos.

## Plan de implementación

Cada paso deja la app funcionando y se puede guardar en un commit propio. **Requisito previo:** SPEC 04 implementada y en `main`.

1. **Piezas compartidas.** Crear `componentes/tareas.js` y poner los parámetros nuevos en `aplicaciones.js` y `opciones.js`. Prueba manual: tratar un árbol, aplicar en la huerta y marcar una tarea funcionan igual.
2. **Modelo puro y pruebas.** `modelo.js`, `validaciones.js` y `modelo-animales.prueba.js` con "hoy" fijo. Prueba: `pruebas/index.html` en verde.
3. **Producción y alimento, puros.** `produccion.js` y sus pruebas.
4. **Base versión 4,** con los cinco almacenes. Prueba manual: los datos que ya existen se conservan.
5. **Respaldo versión 4.** Va antes de las pantallas para que ningún dato nuevo quede sin respaldo. Prueba: `respaldo.prueba.js` en verde.
6. **Lotes.** Pantalla principal con tarjetas y estado vacío, crear y editar, con foto. Reemplaza "Próximamente".
7. **Ficha del lote.**
8. **Entradas, salidas y traslados,** con eliminar.
9. **Terminar y reabrir,** también desde una salida que deja el lote en cero.
10. **Huevos:** anotar, corregir, porcentaje y promedio.
11. **Revisión rápida.**
12. **Vacunas y tratamientos,** con retiros, sus advertencias y próxima dosis.
13. **Alertas:** "Lo que toca hacer" y contador del menú.

    **Corte natural:** hasta aquí ya se llevan los animales, la salud y los huevos. Lo que sigue se puede entregar después.

14. **Alimento:** ración, entradas, conteo y hasta cuándo alcanza.
15. **Tareas escritas,** en pendientes, ficha y contador.
16. **CSV de animales,** línea en `.gitignore` y atajo `N`.
17. **Documentación:** `README.md`, `CLAUDE.md` y `datos/LEEME.md`.

## Criterios de aceptación

Los que dependen de la fecha usan **hoy = 2026-12-16**.

**Arranque y datos**

- [x] Abrir `index.html` con doble clic, sin internet, no muestra errores en la consola.
- [x] Al pasar a la versión 4, los insumos, los árboles, la huerta y las fotos que había siguen iguales.
- [x] `#/animales` sin datos muestra "Crear el primer lote", y el menú no muestra contador.

**Lotes y movimientos**

- [x] El primer lote recibe LOT-01. Con 60 gallinas, la tarjeta dice 60.
- [x] Un conejo se registra como lote de 1, y el encabezado dice "60 gallinas · 1 conejo".
- [x] Elegir "Otra" sin escribir el nombre de la especie muestra un error y no guarda.
- [x] Registrar 2 muertes deja 58, y eliminarlas devuelve 60.
- [x] Vender 70 de un lote de 60 muestra un error y no guarda.
- [x] Eliminar una compra cuyos animales ya salieron muestra un aviso y no cambia nada.
- [x] Trasladar 5 gallinas de LOT-01 a otro lote resta 5 en uno y suma 5 en el otro, con un solo registro visible en los dos.
- [x] El traslado no ofrece lotes de otra especie ni terminados.
- [x] Una salida que deja el lote en cero ofrece terminarlo, y al aceptar pasa a "Lotes terminados".
- [x] Terminar un lote con animales y motivo "Se acabó el lote" muestra un aviso y no lo termina.
- [x] "Reabrir" devuelve el lote con todo su historial.

**Huevos**

- [x] 45 huevos con 60 gallinas muestran 75 % de postura.
- [x] Anotar otra vez el mismo día trae los datos anteriores y los corrige, sin crear otro registro.
- [x] Con 40 y 50 huevos en los únicos dos días anotados de la semana, el promedio de 7 días es 45.
- [x] Registrar hoy 2 muertes no cambia el porcentaje de postura de ayer.
- [x] Anotar más rotos que recogidos muestra un error y no guarda.
- [x] El conejo no tiene botón ni bloque de huevos.

**Salud**

- [x] Un lote nuevo con prioridad normal queda con próxima revisión el 23/12/2026.
- [x] Revisarlo hoy con prioridad alta la deja en 19/12/2026, y con urgente, en 17/12/2026.
- [x] Una revisión con "Respiratorio", 3 afectados y foto muestra los tres datos en la ficha después de recargar.
- [x] Una vacuna con nombre escrito se guarda sin crear nada en Insumos.
- [x] Elegir un insumo muestra su dosis y deja vacíos la dosis usada y los días de retiro.
- [x] Con 10 días de retiro de huevos aplicados hoy, la ficha dice "No consumir huevos hasta el 26/12/2026".
- [x] Anotar huevos antes de esa fecha muestra una advertencia y permite guardar.
- [x] Registrar una venta durante el retiro de carne muestra una advertencia y permite guardar.
- [x] Trasladar gallinas en retiro a otro lote muestra el mismo retiro en el lote que las recibe.
- [x] Guardar una aplicación no cambia `cantidadEnBodega` del insumo.

**Recordatorios**

- [x] Un lote de gallinas sin huevos anotados hoy sale en "Lo que toca hacer" con el botón "Anotar" y no suma al contador.
- [x] Una próxima dosis para hoy suma 1 al contador, y "Aplicar" abre el formulario con el producto puesto.
- [x] Aplicar de nuevo ese producto quita el recordatorio anterior.
- [x] Un lote con dos alertas suma 1, no 2.
- [x] Una tarea de Animales no aparece en Huerta, ni una de Huerta en Animales.
- [x] Una tarea cada 7 días marcada "Hecha" hoy queda para el 23/12/2026.
- [x] Las alertas y tareas de un lote terminado no salen en los pendientes ni en el contador.

**Alimento**

- [x] Con ración de 6 kg y una entrada de 40 kg hoy, la ficha dice que quedan 34 kg y que alcanza hasta el 21/12/2026.
- [x] Con 60 gallinas, esa ración muestra 100 g por animal.
- [x] Anotar hoy "Quedan 24 kg" cambia la fecha al 20/12/2026.
- [x] Cambiar hoy la ración no modifica el gasto de los días anteriores.
- [x] Una entrada registrada después de que el alimento se acabó empieza desde cero, no desde un saldo negativo.
- [x] Sin ración, la ficha no muestra fecha de agotamiento.
- [x] Registrar alimento de Insumos no cambia `cantidadEnBodega`.

**Respaldo**

- [x] Exportar, borrar los datos del sitio e importar restaura lotes, movimientos, revisiones, huevos, alimento, tareas, aplicaciones y fotos idénticos.
- [x] Importar un respaldo de versión 3 cambia insumos, árboles y huerta, y deja intactos los animales con sus tareas, aplicaciones y fotos.
- [x] Importar un respaldo de versión 1 o 2 no cambia los animales ni la huerta.
- [x] El CSV de animales abre en Excel (Colombia) con columnas y tildes correctas, e incluye los lotes terminados.

**Sin regresiones**

- [x] Insumos, Árboles y Huerta se ven y se comportan igual que antes.
- [x] `N` crea un lote cuando se está en Animales.
- [x] En 390 px de ancho, la pantalla, la ficha y los formularios se usan sin desplazamiento horizontal.
- [x] `pruebas/index.html` pasa completo y ningún archivo de `js/` supera las 300 líneas.

## Decisiones

**Confirmadas con el usuario (2026-12-16)**

- **Sí:** una sola spec con corte después del paso 13. **No:** dos specs, ni entregar todo junto.
- **Sí:** todo es un lote, también un animal solo. Un modelo sirve para cualquier especie. **No:** fichas individuales, que casi duplican el trabajo.
- **Sí:** el alimento se registra sin descontar de la bodega, igual que en Árboles y Huerta.
- **Sí:** ración fija en kilos al día por lote. **No:** pesar cada día, ni calcular por bulto abierto.
- **Sí:** anotar cada entrada de alimento para saber hasta cuándo alcanza. **No:** leer `cantidadEnBodega`, que nadie descuenta y daría fechas falsas.
- **Sí:** corregir con "Quedan X kg". La ración es un estimado y el error se acumularía.
- **Sí:** un total de huevos por lote y día. **No:** varias recogidas ni tamaños.
- **Sí:** el usuario escribe los días de retiro de huevos y carne. **No:** que la app los sugiera.
- **Sí:** revisión rápida del lote. **No:** casos de enfermedad que se abren y se cierran.
- **Sí:** producto de Insumos o nombre escrito. **No:** obligar a crear cada vacuna en Insumos.
- **Sí:** valor opcional, solo anotado. **No:** totales por lote, que sin la venta de huevos darían un balance falso.
- **Sí:** recordar revisión, próxima dosis y huevos de hoy. **No:** recordar la compra de alimento.
- **Sí:** traslados entre lotes de la misma especie.
- **Sí:** arrancar vacío. El usuario crea sus dos lotes con cantidades reales.

**Propuestas al escribir la spec**

- **Sí:** la cantidad sale de los movimientos. **No:** guardarla en el lote, porque los dos datos terminarían contradiciéndose.
- **Sí:** un traslado es un solo registro. **No:** una salida y una entrada, que podrían quedar a medias al eliminar una.
- **Sí:** el retiro viaja con los animales trasladados. Sin eso, un traslado borraría un aviso que afecta lo que se come.
- **Sí:** el movimiento inicial se corrige al editar el lote. **No:** eliminarlo, porque el lote quedaría sin origen.
- **Sí:** reutilizar `aplicaciones` y `tareas`. Aplicaciones y Cronograma encontrarán todo en un solo lugar.
- **Sí:** código `TAN-NN` para las tareas de Animales. **No:** compartir `TAR-NN`, que al importar un respaldo de versión 3 podría repetir códigos y perder tareas.
- **Sí:** síntomas en la revisión. **No:** una lista de enfermedades, que pediría un diagnóstico.
- **Sí:** "Anotar huevos" se puede cambiar en cada lote. Las pollitas no ponen todavía.
- **No:** buscador y filtros. Con pocos lotes sobran.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| SPEC 04 cambia antes de terminar | No se empieza hasta que esté en `main`. El paso 1 revisa sus piezas antes de moverlas. |
| Mover las tareas de Huerta a componentes las daña | Es el primer paso, sin nada nuevo encima, y se prueba Huerta antes de seguir. |
| Importar un respaldo viejo borra datos de Animales | Regla explícita por versión, con pruebas automáticas, y la copia previa de SPEC 03. |
| El usuario olvida los días de retiro y no sale la advertencia | La carencia de la etiqueta se muestra junto al campo. Si queda vacío, la app no da una fecha ni dice que ya se puede consumir. |
| La ración no cambia sola cuando mueren o llegan animales | La ficha muestra los gramos por animal, donde se nota el cambio. Se ajusta con "Cambiar la ración". |
| El alimento se acaba sin aviso | La fecha se ve en la tarjeta y en la ficha. Si hace falta, se crea una tarea. |
| Los gallos bajan el porcentaje de postura | Cuenta todo el lote. Para un dato exacto, los gallos van en un lote aparte. |

## Lo que **no** entra en esta spec

- Descuento de bodega y pantallas Aplicaciones, Cronograma e Inicio.
- Recordatorio de comprar alimento.
- Ficha por animal.
- Venta de huevos, totales de dinero y balances.
- Huevos por tamaño y varias recogidas al día.
- Planes de vacunación, diagnósticos y raciones sugeridas.
- Gráficos, buscador y notificaciones.

Cada uno, si llega, va en su propia spec.

## Preguntas abiertas

Todas tienen una propuesta que ya está en la spec. Aprobar la spec es aceptarlas.

1. **¿Falta o sobra algo en las listas de especies, problemas y clases de aplicación?** Las armé yo; no salen de datos tuyos.
2. **¿Los huevos rotos van dentro del total recogido?** Propuesta: sí. 45 recogidos con 2 rotos son 43 buenos, y la postura se calcula con 45.
3. **¿Basta con un CSV por lote?** Propuesta: sí, con los huevos de 7 y 30 días. El detalle diario va en el JSON.

# SPEC 04 — Módulo Huerta

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02 y SPEC 03 (todas implementadas)
> **Fecha:** 2026-12-15
> **Objetivo:** Llevar la huerta por camas en Raíz, con sus cultivos, revisiones, aplicaciones, cosechas y tareas, para saber cada día qué toca hacer.

## Lo que encontré al leer el proyecto

- **No hay datos de la huerta.** `datos/LEEME.md` solo dice que es pequeña y que hay babosas. El módulo arranca vacío.
- **El almacén `aplicaciones` ya sirve para la huerta.** Su campo `arbolOCultivo` acepta el código de un cultivo o de una cama.
- **`carenciaReentrada` es texto libre.** Por ejemplo, el de Manzate da días distintos según el cultivo. La app no puede sacar de ahí una fecha sin adivinar.
- **Un cultivo termina y un árbol no.** Se cosecha o se pierde, y la cama queda libre.
- **Importar un respaldo de versión 2 reemplazaría todas las aplicaciones.** Sin un cuidado especial, borraría las de la huerta. Ver [Persistencia y respaldo](#persistencia-y-respaldo).
- **Los módulos no pueden usar vistas de otros.** Los botones grandes, el historial de tratamientos y los campos de aplicación viven hoy en Árboles. Pasan a `js/componentes/`.

## Alcance

**Entra:**

- Camas con código, nombre y medidas opcionales. Se crean, se editan, se dan de baja y se reactivan.
- Cultivos: qué se sembró, dónde y cuándo. Puede haber varios en una misma cama.
- Semillero como primera etapa del cultivo, y trasplante a una cama.
- Pantalla por camas, con "Lo que toca hacer" arriba, buscador y filtros.
- Revisión rápida del cultivo: estado, prioridad, plagas, foto y nota.
- Aplicaciones con un insumo o como labor, a un cultivo o a toda la cama.
- Fecha "No cosechar antes del…", con los días de espera que escribe el usuario.
- Cosechas con cantidad y unidad, y total por cultivo.
- Terminar un cultivo (cosechado o perdido) y reabrirlo.
- Recordatorios de revisar, trasplantar y cosechar, y tareas escritas por el usuario, con repetición opcional.
- Contador en el ítem Huerta.
- Respaldo JSON versión 3 y CSV de la huerta.

**Fuera de alcance (specs futuras):**

- Descontar de la bodega lo que se aplica. Corresponde a Aplicaciones.
- Pantallas Aplicaciones, Cronograma e Inicio.
- Repartir un semillero en varias camas.
- Destino, venta o precio de la cosecha.
- Siembras planeadas a futuro y sugerencias de rotación, de asociación o de fechas.
- Plano de la huerta, fotos de camas, gráficos y notificaciones del sistema.
- Fechas de cosecha calculadas por especie. La fecha la pone el usuario.

## Modelo de datos

La base `raiz` sube de la versión 2 a la **3**. Se agregan cinco almacenes y no se toca ninguno de los existentes.

| Almacén nuevo | `keyPath` | Contenido |
| --- | --- | --- |
| `camas` | `codigo` | Una por cama o era |
| `cultivos` | `codigo` | Una siembra de una especie, en el semillero o en una cama |
| `revisionesCultivo` | `id` | Cada revisión de un cultivo |
| `cosechas` | `id` | Cada cosecha de un cultivo |
| `tareas` | `codigo` | Tareas escritas por el usuario |

```js
const cama = {
  codigo: "CAM-01",              // único, formato CAM-NN
  nombre: "Cama de arriba",      // obligatorio
  largoM: 3.5,                   // número > 0 o null
  anchoM: 1.2,                   // número > 0 o null
  notas: null,
  baja: null,                    // o { fecha: "2026-12-15", motivo: "Se volvió gallinero" }
  creado: "2026-12-15T10:00:00",
  actualizado: "2026-12-15T10:00:00"
};

const cultivo = {
  codigo: "CUL-01",              // único, formato CUL-NN
  especie: "lechuga",            // clave de ESPECIES_HUERTA
  otraEspecie: null,             // texto, obligatorio si especie es "otra"
  variedad: "Crespa",
  codigoCama: "CAM-01",          // null = en semillero
  fechaSiembra: "2026-12-01",    // obligatoria, nunca futura
  trasplanteEsperado: null,      // "AAAA-MM-DD" o null; solo si está en semillero
  fechaTrasplante: null,         // null si se sembró directo en la cama
  plantas: 20,                   // entero > 0 o null
  proximaCosecha: "2027-01-20",  // la que espera el usuario, o null
  notas: null,
  fotoId: null,                  // "cultivo:CUL-01"
  cierre: null,                  // o { fecha, motivo, nota }; motivo: clave de MOTIVOS_CIERRE
  creado: "2026-12-15T10:00:00",
  actualizado: "2026-12-15T10:00:00"
};

const revisionCultivo = {
  id: "CUL-01:2026-12-15T10:00:00",
  codigoCultivo: "CUL-01",
  fecha: "2026-12-15",
  estado: "regular",             // ESTADOS de Árboles
  prioridad: "alta",             // PRIORIDADES de Árboles
  plagas: ["babosas"],           // claves de PLAGAS_HUERTA; [] = sin plaga
  otraPlaga: null,
  nota: null,
  fotoId: null,                  // "revisionCultivo:<id>"
  proximaRevision: "2026-12-19", // o null
  origen: "app",                 // "app" | "alta"
  creado: "2026-12-15T10:00:00"
};

const cosecha = {
  id: "COS:2026-12-15T10:00:00:CUL-01",
  codigoCultivo: "CUL-01",
  fecha: "2026-12-15",
  cantidad: 1.5,                 // número > 0
  unidad: "kg",                  // UNIDADES_COSECHA
  nota: null,
  creado: "2026-12-15T10:00:00"
};

const tarea = {
  codigo: "TAR-01",
  texto: "Cambiar trampas de babosas",
  referencia: "CAM-01",          // cultivo, cama o null (toda la huerta)
  fecha: "2026-12-18",           // próxima vez; null = terminada
  repetirCadaDias: 15,           // entero > 0 o null
  hechas: ["2026-12-03"],        // fechas en que se marcó "Hecha"
  creado: "2026-12-03T10:00:00",
  actualizado: "2026-12-03T10:00:00"
};
```

**Aplicaciones:** se reutiliza el almacén `aplicaciones` de SPEC 03, con dos precisiones:

- `arbolOCultivo` lleva `CUL-NN` o `CAM-NN`.
- Se agrega `diasCarencia`: entero ≥ 0 o `null`. Las aplicaciones de Árboles no lo llevan, y leerlo ausente equivale a `null`.

### Lo que se calcula y no se guarda

- **Estado, prioridad, plagas y próxima revisión:** salen de la última revisión, igual que en Árboles.
- **Etapa:** "En semillero" si `codigoCama` es `null`, "En cama" si no, y "Terminado" si tiene `cierre`.
- **Días desde la siembra:** de `fechaSiembra` a hoy, o hasta el cierre.
- **Cama libre:** la que no tiene cultivos sin terminar.
- **Aplicaciones de un cultivo:** las propias, más las de su cama hechas mientras estuvo en ella. Ese tiempo va desde `fechaTrasplante` (o `fechaSiembra` si fue directa) hasta el cierre.
- **No cosechar antes del:** la mayor `fecha + diasCarencia` de las aplicaciones del cultivo. Ese día ya se puede cosechar.
- **Total cosechado:** suma por unidad, sin convertir. Ejemplo: "3,5 kg · 3 atados en 3 cosechas".

### Constantes (`js/modulos/huerta/modelo.js`)

| Constante | Valores |
| --- | --- |
| `ESPECIES_HUERTA` | Acelga, Ahuyama, Ajo, Apio, Arveja, Brócoli, Calabacín, Cebolla cabezona, Cebolla larga, Cilantro, Coliflor, Espinaca, Fresa, Fríjol, Hierbabuena, Lechuga, Manzanilla, Orégano, Papa, Pepino, Perejil, Rábano, Remolacha, Repollo, Romero, Tomate, Tomillo, Zanahoria, Otra |
| `PLAGAS_HUERTA` | Babosas o caracoles, Arriera, Otras hormigas, Pulgón, Mosca blanca, Trips, Minador, Gusanos u orugas, Trozador, Ácaros, Manchas u hongos, Pudrición, Otra |
| `LABORES_HUERTA` | Riego, Deshierbe, Aporque, Abono, Raleo, Tutorado, Poda, Cobertura, Control manual, Otra |
| `UNIDADES_COSECHA` | kg, g, lb, unidad, atado, manojo |
| `MOTIVOS_CIERRE` | Cosechado, Perdido, Registrado por error, Otro |
| `DIAS_REVISION_HUERTA` | urgente 2, alta 4, normal 7 |
| `DIAS_PROXIMOS` | 7 |

`ESTADOS` y `PRIORIDADES` se toman de `Raiz.arboles.modelo`. Se mantienen las convenciones de `CLAUDE.md`.

## Pantallas

### Rutas

| Ruta | Pantalla |
| --- | --- |
| `#/huerta` | Camas y "Lo que toca hacer" |
| `#/huerta/cama-nueva` | Formulario de cama |
| `#/huerta/nuevo`, `#/huerta/nuevo/CAM-01` | Formulario de cultivo, con la cama elegida en el segundo caso |
| `#/huerta/tareas` | Todas las tareas |
| `#/huerta/tarea-nueva`, `#/huerta/tarea-nueva/CUL-01` | Formulario de tarea, con su cultivo o cama elegidos en el segundo caso |
| `#/huerta/CAM-01` y `/editar`, `/aplicar` | Ficha de la cama y sus acciones |
| `#/huerta/CUL-01` y `/editar`, `/revisar`, `/aplicar`, `/cosechar`, `/trasplantar` | Ficha del cultivo y sus acciones |
| `#/huerta/TAR-01/editar` | Edición de la tarea |

Un código o una acción que no existe redirige a `#/huerta`. Todo lo que no es la pantalla principal abre en el panel.

Un cultivo terminado solo permite ver la ficha y reabrirlo. Una cama dada de baja solo permite verla y reactivarla. `/trasplantar` solo vale en semillero.

### Pantalla principal

1. **Encabezado:** "Huerta", número de cultivos activos y botones "+ Nuevo cultivo", "+ Cama" y "+ Tarea".
2. **Lo que toca hacer:** lo atrasado, lo de hoy y lo de los próximos 7 días, en ese orden.
   - Cada renglón muestra qué es, a qué cultivo o cama corresponde, la fecha y un botón con su acción: "Revisar", "Trasplantar", "Cosechar" o "Hecha".
   - Un cultivo urgente sin nada atrasado ni para hoy sale de primero como "Cultivo urgente".
   - Sin pendientes dice "No hay nada pendiente esta semana".
   - Un enlace lleva a todas las tareas.
3. **Filtros:** buscador, chips Todos, Bueno, Regular, Malo y Terminados, lista de especies e interruptor "Solo con alerta".
4. **Semillero:** un bloque con los cultivos en semillero. Solo aparece si hay alguno.
5. **Camas:** un bloque por cama, por código, con su nombre, sus medidas y sus cultivos.
   - Cada cultivo muestra foto, nombre y variedad, días desde la siembra, chip de estado, insignia "Urgente" y próxima tarea.
   - Una cama sin cultivos dice "Libre" y ofrece "Sembrar aquí".

Comportamiento:

- El buscador recorre código, especie, variedad, notas, plagas activas, y código y nombre de la cama. No distingue tildes ni mayúsculas.
- Con un filtro activo se ocultan las camas sin resultados. "Lo que toca hacer" no cambia con los filtros.
- Los filtros se mantienen al volver de una ficha.
- Las camas dadas de baja se listan al final, en un bloque cerrado. Sus cultivos terminados siguen saliendo con el filtro Terminados.
- **Huerta vacía:** un texto explica que primero se crea una cama, con el botón "Crear la primera cama". También se puede empezar con un cultivo en semillero.

### Ficha del cultivo

1. Encabezado con el código, "Editar" y "Terminar cultivo".
2. Foto, nombre, estado, insignia de urgente, plagas activas y etapa.
3. Alertas. Si aplica, "No cosechar antes del 29/12/2026" en terracota.
4. Botones "Revisar", "Aplicar" y "Cosechar". En semillero, "Trasplantar" reemplaza a "Cosechar".
5. **Datos:** cama con enlace, siembra, trasplante, plantas, próxima cosecha y notas.
6. **Cosechas:** total y lista.
7. **Tareas** de este cultivo y enlace "+ Tarea".
8. **Insumos aplicados**, con enlace a `#/insumos/INS-NN`.
9. **Aplicaciones.** Las hechas a toda la cama dicen "En toda la cama".
10. **Revisiones.**

Revisiones, aplicaciones y cosechas se pueden eliminar con confirmación. La revisión de alta no se elimina. Una aplicación de toda la cama se elimina desde la ficha de la cama.

### Ficha de la cama

- Nombre, medidas y notas, con "Editar" y "Dar de baja".
- Botones "Sembrar aquí" y "Aplicar a toda la cama".
- **Ahora:** cultivos activos.
- **Antes hubo:** cultivos terminados, del más reciente al más antiguo, con fechas, motivo y total cosechado. Sirve para decidir la rotación.
- **Tareas** y **Aplicaciones a toda la cama**.

Para dar de baja una cama hay que terminar antes sus cultivos. Si tiene alguno activo, un aviso lo dice y no se cambia nada. La baja pide motivo y fecha, como en Árboles.

### Formularios

- **Cama:** propone el código siguiente. Solo el nombre es obligatorio.
- **Cultivo nuevo:**
  - Especie (con "Otra" se escribe el nombre), variedad, "¿Dónde?" (semillero o una cama activa), fecha de siembra, plantas, próxima cosecha, foto y notas.
  - En semillero se pide además la fecha esperada de trasplante, opcional.
  - Estado, prioridad y plagas vienen en Bueno, Normal y Sin plaga. Con eso se crea la primera revisión (`origen: "alta"`), con la fecha de hoy.
  - El código se asigna solo y no se edita.
- **Editar cultivo:** corrige sus datos, también la cama. No cambia el estado; un texto enlaza a "Revisar". Un cultivo en semillero cambia de lugar solo con "Trasplantar".
- **Trasplantar:** cama, fecha (hoy por defecto, no futura ni anterior a la siembra) y plantas. Conserva el código y el historial.
- **Revisar:** igual que en Árboles, sin la banda. La próxima revisión sale de `DIAS_REVISION_HUERTA` y se puede cambiar o vaciar.
- **Terminar cultivo:** modal con motivo, fecha y nota opcional. "Reabrir" en la ficha lo deshace. Si su cama está dada de baja, primero hay que reactivarla.

### Aplicar

- Mismos campos y advertencias del tratamiento de Árboles, con `LABORES_HUERTA`.
- **"¿Dónde?":** "Solo en este cultivo" o "En toda la cama". Desde la ficha de la cama es siempre toda la cama, y en semillero es siempre el cultivo.
- Al elegir un insumo se muestran, solo para leer, la dosis, las precauciones y la **carencia de la etiqueta**.
- **"Días de espera antes de cosechar":** vacío y opcional. La ayuda dice "Escribe los de la etiqueta para este cultivo. La app no los calcula". Solo aparece con insumo.
- Un texto fijo aclara: "Esto no descuenta de la bodega".

### Cosechar

- Fecha (hoy por defecto, nunca futura), cantidad, unidad y nota. La unidad viene con la de la última cosecha del cultivo.
- Si la fecha es anterior a "No cosechar antes del…", sale una advertencia con el insumo y la fecha. No impide guardar.
- **Después de esta cosecha:**
  - "Sigue produciendo", con la fecha opcional de la próxima cosecha. Es lo marcado por defecto.
  - "Fue la última", que termina el cultivo con motivo Cosechado.
- La cosecha y el cambio del cultivo se guardan en una sola transacción. Eliminar una cosecha no cambia la próxima fecha ni reabre el cultivo.

### Tareas

- Texto, fecha, "Repetir cada __ días" (opcional) y a qué corresponde: toda la huerta, una cama o un cultivo.
- **"Hecha"** guarda la fecha de hoy en `hechas`:
  - Sin repetición, `fecha` pasa a `null` y la tarea queda en "Hechas".
  - Con repetición, la próxima es hoy más los días. Se cuenta desde que se hizo, para no acumular atrasos.
- Ponerle fecha a una tarea hecha, al editarla, la vuelve a abrir.
- Se pueden eliminar con confirmación.
- Las tareas de un cultivo terminado o de una cama dada de baja no salen en pendientes ni en alertas. Vuelven si se reabre o se reactiva.

### Diseño

- Misma paleta y mismos componentes de Árboles, sin colores nuevos. Ícono `brote`, también cuando falta la foto.
- Se diseña primero para escritorio. Hasta 768 px, las camas van en una columna y el panel ocupa toda la pantalla.

## Alertas

| Alerta | Cuándo | Deja de salir |
| --- | --- | --- |
| Urgente | La prioridad es `urgente` | Con una revisión que la baje |
| Cosechar | Llegó `proximaCosecha` | Al cosechar o cambiar la fecha |
| Trasplantar | En semillero y llegó `trasplanteEsperado` | Al trasplantar o cambiar la fecha |
| Tarea | Llegó su `fecha` | Con "Hecha" |
| Revisar | Llegó `proximaRevision` | Con una revisión nueva |

- "Llegó" quiere decir que es hoy o ya pasó.
- **Cosechar espera la carencia:** si "No cosechar antes del…" es posterior a `proximaCosecha`, la tarea usa esa fecha.
- **Próxima tarea de un cultivo:** la de fecha más cercana, incluidas las escritas. Si empatan, gana en el orden Cosechar, Trasplantar, Tarea, Revisar.
- **Contador del menú:** cultivos activos con al menos una alerta, más las tareas para hoy o atrasadas de una cama o de toda la huerta. Las tareas de un cultivo ya cuentan en el cultivo.
- Se refresca en cada cambio de ruta y cuando cambian `camas`, `cultivos`, `revisionesCultivo`, `aplicaciones` o `tareas`.

## Persistencia y respaldo

- **Misma capa de datos,** con `guardarVarios` y `eliminarVarios` cuando una acción toca varios almacenes.
- **Respaldo JSON `version: 3`:** agrega `camas`, `cultivos`, `revisionesCultivo`, `cosechas` y `tareas`.
- **Los respaldos de versión 1 y 2 se siguen importando sin tocar la huerta:**
  - Sus cinco almacenes y sus fotos (`cultivo:…` y `revisionCultivo:…`) quedan como están.
  - Con uno de versión 2 se reemplazan las aplicaciones de árboles y se conservan las actuales cuyo `arbolOCultivo` empieza por `CUL-` o `CAM-`.
  - Con uno de versión 1 se mantiene la regla de SPEC 03: tampoco cambian los árboles.
  - El resumen lo avisa antes de confirmar.
- **Sin semilla:** no hay ajuste nuevo ni archivos en `datos/`.
- **CSV nuevo `raiz-huerta-AAAA-MM-DD.csv`:** una fila por cultivo, incluidos los terminados. Trae cama, fechas, estado, plagas, próxima tarea, una columna de total cosechado por unidad y el cierre. Mismo formato de los otros CSV.
- Se agrega `raiz-huerta-*.csv` a `.gitignore`.

## Archivos

**Nuevos:**

```
js/componentes/
  opciones.js            grupoOpciones, campoPlagas, montarPlagas, leerPlagas (salen de arboles/campos.js)
  aplicaciones.js        historial de aplicaciones, insumos aplicados, campos y etiqueta del insumo
                         (salen de arboles/historial.js y arboles/tratamiento.js)
js/modulos/huerta/
  modelo.js              PURO: constantes, resumen del cultivo, carencia, totales, tareas, alertas, filtros
  validaciones.js        PURO: validar cama, cultivo, revisión, trasplante, cosecha, tarea y cierre
  repositorio.js         lectura y escritura en la base, fotos, contar alertas
  estado.js              filtros activos
  pendientes.js          "Lo que toca hacer"
  lista.js  filtros.js   bloques de camas y semillero, filtros
  ficha-cultivo.js  ficha-cama.js  historial.js
  formulario-cultivo.js  formulario-cama.js
  revision.js  aplicacion.js  cosecha.js  trasplante.js
  cierre.js              terminar y reabrir cultivos, dar de baja y reactivar camas
  tareas.js              lista y formulario de tareas
  pantalla.js            rutas, contador y atajos
css/modulos/huerta.css
pruebas/modelo-huerta.prueba.js
```

**Cambian:**

| Archivo | Cambio |
| --- | --- |
| `index.html`, `pruebas/index.html` | Cargar los archivos nuevos en orden, Huerta después de Árboles y antes de Respaldo |
| `js/datos/base.js` | Versión 3 y cinco almacenes |
| `js/modulos/arboles/campos.js`, `historial.js`, `tratamiento.js`, `revision.js`, `formulario.js` | Usar las piezas compartidas, sin cambio visible |
| `js/modulos/arboles/modelo.js` | `validarAplicacion` recibe la lista de labores; por defecto, la de Árboles |
| `js/modulos/respaldo/*` | Versión 3, importar versiones 1 y 2, CSV de la huerta |
| `css/componentes.css`, `css/modulos/arboles.css` | Mover a componentes los estilos que se comparten |
| `pruebas/respaldo.prueba.js` | Casos de las versiones 1, 2 y 3 |
| `.gitignore`, `README.md`, `CLAUDE.md`, `datos/LEEME.md` | CSV, uso, arquitectura y contexto |

Los componentes no dependen de los módulos: reciben por parámetro las listas (plagas, labores, unidades, etiquetas de veredicto) y los registros ya ordenados. Huerta solo usa constantes y funciones puras de los modelos de Insumos y Árboles.

## Plan de implementación

Cada paso deja la app funcionando y se puede guardar en un commit propio.

1. **Piezas compartidas.** Crear `opciones.js` y `aplicaciones.js`, y hacer que Árboles las use. Prueba manual: revisar y tratar un árbol funciona igual.
2. **Modelo puro y pruebas.** `modelo.js`, `validaciones.js` y `modelo-huerta.prueba.js` con "hoy" fijo. Prueba: `pruebas/index.html` en verde.
3. **Base versión 3.** Prueba manual: los insumos, árboles y tratamientos que ya existen se conservan.
4. **Respaldo versión 3.** Va antes de las pantallas para que ningún dato nuevo quede sin respaldo. Prueba: `respaldo.prueba.js` en verde.
5. **Camas.** Pantalla principal con camas y huerta vacía, ficha, crear, editar, dar de baja y reactivar. Reemplaza "Próximamente".
6. **Cultivos.** Crear y editar, con foto, y bloques de semillero y camas.
7. **Ficha del cultivo y trasplante.**
8. **Revisión rápida.**
9. **Aplicaciones** a un cultivo o a toda la cama, con días de espera.
10. **Cosechas y cierre:** cosechar con aviso de carencia, terminar y reabrir, y "Antes hubo" en la cama.
11. **Alertas:** "Lo que toca hacer" con revisar, trasplantar y cosechar, y contador del menú.

    **Corte natural:** hasta aquí la huerta ya se puede llevar completa. Lo que sigue se puede entregar después.

12. **Tareas escritas,** con repetición, en pendientes, fichas y contador.
13. **Buscador, filtros y atajos** `/` y `N` (cultivo nuevo) dentro de Huerta.
14. **CSV de la huerta** y línea en `.gitignore`.
15. **Documentación:** `README.md`, `CLAUDE.md` y `datos/LEEME.md`.

## Criterios de aceptación

Los que dependen de la fecha usan **hoy = 2026-12-15**.

**Arranque y datos**

- [x] Abrir `index.html` con doble clic, sin internet, no muestra errores en la consola.
- [x] Al pasar a la versión 3, los insumos, árboles, revisiones, aplicaciones y fotos que había siguen iguales.
- [x] `#/huerta` sin datos muestra "Crear la primera cama", y el menú no muestra contador.

**Camas y cultivos**

- [x] La primera cama recibe CAM-01 y, sin cultivos, dice "Libre".
- [x] Dos cultivos activos en CAM-01 aparecen los dos en su bloque.
- [x] "Sembrar aquí" abre el formulario con esa cama elegida.
- [x] Elegir "Otra" sin escribir el nombre muestra un error y no guarda.
- [x] Una fecha de siembra futura muestra un error y no guarda.
- [x] Un cultivo en semillero aparece en el bloque Semillero y no en una cama.
- [x] Trasplantarlo a CAM-01 lo mueve a esa cama, con el mismo código, la misma fecha de siembra y sus revisiones.
- [x] Dar de baja una cama con un cultivo activo muestra un aviso y no la cambia.

**Revisión**

- [x] Un cultivo nuevo con prioridad normal queda con próxima revisión el 22/12/2026.
- [x] Revisarlo hoy con prioridad alta la deja en 19/12/2026, y con urgente, en 17/12/2026.
- [x] Una revisión con "Babosas o caracoles" y foto muestra ambas en la ficha después de recargar.
- [x] Eliminar la última revisión devuelve el estado de la anterior. La de alta no tiene botón "Eliminar".

**Aplicaciones y carencia**

- [x] Elegir INS-14 muestra la dosis y la carencia de la etiqueta, y deja vacíos la dosis usada y los días de espera.
- [x] Una aplicación a toda la cama aparece en la ficha de cada cultivo que estaba en ella ese día, con "En toda la cama".
- [x] Esa aplicación no aparece en un cultivo sembrado o trasplantado después en la misma cama.
- [x] Con 14 días de espera aplicados hoy, la ficha dice "No cosechar antes del 29/12/2026".
- [x] Registrar una cosecha antes de esa fecha muestra una advertencia y permite guardar.
- [x] Guardar una aplicación no cambia `cantidadEnBodega` del insumo.
- [x] El insumo aplicado enlaza a su ficha en Insumos.

**Cosechas y cierre**

- [x] Cosechas de 1,5 kg, 2 kg y 3 atados muestran "3,5 kg · 3 atados en 3 cosechas".
- [x] "Fue la última" termina el cultivo, lo saca de la cama y del contador, y la cama dice "Libre" si no tiene otros.
- [x] El cultivo terminado aparece en el filtro Terminados y en "Antes hubo" de su cama.
- [x] "Reabrir" lo devuelve a su cama con todo su historial.

**Recordatorios**

- [x] Un cultivo con la próxima cosecha para hoy aparece en "Lo que toca hacer" con el botón "Cosechar" y suma 1 al contador.
- [x] Un cultivo con dos alertas suma 1, no 2.
- [x] Con próxima cosecha hoy y carencia hasta el 29/12/2026, la tarea de cosechar sale con fecha 29/12/2026.
- [x] Un cultivo en semillero con trasplante esperado para ayer sale como atrasado.
- [x] Una tarea cada 15 días marcada "Hecha" hoy queda para el 30/12/2026, aunque estuviera atrasada.
- [x] Una tarea sin repetición marcada "Hecha" sale de los pendientes y del contador.
- [x] Las tareas de un cultivo terminado no salen en los pendientes ni en el contador.

**Lista**

- [x] Buscar "babosas" muestra solo los cultivos con esa plaga activa o que la nombran en sus notas.
- [x] Abrir una ficha y volver conserva la búsqueda y los filtros.
- [x] `/` y `N` actúan sobre Huerta cuando se está en Huerta.
- [x] En 390 px de ancho, la pantalla, las fichas y los formularios se usan sin desplazamiento horizontal.

**Respaldo**

- [x] Exportar, borrar los datos del sitio e importar restaura camas, cultivos, revisiones, cosechas, tareas, aplicaciones y fotos idénticos.
- [x] Importar un respaldo de versión 2 cambia insumos y árboles, y deja intactas la huerta, sus aplicaciones y sus fotos.
- [x] Importar un respaldo de versión 1 no cambia los árboles ni la huerta.
- [x] El CSV de la huerta abre en Excel (Colombia) con columnas y tildes correctas, e incluye los cultivos terminados.

**Sin regresiones**

- [x] Insumos y Árboles se ven y se comportan igual que antes.
- [x] `pruebas/index.html` pasa completo y ningún archivo de `js/` supera las 300 líneas.

## Decisiones

**Confirmadas con el usuario (2026-12-15)**

- **Sí:** camas con ficha propia. Permiten ver las libres y qué hubo antes. **No:** la cama como texto en el cultivo.
- **Sí:** varios cultivos por cama. **No:** registro planta por planta, demasiado para una huerta pequeña.
- **Sí:** arrancar vacío. **No:** una semilla con datos supuestos.
- **Sí:** aplicar a un cultivo o a toda la cama. Las trampas de babosas se registran una sola vez.
- **Sí:** el usuario escribe los días de carencia. **No:** sacarlos del texto de la etiqueta, porque cambian por cultivo y un error aquí afecta lo que se come.
- **Sí:** cantidad y unidad por cosecha, sin convertir entre unidades. **No:** solo kilos, que obliga a pesar cada atado.
- **Sí:** lista de especies con "Otra". **No:** texto libre, que deja nombres repetidos y no permite filtrar.
- **Sí:** vista por camas. **No:** tabla de cultivos, ni mantener las dos vistas.
- **Sí:** el semillero es una etapa del cultivo. **No:** dividirlo en varias camas por ahora.
- **Sí:** revisar cada 2, 4 o 7 días según la prioridad. Las hortalizas cambian más rápido que los árboles.
- **Sí:** una sola spec con corte después del paso 11. **No:** dos specs.

**Propuestas al escribir la spec**

- **Sí:** un almacén `revisionesCultivo` propio. **No:** compartir `revisiones`, que está atado a `codigoArbol` y complica importar respaldos viejos.
- **Sí:** reutilizar `aplicaciones`. El módulo Aplicaciones encontrará todo en un solo lugar.
- **Sí:** un almacén `tareas` con una referencia general. Cronograma podrá leerlo. **No:** guardarlas dentro del cultivo.
- **Sí:** los cultivos se terminan, no se borran. "Registrado por error" cubre las equivocaciones.
- **Sí:** la advertencia de carencia no impide guardar, porque el registro debe reflejar lo que pasó.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Mover piezas de Árboles a componentes lo daña | Es el primer paso, sin nada nuevo encima, y se prueba Árboles antes de seguir. |
| Importar un respaldo viejo borra la huerta o sus aplicaciones | Regla explícita por versión, con pruebas automáticas, y la copia previa de SPEC 03. |
| El usuario olvida los días de espera y no sale la advertencia | La carencia de la etiqueta se muestra junto al campo. Si queda vacía, la app no da una fecha ni dice que ya se puede cosechar. |
| Corregir la cama de un cultivo cambia qué aplicaciones de cama muestra | Es lo correcto si la cama estaba mal. Para moverlo desde el semillero existe "Trasplantar". |
| El contador queda encendido casi siempre | Cuenta cultivos, no alertas. Si cansa, se cambia `DIAS_REVISION_HUERTA`. |

## Lo que **no** entra en esta spec

- Descuento de bodega y pantallas Aplicaciones, Cronograma e Inicio.
- Repartir un semillero en varias camas.
- Destino, venta o precio de la cosecha.
- Siembras planeadas, sugerencias de rotación y fechas calculadas por especie.
- Plano de la huerta, fotos de camas, gráficos y notificaciones.

Cada uno, si llega, va en su propia spec.

## Preguntas abiertas

Todas tienen una propuesta que ya está en la spec. Aprobar la spec es aceptarlas.

1. **¿Falta o sobra algo en las listas de especies, plagas y labores?** Las armé para clima frío; no salen de datos tuyos.
2. **¿La repetición de una tarea se cuenta desde el día en que la hiciste?** Propuesta: sí. La alternativa es contar desde la fecha que tenía programada.
3. **¿Basta con un CSV por cultivo, con el total cosechado?** Propuesta: sí. El detalle de cada cosecha va en el JSON.

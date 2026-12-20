# SPEC 08 — Dosificación y descuento de bodega

> **Estado:** Implementada
> **Depende de:** SPEC 01, SPEC 02, SPEC 03, SPEC 04, SPEC 05, SPEC 06 y SPEC 07 (implementadas)
> **Fecha:** 2026-12-19
> **Objetivo:** Cambiar Aplicaciones por Dosificación, un módulo que calcula mezclas, las lleva al registro de cada lugar y muestra junto todo lo aplicado, con una bodega que se descuenta sola.

Reemplaza el borrador `08-aplicaciones.md`, que no se implementó. De él se conservan el historial y el descuento de bodega.

## Lo que encontré al leer el proyecto

- **El registro ya existe en cada lugar.** Árboles, Huerta y Animales guardan en el almacén `aplicaciones`. Aplicaciones solo muestra "Próximamente".
- **La dosis es un solo texto por insumo.** El de Alisín trae cuatro cultivos juntos. Para cargarla por cultivo hace falta una lista.
- **Pocos insumos se pueden calcular.** Seis de 22 tienen dosis en agua y dos por m² de hormiguero. Los demás no traen dosis, o la traen por hectárea o en cucharadas.
- **La categoría toxicológica no es un campo.** Está dentro de `registro`. La carencia y la reentrada comparten el texto `carenciaReentrada`.
- **"Para entregar" ya no existe.** SPEC 06 quitó el estado del insumo. Lo que hay que entregar está en "No usar".
- **La app usa `ml`, no `cc`.** Son la misma cantidad.
- **`cantidadEnBodega` nadie la descuenta.** Deja de ser cierta después del primer uso.
- **Hay un error al quitar la foto subida de un árbol.** `js/modulos/arboles/repositorio.js` usa `eliminar` sin tomarla de `Raiz.datos`. El árbol se guarda, pero el formulario falla y la foto queda suelta en la base.

## Cambio en una regla del proyecto

`CLAUDE.md` dice que la app nunca calcula ni sugiere dosis. Pasa a decir:

> **Las dosis son siempre las de la etiqueta o las que escribe el usuario.** La app multiplica esa dosis por los litros o los m², pero nunca propone una dosis, no elige dentro de un rango y no calcula la carencia ni los retiros.

## Alcance

**Entra:**

- Módulo Dosificación en lugar de Aplicaciones, con dos vistas: **Calculadora** e **Historial**.
- Dosis de etiqueta por uso y categoría toxicológica, en cada insumo.
- Mezclas en agua y dosis por m².
- Cálculo al revés: para cuántos litros o m² alcanza el producto.
- Avisos de seguridad, "Cómo preparar" y si alcanza la bodega.
- "Usar en registro", con reparto de la mezcla entre varios lugares.
- Mezclas favoritas.
- Historial de solo lectura, con filtros y totales de producto por insumo.
- Descuento de la bodega con las aplicaciones y con las entradas de alimento tomadas de Insumos.
- "Actualizar bodega" y mínimo opcional por insumo.
- CSV del historial, y campos nuevos en el CSV de insumos.
- Corregir el error al quitar la foto subida de un árbol.
- Pruebas de las funciones puras nuevas, y documentos al día.

**Fuera de alcance (specs futuras):**

- Registrar una aplicación sin pasar por la calculadora desde este módulo. Se hace en cada lugar, como hoy.
- Corregir o eliminar desde el historial.
- Dosis por hectárea, en cucharadas o por edad del árbol.
- Mezclar dos productos en el mismo cálculo y decir si son compatibles.
- Registrar lo aplicado en la casa o en los potreros: la app no tiene esos lugares.
- Editar una favorita. Se elimina y se guarda otra.
- Un veredicto "Para entregar".
- Historial de compras y costo de cada aplicación.
- Cronograma, Inicio y Visitas.

## Modelo de datos

### Insumo

Cuatro campos nuevos y opcionales:

```js
{
  dosisEtiqueta: [                        // NUEVO: [] si la etiqueta no trae una que se pueda calcular
    { uso: "Cítricos", minimo: 2, maximo: null, unidad: "ml", por: 1, medida: "L", nota: null }
  ],
  categoriaToxicologica: "IV",            // NUEVO: "I" | "II" | "III" | "IV" | null
  cantidadEnBodega: 2,                    // ya existe: lo contado, más lo que llegó después; null si no se lleva la cuenta
  unidad: "kg",                           // ya existe
  conteoBodega: "2026-12-19T08:00:00",    // NUEVO: cuándo se contó; null si no se lleva la cuenta
  minimoBodega: 0.5                       // NUEVO: avisar cuando queden tantos o menos; null sin aviso
}
```

- **Una dosis** se lee "de `minimo` a `maximo` `unidad` por cada `por` `medida`". Sin rango, `maximo` es `null`.
- `unidad` es `ml`, `L`, `g` o `kg`. `medida` es `"L"` (agua) o `"m2"`.
- El texto `dosis` se conserva. Es lo que dice la etiqueta, y se sigue mostrando.
- **Conteo en insumos guardados de antes:** si tienen cantidad y no `conteoBodega`, se usa `actualizado`, sin cambiar el registro. Al editarlos, esa fecha se guarda en `conteoBodega`, porque `actualizado` cambia.

### Dosis y categorías iniciales

**Tabla para revisar antes de aprobar la spec.** Sale de los textos que ya están en `datos/insumos.json`.

| Insumo | Uso | Dosis |
| --- | --- | --- |
| FIT-002 Alisín | Cítricos | 2 ml por 1 L |
| | Aguacate y mango (a las flores) | 1 ml por 1 L |
| | Plátano (a la hoja cigarro) | 2 ml por 1 L |
| | Rosas | 1 ml por 1 L |
| FIT-004 Trompa SB | Hormiguero | 3 a 5 g por 1 m² |
| FIT-005 Divino 250 EC | Antracnosis | 0,25 ml por 1 L |
| | Alternaria | 0,6 ml por 1 L |
| FIT-006 Potenzol 900 SL | Lavado de la bomba | 300 ml por 100 L |
| | Con plaguicidas | 250 a 500 ml por 100 L |
| FIT-007 Potenzol 3000 SL | Mezclado con químicos | 0,5 a 1 ml por 1 L |
| FIT-008 Lorsban SK | Hormiguero | 30 g por 1 m² |
| DES-001 Deltaforce WG 250 | Hormiga casera | 10 g por 10 L |
| | Cucarachas | 10 g por 10 L |
| | Moscas | 5 g por 10 L |

- **FIT-010 Manzate queda sin lista.** Su etiqueta dice 1 kg por hectárea. Los 50 g por bomba son un cálculo que el propio texto pide confirmar. Cuando lo confirmes, lo agregas en el insumo.
- **Categoría toxicológica:** IV en FIT-002 y FIT-006; III en FIT-004, FIT-005, FIT-007, FIT-010 y DES-002. FIT-008 dice "PELIGRO" sin número: queda en `null`, y el aviso muestra el texto de `registro`.

**Insumos ya guardados:** al arrancar, y después de importar un respaldo, los de la semilla que no tienen estos dos campos (`undefined`) los reciben, igual que se hizo con `nombreCientifico`. Solo si conservan su nombre y, para la lista, su texto `dosis`. No cambia `actualizado`. Una lista vacía o un `null` se respetan.

### Favoritas

En el ajuste `mezclasFavoritas`, un array:

```js
{ id: "MEZ:2026-12-19T08:00:00", nombre: "Alisín para cítricos", codigoInsumo: "FIT-002", uso: "Cítricos",
  cantidad: 2, unidad: "ml", por: 1, medida: "L", preparar: 20, creado: "2026-12-19T08:00:00" }
```

`uso` es `null` si la dosis se escribió a mano.

### Base y respaldo

`BASE_VERSION` sigue en 4 y `RESPALDO_VERSION` en 5: no hay almacenes nuevos y los campos son opcionales. Las favoritas viajan en el respaldo con los ajustes. Las aplicaciones no cambian de forma.

## Comportamiento: Calculadora

### Pasos

1. **Producto.** Lista de todos los insumos, por categoría. Muestra la presentación y el texto de la dosis de la etiqueta.
2. **Uso.** Botones con los usos de `dosisEtiqueta`, más "Otro". Con "Otro", o si el insumo no tiene lista, se escribe "X de producto en Y litros de agua" o "X por Y m²".
3. **Cuánto preparar.** Litros, con atajos de 20, 10 y 1 L. Si la dosis es por m², pide los metros cuadrados, sin atajos.
4. **Resultado.** Se actualiza al escribir.

El uso nunca viene elegido, aunque haya uno solo.

### Cálculo

`producto = (cantidad ÷ por) × lo que se prepara`

- 15 ml en 20 L, para 10 L, da 7,5 ml.
- Se redondea a 3 decimales y se escribe con coma decimal.
- Sale en la unidad de la dosis. Si el insumo lleva su cuenta en otra unidad compatible, muestra también la equivalencia: "40 ml = 0,04 L".
- `ml` se muestra como "ml (cc)" en la calculadora.
- Un valor vacío, 0, negativo o ilegible no da resultado y dice qué falta.

### Rangos

Con un rango se muestran los dos resultados: "De 10 a 20 ml". Para usarla en un registro o guardarla como favorita hay que elegir el mínimo, el máximo o un valor intermedio. Un valor fuera del rango muestra una advertencia, pero se puede usar.

### Al revés

Un selector cambia entre "Cuánto producto necesito" y "Para cuánto me alcanza". En el segundo se escribe el producto que hay y el resultado son los litros o m². Con un rango se muestran los dos: con la dosis mínima alcanza para más.

### Avisos

Salen al elegir el producto, arriba del resultado. Nunca impiden calcular.

| Situación | Aviso |
| --- | --- |
| Vencido | "Este insumo está vencido", con la fecha |
| Veredicto "No usar" | "Este insumo está marcado como «No usar»", y lo que diga Cómo aplicar |
| Veredicto "Solo casa" | "Solo para la casa: nunca en plantas ni animales" |
| Veredicto "Solo potreros" | "Solo para potreros" |
| Veredicto "Último recurso" | "Químico de último recurso" |
| Tiene categoría toxicológica | "Categoría toxicológica III" |
| Tiene `carenciaReentrada` | El texto completo, con el título "Carencia y reentrada" |
| La dosis se escribió a mano | "Esta dosis la escribiste tú: compárala con la etiqueta" |

La app no separa la carencia de la reentrada ni las convierte en fechas.

### ¿Alcanza la bodega?

- **Alcanza:** "En bodega quedan 250 ml".
- **No alcanza:** "Faltan 15 ml", con advertencia.
- **Sin cuenta o con otra unidad:** lo dice y enlaza a Actualizar bodega.
- Con un rango sin elegir, compara con el máximo.

### Cómo preparar

Debajo del resultado, los textos "Cómo aplicar" y "Precauciones" del insumo.

### Usar en registro

1. Se abre un panel con los lugares activos, agrupados y con buscador: árboles, cultivos, camas y lotes.
2. Se elige el lugar y se escribe cuántos litros o m² se gastaron allí. Viene lo que queda de la mezcla. Debe ser mayor que 0 y no pasar de eso.
3. Se abre el formulario del lugar con estos campos llenos:

| Campo | Valor |
| --- | --- |
| Producto | El insumo |
| Dosis usada | "2 ml por 1 L (Cítricos)" |
| Cantidad gastada y unidad | La parte que corresponde a ese lugar |
| Agua (litros) | Los litros de ese lugar, solo en Árboles y Huerta y con dosis en agua |

4. En un árbol queda marcada la actividad del insumo: manejo de plagas (`FIT`), fertilización (`FER`) u otra labor o producto.
5. En un lote, los litros van al final de la dosis usada, porque ese formulario no tiene agua. La clase la elige la persona.
6. Fecha, motivo, días de espera y retiros quedan como en un registro normal: la app no los llena con la etiqueta.
7. Al guardar se vuelve a la calculadora, que dice "Registrado en ARB-05 · quedan 12 L de esta mezcla", con "Usar en otro lugar". Cancelar también vuelve, sin gastar la mezcla.

- Todo se puede corregir en el formulario antes de guardar. Lo que queda de la mezcla se cuenta con los litros del punto 2.
- **La mezcla en curso vive en memoria.** Al recargar la página se pierde; lo ya registrado no. Si se abre la ruta sin mezcla, sale el formulario normal.
- Cambiar el producto, la dosis o la cantidad empieza una mezcla nueva. Si quedaba parte de la anterior, pide confirmación.
- La dosis y los litros también pasan por las validaciones del formulario, sin excepciones.

### Favoritas

- **Guardar:** botón junto al resultado. Pide un nombre y propone "Alisín · Cítricos · 20 L".
- **Abrir:** salen arriba de la calculadora. Tocar una llena todo. Se puede cambiar la cantidad antes de usarla.
- **Eliminar:** con confirmación.
- **Si el insumo ya no existe:** sale marcada y solo se puede eliminar.
- **Si la etiqueta cambió:** cuando ese uso ya no está en la lista, o la dosis guardada ya no está dentro de ella, lo advierte al abrirla.

## Comportamiento: Historial

- Lee `aplicaciones`, sin copiar nada. Grupos por mes, de lo más reciente a lo más antiguo.
- **Cada fila:** fecha; insumo, labor o producto; lugar; actividad; motivo; dosis usada y cantidad gastada. Tabla en escritorio y tarjetas en celular.
- **Filtros:**

| Filtro | Opciones |
| --- | --- |
| Fecha | Todo, este mes, últimos 30 días, este año, o desde y hasta |
| Insumo | Los que se han aplicado |
| Lugar | Chips Todos, Árboles, Huerta y Animales, y una lista con cada lugar |
| Actividad | Manejo de plagas, Fertilización, Otra labor y Salud animal |
| Buscador | Producto, código, lugar, motivo, quién aplicó y observaciones |

- **Actividad:** en árboles, cultivos y camas, la misma regla de Árboles (`actividadDe`). Todo lo aplicado a un lote es Salud animal.
- **Totales por insumo:** de lo que pasa los filtros. Cada insumo muestra veces y cantidad, sumando ml con L y g con kg. Las unidades que no se pueden sumar salen aparte. Si hay aplicaciones sin cantidad, dice cuántas.
- **Las entradas de alimento no salen aquí.** Se ven en la ficha del insumo y en la del lote.
- **Ficha:** todos los datos, si descontó de la bodega o por qué no, y enlaces al insumo y al lugar. No tiene Editar ni Eliminar; "Ver en ARB-05" lleva a donde se corrige.
- **Repetir:** en la ficha de una aplicación con insumo. Abre la calculadora con ese producto; el uso y la cantidad se eligen de nuevo, porque la dosis usada es texto libre.
- **Insumo borrado:** muestra su código y "(ya no está en Insumos)", sin Repetir.
- **Vacío:** explica que las aplicaciones se registran en cada árbol, cultivo o lote.

## Comportamiento: Bodega

### Lo que queda

`queda = cantidadEnBodega − salidas posteriores al conteo`. **Se calcula, nunca se guarda.** Corregir o eliminar una aplicación ajusta la bodega sin hacer nada más.

- **Salidas:** las aplicaciones con `codigoInsumo` y `cantidadGastada`, y los alimentos con `tipo: "entrada"` y `codigoInsumo`, en kilos.
- **Posterior al conteo:** de un día después; o del mismo día y creada después del conteo. Lo anterior no descuenta, porque el conteo ya lo incluye.
- **Unidades:** convierte ml ↔ L y g ↔ kg, y redondea a 3 decimales.
- **Sin descontar:** las salidas sin cantidad, sin unidad o con una que no se puede convertir. La ficha del insumo dice cuántas hay.
- **Sin cantidad contada:** muestra "—", como hoy.
- **Si se gastó más de lo contado:** muestra 0 y "Se gastó más de lo contado: cuenta de nuevo". Nunca impide guardar.
- Calcular una mezcla no descuenta nada. Descuenta el registro.

### Actualizar bodega

En `#/insumos/FIT-004/bodega`, desde la ficha del insumo:

| Opción | Resultado |
| --- | --- |
| **Hay** (conteo) | Fija la cantidad, y `conteoBodega` es ahora. Acepta 0. Vacío deja de llevar la cuenta |
| **Llegaron** (compra) | Suma a `cantidadEnBodega`, **sin mover el conteo**. Debe ser mayor que 0 |

- **Por qué una compra no mueve el conteo:** si después se anota una aplicación de ayer, debe descontar.
- **Compra con la cuenta en negativo:** queda justo lo que llegó. **Sin conteo previo:** lo que llegó es el conteo.
- **Unidad:** obligatoria si hay cantidad. En "Llegaron" solo salen las compatibles, y se suma convertida.
- **Cambiar la unidad en "Hay":** convierte el mínimo. Si no se puede, lo quita y lo advierte antes de guardar.
- Al guardar se lee de nuevo el insumo, por si otra pestaña lo cambió.

### Avisos de bodega

| Situación | Insignia | Cuenta como alerta |
| --- | --- | --- |
| Queda 0 o menos, sin mínimo | "Agotado" | No |
| Queda 0 o menos, con mínimo | "Agotado" | Sí |
| Queda más de 0 y hasta el mínimo | "Queda poco" | Sí |

La alerta suma a la insignia del menú de Insumos y a "Solo con alerta". Un insumo cuenta una sola vez, aunque también esté vencido. Sin cantidad contada no hay aviso.

### Cambios en Insumos

- **Lista:** lo que queda, con su insignia. En el resumen, una tarjeta "Por reponer" que filtra.
- **Ficha:** categoría toxicológica; dosis por uso en una tabla, junto al texto de la etiqueta; y en "Bodega y compra", lo que queda, el conteo y su fecha, el mínimo, las salidas desde entonces con enlace a su lugar y el botón **Actualizar bodega**.
- **Formulario:** categoría toxicológica, "Avisar cuando queden" y la lista de dosis, con botones para agregar y quitar renglones. Cada renglón exige uso, cantidad y "por" mayores que 0, y un máximo mayor que el mínimo.
- **Cantidad y unidad:** al crear, como hoy, y la unidad es obligatoria si hay cantidad. Al editar son de solo lectura, con enlace a Actualizar bodega.

### Formularios de aplicación y de alimento

En Árboles, Huerta, Animales y la entrada de alimento de Insumos:

- Al elegir un insumo se ve lo que queda. Al corregir, aclara que ya descuenta lo guardado en ese registro.
- Una unidad vacía toma la del insumo elegido. Abrir un registro no la cambia. En alimento siempre es kg.
- "Esto no descuenta de la bodega" pasa a "La cantidad gastada se descuenta de la bodega".
- Con una fecha anterior al conteo dice "Es anterior al último conteo: no cambia la bodega".

## Rutas

| Ruta | Pantalla |
| --- | --- |
| `#/dosificacion` | Calculadora |
| `#/dosificacion/producto/FIT-002` | Calculadora con ese producto elegido |
| `#/dosificacion/usar` | Panel para elegir el lugar. Sin mezcla, vuelve a la calculadora |
| `#/dosificacion/historial` | Historial |
| `#/dosificacion/historial/<id>` | Ficha en el panel. Si el id no existe, vuelve al historial |
| `#/insumos/FIT-004/bodega` | Actualizar bodega |
| `#/arboles/ARB-05/registrar/mezcla` | Registrar con la mezcla en curso |
| `#/huerta/CUL-01/aplicar/mezcla`, `#/huerta/CAM-01/aplicar/mezcla` | Aplicar con la mezcla en curso |
| `#/animales/LOT-01/aplicar/mezcla` | Aplicar con la mezcla en curso |
| `#/aplicaciones` | Lleva a `#/dosificacion`, por si quedó guardada |

- En el menú y la barra inferior, "Dosificación" ocupa el lugar de "Aplicaciones", con la tecla `6` y el mismo ícono.
- `/` enfoca el buscador del historial y `N` empieza una mezcla nueva, solo en este módulo. Sin insignia en el menú.

## CSV

- **Insumos:** "Cantidad en bodega" es lo que queda. Se agregan "Categoría toxicológica", "Contado el" y "Avisar cuando queden".
- **Historial:** `raiz-aplicaciones-AAAA-MM-DD.csv`, desde Respaldo. Una fila por aplicación, de la más antigua a la más reciente: Fecha, Módulo, Código del lugar, Lugar, Actividad, Código del insumo, Insumo, labor o producto, Motivo, Dosis usada, Cantidad gastada, Unidad, Agua (L), Días de espera para cosechar, Días sin consumir huevos, Días sin consumir carne, Próxima dosis, Aplicó y Observaciones.
- Mismo formato de los demás CSV.

## Archivos

**Nuevos:**

| Archivo | Contenido |
| --- | --- |
| `js/datos/mezcla-en-curso.js` | La mezcla en memoria: ponerla, leer la parte del lugar, marcarla como registrada y borrarla |
| `js/modulos/insumos/bodega.js` | PURO: unidades, salidas, lo que queda, avisos, "Hay" y "Llegaron" |
| `js/modulos/insumos/formulario-bodega.js` | Actualizar bodega |
| `js/modulos/insumos/campos-dosis.js` | Renglones de `dosisEtiqueta` en el formulario |
| `js/modulos/dosificacion/calculo.js` | PURO: cálculo en los dos sentidos, rangos, parte de cada lugar, avisos, textos y validación de favoritas |
| `js/modulos/dosificacion/modelo.js` | PURO: historial con su insumo y su lugar, actividad, filtros, meses, totales y lugares activos |
| `js/modulos/dosificacion/repositorio.js` | Leer la base y guardar favoritas |
| `js/modulos/dosificacion/` `estado.js`, `calculadora.js`, `favoritas.js`, `lugares.js`, `historial.js`, `filtros.js`, `ficha.js`, `pantalla.js` | Vistas |
| `css/modulos/dosificacion.css` | Estilos propios |
| `pruebas/bodega.prueba.js`, `pruebas/calculo-dosificacion.prueba.js`, `pruebas/modelo-dosificacion.prueba.js` | Pruebas |

**Cambian:**

- **Datos:** `datos/insumos.json`, `datos/insumos.js` y `js/datos/semilla.js`.
- **Navegación:** `js/ui/navegacion.js`.
- **Insumos** (`js/modulos/insumos/`): `modelo.js`, `repositorio.js`, `lista.js`, `resumen.js`, `ficha.js`, `formulario.js` y `pantalla.js`. Su insignia también escucha `aplicaciones` y `alimentos`.
- **Registro en cada lugar:** `js/componentes/aplicaciones.js`; en Árboles, `campos-tratamiento.js`, `registro.js`, `repositorio.js` y `pantalla.js`; en Huerta y Animales, `aplicacion.js`, `repositorio.js` y `pantalla.js`; y `js/modulos/animales/alimento.js`.
- **Respaldo:** `js/modulos/respaldo/exportar-csv.js` y `pantalla.js`.
- **Carga:** `index.html` y `pruebas/index.html`. Dosificación va después de Animales y antes de Respaldo.
- **Estilos:** `css/modulos/insumos.css`, y `css/componentes.css` si algo se comparte.
- **Documentos:** `README.md`, `CLAUDE.md` y `datos/LEEME.md`.

**Entre módulos:** Dosificación no llama a las vistas de los otros. Deja la mezcla en `Raiz.datos` y navega; el formulario la toma de allí. Los demás módulos usan las funciones puras de `bodega.js`, y Dosificación usa `actividadDe` de `arboles/dia.js`. Estas excepciones se escriben en `CLAUDE.md`. Lo que queda va en **copias** de los insumos, que nunca se guardan.

## Plan de implementación

La spec es grande. Los pasos 1 a 5 son la bodega, 6 a 10 la calculadora y 11 a 13 el historial y el cierre. Después de cualquiera de ellos la app funciona.

1. **Foto del árbol.** Guardar el árbol y borrar su foto en una transacción (`cambiarVarios`). Verificar que no quede la foto en la base.
2. **Cálculo de la bodega.** `bodega.js` y sus pruebas. La app no cambia.
3. **Bodega en Insumos.** Lo que queda, Actualizar bodega y formulario. Verificar conteo, compra y un insumo guardado de antes.
4. **Mínimo y avisos.** Insignias, "Por reponer", "Solo con alerta" y menú. Verificar cada fila de la tabla.
5. **Bodega en los formularios.** Árboles, Huerta, Animales y alimento. Verificar crear, corregir y eliminar.
6. **Dosis y categoría en Insumos.** Semilla, insumos ya guardados, ficha y formulario. Verificar con una base que ya tenía los 22 insumos.
7. **Cálculo de mezclas.** `calculo.js` y sus pruebas. La app no cambia.
8. **Calculadora.** Menú, rutas, pasos, rangos, al revés, avisos, bodega y cómo preparar.
9. **Usar en registro.** Mezcla en curso, lugares y los formularios. Verificar los cuatro tipos de lugar y el reparto.
10. **Favoritas.** Guardar, abrir, eliminar y casos con cambios en el insumo.
11. **Historial.** `modelo.js` con sus pruebas, lista, filtros, totales, ficha y Repetir.
12. **CSV.** Insumos e historial, con pruebas. Verificar en Excel.
13. **Documentación y revisión final.** Actualizar los documentos, la regla de las dosis y SPEC 07 como Implementada en la tabla de `CLAUDE.md`. Recorrer los criterios con `file://` en Chrome.

## Criterios de aceptación

**Calculadora**

- [x] 15 ml en 20 L, para 10 L, da 7,5 ml.
- [x] Alisín, Cítricos, 20 L, da 40 ml.
- [x] Trompa SB, 4 m², muestra de 12 a 20 g y pide m², no litros.
- [x] Los atajos ponen 20, 10 y 1 L.
- [x] Con un rango no se puede usar en un registro ni guardar como favorita sin elegir un valor.
- [x] Un valor fuera del rango muestra una advertencia.
- [x] Al revés, 250 ml de Alisín para cítricos alcanzan para 125 L.
- [x] Un insumo sin lista muestra el texto de su etiqueta y deja escribir la dosis.
- [x] El uso nunca viene elegido.
- [x] Vacío, 0, negativo y texto no dan resultado ni `NaN`.
- [x] Cada fila de la tabla de avisos sale con un insumo que la cumple, y ninguno impide calcular.
- [x] Dice si alcanza, cuánto falta o que no se lleva la cuenta.
- [x] Calcular no cambia la base.

**Usar en registro**

- [x] Solo salen árboles, cultivos, camas y lotes activos.
- [x] 8 L de una mezcla de 20 L con 40 ml llenan 16 ml y 8 L de agua.
- [x] En un árbol queda marcada la actividad del insumo: `FIT`, `FER` y una de las demás.
- [x] En un cultivo, una cama y un lote salen llenos el producto, la dosis, la cantidad y la unidad.
- [x] Los días de espera y de retiro salen vacíos.
- [x] No deja usar más de lo que queda de la mezcla.
- [x] Al guardar vuelve a la calculadora con lo que queda, y al cancelar no gasta la mezcla.
- [x] Se crea una sola aplicación por lugar, en el almacén `aplicaciones`.
- [x] Repartir 20 L entre tres árboles descuenta 40 ml en total.
- [x] Recargar la página en el formulario no da errores: sale el formulario normal.

**Favoritas**

- [x] Guardar, abrir y eliminar funcionan, y siguen después de recargar.
- [x] Van en el respaldo y vuelven al importarlo.
- [x] Una favorita con el insumo borrado solo se puede eliminar.
- [x] Si la dosis de la etiqueta cambió, lo advierte.

**Historial**

- [x] Muestra las aplicaciones de los tres módulos, agrupadas por mes.
- [x] Cada filtro reduce la lista, se combinan entre sí y el contador coincide.
- [x] "Desde" posterior a "hasta" muestra un error.
- [x] Los totales suman 500 ml y 1 L como 1,5 L, y cambian con los filtros.
- [x] Los totales dicen cuántas aplicaciones no tienen cantidad.
- [x] Ningún botón del historial edita o elimina.
- [x] "Repetir" abre la calculadora con el producto.
- [x] Una aplicación con un insumo borrado se ve sin errores.

**Dosis en Insumos**

- [x] Los insumos ya guardados reciben la lista y la categoría de la tabla, sin cambiar `actualizado` ni otros campos.
- [x] Un insumo con el texto de dosis editado no recibe la lista.
- [x] Borrar todos los renglones y reiniciar la app no los trae de vuelta.
- [x] Un renglón sin uso, con 0 o con el máximo menor que el mínimo muestra error.

**Bodega**

- [x] Con 2 kg contados, una aplicación de 300 g deja 1,7 kg; corregida a 500 g, 1,5 kg; eliminada, 2 kg.
- [x] Descuentan igual un árbol, un cultivo, una cama, un lote y una entrada de alimento de Insumos.
- [x] Un conteo de alimento o una entrada de otro producto no descuentan.
- [x] Una aplicación de un día anterior al conteo no descuenta. El mismo día, solo la creada después.
- [x] Sin cantidad, o con una unidad incompatible, no descuenta y la ficha la cuenta.
- [x] Un insumo con cantidad y sin `conteoBodega` usa `actualizado`, y editar su nombre no cambia lo que queda.
- [x] Si se gastó más de lo contado, muestra 0 y el mensaje, y la aplicación se guarda.
- [x] "Hay 3 kg" deja 3 kg, y "Hay" vacío deja de llevar la cuenta.
- [x] "Llegaron 500 g" con 1,7 kg deja 2,2 kg, sin mover el conteo.
- [x] Después de una compra, anotar una aplicación de ayer, posterior al conteo, descuenta.
- [x] "Llegaron 1 kg" con la cuenta en −0,5 kg deja 1 kg.
- [x] Cambiar la unidad de kg a g convierte el mínimo; de kg a unidad, lo quita y lo advierte.
- [x] Cada fila de la tabla de avisos de bodega se cumple, y un insumo vencido y con poco cuenta una vez.
- [x] "Por reponer" filtra y su número coincide con las filas.
- [x] La insignia del menú cambia al guardar una aplicación, sin recargar.
- [x] Guardar un registro sin tocar nada no lo cambia.
- [x] Ningún insumo de la base contiene el dato calculado.

**General**

- [x] `#/aplicaciones` lleva a `#/dosificacion`, y el menú ya no dice "Aplicaciones".
- [x] Exportar e importar un respaldo conserva las dosis, la bodega y las favoritas. Uno de versión 5 anterior se importa sin errores.
- [x] Los dos CSV abren en Excel con tildes, columnas y decimales correctos.
- [x] Quitar la foto subida de un árbol guarda sin error y borra la foto de la base.
- [x] Todas las pruebas de `pruebas/index.html` pasan.
- [x] La app abre con doble clic, sin internet y sin errores en la consola.
- [x] A 390 px no hay desplazamiento horizontal, y "Dosificación" cabe en la barra inferior.
- [x] Todo texto que viene de datos pasa por `escaparHtml()`.
- [x] Ningún archivo de `js/` pasa de ~300 líneas.

## Decisiones

**Del usuario:**

- **Sí:** Dosificación en lugar de Aplicaciones. El registro se queda en cada lugar.
- **Sí:** la bodega en esta misma spec. Se propuso separarla por tamaño.
- **Sí:** lista de dosis inicial tomada de los textos, revisada por el usuario.
- **Sí:** dosis por m², por los cebos para la arriera.
- **Sí:** campo de categoría toxicológica. **No:** veredicto "Para entregar".
- **Sí:** repartir la mezcla por litros gastados en cada lugar. **No:** la mezcla completa en cada registro, que descontaría de más.
- **Sí:** mostrar los dos extremos de un rango. **No:** empezar en el mínimo.
- **Sí:** bodega, cómo preparar, repetir y cálculo al revés.
- **No:** un botón "Nueva aplicación", que repetiría el registro de cada lugar.
- **Sí:** el alimento de Insumos descuenta, contar y sumar compras, y mínimo por insumo.

**Técnicas:**

- **Sí:** una lista estructurada. **No:** leer las dosis del texto con reglas: un error daría una dosis equivocada.
- **Sí:** calcular lo que queda. **No:** restar al guardar, porque un solo olvido descuadra la cuenta.
- **Sí:** la mezcla en curso en memoria. **No:** en la dirección, que sería larga y se podría repetir con Atrás.
- **Sí:** favoritas en `ajustes`. **No:** un almacén nuevo, que obliga a cambiar la base y el respaldo.

**Definido al escribir la spec, sin preguntarlo:**

- Manzate queda sin dosis en la lista.
- Todo lo aplicado a un lote cuenta como Salud animal.
- "Repetir" trae solo el producto.
- Después de "Usar en registro" se vuelve a la calculadora, no a la ficha del lugar.
- "Agotado" sin mínimo no suma a la insignia del menú.
- El CSV del historial, que venía del borrador anterior.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Una dosis mal copiada da una mezcla equivocada | El usuario revisa la tabla antes de aprobar. La calculadora siempre muestra el texto de la etiqueta al lado |
| Confiar en el cálculo con un producto que no se debe usar | Los avisos van arriba del resultado |
| Lo aplicado en la casa o en potreros no tiene dónde registrarse y no descuenta | "Hay" corrige la cuenta. Un lugar para eso sería otra spec |
| Los litros por lugar son aproximados y la cuenta se aleja de la realidad | "Hay" la corrige en cualquier momento |
| Un insumo guardado de antes usa `actualizado` como conteo | La ficha muestra la fecha. Contar de nuevo lo corrige |
| Es la spec más grande del proyecto | Tres bloques que funcionan por separado, con pausa en cada paso |

## Preguntas abiertas

Ninguna. Falta que el usuario revise la tabla de [dosis iniciales](#dosis-y-categorías-iniciales).

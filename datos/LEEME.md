# Datos para la app Raíz

Datos de la finca (Montebello, Antioquia, clima frío) reunidos el 3 y el 14 de diciembre de 2026. Saúl vive en la finca. Tiene 14 frutales, una huerta pequeña aparte y un corral en construcción para 60 gallinas, que estarán siempre en galpón.

## Archivos

- `insumos.json`: un array con los 23 insumos, del INS-01 al INS-23.
- `arboles.json`: un array con los 14 frutales, del ARB-01 al ARB-14.
- `insumos.js` y `arboles.js`: los mismos datos, en el formato que la app carga la primera vez que se abre. Si cambias un `.json`, hay que actualizar su `.js`.
- `fotos/`: una foto por insumo, con el nombre de su código (`INS-01.jpg`). En la app van en `fotos/insumos/` y `fotos/arboles/` (`ARB-01.jpg` … `ARB-14.jpg`, una por árbol).

Reglas: claves en español y camelCase, `null` donde falta el dato, fechas en formato ISO (`AAAA-MM-DD`, o `AAAA-MM` si la etiqueta solo da mes y año).

## Campos de insumos.json

| Campo | Qué es |
| --- | --- |
| codigo | INS-01 … INS-23. Clave única |
| nombre, presentacion, tipo | Nombre comercial, tamaño y marca, y clase de producto |
| veredicto | `usar` (base del manejo), `ultimoRecurso`, `soloCasa`, `soloPotreros` o `noUsar` |
| composicion | Ingrediente activo y concentración |
| registro | Registro tal como aparece en la etiqueta (ICA, INVIMA, Minsalud o ninguno) |
| registroIca | Solo el número ICA, o `null` |
| vencimiento | Fecha de vencimiento ISO, o `null` si la etiqueta no la muestra |
| vencimientoTexto | Lo que dice la etiqueta, por ejemplo "VENCIDO" o "ESTE MES" |
| paraQueSirve, controlaPreviene, dondeSeUsa | Uso, plagas o problemas que ataca, y cultivos o lugares |
| dosis | Dosis de la etiqueta. "Pendiente" o "sin dosis" significa que la etiqueta no la trae |
| comoAplicar, carenciaReentrada, precauciones | Forma de aplicación, días antes de cosechar y horas antes de reentrar, y cuidados |
| cantidadEnBodega, unidad, fechaCompra, precioCop, lugarCompra, notas | Vacíos (`null`), para llenar desde la app |
| foto | Ruta relativa a la foto |

## Campos de arboles.json

| Campo | Qué es |
| --- | --- |
| codigo, numero | ARB-01 … ARB-14, en el orden de las fotos del inventario |
| nombre, variedad, ubicacion | Nombre común, variedad probable y dónde está |
| especie | `limon`, `naranjo`, `mandarina`, `guayabo`, `aguacate`, `lulo`, `tomateDeArbol`, `papayo`, `platano` u `otra` |
| fechaSiembra | Vacía (`null`), para llenar desde la app |
| estado | `bueno`, `regular` o `malo` |
| estadoDetalle, diagnostico, tratamiento | Texto del inventario del 3 de diciembre |
| prioridad | `normal`, `alta` o `urgente` |
| plagasActivas | Plagas que el inventario da por presentes (`arriera`, `pulgon`…). `[]` si no hay. Las sospechas quedan en el diagnóstico |
| alturaCm | Altura aproximada, o `null` |
| ultimaRevision, proximaRevision | Fechas ISO |
| notas | Lo que el inventario anotó junto al nombre, o `null` |
| foto | Ruta relativa a la foto (`fotos/arboles/ARB-01.jpg`) |

En la app, `tratamiento` se muestra como "Manejo recomendado": es lo que conviene hacer, no lo que ya se hizo. El estado, la prioridad, las plagas y las fechas de revisión pasan a ser la primera revisión de cada árbol.

## Contexto para la IA

- La plaga principal es la arriera (Acromyrmex) en los cítricos. Los más afectados son los árboles 5 y 12 (naranjos) y el 7 (limón Tahití).
- En la huerta hay babosas. La app la lleva por camas (`CAM-NN`) y cultivos (`CUL-NN`). No hay datos de partida: la llena Saúl desde la app.
- Los animales se llevan por lotes (`LOT-NN`): las 60 gallinas del galpón serán el primero. Tampoco hay datos de partida. Ningún insumo es alimento, vacuna ni medicamento: por eso en Animales se puede elegir un insumo o escribir el nombre del producto.
- Los días de retiro de huevos y de carne los escribe Saúl, de la etiqueta o de lo que diga el veterinario. La app nunca los calcula ni sugiere vacunas, dosis o raciones.
- Saúl quiere un manejo muy orgánico: lo químico solo como último recurso.
- Las dosis son siempre las de la etiqueta; nunca hay que inventarlas.
- Para registrar las aplicaciones, la app puede usar estos campos: fecha, codigoInsumo, arbolOCultivo, plagaOMotivo, dosisUsada, cantidadGastada, unidad, aguaLitros, quienAplico, observaciones (los mismos de la hoja Aplicaciones del Excel). Los tratamientos de Árboles y las aplicaciones de Huerta ya se guardan así, en el almacén `aplicaciones`. Las de Huerta agregan `diasCarencia`: los días de espera antes de cosechar, que escribe Saúl según la etiqueta. Las de Animales agregan `clase`, `producto` (si no es un insumo), `diasRetiroHuevos`, `diasRetiroCarne` y `proximaDosis`, y su `arbolOCultivo` es el código del lote.

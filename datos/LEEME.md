# Datos para la app Raíz

Datos de la finca (Montebello, Antioquia, clima frío) reunidos el 3 y el 14 de diciembre de 2026. Saúl vive en la finca. Tiene 14 frutales, una huerta pequeña aparte y un corral en construcción para 60 gallinas, que estarán siempre en galpón.

## Archivos

- `insumos.json`: un array con los 22 insumos, con su código por categoría (FER-001 a FER-007, FIT-001 a FIT-011 y DES-001 a DES-005; DES-003, el ácido sulfónico, ya no está). Antes de SPEC 06 eran INS-01 a INS-23; la tabla de códigos viejos y nuevos está en `specs/06-insumos-categorias.md`.
- `arboles.json`: un array con los 14 frutales, del ARB-01 al ARB-14.
- `insumos.js` y `arboles.js`: los mismos datos, en el formato que la app carga la primera vez que se abre. Si cambias un `.json`, hay que actualizar su `.js`.
- `fotos/`: una foto por insumo, con el nombre de su código (`FIT-001.jpg`), en `fotos/insumos/`, y una por árbol en `fotos/arboles/` (`ARB-01.jpg` … `ARB-14.jpg`).

Reglas: claves en español y camelCase, `null` donde falta el dato, fechas en formato ISO (`AAAA-MM-DD`). El vencimiento siempre lleva día: si la etiqueta solo da mes y año, es el último día del mes.

## Campos de insumos.json

| Campo | Qué es |
| --- | --- |
| codigo | Prefijo de la categoría y 3 dígitos (`FIT-001`). Clave única; la app no reutiliza un número |
| categoria | `FER`, `FIT`, `ALI`, `VET`, `DES` o `SEM` (ver `CATEGORIAS` en `js/modulos/insumos/modelo.js`) |
| subtipo | Uno de los de su categoría (`SUBTIPOS`), por ejemplo `hormiguicida` |
| nombre, presentacion | Nombre comercial, y tamaño y marca |
| tipo | Forma del producto: `liquido`, `polvo`, `granulado`, `cebo`, `adhesivo`… (`TIPOS_INSUMO`), o `null` |
| veredicto | `usar` (base del manejo), `ultimoRecurso`, `soloCasa`, `soloPotreros` o `noUsar` |
| composicion | Ingrediente activo y concentración |
| registro | Registro tal como aparece en la etiqueta (ICA, INVIMA, Minsalud o ninguno), con el número ICA |
| vencimiento | Fecha de vencimiento `AAAA-MM-DD`, o `null` si la etiqueta no la muestra |
| elaboracionLote | Fecha de elaboración o lote, tal como aparece en la etiqueta, o `null` |
| paraQueSirve, controlaPreviene, dondeSeUsa | Uso, plagas o problemas que ataca, y cultivos o lugares |
| dosis | Dosis de la etiqueta. "Pendiente" o "sin dosis" significa que la etiqueta no la trae |
| dosisEtiqueta | Las dosis de la etiqueta que se pueden calcular: `[{ uso, minimo, maximo, unidad, por, medida, nota }]`. Se lee «de `minimo` a `maximo` `unidad` por cada `por` `medida`»; `maximo` es `null` si no hay rango, `unidad` es `ml`, `L`, `g` o `kg`, y `medida` es `L` (agua) o `m2`. `[]` si la etiqueta no trae una clara, como la del Manzate (FIT-010), que es por hectárea |
| categoriaToxicologica | `I`, `II`, `III` o `IV`, o `null` si la etiqueta no la dice |
| comoAplicar, carenciaReentrada, precauciones | Forma de aplicación, días antes de cosechar y horas antes de reentrar, y cuidados |
| cantidadEnBodega, unidad, fechaCompra, precioCop, lugarCompra | Vacíos (`null`), para llenar desde la app. Al contar, la app guarda además `conteoBodega` (cuándo) y `minimoBodega` (avisar cuando queden) |
| notas | Notas. En la semilla empiezan con "Tipo anterior:", la descripción que tenía antes `tipo` |
| foto | Ruta relativa a la foto (`fotos/insumos/FIT-001.jpg`) |

## Campos de arboles.json

| Campo | Qué es |
| --- | --- |
| codigo, numero | ARB-01 … ARB-14, en el orden de las fotos del inventario |
| nombre, variedad, ubicacion | Nombre común, variedad probable y dónde está |
| nombreCientifico | El de la especie (`Persea americana`), sin el autor. Es general: no depende de la variedad |
| especie | Una clave de `ESPECIES` (`js/modulos/arboles/modelo.js`): `aguacate`, `limon`, `tomateDeArbol`… u `otra` |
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
- Las dosis son siempre las de la etiqueta o las que escribe Saúl; nunca hay que inventarlas. La app solo las multiplica por los litros o los m².
- Para registrar las aplicaciones, la app puede usar estos campos: fecha, codigoInsumo, arbolOCultivo, plagaOMotivo, dosisUsada, cantidadGastada, unidad, aguaLitros, quienAplico, observaciones (los mismos de la hoja Aplicaciones del Excel). Los tratamientos de Árboles y las aplicaciones de Huerta ya se guardan así, en el almacén `aplicaciones`. Las de Huerta agregan `diasCarencia`: los días de espera antes de cosechar, que escribe Saúl según la etiqueta. Las de Animales agregan `clase`, `producto` (si no es un insumo), `diasRetiroHuevos`, `diasRetiroCarne` y `proximaDosis`, y su `arbolOCultivo` es el código del lote. Todas se ven juntas en Dosificación → Historial, y su `cantidadGastada` se descuenta de la bodega.

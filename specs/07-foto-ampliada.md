# SPEC 07 — Foto ampliada en las listas y nombres de los árboles

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02, SPEC 03, SPEC 04, SPEC 05 y SPEC 06 (implementadas)
> **Fecha:** 2026-12-18
> **Objetivo:** Ver en grande la foto de un registro desde la lista de cualquier módulo, al pasar el mouse o al tocarla en el celular, sin abrir su ficha. Además, ver la variedad y el nombre científico de los árboles, corregir cualquier registro del historial y, en Árboles, llevar una rutina por estado, anotar todo en un solo formulario y ver y filtrar por especie.

## Lo que encontré al leer el proyecto

- **Las cuatro listas usan la misma pieza.** Árboles, Insumos, Huerta y Animales pintan la foto con `htmlFoto(url, "miniatura", …)` (`js/componentes/foto.js`). Un solo componente sirve para todas, sin tocar los módulos.
- **La miniatura y la foto grande son el mismo archivo.** La miniatura solo lo muestra recortado, así que no hay que cargar ni guardar otra imagen.
- **Las fotos de los 14 árboles son verticales (567 × 1280).** Las de insumos miden hasta 560 de ancho y 640 de alto.
- **La lista de cultivos también sale en la ficha de una cama.** Es la misma función (`listaCultivos`), así que allí también funcionará.
- **En Animales la foto no es un enlace.** Hoy tocarla no hace nada; el enlace es el nombre del lote.
- **El router solo escucha `hashchange`.** Agregar una entrada al historial con la misma dirección no vuelve a pintar la pantalla. Eso permite cerrar la foto con el botón Atrás.

## Alcance

**Entra:**

- **Con mouse:** al pasar sobre una miniatura aparece al lado la foto completa, flotante. Desaparece al salir.
- **Al tocar (celular o pantalla táctil):** la foto se abre en pantalla completa, sobre fondo oscuro.
- Las miniaturas de las listas de Árboles, Insumos, Huerta y Animales, y las de los cultivos en la ficha de una cama.
- **Variedad en la lista de Árboles** (agregado el 2026-12-18, a pedido del usuario): debajo del nombre, en la tabla y en las tarjetas.
- **Nombre científico en la ficha del árbol** (agregado el 2026-12-18, a pedido del usuario): campo nuevo, ya lleno en los 14 árboles del inventario.
- **Lista de especies** (agregado el 2026-12-18, a pedido del usuario): 28 opciones en el campo Especie de Árboles.
- **Calendario en Fecha de siembra** de los árboles (agregado el 2026-12-18, a pedido del usuario). Era el único campo de fecha de la app que se escribía a mano.
- **Foto principal de la ficha** (agregado el 2026-12-18, a pedido del usuario): también se amplía, en los cuatro módulos, con el mouse y al tocarla.
- **Zoom en la foto a pantalla completa** (agregado el 2026-12-18, a pedido del usuario). Con mouse, se abre con un clic en la miniatura, en la foto flotante o en la foto de la ficha.
- **Editar revisiones** en Árboles, Huerta y Animales (agregado el 2026-12-18, a pedido del usuario).
- **Editar tratamientos y aplicaciones** en los tres módulos, y registros del historial como tarjetas con botones (agregado el 2026-12-18, a pedido del usuario).
- **Datos de las fichas más fáciles de leer** en todos los módulos (agregado el 2026-12-18, a pedido del usuario).
- **Editar cosechas, huevos, alimento y entradas y salidas** (agregado el 2026-12-18, a pedido del usuario).
- **Rutina de los árboles** (agregada el 2026-12-18, a pedido del usuario): revisión semanal, manejo de plagas según el estado y fertilización mensual.
- **Registrar e historial por día** en Árboles (agregado el 2026-12-18, a pedido del usuario): un solo formulario y un solo historial.
- **Barra y filtros por especie** en Árboles (agregado el 2026-12-18, a pedido del usuario), con el estilo de Insumos.
- Pruebas de la función que ubica la foto flotante.
- Actualizar `README.md` y `CLAUDE.md`.

**Fuera de alcance (specs futuras):**

- Las fotos del historial y la de los formularios.
- Mostrar la foto grande al recorrer la lista con el teclado.
- Girar, descargar o pasar de una foto a otra.
- Texto o botones sobre la foto flotante.
- Los demás cambios del módulo Árboles.

## Modelo de datos

El árbol tiene un campo nuevo, `nombreCientifico` (texto o `null`). Las revisiones de árboles tienen `proximaElegida` (ver [Rutina](#rutina-de-los-árboles)). No cambian la base (`BASE_VERSION`) ni el respaldo (`RESPALDO_VERSION`). El CSV de árboles gana las columnas "Nombre científico", antes de "Variedad", y "Última fertilización".

- **Árboles ya guardados:** al arrancar, y después de importar un respaldo, los del inventario que no tienen el campo lo reciben de la semilla. Solo si conservan su especie; nada más cambia en ellos.
- **Si la persona lo edita o lo deja vacío**, la app no lo vuelve a llenar.

## Comportamiento

### Qué gesto hace qué

Se decide por el puntero de cada evento (`pointerType`), no por el ancho de la pantalla. Así, un portátil con pantalla táctil responde bien a los dos.

| Gesto sobre la miniatura | Resultado |
| --- | --- |
| Pasar el mouse | Foto flotante |
| Clic con el mouse, en ella o en la flotante | Foto en pantalla completa; **no** abre la ficha (cambiado el 2026-12-18, a pedido del usuario) |
| Toque con el dedo o lápiz | Foto en pantalla completa; **no** abre la ficha |
| Clic o toque en el resto de la fila o tarjeta | Igual que hoy |
| Tab y Enter | Igual que hoy: Enter abre la ficha, sin foto flotante |

Un registro sin foto, o con la foto rota, muestra su ícono. Ese ícono no se amplía y se comporta como hoy.

### Foto flotante (mouse)

- **Tamaño:** máximo 480 px de ancho y 640 de alto, completa y sin recortar. Conserva su proporción y nunca se estira por encima de su tamaño real. La foto de un árbol queda de unos 284 × 640.
- **Ventana pequeña:** se reduce para caber, con 12 px de margen en cada borde.
- **Posición:** a la derecha de la miniatura, a 12 px, y centrada con ella en vertical. Si no cabe a la derecha, va al lado con más espacio. Se corrige para no salirse de la ventana.
- **Aparición:** espera 150 ms, para que no parpadee al cruzar la lista con el mouse.
- **Se puede usar:** el mouse puede pasar de la miniatura a la foto y quedarse en ella, con el mismo [zoom](#zoom) dentro de su marco. Hay 250 ms para cruzar. Si no cabe al lado y tapa la miniatura, no recibe el mouse. Los lectores de pantalla la ignoran, porque la miniatura ya tiene su texto.
- **Desaparece** al salir de la miniatura y de la foto, hacer scroll, hacer clic por fuera, presionar una tecla, cambiar el tamaño de la ventana o cambiar de ruta. También si la lista se vuelve a pintar.
- Solo hay una a la vez.

### Foto en pantalla completa (clic o toque)

- Foto completa y centrada sobre fondo oscuro, con un botón **X** de al menos 44 × 44 px.
- Se cierra al tocar el fondo, con la X, con `Esc` o con el botón **Atrás**. Siempre vuelve a la lista en el mismo punto, con los mismos filtros.
- Es un diálogo (`role="dialog"`, `aria-modal="true"`) con el nombre del registro como etiqueta. El foco va a la X y, al cerrar, vuelve a donde estaba.
- Mientras está abierta, la lista no hace scroll y los atajos (`1`–`8`, `/`, `N`) no funcionan.
- **Botón Atrás:** al abrir se agrega una entrada al historial con la misma dirección (`history.pushState`). Cerrar de cualquier otra forma la consume con `history.back()`, para que no sobren entradas.

### Capas

| Elemento | `z-index` |
| --- | --- |
| Panel de la ficha (hoy) | 40 |
| **Foto flotante** | 50 |
| Modal (hoy) | 60 |
| Aviso fijo (hoy) | 100 |
| **Foto en pantalla completa** | 110 |

La aparición tiene una transición corta, que se quita con `prefers-reduced-motion: reduce`.

### Doble toque

Después de cerrar la foto se ignoran los toques durante 350 ms. Sin eso, el segundo toque de un doble toque abriría la ficha que queda debajo.

### Variedad en la lista de Árboles

- Se muestra el campo `variedad` que ya existe, tal como está escrito, con el nombre científico si lo trae: "Calamondín (Citrus × microcarpa), confirmado por el fruto".
- Orden: nombre, variedad (en cursiva y verde) y ubicación (en gris, como hoy).
- Un texto largo pasa al renglón siguiente; no se corta.
- Un árbol sin variedad no muestra ese renglón.
- En la tabla, la miniatura pasa de 44 a 64 px para llenar la fila de tres renglones. En las tarjetas ya mide 64 px.
- Se corrige desde **Editar**, en el campo Variedad, como hoy.

### Nombre científico en la ficha

- En **Datos**, antes de la variedad y en cursiva. No sale en la lista.
- Se escribe o corrige en el formulario del árbol. Allí la variedad ocupa todo el ancho, como la ubicación. El buscador también lo encuentra.
- Es el de la especie, sin el autor:

| Árboles | Nombre científico |
| --- | --- |
| ARB-01 | Citrus × microcarpa |
| ARB-02, ARB-04 | Psidium guajava |
| ARB-03 | Citrus × limonia |
| ARB-05, ARB-12 | Citrus × sinensis |
| ARB-06 | Solanum betaceum |
| ARB-07 | Citrus × latifolia |
| ARB-08, ARB-14 | Persea americana |
| ARB-09 | Citrus reticulata |
| ARB-10 | Solanum quitoense |
| ARB-11 | Musa × paradisiaca |
| ARB-13 | Carica papaya |

### Lista de especies

- El campo Especie ofrece, en este orden: Aguacate, Arándano, Breva, Chirimoya, Ciruelo, Curuba, Durazno, Feijoa, Fresa, Granadilla, Guayabo, Gulupa, Limón, Lulo, Macadamia, Mandarina, Manzano, Mora, Naranjo, Níspero, Papayo, Papayuela, Pero, Pitahaya, Plátano, Tomate de árbol, Uchuva, Otra.
- Los árboles registrados no cambian: las 10 especies de antes siguen en la lista, con la misma clave guardada.
- El filtro de la lista sigue mostrando solo las especies que hay en la finca, ahora en este orden.

### Fecha de siembra con calendario

- Es un campo `type="date"`, como los demás de la app, y no acepta fechas futuras.
- Antes se podía guardar solo el mes ("2024-05"). Un valor así se conserva al editar el árbol, con un aviso debajo del campo, hasta que se elija un día.

### Foto de la ficha

- Funciona igual que en las listas: flotante con el mouse y pantalla completa al tocarla. El clic con mouse la abre fija en pantalla completa, para hacer zoom.
- **Tamaño de la flotante:** hasta 960 × 960, con 12 px de margen y sin tapar la foto de la ficha, si hay al menos 480 px al lado. La de un árbol queda de 388 × 876 en una ventana de 1440 × 900.
- Como el panel está a la derecha, sale a la izquierda, sobre la lista oscurecida.
- Si la foto es tan pequeña que no se vería al menos un 10 % más grande, no aparece.

### Zoom

| Gesto en la foto flotante o a pantalla completa | Resultado |
| --- | --- |
| Rueda del mouse, o pellizcar | Acerca o aleja hacia el cursor o los dedos, de la foto completa hasta 4 veces |
| Arrastrar | Mueve la foto acercada, sin pasarse de sus bordes |
| Doble clic o doble toque, a pantalla completa | Acerca 2,5 veces a ese punto; si ya está acercada, vuelve a la foto completa |
| Un clic en la foto flotante | La abre a pantalla completa |
| Un clic o toque en la foto a pantalla completa | Nada: ya no la cierra |

- Arrastrar nunca cierra la foto, aunque termine en el fondo.
- Los 350 ms que se ignoran después de cerrar valen también para el mouse: debajo de la X queda "Dar de baja".

### Editar revisiones

> En Árboles lo reemplazó [Registrar e historial por día](#registrar-e-historial-por-día): se edita el día completo. Las reglas de la banda y de la próxima revisión siguen valiendo.

- Cada revisión de la ficha tiene **Editar** al lado de "Eliminar". La del inventario o de alta también se edita, aunque no se puede eliminar.
- Abre el mismo formulario de revisar, con lo guardado: estado, plagas o problemas, afectados, banda, prioridad, foto, nota, fecha y próxima revisión. Ruta `…/revisar/<id>`.
- El estado, las alertas y la próxima tarea se recalculan solos.
- **Próxima revisión:** sigue a la fecha y la prioridad, salvo que se hubiera puesto a mano.
- **Banda de Sáfertac:** el tratamiento que creó la revisión cambia con ella (fecha y texto), se borra si la banda se desmarca y se crea si se marca. Si ya se había eliminado a mano, no vuelve.
- En un cultivo o un lote terminado no hay botones, como hoy.

### Editar tratamientos y aplicaciones

> En Árboles también se editan con el día completo. El tratamiento de una banda cambia con su revisión; lo que ya tuviera anotado (cantidad, observaciones) se conserva.

- Cada tratamiento (Árboles) o aplicación (Huerta y Animales) tiene **Editar** al lado de "Eliminar", con los mismos permisos. Ruta `…/aplicacion/<id>`.
- Abre el mismo formulario de registrar, con todo lo guardado, y corrige ese registro. Los días de espera, los retiros y la próxima dosis se recalculan solos.
- En Huerta no se cambia dónde se aplicó. Las de toda la cama se editan desde la ficha de la cama.
- Si el insumo ya no está en Insumos, su código se conserva.
- El tratamiento de una banda se puede corregir sin cambiar su revisión. Si luego se edita la revisión, no pisa la fecha ni las observaciones corregidas. Con otro insumo, deja de estar ligado a ella.

### Registros del historial

- En todas las fichas, cada registro es una tarjeta. **Editar** y **Eliminar** son botones pequeños con ícono; en celular, solo el ícono.
- Los datos de un tratamiento van en dos columnas, con la etiqueta arriba.

### Datos de las fichas

- En Insumos, Árboles, Huerta y Animales, los datos van en un recuadro con un renglón por dato: la etiqueta a la izquierda y el valor en negrita a la derecha.
- Los textos largos (notas, diagnóstico, manejo, uso, dosis y precauciones) van a todo el ancho, con la etiqueta arriba.
- La banda de un árbol activo se ve en la Rutina; la de uno dado de baja, en su recuadro.
- Los datos cortos de la banda, los huevos y el alimento van en recuadros. Los insumos aplicados, en tarjetas.
- Solo cambia la presentación: se muestran los mismos datos.

### Editar cosechas, huevos, alimento y entradas y salidas

- Cada registro tiene **Editar** al lado de "Eliminar", con los mismos permisos. Abre el formulario de registrar con lo guardado y corrige ese registro.
- **Cosecha** (`…/cosechar/<id>`): cantidad, unidad, fecha y nota. No cambian la próxima cosecha ni el cultivo.
- **Huevos** (`…/huevos/<id>`): si se cambia el día, el registro pasa a ese día. Si ese día ya está anotado, es error.
- **Alimento** (`…/alimento/<id>`): una entrada sigue siendo entrada y un conteo, conteo. La ración se cambia como hoy.
- **Entradas y salidas** (`…/mover/<id>`): tipo, cantidad, fecha, causa, valor y nota. No se cambia entrada por salida ni los lotes de un traslado: para eso se elimina y se registra de nuevo. Ningún día puede quedar con animales de menos, en ninguno de los dos lotes.
- El registro inicial del lote se edita en el formulario del lote.

### Rutina de los árboles

Reemplaza los plazos de la SPEC 03 (4, 7 o 14 días, y la banda cada 3). El usuario revisa todos los árboles los lunes.

| Actividad | Bueno | Regular | Malo o urgente | Se cumple con |
| --- | --- | --- | --- | --- |
| Revisión general | Todos los lunes | Todos los lunes | Todos los lunes | Guardar una revisión |
| Manejo de plagas | Cada 15 días; con plagas marcadas, cada 8 | Cada 8 días | Cada 3 o 4 días | Un insumo Fitosanitario o la labor Control manual |
| Banda de Sáfertac | Cada 15 días | Cada 8 días | Cada 3 o 4 días, igual que con arriera u otras hormigas | Mirarla en una revisión |
| Fertilización | Cada mes | Cada mes | Cada mes | Un insumo de Fertilizantes o la labor Abono |

- **Fechas:** 8 días es el lunes siguiente; 15 días y un mes (30), el lunes más cercano; 3 o 4 días son 4, o 3 si cae lunes.
- La banda se cambia el lunes más cercano a los 30 días. Si ya toca cambiarla, no se pide además mirarla.
- Plagas y fertilización sin ningún registro: el plazo corre desde que el árbol se agregó a la app.
- La próxima revisión se puede cambiar a mano (`proximaElegida: true`) y se respeta. Las revisiones de antes no traen el campo: si su fecha es la que proponía la app, vale la nueva. No se modifica ningún dato guardado.
- El manejo es orgánico. El control químico solo se menciona en árboles malos o urgentes, como último recurso. La app no elige producto ni dosis.
- **Lista:** "Próxima tarea" lleva debajo un mensaje corto: lo demás que ya toca o la tarea siguiente. Sin recuadro de resumen: se probó y el usuario lo quitó.
- **Ficha:** la sección "Rutina" trae siempre las cuatro actividades, con su ícono, cada cuánto va, la última vez, la próxima y cuántas están hechas. Las alertas de las tareas van ahí; arriba solo queda "Árbol urgente". No lleva botones de otros árboles.
- **Casillas:** lo hecho sale marcado; lo pendiente, al tocarlo, abre "Registrar" con esa actividad marcada.
- Todas cuentan en las alertas y en el número del menú.
- El CSV de árboles agrega "Última fertilización".
- **Fuera de alcance:** el módulo Cronograma, que usará estas mismas fechas.

### Registrar e historial por día

El usuario vio el mismo trabajo dos veces ("Banda puesta" como revisión y como tratamiento) y tres caminos para anotarlo. En Árboles queda uno solo.

- **Registrar** (`…/registrar`, o `…/registrar/<actividad>` con esa ya marcada) reemplaza a "Revisar" y "Registrar tratamiento". Pide la fecha y muestra cinco actividades: revisión general, manejo de plagas, banda, fertilización y otra labor o producto. Solo se abren los campos de las marcadas.
- La revisión viene llena con lo de la última. La banda se anota en la revisión de ese día, así que se marcan juntas.
- Plagas y fertilización: sin producto (labor Control manual o Abono) o con un insumo de su categoría, con su etiqueta, sus advertencias, dosis y cantidad.
- Si ese día ya tenía una revisión hecha en la app, se completa esa en vez de crear otra.
- **Historial** reemplaza a "Revisiones" y "Tratamientos": una tarjeta por día. La banda y su Sáfertac salen en un solo renglón.
- **Editar** (`…/dia/AAAA-MM-DD`) abre el mismo formulario con lo de ese día; lo que se desmarca se borra al guardar. **Eliminar** borra lo de ese día, menos la revisión del inventario o de alta, y antes dice qué se va a borrar.
- Los datos guardados no cambian de forma: siguen en `revisiones` y `aplicaciones`.
- Una labor no pide dosis ni cantidad; si una guardada antes las tenía, se conservan. Al poner la banda no se anota la cantidad de Sáfertac.
- Solo en Árboles. Huerta y Animales siguen igual.

### Barra y filtros por especie

- **Barra:** debajo de las tarjetas de Árboles, un tramo por especie según cuántos árboles activos hay, con su leyenda. Es el mismo componente de las categorías de Insumos. Solo salen las especies que hay en la finca.
- **Filtros:** en el mismo orden y estilo que Insumos: el buscador a todo el ancho; un chip por especie, con ícono y color; y la lista "Estado" (con "Dados de baja") junto a "Solo con alerta". Antes el estado eran los chips y la especie, la lista.
- Tocar un tramo, su leyenda o su chip filtra por esa especie; tocar de nuevo el tramo o la leyenda quita el filtro. Las tarjetas Bueno, Regular y Malo siguen filtrando por estado.
- Cada una de las 28 especies tiene su color fijo (`--esp-*`), legible con texto blanco encima.
- La lista no se agrupa por especie. Huerta conserva sus filtros.

## Archivos

| Archivo | Cambio |
| --- | --- |
| `js/componentes/posicion-flotante.js` | **Nuevo.** PURO: `ubicarFlotante(miniatura, foto, ventana, maximo?)` → `{ izquierda, arriba, ancho, alto }` |
| `js/componentes/foto-ampliada.js` | **Nuevo.** Foto flotante y pantalla completa. Escucha en `document`, como el reemplazo de imágenes rotas de `foto.js`. Expone `montarFotoAmpliada()` |
| `js/componentes/vista-zoom.js` | **Nuevo.** PURO: acercar a un punto, mover y limitar |
| `js/componentes/zoom-foto.js` | **Nuevo.** Rueda, pellizco, doble clic y arrastre: `montarZoom(visor, img, { alTocarFondo })` |
| `css/componentes.css` | Estilos `.foto-flotante` y `.visor-foto` |
| `index.html` | Los dos scripts, después de `foto.js` |
| `js/app.js` | Llama a `montarFotoAmpliada()` en el arranque y cierra la foto con `alEnrutar` |
| `pruebas/posicion-flotante.prueba.js`, `pruebas/vista-zoom.prueba.js`, `pruebas/index.html` | Pruebas de `ubicarFlotante` y del zoom |
| `README.md`, `CLAUDE.md` | Uso, estructura y tabla de specs |
| `js/modulos/arboles/lista.js`, `css/modulos/arboles.css` | La variedad debajo del nombre |
| `datos/arboles.json`, `datos/arboles.js`, `datos/LEEME.md` | `nombreCientifico` de los 14 árboles |
| `js/datos/semilla.js` | Lo siembra y lo completa en los árboles ya guardados |
| `js/modulos/arboles/ficha.js`, `formulario.js`, `modelo.js` | Mostrarlo, editarlo y buscarlo |
| `js/modulos/arboles/rutina.js`, `vista-rutina.js` | **Nuevos.** Rutina: fechas y reglas (PURO) y su vista |
| `js/modulos/arboles/dia.js` | **Nuevo.** PURO: junta los registros por día y dice qué guardar y borrar |
| `js/modulos/arboles/registro.js`, `campos-tratamiento.js` | **Nuevos.** Formulario "Registrar". Reemplazan a `revision.js` y `tratamiento.js`, que se eliminan |
| `js/modulos/arboles/historial.js`, `repositorio.js`, `pantalla.js` | Historial por día, guardarlo y sus rutas |
| `js/modulos/arboles/resumen.js`, `filtros.js` | Barra y filtros por especie |
| `css/base.css`, `css/modulos/insumos.css` | Colores de las especies; los chips y las listas de los filtros pasan a `css/componentes.css` |
| `js/modulos/respaldo/exportar-csv.js` | Columna nueva |
| `pruebas/modelo-arboles.prueba.js`, `pruebas/respaldo.prueba.js` | Pruebas del campo nuevo |

Para editar revisiones cambian también `revision.js`, `historial.js`, `repositorio.js` y `pantalla.js` de Huerta y Animales, y `js/datos/fotos.js`. Para editar aplicaciones, `aplicacion.js` de Huerta y Animales, y los componentes `aplicaciones.js`, `tareas.js` y `ficha.js`. Para los datos de las fichas, las fichas de los cuatro módulos. La foto ampliada no toca ninguno.

`ubicarFlotante` recibe:

```js
ubicarFlotante(
  { izquierda, arriba, ancho, alto },  // la miniatura, en la ventana
  { ancho, alto },                     // tamaño real de la foto
  { ancho, alto }                      // la ventana
)
```

## Plan de implementación

1. **Posición.** Crear `posicion-flotante.js` con sus pruebas y cargarlo en `index.html` y `pruebas/index.html`. La app no cambia. Verificar: pasan todas las pruebas.
2. **Foto flotante con mouse.** Crear `foto-ampliada.js` con la parte del mouse, sus estilos y el arranque. Verificar en las cuatro listas.
3. **Pantalla completa al tocar.** Agregar el visor, el cierre con Atrás, el foco y el bloqueo de atajos. Verificar con emulación táctil.
4. **Doble toque y variedad.** Ignorar los toques justo después de cerrar la foto y mostrar la variedad en la lista de Árboles. Verificar en tabla y tarjetas.
5. **Nombre científico.** Semilla, árboles ya guardados, ficha, formulario, buscador y CSV, con pruebas. Verificar con una base que ya tenía los 14 árboles.
6. **Lista de especies.** Reemplazar las opciones y probar que los árboles guardados conservan la suya.
7. **Calendario.** Cambiar Fecha de siembra y revisar los demás campos de fecha de la app.
8. **Foto de la ficha.** Ampliarla con el mouse y al tocarla. Verificar en las cuatro fichas.
9. **Zoom.** Clic en la foto de la ficha, rueda, pellizco, doble clic y arrastre. Verificar con mouse y con toque.
10. **Zoom en la flotante.** Que se quede al pasar el mouse a ella, con zoom. Verificar en las listas y las fichas.
11. **Editar revisiones.** En los tres módulos, con el tratamiento de la banda. Verificar con foto, fecha y banda.
12. **Editar tratamientos y estilo de los registros.** En los tres módulos. Verificar en escritorio y celular.
13. **Datos de las fichas.** Renglones, textos y recuadros. Verificar en los cuatro módulos, escritorio y celular.
14. **Editar los demás registros.** Cosechas, huevos, alimento y entradas y salidas. Verificar con traslados y saldos.
15. **Rutina de los árboles.** Fechas, mensaje de la lista, sección de la ficha con casillas y formularios. Verificar con el reloj en distintos días.
16. **Registrar e historial por día.** Un formulario y un historial. Verificar crear, corregir, desmarcar y eliminar.
17. **Barra y filtros por especie.** Con el estilo de Insumos. Verificar que tarjetas, barra, chips y lista queden de acuerdo.
18. **Documentación y revisión final.** Actualizar `README.md` y `CLAUDE.md`, y recorrer los criterios con `file://` en Chrome.

## Criterios de aceptación

**Mouse**

- [x] En Árboles, pasar el mouse por la foto de ARB-05 muestra su foto completa, sin recortar, sin abrir la ficha.
- [x] En una ventana de 1440 × 900, esa foto mide unos 284 × 640.
- [x] En una ventana de 1280 × 600, la foto cabe completa, con al menos 12 px de margen.
- [x] La foto de la primera y de la última fila visible no se sale de la ventana.
- [x] Al salir de la miniatura, la foto desaparece. Si el mouse pasa a la foto, se queda.
- [x] Cruzar la lista rápido, con menos de 150 ms sobre cada miniatura, no muestra ninguna foto.
- [x] Al hacer scroll con la foto visible, desaparece.
- [x] El clic en la miniatura o en la foto flotante abre la foto a pantalla completa; el clic en el resto de la fila abre la ficha.
- [x] Funciona igual en Insumos, en Huerta, en Animales y en los cultivos de la ficha de una cama.
- [x] Funciona con una foto de la carpeta `fotos/` y con una subida desde la app.
- [x] Un registro sin foto no muestra nada al pasar el mouse.
- [x] Recorrer la lista con Tab no muestra fotos, y Enter abre la ficha.

**Toque**

- [x] En un celular de 390 px, tocar la foto de un árbol la abre en pantalla completa y no abre la ficha.
- [x] Tocar el resto de la tarjeta abre la ficha, como hoy.
- [x] Se cierra al tocar el fondo o la X, y con `Esc`. Tocar la foto no la cierra.
- [x] El botón Atrás la cierra y deja la lista en el mismo punto, con los mismos filtros.
- [x] Después de abrir y cerrar tres fotos con la X, un solo Atrás lleva a la pantalla anterior a la lista.
- [x] Con la foto abierta, la lista de atrás no se mueve y la tecla `2` no cambia de módulo.
- [x] Un doble toque en la X o en el fondo cierra la foto y no activa nada de lo que queda debajo.
- [x] Tocar el ícono de un registro sin foto abre la ficha, como hoy (en Animales, no hace nada).

**Variedad**

- [x] La lista de Árboles muestra la variedad de ARB-01 entre su nombre y su ubicación, en la tabla y en las tarjetas.
- [x] Un árbol sin variedad no deja un renglón vacío.
- [x] En 390 px, ninguna variedad se sale de la tarjeta.

**Nombre científico**

- [x] La ficha de ARB-08 muestra "Persea americana" en Datos; la lista no lo muestra.
- [x] Una base con los 14 árboles ya guardados los completa al abrir, sin cambiar nada más de ellos.
- [x] Si se edita o se deja vacío, sigue así después de recargar.
- [x] Al importar un respaldo sin el campo, los árboles del inventario lo reciben.
- [x] Buscar `persea` encuentra los dos aguacates, y el CSV de árboles trae la columna.

**Especies**

- [x] El formulario muestra las 28 especies en el orden pedido.
- [x] Los árboles registrados conservan su especie, también al editarlos y guardarlos.
- [x] Se puede crear un árbol con una especie nueva y filtrar por ella.

**Fechas**

- [x] Fecha de siembra de un árbol se elige en el calendario, y todos los campos de fecha de la app son `type="date"`.
- [x] Un árbol con solo el mes guardado lo conserva al editar otra cosa.
- [x] Una fecha futura o incompleta muestra un error y no guarda.

**Foto de la ficha**

- [x] En las fichas de los cuatro módulos, pasar el mouse por la foto la muestra más grande, sin salirse de la ventana, y al salir desaparece.
- [x] Tocarla la abre en pantalla completa; al cerrarla sigue la ficha abierta.
- [x] Una ficha sin foto no muestra nada.

**Zoom**

- [x] Un clic con mouse en la foto de la ficha la abre fija.
- [x] La rueda acerca hacia el cursor hasta 4 veces, y al alejar vuelve a la foto completa y centrada.
- [x] Arrastrar mueve la foto sin pasarse de sus bordes ni cerrarla.
- [x] El doble clic acerca y devuelve.
- [x] La foto flotante de las listas y de las fichas también se acerca con la rueda y se mueve, sin salirse de su marco.
- [x] En el celular, pellizcar acerca y el doble toque también.

**Editar revisiones**

- [x] En los tres módulos, Editar trae lo guardado y al guardar cambia esa revisión, sin crear otra (en Árboles, con el día completo).
- [x] Se puede cambiar, quitar y poner su foto.
- [x] Cambiar o desmarcar la banda corrige o borra su tratamiento.
- [x] Cancelar no cambia nada, y un cultivo o lote terminado no muestra el botón.

**Editar tratamientos y estilo**

- [x] En los tres módulos, Editar trae lo guardado y al guardar cambia ese registro, sin crear otro.
- [x] Funciona con insumo, labor y otro producto, y con un insumo ya borrado.
- [x] Un cultivo, una cama o un lote cerrado no muestra los botones.
- [x] Los registros se ven como tarjetas y los botones caben en celular.

**Datos de las fichas**

- [x] Las fichas de los cuatro módulos muestran los mismos datos de antes, en renglones, textos y recuadros (la banda de un árbol activo, en la Rutina).
- [x] En celular nada se corta ni se sale de la pantalla.

**Editar los demás registros**

- [x] Cosechas, huevos, alimento y entradas y salidas: Editar trae lo guardado y al guardar cambia ese registro, sin crear otro.
- [x] Pasar los huevos a un día ya anotado es error, y a uno libre no deja el registro viejo.
- [x] Una corrección que deje un día con animales de menos, también en el otro lote de un traslado, no se guarda.

**Rutina de los árboles**

- [x] Una revisión propone siempre el lunes siguiente, salvo que se escriba otra fecha.
- [x] Cambiar el estado del árbol cambia cada cuánto van las plagas y la banda.
- [x] Al guardar una revisión, la ficha dice lo hecho, lo que falta y la próxima fecha.
- [x] Registrar un tratamiento con un insumo Fitosanitario pone al día el manejo de plagas; con uno de Fertilizantes o Abono, mueve la fertilización un mes.
- [x] "Próxima tarea" y su mensaje, en la lista, y el número del menú coinciden con la ficha.
- [x] Tocar una casilla pendiente abre "Registrar" con ella marcada; al guardar queda hecha, con su próxima fecha. Sin guardar, no cambia nada.
- [x] "Registrar" muestra en cada actividad su última fecha y la próxima.

**Registrar e historial por día**

- [x] Registrar revisión, banda, plagas, fertilización y una labor de una sola vez deja una tarjeta con todo en el historial, sin repetir la banda.
- [x] Guardar un día sin tocar nada lo deja igual; desmarcar una actividad la borra solo a ella.
- [x] Eliminar un día no borra la revisión del inventario.
- [x] Los registros de antes se ven y se corrigen igual que los nuevos.

**Barra y filtros por especie**

- [x] La barra muestra las especies de los árboles activos y suma el total; uno dado de baja no cuenta.
- [x] Barra, leyenda y chips filtran por la misma especie y se marcan juntos; tocar de nuevo la leyenda quita el filtro.
- [x] Las tarjetas de estado y la lista "Estado" quedan de acuerdo, y "Dados de baja" sigue disponible.
- [x] Buscador, chips y listas se ven igual que en Insumos, también en 390 px, e Insumos no cambió.

**General**

- [x] `pruebas/index.html` dice "✓ N de N pruebas pasan".
- [x] `index.html` abre con doble clic en Chrome, sin errores en la consola.
- [x] De `js/modulos/` solo cambió lo que pide esta spec: Árboles, los registros y fichas de Huerta y Animales, la ficha de Insumos y, en Respaldo, `exportar-csv.js` y la llamada de `pantalla.js`.
- [x] Ningún archivo de `js/` pasa de ~300 líneas.
- [x] `README.md` y `CLAUDE.md` describen lo nuevo.

## Decisiones

- **Sí:** en los cuatro módulos. Lo pidió el usuario, y la miniatura es una pieza compartida.
- **Sí:** foto completa. **No:** cuadrada como en la aplicación de ejemplo, porque recortaría los árboles, que son fotos verticales.
- **Sí:** hasta 480 × 640. **No:** 480 por lado, porque los árboles quedarían de solo 213 px de ancho.
- **Sí:** en las listas y en la ficha. Al principio era solo en las listas; el usuario pidió también la ficha para ver más detalle.
- **Sí:** en el celular, tocar la foto la amplía. El usuario lo prefirió a dejarlo igual. Para abrir la ficha se toca el resto de la tarjeta.
- **Sí:** cerrar con Atrás. Es lo que se espera en un celular; sin eso, Atrás sacaría de la lista.
- **Sí:** el clic con mouse en la foto la amplía, en todas partes. Al principio abría la ficha; el usuario pidió lo mismo que en la ficha, para ver la foto con más espacio. El teclado no muestra fotos.
- **Sí:** decidir por `pointerType`. **No:** por el ancho de la pantalla, que falla en tabletas y portátiles táctiles.
- **Sí:** escuchar en `document`. Las listas se repintan con cada filtro, y así no hay que conectar eventos en cada módulo.
- **No:** agrandar la miniatura solo con CSS (`:hover` y `scale`). La tabla la recortaría (`overflow: clip`) y podría salirse de la ventana.
- **Sí:** mostrar `variedad` en la lista, tal como está.
- **Sí:** un campo aparte para el nombre científico, en la ficha. Lo pidió el usuario después de ver la variedad en la lista. Es de la especie, y la variedad puede seguir "por confirmar".
- **Sí:** *Citrus × limonia* para el limón mandarino, como en el inventario. Algunas bases botánicas lo tratan como sinónimo de *Citrus × limon*.
- **Sí:** fijar la foto con un clic para hacer zoom. **Sí:** también zoom en la flotante, que se queda mientras el mouse esté en ella; lo pidió el usuario. **No:** una lupa al pasar el mouse, porque no funciona en el celular.
- **Sí:** ignorar los toques 350 ms después de cerrar la foto, para que un doble toque no abra una ficha.
- **Sí:** un solo formulario y un historial por día en Árboles. **No:** "Revisar" y "Registrar tratamiento" por separado: el usuario veía el mismo trabajo dos veces.
- **Sí:** especie en chips y estado en lista, como la categoría y el veredicto en Insumos. El estado ya se filtra con las tarjetas.
- **Definido al escribir la spec, sin preguntarlo:** la espera de 150 ms, los márgenes de 12 px y que la foto no se estire por encima de su tamaño real. Se pueden ajustar al revisar.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| En el celular, quien tocaba la foto para abrir la ficha ahora ve la foto | Es el cambio pedido. El `README.md` lo explica |
| Recargar con la foto en pantalla completa deja una entrada de más en el historial | Solo obliga a tocar Atrás una vez más. Se acepta |
| La foto todavía no ha cargado al pasar el mouse | Solo se muestra si la miniatura ya cargó (`complete` y `naturalWidth > 0`) |
| La lista se repinta y la miniatura desaparece sin avisar que el mouse salió | Antes de mostrar se revisa que la miniatura siga en la página, y al desaparecer se oculta la foto |

## Preguntas abiertas

Ninguna.

# Raíz

App para llevar la finca: insumos, árboles, huerta, animales, dosificación, cronograma y visitas. Funciona en el computador o el celular, **sin internet y sin instalar nada**.

> Estado actual: los módulos **Insumos**, **Árboles**, **Huerta**, **Animales** y **Dosificación** y la pantalla **Respaldo y ajustes** están completos. Los demás módulos dicen "Próximamente" y llegarán en próximas versiones.

## Cómo abrirla

1. Abre la carpeta `raiz-app`.
2. Haz **doble clic en `index.html`**.
3. Se abre en el navegador. Usa **Chrome o Edge**.

La primera vez, la app carga sola los 22 insumos de la finca (FER-001 a FER-007, FIT-001 a FIT-011 y DES-001 a DES-005, sin DES-003) y los 14 frutales (ARB-01 a ARB-14). Si ya la usabas con tus insumos, los árboles se agregan sin cambiar nada de lo tuyo. La huerta y los animales empiezan vacíos: los llenas tú. A partir de ahí, todo lo que cambies queda guardado en ese navegador.

> Consejo: guarda la página en favoritos para abrirla rápido.

### Antes de pasar a una versión nueva

1. En la versión que tienes, exporta un respaldo JSON (ver [Hacer un respaldo](#hacer-un-respaldo)).
2. Cierra todas las pestañas de Raíz.
3. Deja la versión nueva en la **misma carpeta** y ábrela como siempre. Tus datos se conservan.

### La bodega y las dosis al actualizar

Si ya usabas Raíz antes de que existiera Dosificación, al abrir la versión nueva:

- Los insumos que traía la app reciben sus **dosis por uso** y su categoría toxicológica. Si cambiaste el texto de la dosis de alguno, ese no recibe la lista: cópiala tú de la etiqueta.
- Los insumos que ya tenían cantidad empiezan a descontar desde la **última vez que los editaste**. Para empezar con la cuenta exacta, cuenta lo que hay y anótalo en **Actualizar bodega** (ver [La bodega](#la-bodega)).

### Los códigos nuevos de los insumos

Los insumos tienen un código por categoría (`FIT-001` en vez de `INS-01`). Si tus datos todavía tienen los códigos viejos, la app los cambia sola la primera vez que la abres:

1. Descarga un respaldo de lo que tenías (`raiz-respaldo-antes-de-migrar-AAAA-MM-DD-HHMM.json`, en Descargas).
2. Cambia cada insumo a su código nuevo, con su categoría, subtipo y tipo. Conserva todos sus datos, su foto y su fecha de creación, y también cambia el código en los tratamientos de los árboles, la huerta y los animales.
3. Muestra el aviso "Se migraron N insumos a los códigos nuevos". Si tienes Raíz abierta en otras pestañas, ciérralas y vuelve a abrirla.

Si algún insumo no está en la tabla de la migración, la app **no cambia nada** y un aviso dice cuál es. Al recargar, la migración no se repite.

Las fotos de la carpeta `fotos/insumos/` van con el código nuevo (`FIT-001.jpg`): renómbralas si copias la carpeta de un equipo viejo.

## Pantallas

| Tecla | Pantalla | Estado |
| --- | --- | --- |
| 1 | Inicio | Próximamente |
| 2 | Insumos | Lista |
| 3 | Árboles | Lista |
| 4 | Huerta | Lista |
| 5 | Animales | Lista |
| 6 | Dosificación | Lista |
| 7 | Cronograma | Próximamente |
| 8 | Visitas | Próximamente |
| — | Respaldo y ajustes | Lista (al pie del menú; en el celular, dentro de "Más") |

En el computador el menú está a la izquierda. En el celular hay una barra abajo con Inicio, Insumos, Árboles, Dosificación y **Más**, que abre el resto.

## Ver las fotos en grande

Funciona en las listas y en las fichas de los cuatro módulos.

- **Con el mouse:** pásalo sobre la foto y sale grande al lado. Puedes llevar el mouse hasta ella y acercarla con la rueda.
- **Con un clic, o tocándola en el celular:** se abre en toda la pantalla. Acerca con la rueda, con dos dedos, o con doble clic o doble toque, y arrastra para moverte.
- **Para cerrarla:** la **X**, `Esc`, un toque en el fondo o el botón **Atrás**.

Tocar la foto de una lista la amplía; para abrir el registro, toca el resto de la fila o de la tarjeta. En Animales, toca el nombre del lote.

## Corregir lo registrado

Cada registro del historial tiene **Editar** y **Eliminar**, en Árboles, Huerta y Animales. **Editar** abre el mismo formulario con lo que guardaste: revisiones, aplicaciones, cosechas, huevos, alimento y entradas o salidas. En un cultivo o un lote terminado no salen: primero hay que reabrirlo.

## Insumos

### Buscar y filtrar

Arriba, una franja de resumen muestra los vencidos, los por vencer, los que hay **por reponer**, los de último recurso y lo invertido en insumos, y una barra con cuántos hay de cada categoría. Toca una tarjeta o una categoría para filtrar la lista; tócala otra vez para quitar el filtro. Árboles y Huerta tienen la suya (Bueno, Regular, Malo y Con alerta; Árboles, además, la barra por especie), y Animales muestra los animales, los huevos de 7 días, los días de alimento y los lotes con alerta.

La lista va agrupada por categoría, cada una con su color y su ícono, y dentro de cada grupo por código:

| Categoría | Código | Subtipos |
| --- | --- | --- |
| Fertilizantes y abonos | `FER-001` | Químico, Orgánico, Enmienda |
| Fitosanitarios | `FIT-001` | Insecticida, Hormiguicida, Fungicida, Herbicida, Coadyuvante |
| Alimento animal | `ALI-001` | Concentrado, Grano, Suplemento, Sal mineral |
| Salud animal | `VET-001` | Vacuna, Medicamento, Vitamina, Desparasitante |
| Desinfección y control en casa | `DES-001` | Desinfectante, Insecticida doméstico, Otro |
| Semillas y material vegetal | `SEM-001` | Semilla, Plántula, Esqueje |

Una categoría sin insumos no aparece.

- **Buscar:** escribe una plaga o un cultivo (por ejemplo `arriera` o `lulo`). No importan las tildes ni las mayúsculas. Busca en el nombre, la composición, para qué sirve, qué controla y dónde se usa, y en el nombre de la categoría, el subtipo y el tipo (por ejemplo `hormiguicida`).
- **Categoría:** toca un chip para ver solo esa categoría. Con una categoría elegida aparece el selector de **Subtipo**, que vuelve a "Todos" al cambiar de categoría.
- **Veredicto:** elige uno en el selector para ver solo los de ese veredicto:
  - **Usar**: base del manejo.
  - **Último recurso**: químicos, solo si lo orgánico no alcanza.
  - **Solo casa** y **Solo potreros**: únicamente en esos lugares.
  - **No usar**: no se deben aplicar.
- **Solo con alerta:** muestra solo los vencidos, los por vencer y los que están por acabarse (ver [La bodega](#la-bodega)).

Los filtros se combinan y se mantienen cuando abres un insumo y vuelves.

### Alertas de vencimiento

- **Terracota (rojo):** vencido.
- **Ámbar (amarillo):** por vencer, dentro de los días de anticipación (30 por defecto).
- El número ámbar junto a **Insumos** en el menú dice cuántos están vencidos, por vencer o por acabarse. Cada insumo cuenta una sola vez.
- El vencimiento siempre lleva día, mes y año (`31/12/2026`). Si la etiqueta solo trae mes y año, elige el **último día de ese mes**.

### Ver un insumo

Toca una fila (o una tarjeta en el celular) para abrir su ficha. Arriba muestra la categoría y el subtipo, y luego la foto, el veredicto, el vencimiento y todos los datos agrupados: Identificación, Uso, Aplicación y seguridad, y Bodega y compra.

En **Dónde se usa**, los códigos de árboles, cultivos, camas e insumos que existen son enlaces: `ARB-08` abre la ficha de ese árbol.

> La **dosis** es siempre la de la etiqueta. Si la etiqueta no la trae, dice "Pendiente". Debajo salen las **dosis por uso**, que son las que usa la calculadora.

### La bodega

La app lleva la cuenta de lo que queda de cada insumo. Para empezar, abre la ficha, toca **Actualizar bodega** y elige:

- **Hay (conteo):** lo que contaste ahora. Déjalo vacío para no llevar la cuenta de ese insumo.
- **Llegaron (compra):** se suma a lo que queda.

Desde ese conteo, cada aplicación que registres con **cantidad gastada** en un árbol, un cultivo, una cama o un lote se descuenta sola, y también el alimento que saques de tus insumos. Si corriges o eliminas el registro, la cuenta se ajusta.

- Lo que tenga fecha anterior al conteo no descuenta: ya estaba incluido en lo que contaste.
- Tampoco descuenta lo que no tenga cantidad o tenga una unidad que no se puede convertir (por ejemplo, ml a kg). La ficha dice cuántas son.
- Si dice **"Se gastó más de lo contado"**, cuenta de nuevo. Nunca te impide guardar.
- **Avisar cuando queden**, en el formulario del insumo: al llegar a esa cantidad sale **Queda poco** y suma a las alertas. Sin ese número, un insumo en 0 dice **Agotado**, pero no es alerta.

### Crear, editar y eliminar

- **Nuevo insumo:** botón **+ Nuevo insumo** o tecla `N`. Elige primero la **categoría**: el subtipo cambia según ella y la app muestra el código que le va a dar (`FIT-012`). El código se asigna al guardar y nunca se repite, aunque borres un insumo.
- **Editar:** abre la ficha y toca **Editar**. Los campos con `*` son obligatorios: categoría, subtipo, nombre y veredicto. La categoría y el código no se pueden cambiar; si la categoría quedó mal, elimina el insumo y créalo de nuevo.
- **Tipo** es la forma del producto (líquido, polvo, granulado, cebo…). **Vencimiento** se elige en el calendario. **Fecha de elaboración / lote** se escribe tal como aparece en la etiqueta.
- **Dosis por uso:** copia de la etiqueta cada uso con su dosis (por ejemplo, Cítricos: 2 ml por 1 L). Si la etiqueta da un rango, escribe el mínimo y el máximo. Con eso funciona la calculadora.
- La **cantidad** se escribe al crear el insumo. Después se cambia con **Actualizar bodega**.
- En **Dónde se usa**, escribe los códigos de los árboles y cultivos (`ARB-01`, `CUL-03`) para que queden enlazados.
- **Eliminar:** en la ficha, **Eliminar**. La app pide confirmación y borra el insumo junto con su foto. No se puede deshacer, salvo que importes un respaldo.

### Fotos

En el formulario, en la zona **Foto**:

- **Arrastra** una imagen encima, o toca **Elegir o tomar foto**. En el celular puedes usar la cámara.
- La app reduce la foto (máximo 1280 px) para que no ocupe mucho espacio.
- **Quitar foto** la borra.
- Los cambios de foto se aplican al tocar **Guardar**.

Las fotos de los insumos originales están en la carpeta `fotos/insumos/`, con su código (`FIT-001.jpg`, `FER-001.jpg`…). Si falta alguna, la ficha muestra el dibujo de un frasco.

> Las fotos **no se suben al repositorio** de GitHub: se quedan solo en el equipo. Si descargas el proyecto en otro equipo, copia aparte la carpeta `fotos/`.

## Árboles

La lista muestra cada frutal con su variedad, su estado, la última revisión y la **próxima tarea**, con lo que sigue después en letra pequeña. El código es el mismo de la placa del árbol.

### Buscar y filtrar

- **Barra por especie:** muestra cuántos árboles activos hay de cada una. Toca una para filtrar; tócala otra vez para quitar el filtro.
- **Buscar:** por nombre, nombre científico, lugar, plaga activa, variedad, diagnóstico o notas (por ejemplo `arriera` o `gallinera`).
- **Especie:** toca un chip para ver solo esa.
- **Estado:** en la lista, elige Bueno, Regular, Malo o Dados de baja. Las tarjetas de arriba también filtran por estado.
- **Solo con alerta** funciona junto con lo demás.

### La rutina

La ficha de cada árbol muestra cuatro actividades, cuándo se hicieron por última vez y cuándo tocan otra vez. El plazo cambia solo con el estado del árbol:

| Actividad | Bueno | Regular | Malo o urgente |
| --- | --- | --- | --- |
| Revisión general | Todos los lunes | Todos los lunes | Todos los lunes |
| Manejo de plagas | Cada 15 días (8 si tiene plagas) | Cada 8 días | Cada 3 o 4 días |
| Mirar la banda de Sáfertac | Cada 15 días | Cada 8 días | Cada 3 o 4 días, igual que con hormigas |
| Fertilización | Cada mes | Cada mes | Cada mes |

La banda se cambia a los 30 días de puesta. El manejo es orgánico: el control químico solo se menciona en árboles malos o urgentes, como último recurso. La app no elige el producto ni la dosis.

> La app empieza **sin bandas**. Cuando pongas una, regístrala para que empiece a recordártela.

### Registrar lo que hiciste

1. Abre el árbol y toca **Registrar**, o toca la casilla de la actividad en la rutina. En pantallas pequeñas, el botón también está en la lista.
2. Pon la fecha y marca lo que hiciste: revisión general, manejo de plagas, banda, fertilización u otra labor o producto. Solo se abren los campos de lo que marcas.
3. Toca **Guardar**.

- **Revisión general:** viene llena con lo de la última vez. Si todo sigue igual, marca y guarda. La próxima se propone para el lunes siguiente; la puedes cambiar en **Foto y próxima revisión**.
- **Manejo de plagas y fertilización:** elige si fue sin producto (control manual o abono) o con uno de tus insumos. La app muestra la dosis y las precauciones de la etiqueta; la **dosis usada** la escribes tú.
- **Banda de Sáfertac:** se guarda junto con la revisión de ese día. Ponerla o cambiarla anota también el Sáfertac: no hace falta registrarlo otra vez.
- Si un insumo está en "No usar" o vencido, sale una advertencia, pero puedes guardarlo.
- Si ya habías registrado algo ese día, lo nuevo se suma a ese mismo día.
- La **cantidad gastada** se descuenta de [la bodega](#la-bodega).

### Alertas

- **Árbol urgente:** sale mientras su prioridad sea urgente. Se quita bajando la prioridad en una revisión.
- **Las actividades de la rutina**, cuando llega su fecha.

En **terracota** está lo atrasado y en **ámbar** lo de hoy. El número ámbar junto a **Árboles** en el menú dice cuántos árboles tienen alguna alerta.

### El historial

Hay una tarjeta por día, con la revisión y todo lo que se hizo.

- **Editar** abre ese día completo. Lo que desmarques se borra de ese día al guardar.
- **Eliminar** borra todo lo de ese día y antes te dice qué se va a borrar. El árbol vuelve al estado de la revisión anterior.
- La primera revisión de cada árbol se puede corregir, pero no borrar.

### Crear, editar y dar de baja

- **Nuevo árbol:** botón **+ Nuevo árbol** o tecla `N`. La app propone el siguiente código (`ARB-15`…), que no se puede repetir ni cambiar después. La fecha de siembra se elige en el calendario. Si la especie no está en la lista, elige **Otra** y escríbela en **Variedad**.
- **Editar:** cambia los datos y la foto. El estado, la prioridad y las plagas se cambian con **Registrar**.
- **Dar de baja:** si un árbol se secó o se quitó. Pide el motivo. El árbol sale de la lista y de las alertas, pero conserva su historial en el filtro **Dados de baja**, desde donde puedes **reactivarlo**.

Las fotos funcionan igual que en [Insumos](#fotos). Las de los 14 árboles originales están en `fotos/arboles/`. Si falta alguna, se ve el dibujo de un árbol.

## Huerta

La huerta se lleva por **camas** (o eras) y cada cama tiene sus **cultivos**. Puede haber varios en la misma cama.

### Empezar

1. Toca **Crear la primera cama**. Solo el nombre es obligatorio; las medidas son opcionales.
2. En la cama, toca **Sembrar aquí**, o usa **+ Nuevo cultivo** o la tecla `N`.
3. Elige qué sembraste, dónde y cuándo. Si no está en la lista, elige **Otra** y escribe el nombre.

La app asigna sola los códigos (`CAM-01`, `CUL-01`…).

**¿Está en semillero?** Elige el semillero en "¿Dónde?". Cuando lo pases a una cama, abre el cultivo y toca **Trasplantar**: conserva su código y su historial.

### Lo que toca hacer

Arriba sale lo atrasado, lo de hoy y lo de los próximos 7 días, cada cosa con su botón. El número ámbar junto a **Huerta** en el menú cuenta los cultivos con alguna alerta y las tareas de una cama o de toda la huerta que ya tocan.

### Buscar y filtrar

- **Buscar:** por cultivo, variedad, cama, plaga activa o notas.
- **Estado:** Bueno, Regular, Malo o **Terminados**.
- **Especie** y **Solo con alerta** funcionan junto con lo demás.

### Revisar un cultivo

Abre el cultivo y toca **Revisar**. Todo viene marcado como en la última revisión: cambia solo lo distinto y guarda. La próxima revisión se propone según la prioridad: **urgente** a los 2 días, **alta** a los 4 y **normal** a los 7.

### Aplicar algo

En la ficha, **Aplicar**. Elige un insumo o una labor (riego, deshierbe, aporque…) y si fue **solo en este cultivo** o **en toda la cama**.

- La dosis usada la escribes tú. La app solo muestra la de la etiqueta.
- **Días de espera antes de cosechar:** copia los que dice la etiqueta para ese cultivo. La ficha mostrará **"No cosechar antes del…"**.
- La **cantidad gastada** se descuenta de [la bodega](#la-bodega).

> Si dejas vacíos los días de espera, la app no avisa nada. Eso **no quiere decir** que ya se pueda cosechar: revisa la etiqueta.

### Cosechar y terminar

- **Cosechar:** anota la cantidad y la unidad (kg, g, lb, unidad, atado o manojo). La app suma cada unidad aparte, sin convertir.
- Si el cultivo **sigue produciendo**, puedes poner la fecha de la próxima cosecha. Si **fue la última**, el cultivo queda terminado.
- **Terminar cultivo:** si se perdió, se registró por error o se acabó. Sale de la cama, pero conserva su historial. Se puede **Reabrir**.
- En la ficha de la cama, **Antes hubo** muestra lo que se sembró allí. Sirve para decidir la rotación.

### Tareas

Con **+ Tarea** escribes lo que no quieres olvidar, para toda la huerta, una cama o un cultivo. Si se repite, la próxima fecha se cuenta **desde el día en que la marcas como Hecha**.

### Tipos de huerto

El botón **Tipos de huerto**, arriba en Huerta, abre un catálogo con las formas de hacer un huerto: elevado, en suelo, en recipientes, vertical y protegido. Toca un tipo para ver sus subtipos.

Por ahora se abren dos subtipos de **Huerto elevado**: **Bancal de madera** y **Mesa de cultivo**. Lo demás dice "Próximamente". Cada uno tiene tres pestañas: **Guía**, **Calculadora** y **Mis bancales**. La calculadora y Mis bancales todavía dicen "En construcción", y la guía del bancal de madera también. El catálogo es solo para consultar: no cambia tus camas ni tus cultivos.

### La guía de la mesa de cultivo

En **Mesa de cultivo → Guía** está el manual completo para hacer un huerto elevado sobre patas: qué es, diseño y medidas, materiales y lista de compras, construcción paso a paso, torre de lombrices, relleno por capas, riego, cubierta con arcos, siembra, mantenimiento y rotación, peso y seguridad, y errores comunes con su lista de chequeo. Al final están tus referencias y las fuentes.

- **Índice:** en una pantalla ancha va a la izquierda y marca la sección en la que vas. En el celular es un desplegable arriba. Toca una sección para bajar a ella.
- **Volver a una sección:** cada sección tiene su propia dirección, así que puedes guardarla o volver con Atrás.
- **Cómo inmunizar la madera:** está en Materiales, en un recuadro que se abre al tocarlo.
- Las figuras llevan sus medidas y nombres encima del dibujo.
- **Referencias:** la sección antes de las fuentes es tuya. Toca **+ Agregar enlace**, escribe el nombre y pega el enlace (por ejemplo, un video de YouTube). Cada enlace abre en otra pestaña y se puede editar o eliminar. Se guardan en este equipo y van en el respaldo JSON.

### Asociaciones de cultivos

El botón **Asociaciones**, arriba en Huerta, abre una guía para planear los bancales con manejo orgánico: qué plantas se ayudan, cuáles conviene separar y qué plantas protegen. Tiene siete pestañas:

- **Cultivos:** las 60 plantas, con buscador y filtros por familia, plástico y ciclo. Toca una para ver su ficha: cuántas van por cuadro de 30 × 30 cm, su ciclo, sus **buenos vecinos** y lo que hay que **evitar** junto a ella, con el motivo. "Tradición" quiere decir que es solo tradición, sin ensayos.
- **Compatibilidad:** elige dos plantas y te dice si se ayudan, si conviene separarlas o si no se sabe. Desde la ficha de una planta, **Comparar con otra planta** la trae ya elegida.
- **Bancales:** 10 bancales de ejemplo de 0,9 × 2,4 m, dibujados cuadro por cuadro con el norte arriba. Cada cuadro dice qué planta va y cuántas; las protectoras van en verde. Debajo está la lista de todo lo que lleva.
- **Protectoras:** las plantas que cuidan a las demás, dentro y fuera del bancal, con lo que hacen y dónde van.
- **Sucesiones:** cultivos que se siembran juntos y se cosechan uno después del otro.
- **Manejo:** la rotación, con las plantas de cada grupo, cómo controlar las babosas y el manejo bajo plástico.
- **Qué está probado:** qué efectos tienen estudios detrás y cuáles son práctica o tradición, con las fuentes al final.

Es solo para consultar: no cambia tus camas ni tus cultivos.

### Dar de baja una cama

En la ficha de la cama, **Dar de baja**. Primero hay que terminar sus cultivos. La cama queda al final de la pantalla y se puede **Reactivar**.

## Animales

Los animales se llevan por **lotes**: un grupo de la misma especie que manejas junto, como las gallinas del galpón. Un animal solo también es un lote.

### Empezar

1. Toca **Crear el primer lote**, o usa **+ Nuevo lote** o la tecla `N`.
2. Escribe el nombre, la especie y cuántos animales hay y cómo llegaron (compra, nacimiento, ya estaban…). Si la especie no está en la lista, elige **Otra** y escribe cuál.
3. Marca **Anotar huevos** si quieres llevar la postura. Viene marcado en las aves y se puede cambiar: las pollitas todavía no ponen.

La app asigna sola los códigos (`LOT-01`, `TAN-01`…). La cantidad no se escribe a mano: sale de las entradas y salidas.

### Lo que toca hacer

Arriba sale lo atrasado, lo de hoy y lo de los próximos 7 días, cada cosa con su botón: **Anotar**, **Aplicar**, **Revisar** o **Hecha**. Un lote urgente sin nada para hoy sale de primero.

El número ámbar junto a **Animales** en el menú cuenta los lotes con alguna alerta (urgente, revisión, próxima dosis o tarea que ya toca) y las tareas de todos los animales que ya tocan. Los huevos sin anotar salen en la lista, pero **no suman** al número.

### Entradas, salidas y traslados

En la ficha del lote, **Entrada o salida**. Elige qué pasó y el tipo: compra, nacimiento, muerte, venta, consumo en casa…

- **Traslado:** pasa animales a otro lote activo de la misma especie. Si el lote que los recibe no existe, créalo antes.
- No deja sacar más animales de los que había ese día.
- Si la salida deja el lote en cero, viene marcado **Terminar el lote**.
- Eliminar un registro que dejaría días con animales de menos no se permite: hay que eliminar antes las salidas que vienen después.

### Huevos

**Anotar huevos**, la cantidad y **Guardar**. Los rotos van incluidos en la cantidad. Si ese día ya estaba anotado, el formulario trae los datos y los corrige.

La ficha muestra los de hoy, el **porcentaje de postura** (huevos del día entre los animales de ese día), el **promedio de 7 días** (de los días anotados) y el total del mes.

### Revisar

Funciona como en Huerta. En vez de plagas se marcan **problemas** (respiratorio, diarrea, picaje…) y cuántos animales están afectados. La app no diagnostica. La próxima revisión se propone según la prioridad: **urgente** al día siguiente, **alta** a los 3 días y **normal** a los 7.

### Vacunas y tratamientos

En la ficha, **Aplicar**. Elige la clase (vacuna, desparasitante, medicamento…) y un insumo o el nombre del producto. En la lista de insumos salen primero los de **Salud animal** y después los demás.

- La dosis usada la escribes tú. La app solo muestra la de la etiqueta.
- **Días sin consumir huevos** y **días sin consumir carne:** escribe los de la etiqueta o los que dio el veterinario. La app no los calcula. Mientras duren, la ficha dice **"No consumir huevos hasta el…"** y avisa al anotar huevos o al vender, consumir o regalar animales. Si trasladas animales, el retiro va con ellos.
- **Próxima dosis:** ese día sale el recordatorio. Se quita al aplicar de nuevo el mismo producto, o con **Ya no toca** en el historial.
- La **cantidad gastada** se descuenta de [la bodega](#la-bodega).

### Alimento

En la ficha, **Alimento**, con tres opciones:

- **Entró alimento:** los kilos que llegaron al lote. Si lo sacas de tus insumos, se descuentan de [la bodega](#la-bodega).
- **Quedan X kg:** lo que queda al terminar ese día, para corregir la cuenta.
- **Cambiar la ración:** los kilos al día para todo el lote. Los días anteriores siguen con la ración que tenían.

Con eso la app estima lo que queda y **hasta cuándo alcanza**. Es un estimado: descuenta la ración de cada día, no lo que se comen de verdad. La ración diaria no toca la bodega, y la app no avisa cuando se acaba el alimento del lote; si quieres un recordatorio, crea una tarea.

### Tareas

Con **+ Tarea** escribes lo que no quieres olvidar, para todos los animales o para un lote. Funcionan igual que en la huerta, y cada módulo tiene las suyas.

### Terminar un lote

En la ficha, **Terminar lote**. Si todavía tiene animales, primero registra la salida (o elige **Registrado por error**). El lote sale de la pantalla principal y de los recordatorios, conserva su historial y queda en **Lotes terminados**, al final. Se puede **Reabrir**.

## Dosificación

Tiene dos pestañas: **Calculadora** e **Historial**.

### Calcular una mezcla

1. Elige el **producto**.
2. Elige el **uso** de la etiqueta. Si no está, toca **Otro** y escribe la dosis.
3. Escribe cuántos **litros** vas a preparar, o cuántos **m²** si la dosis es por área.

La app dice cuánto producto echar, si alcanza con lo que hay en la bodega y cómo prepararlo. Con **Para cuánto me alcanza** la cuenta es al revés: escribes el producto que tienes y dice para cuántos litros da.

- Si la etiqueta da un **rango**, salen los dos extremos. Tú eliges cuánto usar.
- Si el producto está vencido, es de último recurso o tiene carencia, sale el aviso.
- Calcular no descuenta nada.

> La app multiplica la dosis de la etiqueta, o la que tú escribas. **Nunca propone una dosis.**

### Registrar la mezcla

Toca **Usar en registro**, elige el lugar y escribe cuántos litros gastaste allí. Se abre el formulario de ese árbol, cultivo, cama o lote con el producto, la dosis y la cantidad llenos. Revisa y guarda.

Al guardar vuelves a la calculadora, que dice cuánto queda de la mezcla: con **Usar en otro lugar** la repartes entre varios. Si recargas la página, la mezcla se pierde, pero lo ya registrado no. Los días de espera y de retiro los escribes tú.

### Favoritas

Con **Guardar como favorita** dejas lista una mezcla que repites. Sale arriba de la calculadora; tócala para llenar todo. Si la etiqueta del insumo cambió desde entonces, te lo advierte.

### El historial de aplicaciones

Muestra lo aplicado en árboles, huerta y animales, por mes. Puedes filtrar por fecha, insumo, lugar y actividad, y ver los **totales por insumo** de lo filtrado.

Aquí no se edita: abre una aplicación y toca **Ver en…** para ir al lugar donde se corrige. **Repetir** abre la calculadora con ese producto.

## Atajos de teclado

| Tecla | Qué hace |
| --- | --- |
| `1` … `8` | Cambia de módulo |
| `/` | Va a la búsqueda: de árboles si estás en Árboles, de la huerta si estás en Huerta, del historial si estás en Dosificación, de insumos en las demás pantallas |
| `N` | Nuevo árbol si estás en Árboles, nuevo cultivo si estás en Huerta, nuevo lote si estás en Animales, mezcla nueva si estás en Dosificación, nuevo insumo en las demás pantallas |
| `Esc` | Cierra la ficha, el formulario o la ventana abierta |

Mientras escribes en un campo, los atajos no funcionan (salvo `Esc`). Así, escribir "2" en la búsqueda no te saca de la pantalla.

## Respaldo y ajustes

### ¿Dónde se guardan los datos?

Dentro del **navegador** de ese equipo, no en un archivo ni en internet. Por eso:

- Si usas otro navegador u otro equipo, no vas a ver los mismos datos.
- Si **borras los datos de navegación** del navegador, se pueden perder.

**Haz un respaldo con frecuencia**, sobre todo después de cambios grandes.

### Hacer un respaldo

1. Ve a **Respaldo y ajustes**.
2. Toca **Exportar respaldo JSON**. Se descarga `raiz-respaldo-AAAA-MM-DD.json`.
3. Guarda ese archivo **junto con la carpeta `fotos/`** (por ejemplo en una memoria USB o en la nube).

El respaldo trae todos los insumos, los árboles con sus revisiones y tratamientos, la huerta y los animales completos, las fotos que subiste desde la app, las mezclas favoritas y los ajustes. Las fotos de la carpeta `fotos/` no van dentro del archivo: por eso hay que copiar la carpeta también.

### Restaurar un respaldo

1. Ve a **Respaldo y ajustes** → **Importar respaldo JSON**.
2. Elige el archivo. La app muestra un resumen de lo que trae.
3. Toca **Guardar copia y continuar**. Se descarga una copia de lo que tienes ahora (`raiz-respaldo-antes-de-importar-….json`).
4. Comprueba que la copia está en tu carpeta de Descargas y toca **Reemplazar todo**.

> Importar **reemplaza todo** lo que hay en la app. Si el archivo no es un respaldo de Raíz, la app lo rechaza y no cambia nada.
>
> ¿Te equivocaste de archivo? Importa la copia que se descargó en el paso 3 y vuelves a como estabas.

Los respaldos viejos también sirven, y no tocan lo que todavía no existía cuando los hiciste:

- **De antes de los códigos por categoría:** sus insumos pasan a los códigos nuevos, como al migrar. Si alguno no está en la tabla de la migración, la app no lo importa y dice cuál es.
- **De antes del módulo Animales:** cambian los insumos, los árboles, la huerta y los ajustes, y dejan tus animales como están.
- **De antes del módulo Huerta:** cambian los insumos, los árboles y los ajustes, y dejan tu huerta y tus animales como están.
- **De antes del módulo Árboles:** cambian los insumos y los ajustes, y dejan tus árboles, tu huerta y tus animales como están.

La app **no combina** respaldos. Si la usas en dos equipos, al importar queda solo lo del archivo.

Para volver al estado inicial, importa un respaldo de esa época.

### Exportar a Excel

- **Exportar insumos CSV** descarga `raiz-insumos-AAAA-MM-DD.csv`. La cantidad en bodega es lo que queda.
- **Exportar árboles CSV** descarga `raiz-arboles-AAAA-MM-DD.csv`, con cómo está cada árbol hoy, también los dados de baja. El historial completo va en el respaldo JSON.
- **Exportar huerta CSV** descarga `raiz-huerta-AAAA-MM-DD.csv`, con una fila por cultivo, también los terminados, y lo cosechado en total.
- **Exportar animales CSV** descarga `raiz-animales-AAAA-MM-DD.csv`, con una fila por lote, también los terminados: cantidad, entradas y salidas por tipo, estado, huevos de 7 y 30 días y ración. El detalle de cada día va en el respaldo JSON.
- **Exportar aplicaciones CSV** descarga `raiz-aplicaciones-AAAA-MM-DD.csv`, con una fila por cada aplicación en árboles, huerta y animales, de la más antigua a la más reciente.

Ábrelos con doble clic en Excel. No incluyen fotos. Sirven para consultar o imprimir; los cambios en Excel no vuelven a la app.

### Días de anticipación

Define cuántos días antes del vencimiento un insumo sale "por vencer". Va de 1 a 365 y por defecto es 30.

## Problemas frecuentes

| Problema | Solución |
| --- | --- |
| Sale un aviso rojo arriba: "No se pudo abrir el almacenamiento…" | El navegador no deja guardar (modo privado o Firefox con archivos locales). Abre la app en Chrome o Edge, en una ventana normal. Mientras salga el aviso, los cambios se pierden al cerrar. |
| El aviso dice "Cierra las otras pestañas de Raíz y recarga" | Hay otra pestaña abierta con la versión anterior. Ciérrala y recarga esta. |
| No aparecen mis insumos o mis árboles | ¿Es el mismo navegador y el mismo equipo de siempre? Si no, importa tu último respaldo. |
| No aparece un cultivo que ya terminó | Está en el filtro **Terminados** y en **Antes hubo** de su cama. |
| No aparece un lote que ya terminó | Está en **Lotes terminados**, al final de Animales. |
| Lo que queda en bodega no baja al registrar | La aplicación no tiene cantidad gastada, su unidad no se puede convertir o su fecha es anterior al último conteo. La ficha del insumo dice cuál es el caso. |
| Toco la foto de un árbol y no se abre su ficha | La foto se amplía. Toca el nombre o el resto de la fila para abrir la ficha. |
| No me deja eliminar o corregir una entrada de animales | Con ese cambio, algún día quedarían animales de menos. Corrige o elimina antes las salidas o traslados que vienen después. |
| Una ficha muestra un frasco, un arbolito o un ícono de animal en vez de la foto | Falta el archivo en `fotos/insumos/` o `fotos/arboles/` con ese código, o la carpeta no se copió junto con la app. |
| Cambié un archivo de `datos/` y la app no muestra el cambio | Los de insumos y árboles solo se usan la primera vez. Haz el cambio desde la app (Editar). |

## Carpetas

```
raiz-app/
├── index.html        ← doble clic aquí para abrir la app
├── css/              ← estilos (colores, pantallas y módulos)
├── js/               ← código de la app, un archivo por parte
├── datos/            ← datos originales de la finca (referencia)
├── fotos/            ← solo en el equipo, no va al repositorio
│   ├── insumos/      ← FER-001.jpg, FIT-001.jpg, DES-001.jpg…
│   └── arboles/      ← ARB-01.jpg … ARB-14.jpg
├── pruebas/          ← doble clic en pruebas/index.html para revisar que todo funcione
└── specs/            ← especificaciones de cada versión
```

No hace falta abrir `css/`, `js/` ni `pruebas/` para usar la app: basta con `index.html`.

La documentación técnica para desarrollar la app está en [`CLAUDE.md`](CLAUDE.md).

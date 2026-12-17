# Raíz

App para llevar la finca: insumos, árboles, huerta, gallinas, aplicaciones, cronograma y visitas. Funciona en el computador o el celular, **sin internet y sin instalar nada**.

> Estado actual: los módulos **Insumos**, **Árboles** y **Huerta** y la pantalla **Respaldo y ajustes** están completos. Los demás módulos dicen "Próximamente" y llegarán en próximas versiones.

## Cómo abrirla

1. Abre la carpeta `raiz-app`.
2. Haz **doble clic en `index.html`**.
3. Se abre en el navegador. Usa **Chrome o Edge**.

La primera vez, la app carga sola los 23 insumos (INS-01 a INS-23) y los 14 frutales de la finca (ARB-01 a ARB-14). Si ya la usabas con tus insumos, los árboles se agregan sin cambiar nada de lo tuyo. La huerta empieza vacía: la llenas tú. A partir de ahí, todo lo que cambies queda guardado en ese navegador.

> Consejo: guarda la página en favoritos para abrirla rápido.

### Antes de pasar a una versión nueva

1. En la versión que tienes, exporta un respaldo JSON (ver [Hacer un respaldo](#hacer-un-respaldo)).
2. Cierra todas las pestañas de Raíz.
3. Deja la versión nueva en la **misma carpeta** y ábrela como siempre. Tus datos se conservan.

## Pantallas

| Tecla | Pantalla | Estado |
| --- | --- | --- |
| 1 | Inicio | Próximamente |
| 2 | Insumos | Lista |
| 3 | Árboles | Lista |
| 4 | Huerta | Lista |
| 5 | Animales | Próximamente |
| 6 | Aplicaciones | Próximamente |
| 7 | Cronograma | Próximamente |
| 8 | Visitas | Próximamente |
| — | Respaldo y ajustes | Lista (al pie del menú; en el celular, dentro de "Más") |

En el computador el menú está a la izquierda. En el celular hay una barra abajo con Inicio, Insumos, Árboles, Aplicaciones y **Más**, que abre el resto.

## Insumos

### Buscar y filtrar

- **Buscar:** escribe una plaga o un cultivo (por ejemplo `arriera` o `lulo`). No importan las tildes ni las mayúsculas. Busca en el nombre, el tipo, la composición, para qué sirve, qué controla y dónde se usa.
- **Veredicto:** toca un chip para ver solo los de ese veredicto:
  - **Usar**: base del manejo.
  - **Último recurso**: químicos, solo si lo orgánico no alcanza.
  - **Solo casa** y **Solo potreros**: únicamente en esos lugares.
  - **No usar**: no se deben aplicar.
- **Solo con alerta:** muestra solo los vencidos o por vencer.

Los filtros se combinan y se mantienen cuando abres un insumo y vuelves.

### Alertas de vencimiento

- **Terracota (rojo):** vencido.
- **Ámbar (amarillo):** por vencer, dentro de los días de anticipación (30 por defecto).
- El número ámbar junto a **Insumos** en el menú dice cuántos están vencidos o por vencer.
- Si la etiqueta solo trae mes y año (por ejemplo `12/2026`), la app toma el **último día de ese mes**.

### Ver un insumo

Toca una fila (o una tarjeta en el celular) para abrir su ficha, con la foto, el veredicto, el vencimiento y todos los datos agrupados: Identificación, Uso, Aplicación y seguridad, y Bodega y compra.

> La **dosis** es siempre la de la etiqueta. Si la etiqueta no la trae, dice "Pendiente".

### Crear, editar y eliminar

- **Nuevo insumo:** botón **+ Nuevo insumo** o tecla `N`. La app propone el siguiente código (`INS-24`, `INS-25`…). El código no se puede repetir ni cambiar después.
- **Editar:** abre la ficha y toca **Editar**. Los campos con `*` son obligatorios.
- **Eliminar:** en la ficha, **Eliminar**. La app pide confirmación y borra el insumo junto con su foto. No se puede deshacer, salvo que importes un respaldo.

### Fotos

En el formulario, en la zona **Foto**:

- **Arrastra** una imagen encima, o toca **Elegir o tomar foto**. En el celular puedes usar la cámara.
- La app reduce la foto (máximo 1280 px) para que no ocupe mucho espacio.
- **Quitar foto** la borra.
- Los cambios de foto se aplican al tocar **Guardar**.

Las fotos de los 23 insumos originales están en la carpeta `fotos/insumos/` (`INS-01.jpg` … `INS-23.jpg`). Si falta alguna, la ficha muestra el dibujo de un frasco.

> Las fotos **no se suben al repositorio** de GitHub: se quedan solo en el equipo. Si descargas el proyecto en otro equipo, copia aparte la carpeta `fotos/`.

## Árboles

La lista muestra cada frutal con su estado, la última revisión y la **próxima tarea**. El código es el mismo de la placa del árbol.

### Buscar y filtrar

- **Buscar:** por nombre, lugar, plaga activa, variedad, diagnóstico o notas (por ejemplo `arriera` o `gallinera`).
- **Estado:** Bueno, Regular, Malo o Dados de baja.
- **Especie** y **Solo con alerta** funcionan junto con lo demás.

### Revisar un árbol

1. Abre el árbol y toca **Revisar**. En pantallas pequeñas, el botón también está en la lista.
2. Todo viene marcado como en la última revisión. Cambia solo lo que sea distinto.
3. Toca **Guardar**. Si todo sigue igual, son dos toques.

- **Banda de Sáfertac:** no viene marcada. Márcala solo si la pusiste, la miraste, la cambiaste o la quitaste.
- **Más opciones:** para anotar una revisión de otro día o cambiar la fecha de la próxima.
- La próxima revisión se propone según la prioridad: **urgente** a los 4 días, **alta** a los 7 y **normal** a los 14.

### Alertas

- **Árbol urgente:** sale mientras su prioridad sea urgente. Se quita bajando la prioridad en una revisión.
- **Revisar árbol:** cuando llega la fecha de la próxima revisión.
- **Revisar banda:** a los 3 días de la última vez que la miraste.
- **Cambiar banda:** a los 30 días de ponerla.

En **terracota** está lo atrasado y en **ámbar** lo de hoy. El número ámbar junto a **Árboles** en el menú dice cuántos árboles tienen alguna alerta.

> La app empieza **sin bandas**. Cuando instales una, regístrala con **Revisar** → **Puse banda**.

### Registrar un tratamiento

En la ficha, **Registrar tratamiento**. Elige **Con insumo** o **Labor** (poda, plateo, abono…).

- Al elegir un insumo, la app muestra la dosis y las precauciones de la etiqueta. La **dosis usada** la escribes tú: la app no la calcula.
- Si el insumo está en "No usar" o vencido, sale una advertencia, pero puedes guardarlo.
- Poner o cambiar una banda ya queda como tratamiento con Sáfertac. No hace falta anotarlo otra vez.
- Esto **no descuenta** de la bodega.

### Corregir el historial

Cada revisión y cada tratamiento tiene un botón **Eliminar**. Al borrar una revisión, el árbol vuelve al estado de la anterior. La primera revisión de cada árbol no se puede borrar.

### Crear, editar y dar de baja

- **Nuevo árbol:** botón **+ Nuevo árbol** o tecla `N`. La app propone el siguiente código (`ARB-15`…), que no se puede repetir ni cambiar después. Si la especie no está en la lista, elige **Otra** y escríbela en **Variedad**.
- **Editar:** cambia los datos y la foto. El estado, la prioridad y las plagas se cambian con **Revisar**.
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

Abre el cultivo y toca **Revisar**. Funciona igual que en Árboles. La próxima revisión se propone según la prioridad: **urgente** a los 2 días, **alta** a los 4 y **normal** a los 7.

### Aplicar algo

En la ficha, **Aplicar**. Elige un insumo o una labor (riego, deshierbe, aporque…) y si fue **solo en este cultivo** o **en toda la cama**.

- La dosis usada la escribes tú. La app solo muestra la de la etiqueta.
- **Días de espera antes de cosechar:** copia los que dice la etiqueta para ese cultivo. La ficha mostrará **"No cosechar antes del…"**.
- Esto **no descuenta** de la bodega.

> Si dejas vacíos los días de espera, la app no avisa nada. Eso **no quiere decir** que ya se pueda cosechar: revisa la etiqueta.

### Cosechar y terminar

- **Cosechar:** anota la cantidad y la unidad (kg, g, lb, unidad, atado o manojo). La app suma cada unidad aparte, sin convertir.
- Si el cultivo **sigue produciendo**, puedes poner la fecha de la próxima cosecha. Si **fue la última**, el cultivo queda terminado.
- **Terminar cultivo:** si se perdió, se registró por error o se acabó. Sale de la cama, pero conserva su historial. Se puede **Reabrir**.
- En la ficha de la cama, **Antes hubo** muestra lo que se sembró allí. Sirve para decidir la rotación.

### Tareas

Con **+ Tarea** escribes lo que no quieres olvidar, para toda la huerta, una cama o un cultivo. Si se repite, la próxima fecha se cuenta **desde el día en que la marcas como Hecha**.

### Dar de baja una cama

En la ficha de la cama, **Dar de baja**. Primero hay que terminar sus cultivos. La cama queda al final de la pantalla y se puede **Reactivar**.

## Atajos de teclado

| Tecla | Qué hace |
| --- | --- |
| `1` … `8` | Cambia de módulo |
| `/` | Va a la búsqueda: de árboles si estás en Árboles, de la huerta si estás en Huerta, de insumos en las demás pantallas |
| `N` | Nuevo árbol si estás en Árboles, nuevo cultivo si estás en Huerta, nuevo insumo en las demás pantallas |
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

El respaldo trae todos los insumos, los árboles con sus revisiones y tratamientos, la huerta completa, las fotos que subiste desde la app y los ajustes. Las fotos de la carpeta `fotos/` no van dentro del archivo: por eso hay que copiar la carpeta también.

### Restaurar un respaldo

1. Ve a **Respaldo y ajustes** → **Importar respaldo JSON**.
2. Elige el archivo. La app muestra un resumen de lo que trae.
3. Toca **Guardar copia y continuar**. Se descarga una copia de lo que tienes ahora (`raiz-respaldo-antes-de-importar-….json`).
4. Comprueba que la copia está en tu carpeta de Descargas y toca **Reemplazar todo**.

> Importar **reemplaza todo** lo que hay en la app. Si el archivo no es un respaldo de Raíz, la app lo rechaza y no cambia nada.
>
> ¿Te equivocaste de archivo? Importa la copia que se descargó en el paso 3 y vuelves a como estabas.

Los respaldos viejos también sirven, y no tocan lo que todavía no existía cuando los hiciste:

- **De antes del módulo Huerta:** cambian los insumos, los árboles y los ajustes, y dejan tu huerta como está.
- **De antes del módulo Árboles:** cambian los insumos y los ajustes, y dejan tus árboles y tu huerta como están.

La app **no combina** respaldos. Si la usas en dos equipos, al importar queda solo lo del archivo.

Para volver al estado inicial, importa un respaldo de esa época.

### Exportar a Excel

- **Exportar insumos CSV** descarga `raiz-insumos-AAAA-MM-DD.csv`.
- **Exportar árboles CSV** descarga `raiz-arboles-AAAA-MM-DD.csv`, con cómo está cada árbol hoy, también los dados de baja. El historial completo va en el respaldo JSON.
- **Exportar huerta CSV** descarga `raiz-huerta-AAAA-MM-DD.csv`, con una fila por cultivo, también los terminados, y lo cosechado en total.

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
| Una ficha muestra un frasco o un arbolito en vez de la foto | Falta el archivo en `fotos/insumos/` o `fotos/arboles/` con ese código, o la carpeta no se copió junto con la app. |
| Cambié un archivo de `datos/` y la app no muestra el cambio | Esos archivos solo se usan la primera vez. Haz el cambio desde la app (Editar). |

## Carpetas

```
raiz-app/
├── index.html        ← doble clic aquí para abrir la app
├── css/              ← estilos (colores, pantallas y módulos)
├── js/               ← código de la app, un archivo por parte
├── datos/            ← datos originales de la finca (referencia)
├── fotos/            ← solo en el equipo, no va al repositorio
│   ├── insumos/      ← INS-01.jpg … INS-23.jpg
│   └── arboles/      ← ARB-01.jpg … ARB-14.jpg
├── pruebas/          ← doble clic en pruebas/index.html para revisar que todo funcione
└── specs/            ← especificaciones de cada versión
```

No hace falta abrir `css/`, `js/` ni `pruebas/` para usar la app: basta con `index.html`.

La documentación técnica para desarrollar la app está en [`CLAUDE.md`](CLAUDE.md).

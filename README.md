# Raíz

App para llevar la finca: insumos, árboles, huerta, gallinas, aplicaciones, cronograma y visitas. Funciona en el computador o el celular, **sin internet y sin instalar nada**.

> Estado actual: el módulo **Insumos** y la pantalla **Respaldo y ajustes** están completos. Los demás módulos dicen "Próximamente" y llegarán en próximas versiones.

## Cómo abrirla

1. Abre la carpeta `raiz-app`.
2. Haz **doble clic en `index.html`**.
3. Se abre en el navegador. Usa **Chrome o Edge**.

La primera vez, la app carga sola los 23 insumos de la finca (INS-01 a INS-23). A partir de ahí, todo lo que cambies queda guardado en ese navegador.

> Consejo: guarda la página en favoritos para abrirla rápido.

## Pantallas

| Tecla | Pantalla | Estado |
| --- | --- | --- |
| 1 | Inicio | Próximamente |
| 2 | Insumos | Lista |
| 3 | Árboles | Próximamente |
| 4 | Huerta | Próximamente |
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

## Atajos de teclado

| Tecla | Qué hace |
| --- | --- |
| `1` … `8` | Cambia de módulo |
| `/` | Va a la búsqueda de insumos |
| `N` | Nuevo insumo |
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

El respaldo trae todos los insumos, las fotos que subiste desde la app y los ajustes. Las fotos de la carpeta `fotos/` no van dentro del archivo: por eso hay que copiar la carpeta también.

### Restaurar un respaldo

1. Ve a **Respaldo y ajustes** → **Importar respaldo JSON**.
2. Elige el archivo. La app muestra un resumen de lo que trae.
3. Toca **Reemplazar todo**.

> Importar **reemplaza todo** lo que hay en la app. Si el archivo no es un respaldo de Raíz, la app lo rechaza y no cambia nada.

Para volver al estado inicial (los 23 insumos originales), importa un respaldo de esa época.

### Exportar a Excel

**Exportar insumos CSV** descarga `raiz-insumos-AAAA-MM-DD.csv`. Ábrelo con doble clic en Excel: las columnas y las tildes salen bien. No incluye fotos. Sirve para consultar o imprimir; los cambios en Excel no vuelven a la app.

### Días de anticipación

Define cuántos días antes del vencimiento un insumo sale "por vencer". Va de 1 a 365 y por defecto es 30.

## Problemas frecuentes

| Problema | Solución |
| --- | --- |
| Sale un aviso rojo arriba: "No se pudo abrir el almacenamiento…" | El navegador no deja guardar (modo privado o Firefox con archivos locales). Abre la app en Chrome o Edge, en una ventana normal. Mientras salga el aviso, los cambios se pierden al cerrar. |
| No aparecen mis insumos | ¿Es el mismo navegador y el mismo equipo de siempre? Si no, importa tu último respaldo. |
| Una ficha muestra un frasco en vez de la foto | Falta el archivo en `fotos/insumos/` con el código del insumo, o la carpeta no se copió junto con la app. |
| Cambié `datos/insumos.json` y la app no muestra el cambio | Ese archivo solo se usa la primera vez. Haz el cambio desde la app (Editar). |

## Carpetas

```
raiz-app/
├── index.html        ← doble clic aquí para abrir la app
├── css/              ← estilos (colores, pantallas y módulos)
├── js/               ← código de la app, un archivo por parte
├── datos/            ← datos originales de la finca (referencia)
├── fotos/            ← solo en el equipo, no va al repositorio
│   ├── insumos/      ← INS-01.jpg … INS-23.jpg
│   └── arboles/      ← ARB-01.jpg … ARB-14.jpg (para un módulo futuro)
├── pruebas/          ← doble clic en pruebas/index.html para revisar que todo funcione
└── specs/            ← especificaciones de cada versión
```

No hace falta abrir `css/`, `js/` ni `pruebas/` para usar la app: basta con `index.html`.

La documentación técnica para desarrollar la app está en [`CLAUDE.md`](CLAUDE.md).

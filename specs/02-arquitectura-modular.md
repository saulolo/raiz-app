# SPEC 02 — Arquitectura modular por componentes

> **Estado:** Implementado
> **Depende de:** SPEC 01 (implementada y fusionada)
> **Fecha:** 2026-12-14
> **Objetivo:** Reorganizar el código de Raíz en archivos pequeños por componente y por módulo, sin cambiar lo que la app hace, para que sea sólido, fácil de entender y fácil de ampliar.

## Por qué existe esta spec

SPEC 01 dejó toda la lógica en un solo `app.js` (~1.500 líneas) y todos los estilos en `estilos.css`, como se decidió entonces. Funciona, pero los 7 módulos que faltan lo harían crecer a varios miles de líneas. Partirlo ahora, con un solo módulo hecho, es más barato que después.

La meta son buenas prácticas sin llegar a extremos: componentes con una sola responsabilidad, reglas del dominio separadas de la interfaz y dependencias en una sola dirección. **No** se busca arquitectura hexagonal, arquitectura limpia, inyección de dependencias ni capas de abstracción que no se usen.

## Alcance

**Entra:**

- Partir `app.js` en archivos por responsabilidad dentro de `js/`, y `estilos.css` en archivos dentro de `css/`.
- Un espacio de nombres global único, `Raiz`, como el único punto de contacto entre archivos.
- Un registro de pantallas en el router, para que agregar un módulo no exija tocar el router.
- Separar las reglas de Insumos (vencimiento, validación, código siguiente, filtros) en funciones puras, sin DOM ni IndexedDB.
- Una página de pruebas `pruebas/index.html` que corre en el navegador con doble clic, sin librerías, y prueba las funciones puras.
- Actualizar `CLAUDE.md` (arquitectura, orden de carga, cómo agregar un módulo) y la sección de carpetas de `README.md`.

**Fuera de alcance:**

- Cualquier funcionalidad nueva o cambio visible para el usuario. La app se ve y se comporta igual.
- Cambios al modelo de datos, a la base IndexedDB (sigue `raiz` v1) o al formato del respaldo (sigue `version: 1`).
- Módulos ES (`import`/`export`), empaquetadores, TypeScript, frameworks o librerías de pruebas.
- Los 7 módulos pendientes. Cada uno llega en su propia spec, ya sobre esta estructura.

## Restricción técnica que define el diseño

La app debe abrir con doble clic (`file://`). En `file://`, Chrome bloquea `<script type="module">` e `import` por CORS. Por eso:

- Cada archivo es un **script clásico** envuelto en una función autoejecutable (IIFE) que registra su API pública en `window.Raiz`.
- `index.html` carga los scripts **en orden de dependencias**: primero lo que no depende de nada y al final `app.js`.
- No hay `fetch()` de archivos locales. Los datos de semilla siguen en `datos/*.js`.

Plantilla de cada archivo:

```js
/* js/componentes/chip-veredicto.js
   Chip de color con la etiqueta del veredicto de un insumo. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;

  function chipVeredicto(veredicto) { /* … */ }

  Raiz.componentes = Raiz.componentes || {};
  Raiz.componentes.chipVeredicto = chipVeredicto;
})(window.Raiz = window.Raiz || {});
```

## Estructura de archivos

```
index.html                  carga css/ y js/ en orden
css/
  base.css                  tokens de :root, reset, tipografía, utilidades (.solo-lectores)
  layout.css                app, menú lateral, barra inferior, panel "Más", panel lateral, aviso
  componentes.css           botones, chips, insignias, fotos, campos, modal, interruptor
  modulos/
    insumos.css             lista, tabla, tarjetas, filtros, ficha, formulario, zona de foto
    respaldo.css            pantalla de respaldo y ajustes
js/
  nucleo/
    utilidades.js           $, $$, escaparHtml, normalizar, dosDigitos
    fechas.js               ahoraIso, hoySinHora, formatearFecha, formatearFechaHora, fechaValida, fechaArchivo
    iconos.js               icono(nombre)
  datos/
    base.js                 IndexedDB: abrir, listar, obtener, guardar, eliminar, ajustes, reemplazarTodo, memoria de respaldo
    semilla.js              siembra de INSUMOS_SEMILLA en el primer arranque
  ui/
    aviso.js                aviso fijo
    modal.js                confirmar()
    panel.js                abrirPanel / cerrarPanel
    navegacion.js           menú lateral, barra inferior, panel "Más", insignia de alertas
    router.js               registrar(ruta, pantalla), navegar, enrutar, turnos de render
    atajos.js               teclas 1–8, /, N, Esc
    descargas.js            descargar(blob, nombre), base64
  componentes/
    chip-veredicto.js
    insignia-vencimiento.js
    foto.js                 htmlFoto, reemplazo por ícono si falla
    campo.js                campoTexto, campoEnvoltura, mostrarErrores
    zona-foto.js            arrastrar, elegir o tomar, reducir a 1280 px, quitar
  modulos/
    proximamente.js         pantalla "Próximamente" para los módulos pendientes
    insumos/
      modelo.js             PURO: VEREDICTOS, UNIDADES, estadoVencimiento, siguienteCodigo, validarInsumo, pasaFiltros
      repositorio.js        insumos + fotos en la base: listarConEstado, guardarConFoto, eliminarConFoto, urlFoto
      estado.js             filtros activos (se mantienen al volver de la ficha)
      lista.js              tabla (escritorio) y tarjetas (celular)
      filtros.js            buscador, chips de veredicto, "Solo con alerta"
      ficha.js              ficha de detalle
      formulario.js         crear y editar
      pantalla.js           orquesta lista + panel y se registra en el router
    respaldo/
      respaldo-json.js      PURO + base: armar, validar e importar el respaldo
      exportar-csv.js       PURO: filas CSV (BOM, ";", coma decimal)
      pantalla.js           pantalla Respaldo y ajustes
  app.js                    solo arranque: abrir base → sembrar → navegación → atajos → enrutar
pruebas/
  index.html                abre con doble clic y muestra resultados
  mini-pruebas.js           describir / probar / esperarQue (sin librerías)
  modelo-insumos.prueba.js
  fechas.prueba.js
  respaldo.prueba.js        validarRespaldo y celdas CSV
```

## Reglas de la arquitectura

- **Dependencias en una sola dirección:** `nucleo` ← `datos` ← `ui` y `componentes` ← `modulos` ← `app.js`. Un archivo solo usa lo que se cargó antes que él.
- **Los módulos no se llaman entre sí.** Se comunican por el router (rutas) y por la base de datos. Así, Aplicaciones podrá leer insumos por la base, sin importar las vistas de Insumos.
- **Funciones puras en `modelo.js` y en las partes de respaldo:** reciben datos y devuelven datos. No tocan el DOM, la base ni `Date.now()`: la fecha de hoy llega por parámetro. Son las que se prueban.
- **Componentes de interfaz:** una función que devuelve HTML (siempre con `escaparHtml`) y, si tiene eventos, una función `montar…(contenedor)` que los conecta. No guardan estado global.
- **Pantallas:** cada módulo se registra con `Raiz.router.registrar("insumos", { titulo, icono, renderizar(contenedor, partes) })`. El router no conoce los módulos.
- **Un solo global:** `window.Raiz`, además de `INSUMOS_SEMILLA`, que viene de `datos/insumos.js`.
- **Tamaño:** ningún archivo de `js/` pasa de ~300 líneas. Si crece, se parte.
- **Nombres:** archivos en español y kebab-case (`insignia-vencimiento.js`); funciones y variables en español y camelCase, como hoy.
- **Encabezado de archivo:** cada archivo empieza con un comentario de una o dos líneas que dice qué contiene.

## Plan de implementación

Cada paso deja la app funcionando. El `app.js` viejo se va vaciando a medida que su código pasa a los archivos nuevos.

1. **Núcleo y espacio de nombres.**
   - Crear `js/nucleo/` (utilidades, fechas, iconos).
   - Cargarlos en `index.html` antes de `app.js`.
   - Hacer que `app.js` use `Raiz.utilidades`, `Raiz.fechas` y `Raiz.iconos` y borrar sus copias.
   - Prueba manual: la app abre con doble clic y sin errores en la consola.
2. **Datos.**
   - Mover IndexedDB y la memoria de respaldo a `js/datos/base.js`, y la siembra a `js/datos/semilla.js`.
   - Prueba manual: 23 insumos y recargar no los duplica.
3. **Interfaz transversal.**
   - Crear `js/ui/` (aviso, modal, panel, navegación, router con registro, atajos y descargas).
   - Prueba manual: navegación, "Más", modal y atajos.
4. **Componentes compartidos.**
   - Crear `js/componentes/` (chip, insignia, foto, campo, zona de foto).
5. **Dominio de Insumos.**
   - Crear `modelo.js` (puro), `repositorio.js` y `estado.js`.
   - La interfaz de Insumos usa estas funciones en vez de su lógica interna.
6. **Vistas de Insumos.**
   - Crear `lista.js`, `filtros.js`, `ficha.js`, `formulario.js` y `pantalla.js`. La pantalla se registra en el router.
   - Prueba manual: buscar, filtrar, ficha, crear, editar, foto y eliminar.
7. **Respaldo y Próximamente.**
   - Crear `modulos/respaldo/` y `modulos/proximamente.js`.
   - Prueba manual: exportar e importar JSON, exportar CSV y días de anticipación.
8. **Arranque y estilos.**
   - Dejar `js/app.js` solo con el arranque y borrar el `app.js` de la raíz.
   - Partir `estilos.css` en `css/` y borrarlo. `index.html` carga todo en orden, con un comentario por bloque.
9. **Pruebas.**
   - Crear `pruebas/` con el mini corredor y las pruebas de `modelo.js`, las fechas, `validarRespaldo` y las celdas CSV.
   - Incluir los casos de SPEC 01: arriera, lulo, "No usar", vencidos con 30 y 365 días, `AAAA-MM` como fin de mes y `INS-24`.
10. **Documentación y verificación.**
    - Actualizar `CLAUDE.md` (estructura, reglas, orden de carga, cómo agregar un módulo paso a paso) y la sección de carpetas de `README.md`.
    - Volver a verificar los 21 criterios de SPEC 01.

## Criterios de aceptación

- [x] Los 21 criterios de aceptación de SPEC 01 siguen pasando.
- [x] Abrir `index.html` con doble clic, sin internet, carga la app sin errores en la consola.
- [x] Ya no existen `app.js` ni `estilos.css` en la raíz. El código está en `js/` y los estilos en `css/`, según la estructura de esta spec.
- [x] Ningún archivo de `js/` pasa de 300 líneas.
- [x] En la consola, los únicos globales nuevos de la app son `Raiz` e `INSUMOS_SEMILLA`.
- [x] `js/modulos/insumos/modelo.js`, `exportar-csv.js` y la validación del respaldo no usan `document`, `window`, IndexedDB ni la fecha del sistema.
- [x] `pruebas/index.html` abre con doble clic y todas las pruebas pasan, incluidos los casos de búsqueda, filtro y vencimiento de SPEC 01.
- [x] Agregar una pantalla nueva solo exige crear su archivo, cargarlo en `index.html` y llamar a `Raiz.router.registrar`, sin editar el router. Se comprueba con la pantalla "Próximamente".
- [x] Un respaldo JSON exportado antes de esta spec se importa sin cambios después de ella.
- [x] `CLAUDE.md` describe la estructura, las reglas, el orden de carga y cómo agregar un módulo.

## Decisiones

- **Sí:** scripts clásicos + espacio de nombres `Raiz`. **No:** módulos ES, porque Chrome los bloquea en `file://` y la app debe abrir con doble clic.
- **Sí:** separar reglas puras (modelo) de vistas y de acceso a datos (repositorio). Es lo mínimo para que el código se entienda y se pruebe. **No:** arquitectura hexagonal, arquitectura limpia, puertos y adaptadores, ni inyección de dependencias: sobran para una app de una persona, offline y sin servidor.
- **Sí:** el router con registro de pantallas. Así los 7 módulos futuros se agregan sin tocar código compartido.
- **Sí:** pruebas en el navegador con un mini corredor propio. **No:** Jest, Vitest u otras librerías, porque requieren Node y `npm`, y el proyecto no tiene build.
- **Sí:** migración por pasos, con la app funcionando después de cada uno. **No:** reescribir de cero, porque se pierde la verificación de SPEC 01.
- **Sí:** se reemplaza la decisión de SPEC 01 "un solo `app.js`". Lo pidió el usuario después de implementar SPEC 01.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Un script cargado en desorden rompe la app (`Raiz.x` es `undefined`) | Orden documentado en `index.html` y en `CLAUDE.md`. Cada archivo toma sus dependencias al inicio, así el error salta al cargar y no a mitad de uso. |
| Regresiones al mover código | Pasos pequeños con prueba manual en cada uno, pruebas de funciones puras y nueva verificación de los 21 criterios de SPEC 01 al final. |
| Muchos `<script>` hacen lenta la carga | En `file://` los archivos son locales y pequeños, así que el costo es mínimo. Si algún día importa, se evalúa en otra spec. |
| El espacio de nombres crece desordenado | Cada carpeta tiene su subespacio fijo: `Raiz.utilidades`, `Raiz.fechas`, `Raiz.datos`, `Raiz.ui`, `Raiz.componentes`, `Raiz.insumos`, `Raiz.respaldo`. |

## Lo que **no** entra en esta spec

- Funcionalidades nuevas o cambios visuales.
- Cambios de datos, de base o de formato de respaldo.
- Módulos ES, build, TypeScript, frameworks o librerías.
- Los módulos Inicio, Árboles, Huerta, Animales, Aplicaciones, Cronograma y Visitas.

Cada uno, si llega, va en su propia spec.

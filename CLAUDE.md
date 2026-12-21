# CLAUDE.md — Raíz

Documentación técnica de Raíz, la app de gestión de una finca en Montebello (Antioquia). Va dirigida a quien desarrolla, sea persona o agente. La guía de uso está en [`README.md`](README.md); el contexto de los datos, en [`datos/LEEME.md`](datos/LEEME.md).

## Restricciones que no se negocian

- **HTML, CSS y JavaScript puro.** Sin frameworks, sin librerías, sin CDN, sin fuentes web y sin paso de build.
- **Abre con doble clic (`file://`) y sin internet.** De ahí salen cuatro consecuencias:
  - No usar `fetch()` ni `import` de archivos locales: el navegador los bloquea en `file://`. Los datos de semilla van como variables globales en `datos/*.js`, cargados con `<script>`.
  - **No usar módulos ES** (`<script type="module">`, `import`/`export`): Chrome los bloquea en `file://`. Cada archivo es un script clásico que se registra en `window.Raiz` (ver [Arquitectura](#arquitectura)).
  - No hay service worker ni PWA.
  - El canvas no puede leer imágenes cargadas desde `file://` (queda "tainted"). Por eso las fotos de la semilla se referencian por ruta y no se copian a IndexedDB.
- **Todo en español de Colombia**: textos de la interfaz, nombres de archivos, variables y funciones, claves de datos y comentarios.
- **Nunca usar `alert()`, `confirm()` ni `prompt()`.** Para confirmar, usar `Raiz.ui.confirmar()`.
- **Las dosis son siempre las de la etiqueta o las que escribe el usuario.** La app multiplica esa dosis por los litros o los m², pero nunca propone una dosis, no elige dentro de un rango y no calcula la carencia ni los retiros.

## Archivos

| Ruta | Qué es |
| --- | --- |
| `index.html` | Esqueleto: sprite SVG de íconos, menú lateral, barra inferior, panel "Más" y carga de `css/` y `js/` **en orden** |
| `css/` | Estilos de lo general a lo particular (ver [Estilos](#estilos)). Punto de quiebre móvil: `max-width: 768px` |
| `js/` | Todo el código, un archivo por responsabilidad (ver [Estructura de `js/`](#estructura-de-js)) |
| `pruebas/` | Página de pruebas de las funciones puras, sin librerías (ver [Cómo probar](#cómo-probar)) |
| `datos/insumos.json` | Fuente de referencia del usuario (22 insumos, con códigos por categoría). La app **no** la lee |
| `datos/insumos.js` | Copia de `insumos.json` como `const INSUMOS_SEMILLA = [...]`. Solo se usa en el primer arranque |
| `datos/arboles.json` | Fuente de referencia de los 14 frutales. La app **no** la lee |
| `datos/arboles.js` | Copia de `arboles.json` como `const ARBOLES_SEMILLA = [...]`. Solo se usa en el primer arranque |
| `datos/tipos-huerto.json` | Fuente de referencia de los tipos y subtipos de huerto. La app **no** la lee |
| `datos/tipos-huerto.js` | Copia de `tipos-huerto.json` como `const TIPOS_HUERTO = [...]`. No es semilla: la app lo lee de aquí siempre y no lo guarda en la base |
| `datos/guias/mesa-cultivo.json` | Contenido de la guía de la mesa de cultivo (secciones, bloques, figuras y fuentes). La app **no** la lee |
| `datos/guias/mesa-cultivo.js` | Copia como `const GUIA_MESA_CULTIVO = {...}`. Solo lectura, como `TIPOS_HUERTO` |
| `datos/asociaciones-cultivos.json` | Asociaciones de cultivos: 60 plantas con vecinos y lo que evitan, 10 bancales de ejemplo, sucesiones, rotación, babosas, plástico, evidencia y fuentes. La app **no** la lee |
| `datos/asociaciones-cultivos.js` | Copia como `const ASOCIACIONES_CULTIVOS = {...}`. Solo lectura |
| `imagenes/guias/mesa-cultivo/` | Las 11 imágenes de la guía (`portada.jpg`, `corte.jpg`…). Sí van al repositorio |
| `references/` | Paquetes de referencia de donde salieron la guía (`guia-huerto-elevado-patas/`) y las asociaciones (`asociaciones-cultivos/`). La app no los carga |
| `fotos/insumos/`, `fotos/arboles/` | Fotos por código (`FIT-001.jpg`, `ARB-01.jpg`). **No van al repositorio** (`.gitignore`): solo se versionan las carpetas con `.gitkeep`. Al clonar no hay fotos y la app muestra el ícono de reemplazo |
| `.gitignore` | Fotos, respaldos y CSV exportados (datos personales), IDE, sistema operativo y archivos de prueba |
| `specs/` | Specs numeradas y `.spec-config.yml` |
| `ci/` | Chequeos de Node sin dependencias, para CI y para el equipo (ver [Integración continua](#integración-continua)). La app no los carga |
| `.github/workflows/ci.yml` | En cada PR a `main`, el trabajo `probar` corre los tres chequeos de `ci/` |

Si cambias `datos/insumos.json` o `datos/arboles.json`, regenera su `.js` con el mismo contenido. Ten en cuenta que no afecta a usuarios que ya sembraron. Con `datos/tipos-huerto.json`, `datos/guias/mesa-cultivo.json` y `datos/asociaciones-cultivos.json` se hace lo mismo, y ese cambio sí lo ven todos. Agregar una planta o un bancal de ejemplo es solo editar `asociaciones-cultivos.json` y su `.js`: el código no nombra plantas, familias ni bancales.

## Arquitectura

### Espacio de nombres y plantilla de archivo

Los archivos se comunican solo por **un global, `window.Raiz`**, con un subespacio fijo por carpeta. Los otros globales de la app son `INSUMOS_SEMILLA`, `ARBOLES_SEMILLA`, `TIPOS_HUERTO`, `GUIA_MESA_CULTIVO` y `ASOCIACIONES_CULTIVOS` (de `datos/*.js` y `datos/guias/*.js`).

| Subespacio | Carpeta |
| --- | --- |
| `Raiz.utilidades`, `Raiz.fechas`, `Raiz.iconos` | `js/nucleo/` |
| `Raiz.datos` | `js/datos/` |
| `Raiz.ui`, `Raiz.router` | `js/ui/` |
| `Raiz.componentes` | `js/componentes/` |
| `Raiz.insumos.*`, `Raiz.arboles.*`, `Raiz.huerta.*`, `Raiz.animales.*`, `Raiz.dosificacion.*`, `Raiz.respaldo.*` | `js/modulos/<modulo>/` |

Cada archivo es una función autoejecutable que **toma sus dependencias al inicio** (si falta una, el error salta al cargar y no a mitad de uso) y registra su API pública:

```js
/* js/componentes/chip-veredicto.js
   Chip de color con la etiqueta del veredicto de un insumo. */
(function (Raiz) {
  "use strict";
  const { escaparHtml } = Raiz.utilidades;

  function chipVeredicto(veredicto, etiqueta) { /* … */ }

  Raiz.componentes = Raiz.componentes || {};
  Raiz.componentes.chipVeredicto = chipVeredicto;
})(window.Raiz = window.Raiz || {});
```

Los archivos **puros** (`modelo.js`, `validaciones.js`, `produccion.js`, `insumos/migracion.js`, `insumos/bodega.js`, `dosificacion/calculo.js`, `arboles/rutina.js`, `arboles/dia.js`, `huerta/tipos-modelo.js`, `huerta/guia-modelo.js`, `huerta/asociaciones-modelo.js`, `posicion-flotante.js`, `vista-zoom.js`, `exportar-csv.js`, `respaldo-json.js`) cierran con `globalThis.Raiz` en vez de `window.Raiz`, para no depender del navegador.

### Reglas

- **Dependencias en una sola dirección:** `nucleo` ← `datos` ← `ui` y `componentes` ← `modulos` ← `app.js`. Un archivo solo usa lo que se cargó antes que él.
- **Los módulos no se llaman entre sí.** Se comunican por el router (rutas) y por la base (`Raiz.datos.alCambiar`). Única excepción: un módulo puede usar **constantes y funciones puras** del `modelo.js` de otro que cargó antes (Árboles usa `VEREDICTOS`, `UNIDADES` y `estadoVencimiento` de Insumos; Huerta usa constantes de Insumos y `ESTADOS`, `PRIORIDADES` y funciones puras de Árboles; Animales usa `CATEGORIAS`, `VEREDICTOS` y `UNIDADES` de Insumos, `ESTADOS`, `PRIORIDADES`, `ordenarRecientes`, `advertenciasInsumo`, `validarRevision` y `validarAplicacion` de Árboles, y `DIAS_PROXIMOS`, `siguienteCodigo`, `cuandoEs`, `textoAlerta`, `ordenarTareas`, `agruparTareas`, `marcarHecha` y `validarTarea` de Huerta; Árboles, Huerta y Animales usan `conBodega` y `textosBodega` de `insumos/bodega.js`; Dosificación usa constantes y funciones puras de Insumos (`modelo.js` y `bodega.js`), `ordenarRecientes` y `actividadDe` (de `dia.js`) de Árboles, `nombreCultivo` de Huerta y `CLASES_APLICACION` de Animales; Respaldo usa `conBodega`, `filasHistorial` y las listas del historial de Dosificación, constantes de Insumos, `planearMigracion` y `quedanCodigosViejos` de su `migracion.js`, `resumirArbol` y `TAREAS` (de `rutina.js`) de Árboles, `resumirHuerta` de Huerta y `resumirAnimales` y funciones puras de Animales para los CSV). Nunca vistas, repositorios ni funciones con efectos. Dosificación entrega la mezcla a los formularios por `Raiz.datos.mezclaEnCurso` y navega a su ruta `/mezcla`: no llama a sus vistas.
- **Funciones puras** en `modelo.js`, `validaciones.js`, `produccion.js`, `rutina.js`, `dia.js`, `tipos-modelo.js`, `guia-modelo.js`, `asociaciones-modelo.js`, `bodega.js`, `calculo.js` y en las partes puras de respaldo: reciben datos y devuelven datos. No tocan el DOM, la base ni la fecha del sistema: "hoy" llega por parámetro. Son las que se prueban en `pruebas/`.
- **Componentes de interfaz:** una función que devuelve HTML (siempre con `escaparHtml`) y, si tiene eventos, una función `montar…(contenedor)` que los conecta. No guardan estado global.
- **Pantallas:** cada módulo se registra con `Raiz.router.registrar(ruta, { titulo, icono, renderizar(contenedor, partes), porDefecto? })`. El router no conoce los módulos.
- **Tamaño:** ningún archivo de `js/` pasa de ~300 líneas. Si crece, se parte.
- **Nombres:** archivos en español y kebab-case (`insignia-vencimiento.js`); funciones y variables en español y camelCase.
- **Encabezado:** cada archivo empieza con un comentario de una o dos líneas que dice qué contiene.

### Estructura de `js/` y orden de carga

`index.html` carga los scripts **en este orden** (el orden importa):

```
datos/insumos.js            INSUMOS_SEMILLA (global)
datos/arboles.js            ARBOLES_SEMILLA (global)
datos/tipos-huerto.js       TIPOS_HUERTO (global): catálogo de solo lectura
datos/guias/mesa-cultivo.js GUIA_MESA_CULTIVO (global): la guía de la mesa de cultivo, de solo lectura
datos/asociaciones-cultivos.js  ASOCIACIONES_CULTIVOS (global): asociaciones de cultivos, de solo lectura
js/nucleo/
  utilidades.js             $, $$, escaparHtml, normalizar, dosDigitos
  fechas.js                 ahoraIso, hoySinHora, formatearFecha, formatearFechaHora, fechaValida, sumarDias, diasEntre,
                            hoyIso ("AAAA-MM-DD"), fechaArchivo
  iconos.js                 icono(nombre)
js/datos/
  base.js                   IndexedDB y memoria de respaldo (ver Capa de datos)
  fotos.js                  urlFotoGuardada, olvidarUrlFoto: URLs de las fotos guardadas, compartidas por los módulos;
                            planearCambioDeFoto (qué guardar y borrar al corregir la foto de un registro)
  mezcla-en-curso.js        Raiz.datos.mezclaEnCurso: la mezcla que se reparte entre varios lugares, en memoria (leer, poner, borrar,
                            elegirParte, parteDe, registrada, aMedias)
  semilla.js                sembrarSiHaceFalta (insumos y árboles, cada grupo con su ajuste; con los insumos guarda
                            ultimosCodigosInsumo y migracionInsumos), partirArbol; completarSemilla: agrega los campos que faltan a lo ya
                            sembrado (completarNombresCientificos, completarDosis), al arrancar después de migrar y al importar
js/ui/
  aviso.js                  mostrarAviso
  modal.js                  confirmar (con alAceptar sirve para modales con campos), hayModalAbierto
  panel.js                  abrirPanel, cerrarPanel, hrefCerrarPanel
  descargas.js              descargar, blobABase64, base64ABlob
  navegacion.js             MODULOS, RESPALDO, menú, barra inferior, "Más", marcarActivo, ponerInsigniaMenu
  router.js                 Raiz.router: registrar, alEnrutar, navegar, enrutar, leerRuta, tomarTurno, turnoVigente
  atajos.js                 1–8 y Esc fijos; registrarAtajo(teclas, fn, modulo?) para los demás
js/componentes/
  chip-veredicto.js         chipVeredicto(veredicto, etiqueta)
  contador.js               htmlContador(visibles, total, [singular, plural]): "23 insumos" o "4 de 23 insumos"
  resumen.js                franja de resumen del encabezado: htmlTarjetasResumen, htmlBarraResumen, montarResumen
                            (números que suben de 0), marcarResumen
  insignia-vencimiento.js   insigniaVencimiento(insumo, estado, texto?)
  foto.js                   htmlFoto y reemplazo por ícono si la imagen falla
  posicion-flotante.js      PURO: ubicarFlotante (dónde cabe la foto flotante)
  vista-zoom.js             PURO: acercarVista, moverVista, limitarVista
  zoom-foto.js              montarZoom(marco, img, { alTocarFondo, alTocarFoto }): rueda, pellizco, doble clic y arrastre
  foto-ampliada.js          montarFotoAmpliada, cerrarFotoAmpliada: foto flotante y a pantalla completa (ver Patrones de interfaz)
  campo.js                  campoTexto, campoEnvoltura, leerFormulario, mostrarErrores
  zona-foto.js              htmlZonaFoto, montarZonaFoto, reducirFoto (después de foto.js)
  ficha.js                  dato, grupoFicha, seccionFicha, listaAlertas, plagasActivas(nombres, etiqueta?), lineaHistorial,
                            botonEliminar, enlaceEditar, botonesHistorial, textoVacio
  opciones.js               botones grandes: grupoOpciones, campoPlagas, montarPlagas, leerPlagas (con configuración, para
                            que Animales los use como "problemas")
  aplicaciones.js           enlaceInsumo, historialAplicaciones, listaInsumosAplicados, camposAplicacion (con `animales`:
                            clase, insumo u otro producto, retiros y próxima dosis; con `gruposInsumos`, los insumos en <optgroup>),
                            montarCamposAplicacion, leerAplicacion, opcionesLista, etiquetaInsumo, montarBodega (lo que queda
                            del insumo elegido, y su unidad) (después de ficha.js y
                            opciones.js; las listas llegan por parámetro). Con `original` corrigen una aplicación guardada;
                            con `mezcla` llegan llenos desde la calculadora.
                            Los formularios los usan Huerta y Animales; Árboles tiene campos-tratamiento.js
  tareas.js                 tareas escritas de Huerta y Animales: insigniaFecha, botonHecha, seccionTareas, abrirPanelTareas,
                            montarHechas, montarEliminarTareas, abrirPanelFormularioTarea (rutas, textos y guardado llegan
                            del módulo)
js/modulos/
  proximamente.js           registra "Próximamente" en los 8 módulos; los que cargan después la reemplazan
  insumos/
    modelo.js               PURO: CATEGORIAS, SUBTIPOS, TIPOS_INSUMO, VEREDICTOS, UNIDADES,
                            DIAS_POR_VENCER_DEFECTO, CAMPOS_BUSQUEDA, nombreCategoria / Subtipo / Tipo, fechaVencimiento,
                            estadoVencimiento, tieneAlerta, numeroCodigo, siguienteCodigo(categoria, insumos, ultimos),
                            validarInsumo, pasaFiltros (también `vencimiento`), resumirInsumos, porReponer; UNIDADES_DOSIS,
                            MEDIDAS_DOSIS, CATEGORIAS_TOXICOLOGICAS, textoDosis, validarDosis
    migracion.js            PURO: TABLA_MIGRACION (INS-NN → código por categoría), ULTIMOS_CODIGOS_MIGRACION, TEXTOS_SEMILLA,
                            esCodigoViejo, quedanCodigosViejos, finDeMes, rutaFoto, migrarInsumo, planearMigracion
    bodega.js               PURO: convertir, redondear, textoCantidad, salidasDe, efectoSalida, resumirBodega, conBodega (copias con
                            lo que queda), textosBodega, validarBodega, contarBodega, sumarCompra
    repositorio.js          listarConEstado, contarAlertas, existeCodigo, leerCodigosEnlazables, leerUltimosCodigos,
                            codigoSiguiente, guardarConFoto (con ultimosCodigosInsumo), eliminarConFoto, urlFoto, actualizarBodega
    estado.js               filtros activos (categoría, subtipo, veredicto…) y foco pendiente del buscador
    lista.js                grupos por categoría, cada uno con tabla (escritorio) y tarjetas (celular); chipCategoria,
                            pintarResultados
    filtros.js              barraFiltros (chips de categoría y selectores), montarFiltros
    resumen.js              franja de Insumos (los demás módulos tienen la suya, también resumen.js): tarjetas (vencidos, por vencer, por reponer y último recurso filtran; lo invertido,
                            no) y barra de categorías
    ficha.js                abrirFicha (con Eliminar), textoConEnlaces (códigos que existen → enlaces)
    campos-dosis.js         renglones de la dosis por uso, para agregar y quitar
    formulario.js           abrirFormulario (crear y editar; categoría primero y subtipo según ella)
    formulario-bodega.js    abrirFormularioBodega: «Hay» (conteo) o «Llegaron» (compra)
    pantalla.js             orquesta según la ruta; se registra; insignia del menú; atajos / y N
  arboles/
    rutina.js               PURO, antes de modelo.js: TAREAS, cada cuánto va cada actividad según el estado (ritmoDePlagas,
                            ritmoDeBanda), proximaRevisionSugerida, fertilizacionDe, manejoDePlagas, tareasArbol, textos
    modelo.js               PURO: ESTADOS, PRIORIDADES, ESPECIES, PLAGAS, LABORES, BANDA, resumirArbol(arbol, revisiones, hoy,
                            aplicaciones), estadoBanda, aplicacionDeBanda, cambiosDeBanda, insumosAplicados, advertenciasInsumo,
                            siguienteCodigo, validarArbol / Revision / Aplicacion / Baja, contarPorEspecie, pasaFiltros
    dia.js                  PURO: actividadDe, agruparPorDia, borrablesDeDia, planearDia (qué guardar y borrar de un día)
    repositorio.js          listarResumenes, listarFilas, contarAlertas, leerDetalle; guardar árboles y bajas;
                            guardarDia, eliminarDia
    estado.js               filtros activos y foco pendiente del buscador
    lista.js                tabla, tarjetas, hrefArbol, etiquetasEstado, insigniaTarea
    vista-rutina.js         pasosDe, textoFechas, htmlRutina: las cuatro actividades con su casilla
    filtros.js              barraFiltros (chips de especie y lista de estado), montarFiltros
    resumen.js              tarjetas por estado y barra por especie
    historial.js            historialPorDia (una tarjeta por día) e insumos aplicados
    baja.js                 darDeBaja (modal), reactivar
    ficha.js                abrirFicha (con eliminar un día del historial)
    campos.js               campoEstado, campoPrioridad, campoPlagas con las listas de Árboles
    campos-tratamiento.js   htmlTratamiento, montarTratamiento, leerTratamiento; puede haber varios (nombres numerados)
    registro.js             abrirRegistro: formulario "Registrar", también para corregir un día
    formulario.js           abrirFormulario (crear y editar)
    pantalla.js             orquesta según la ruta; se registra; insignia del menú; atajos / y N propios
  huerta/
    modelo.js               PURO: ESPECIES_HUERTA, PLAGAS_HUERTA, LABORES_HUERTA, UNIDADES_COSECHA, MOTIVOS_CIERRE, DIAS_*,
                            resumirCultivo, resumirHuerta, aplicacionesDeCultivo, esperaCosecha, resumenCosechas, cuandoEs,
                            textoAlerta, marcarHecha, ordenarTareas, agruparTareas, pendientes, contarAlertas,
                            siguienteCodigo(prefijo, registros), pasaFiltros
    validaciones.js         PURO: validarCama / Cultivo / Trasplante / Revision / Aplicacion / Cosecha / Cierre / Baja / Tarea
    repositorio.js          leerHuerta (todo ya resumido), contarAlertas, leerDetalle; guardar y eliminar
    estado.js               filtros activos (SIN_FILTROS) y foco pendiente del buscador
    lista.js                bloques de semillero y camas, hrefHuerta, listaCultivos, etiquetasEstado, pintarResultados
    filtros.js              barraFiltros (vacía sin cultivos), montarFiltros
    pendientes.js           htmlPendientes: "Lo que toca hacer"
    historial.js            HTML de revisiones, cosechas, aplicaciones y "Antes hubo"; confirmarEliminar
    cierre.js               terminar y reabrir cultivos; dar de baja y reactivar camas
    tareas.js               abrirTareas, tareasDeFicha, botones "Hecha" y "Eliminar"
    ficha-cama.js           abrirFichaCama
    formulario-cama.js      abrirFormularioCama (crear y editar)
    formulario-tarea.js     abrirFormularioTarea (crear y editar)
    formulario-cultivo.js   abrirFormularioCultivo (crear y editar)
    ficha-cultivo.js        abrirFichaCultivo
    revision.js             abrirRevision (revisión rápida)
    aplicacion.js           abrirAplicacion (a un cultivo o a toda la cama)
    cosecha.js              abrirCosecha (con aviso de carencia)
    trasplante.js           abrirTrasplante
    tipos-modelo.js         PURO: PESTANAS_HUERTO, buscarTipo, buscarSubtipo, tipoDisponible, leerRutaTipos(tipos, partes,
                            secciones) (null si algo no existe o no tiene página; la sección solo vale en la Guía de un subtipo
                            con guía)
    tipos-ilustraciones.js  ilustracionHuerto(clave): los dibujos SVG de tipos y subtipos
    guia-modelo.js          PURO: partirTexto (marcas **negrilla** y *cursiva*), clavesSecciones, textoPlano; enlaces de Referencias:
                            normalizarUrl, urlSegura, dominioDe, esVideo, enlacesDe, validarEnlace, agregarEnlace, cambiarEnlace,
                            quitarEnlace
    guia-figura.js          HTML de una figura con sus etiquetas (puntos, recuadros y cotas en fracciones de la imagen)
    guia-bloques.js         HTML de cada tipo de bloque de la guía (párrafo, lista, pasos, tabla, recuadros, grupo plegable…)
    guia-enlaces.js         montarEnlaces: Referencias, los videos y páginas que guarda el usuario (agregar, editar y eliminar)
    guia-vista.js           guiaDe, seccionesDeGuias, htmlGuia, montarGuia, guiaPintada, irASeccion: portada, índice (lateral o
                            desplegable), secciones, scroll y sección actual
    tipos-vistas.js         renderizarTipos: pantallas de tipos, de subtipos y página de un subtipo con sus pestañas (la Guía, si
                            el subtipo tiene guía)
    asociaciones-modelo.js  PURO: PESTANAS_ASOCIACIONES, leerRutaAsociaciones, relacion (simétrica; gana evitar), vecinosDe,
                            evitarDe, buscarPlantas, opcionesFiltros, textoPorCuadro, celdasBancal, totalesBancal,
                            conflictosBancal, protectoras, ordenSucesion, revisarDatos
    asociaciones-vista.js   renderizarAsociaciones, registrarPestana: camino, encabezado y las 7 pestañas
    asociaciones-cultivos.js    pestaña Cultivos: buscador, filtros, tarjetas y ficha de una planta en el panel; hrefPlanta
    asociaciones-compatibilidad.js  pestaña Compatibilidad: dos plantas y su relación
    asociaciones-bancales.js    pestaña Bancales: tarjetas y un bancal dibujado cuadro por cuadro
    asociaciones-textos.js  pestañas Protectoras, Sucesiones, Manejo y Qué está probado
    pantalla.js             orquesta según la ruta; se registra; insignia del menú; atajos / y N propios
  animales/
    modelo.js               PURO: ESPECIES_ANIMALES, TIPOS_MOVIMIENTO, PROBLEMAS_ANIMALES, CLASES_APLICACION, MOTIVOS_CIERRE_LOTE,
                            DIAS_REVISION_ANIMALES, TODOS_LOS_ANIMALES, cantidadEn, disponiblesEn, saldoNegativo,
                            saldoSinMovimiento, totalesPorTipo, retiroVigente, resumirAnimales, textoTotales, lotesDestino,
                            pendientes, contarAlertas, agruparTareas, nombreEspecie, textoAnimales, textoEdad…
    produccion.js           PURO: huevosUltimosDias, porcentajePostura, promedioSemana, resumirHuevos, racionVigente,
                            cambiarRacion, cuentaAlimento, resumirAlimento
    validaciones.js         PURO: validarLote / Movimiento / Revision / Aplicacion / Postura / Alimento / Cierre, validarTarea
    repositorio.js          leerAnimales (todo ya resumido), contarAlertas, leerDetalle, leerParaRetiros, listarInsumos;
                            guardar y eliminar lotes, movimientos, revisiones, aplicaciones, posturas, alimento, raciones,
                            cierres y tareas
    lista.js                tarjetas de los lotes, lotes terminados, hrefLote, iconoLote, etiquetasEstado, textosRetiro
    pendientes.js           htmlPendientes: "Lo que toca hacer"
    historial.js            HTML de entradas y salidas, huevos, alimento, aplicaciones y revisiones; confirmarEliminar
    movimiento.js           abrirMovimiento (entrada, salida o traslado; ofrece terminar si queda en cero), eliminar sin negativos
    huevos.js               abrirHuevos (anotar o corregir el día)
    cierre.js               terminarLote, reabrirLote
    aplicacion.js           abrirAplicacion (también desde un recordatorio de dosis), quitarProximaDosis ("Ya no toca")
    alimento.js             abrirAlimento: entrada, conteo o ración
    tareas.js               abrirTareas, tareasDeFicha, abrirFormularioTarea, botones "Hecha" y "Eliminar"
    ficha.js                abrirFicha
    formulario.js           abrirFormulario (crear y editar), CAMPO_PROBLEMAS
    revision.js             abrirRevision (revisión rápida, después de formulario.js)
    pantalla.js             orquesta según la ruta; se registra; insignia del menú; atajo N propio
  dosificacion/
    calculo.js              PURO: dosis × litros o m², rangos, al revés, avisos, si alcanza la bodega, partes de una mezcla, favoritas
    modelo.js               PURO: lugaresActivos, coincideLugar, rutaConMezcla, rutaLugar; historial: filasHistorial, errorDeRango,
                            filtrarHistorial, agruparPorMes, totalesPorInsumo, textoDescuento
    estado.js               lo escrito en la calculadora, filtros del historial y foco pendiente del buscador
    repositorio.js          leerInsumos (con lo que queda), leerLugares, leerHistorial; favoritas (ajuste mezclasFavoritas)
    resultado.js            htmlResultado: cifra, avisos, bodega y cómo preparar
    calculadora.js          pintarCalculadora: producto, uso, cuánto y resultado
    favoritas.js            pintarFavoritas, pedirFavorita
    lugares.js              abrirLugares (panel "Usar en registro"), htmlMezclaEnCurso
    filtros.js              barraFiltros, montarFiltros del historial
    historial.js            pintarHistorial: totales y meses, con tabla y tarjetas. Solo lectura
    ficha.js                abrirFicha de una aplicación, con "Ver en…" y "Repetir"
    pantalla.js             orquesta según la ruta; se registra; redirige #/aplicaciones; atajos / y N propios
  respaldo/
    respaldo-json.js        PURO: validarRespaldo, migrarRespaldo (versión 1 a 4 → códigos nuevos), armarRespaldo,
                            prepararImportacion + base: leerParaRespaldo, importarEnLaBase
    migrar-insumos.js       migrarInsumosSiHaceFalta: al arrancar, si quedan códigos INS-NN, descarga un respaldo y migra
    exportar-csv.js         PURO: celdaCsv, armarCsv(insumos, etiquetasVeredicto, aplicaciones, alimentos), armarCsvArboles(arboles, revisiones, hoy),
                            armarCsvHuerta(datos, hoy), armarCsvAnimales(datos, hoy), armarCsvAplicaciones(datos)
    pantalla.js             pantalla Respaldo y ajustes; se registra
js/app.js                   solo arranque: alEnrutar (menú, "Más", panel) → construirNavegacion → abrir base →
                            sembrar → migrar insumos → completar campos → atajos → Raiz.router.iniciar()
```

### Cómo agregar un módulo

Ejemplo: Visitas (`#/visitas`), que hoy muestra "Próximamente". Huerta y Animales (`js/modulos/huerta/`, `js/modulos/animales/`) sirven de modelo.

1. **Spec aprobada** con el alcance del módulo.
2. **Modelo puro** en `js/modulos/visitas/modelo.js`: constantes y reglas sin DOM, sin base y con "hoy" por parámetro. Cierra con `globalThis.Raiz`.
3. **Pruebas** en `pruebas/modelo-visitas.prueba.js`, y cargar el modelo y la prueba en `pruebas/index.html`.
4. **Datos:** si necesita un almacén nuevo, ver [Almacenes nuevos](#capa-de-datos). Un `repositorio.js` propio concentra el acceso a la base.
5. **Vistas** (`lista.js`, `ficha.js`, `formulario.js`…) usando `Raiz.componentes` y `Raiz.ui`.
6. **`pantalla.js`** que termina con `Raiz.router.registrar("visitas", { titulo: "Visitas", icono: "libreta", renderizar })`. Como carga después de `proximamente.js`, reemplaza esa pantalla. **El router no se edita.**
7. **Estilos** en `css/modulos/visitas.css`, con las variables de `:root`.
8. **`index.html`:** agregar el `<link>` del CSS y los `<script>` del módulo después de los módulos existentes y antes de Respaldo, que usa sus modelos, en orden de dependencias.
9. Si otro módulo debe reaccionar a sus cambios, que se suscriba con `Raiz.datos.alCambiar`, no que lo llame.
10. **Actualizar este archivo** (estructura y tabla de specs) y, si cambia el uso, `README.md`.

## Estilos

`index.html` los carga en este orden, de lo general a lo particular:

| Archivo | Contenido |
| --- | --- |
| `css/base.css` | Tokens de `:root` (paleta, colores de categorías `--cat-*` y de especies `--esp-*`, y medidas), reset, tipografía, `.icono`, `.solo-lectores` |
| `css/layout.css` | Aviso fijo, contenido, menú lateral, barra inferior y "Más", panel lateral, insignia del menú |
| `css/componentes.css` | Título de pantalla, tarjeta, "Próximamente", chips, insignias, fotos, interruptor, botones, campos, zona de foto, modal, y lo común de los módulos: lista (`.tabla-lista`, `.tarjetas-lista`), filtros (también los chips con ícono y color, `.chip-filtro-categoria`, y los selectores), foto flotante y a pantalla completa (`.foto-flotante`, `.visor-foto`), ficha, estados, historiales, botones grandes, "Lo que toca hacer", tareas, bloque cerrado (`.bloque-cerrado`) y módulo vacío (`.modulo-vacio`) |
| `css/modulos/insumos.css` | Columnas propias, grupos y chips por categoría (`.cat-FER` … `.cat-SEM` fijan `--color-categoria`) |
| `css/modulos/arboles.css` | Lo propio de Árboles: lista, colores por especie (`.esp-limon`…), rutina, formulario "Registrar" e historial por día |
| `css/modulos/huerta.css` | Bloques de camas, cultivos, etapas y lo cosechado |
| `css/modulos/tipos-huerto.css` | Catálogo de tipos de huerto: camino, tarjetas, encabezado y pestañas |
| `css/modulos/guia-huerto.css` | Guía de un subtipo: portada, índice, secciones, figuras con etiquetas, tablas, recuadros, desplegable y Referencias |
| `css/modulos/asociaciones.css` | Asociaciones de cultivos: pestañas que se desplazan, tarjetas, ficha, compatibilidad, cuadrícula del bancal y textos |
| `css/modulos/animales.css` | Tarjetas de los lotes, resumen de la ficha y botón "Ya no toca" |
| `css/modulos/dosificacion.css` | Pestañas, pasos y resultado de la calculadora, favoritas, lugares e historial |
| `css/modulos/respaldo.css` | Respaldo y ajustes |

Un archivo posterior puede sobrescribir a uno anterior con la misma especificidad: no cambies el orden sin revisar.

## Capa de datos

Base IndexedDB `raiz`, versión `4` (`js/datos/base.js`):

| Almacén | `keyPath` | Contenido |
| --- | --- | --- |
| `insumos` | `codigo` | Un registro por insumo |
| `arboles` | `codigo` | Datos fijos de cada árbol, con `nombreCientifico`, y su `baja` |
| `revisiones` | `id` | Una por revisión: estado, prioridad, plagas, banda, próxima revisión y `proximaElegida` (si la fecha se puso a mano) |
| `aplicaciones` | `id` | Tratamientos hechos, con los campos de `datos/LEEME.md`. `arbolOCultivo` es `ARB-NN`, `CUL-NN`, `CAM-NN` o `LOT-NN`. Los de Animales agregan `clase`, `producto`, `diasRetiroHuevos`, `diasRetiroCarne` y `proximaDosis`. Dosificación las muestra juntas en su historial |
| `camas` | `codigo` | Una por cama, con su `baja` |
| `cultivos` | `codigo` | Una siembra, en el semillero (`codigoCama: null`) o en una cama, con su `cierre` |
| `revisionesCultivo` | `id` | Una por revisión de un cultivo |
| `cosechas` | `id` | Cantidad y unidad de cada cosecha |
| `lotes` | `codigo` | Un grupo de animales de la misma especie, con sus `raciones` y su `cierre` |
| `movimientos` | `id` | Entradas, salidas y traslados (`loteDestino`). El inicial lleva `inicial: true`. La cantidad de un lote sale de aquí |
| `revisionesLote` | `id` | Una por revisión de un lote: estado, prioridad, problemas, afectados y próxima revisión |
| `posturas` | `id` | Los huevos de un lote en un día; id `LOT-NN:AAAA-MM-DD` |
| `alimentos` | `id` | Entradas de alimento (`tipo: "entrada"`) y conteos de lo que queda (`"conteo"`) |
| `tareas` | `codigo` | Tareas escritas, de Huerta (`TAR-NN`) y de Animales (`TAN-NN`). `referencia` es `CUL-NN`, `CAM-NN` o `null` (toda la huerta), o `LOT-NN` o `"animales"` (todos los animales); `fecha: null` es terminada |
| `fotos` | `id` | `{ id, blob, fecha }`, fotos subidas desde la app. Ids `insumo:FIT-004`, `arbol:ARB-05`, `revision:<id>`, `cultivo:CUL-01`, `revisionCultivo:<id>`, `lote:LOT-01` y `revisionLote:<id>` |
| `ajustes` | `clave` | `{ clave, valor }`: `diasPorVencer`, `semillaCargada`, `semillaArbolesCargada`, `ultimoRespaldo`, `ultimosCodigosInsumo` (`{ FER: 8, … }`, el mayor número usado por categoría) `migracionInsumos` (fecha de la migración), `mezclasFavoritas` (array) y `enlacesGuias` (`{ "mesa-cultivo": [{ id, titulo, url, creado }] }`, las Referencias de cada guía) |

API genérica en `Raiz.datos`, para que todos los módulos la reutilicen:

```js
await abrir()                        // → { enMemoria, bloqueada } (quien llama muestra el aviso)
await listar(almacen)                // → array
await obtener(almacen, clave)        // → registro | undefined
await guardar(almacen, registro)     // put
await eliminar(almacen, clave)
await guardarVarios([{ almacen, registro }])  // una transacción: todo o nada
await eliminarVarios([{ almacen, clave }])    // una transacción: todo o nada
await cambiarVarios({ guardar: [{ almacen, registro }], eliminar: [{ almacen, clave }] }) // una transacción: borra y luego guarda
await leerAjuste(clave, porDefecto)  // → valor
await guardarAjuste(clave, valor)
await reemplazarTodo({ insumos: [...], arboles: [...], … }) // una transacción; la usa importar
alCambiar((almacenes) => …)          // después de cada guardar, eliminar, guardarVarios, eliminarVarios, cambiarVarios o reemplazarTodo
alReemplazarTodo(() => …)            // solo después de reemplazarTodo
```

- **Respaldo en memoria:** si IndexedDB no abre (modo privado, Firefox en `file://`), la app usa `Map`s en memoria y el arranque muestra un aviso fijo. La API es la misma. Si otra pestaña con la versión anterior bloquea el cambio de versión, `bloqueada` es `true` y el aviso pide cerrarla.
- **Almacenamiento persistente:** se pide con `navigator.storage.persist()` después de abrir la base.
- **Avisos de cambio:** la insignia del menú de Insumos se refresca con `alCambiar` (`insumos`, `ajustes`, `aplicaciones` y `alimentos`, porque lo que queda en bodega sale de ellos); la de Árboles, cuando cambian `arboles`, `revisiones` o `aplicaciones`; la de Huerta, cuando cambian `camas`, `cultivos`, `revisionesCultivo`, `aplicaciones` o `tareas`; la de Animales, cuando cambian `lotes`, `revisionesLote`, `aplicaciones` o `tareas`; `js/datos/fotos.js` olvida las URLs con `alReemplazarTodo`. Quien cambie o borre una foto llama a `olvidarUrlFoto(id)`.
- **Almacenes nuevos:** un módulo que necesite otro almacén sube `BASE_VERSION` y lo agrega a `ALMACENES` (`base.js`). `onupgradeneeded` crea los que faltan, sin borrar los existentes. Además, se incluye en el respaldo (`respaldo-json.js`) y en `reemplazarTodo`.

## Modelo y convenciones

- **Claves:** en español y camelCase. Un dato que falta es `null`, nunca `""` ni `undefined`. Los formularios convierten los vacíos en `null`.
- **Insumo:** tiene los campos de `datos/insumos.json` más `fotoId`, `creado` y `actualizado`. Desde SPEC 06 lleva `categoria` y `subtipo` (obligatorios), `tipo` es la forma del producto (`TIPOS_INSUMO` o `null`) y `elaboracionLote` reemplaza a `vencimientoTexto`; `registroIca` ya no existe (el número va en `registro`). El modelo completo está en `specs/01-base-e-insumos.md` y `specs/06-insumos-categorias.md`.
- **Categorías:** `FER | FIT | ALI | VET | DES | SEM`, en ese orden, con nombre e ícono en `CATEGORIAS` y sus subtipos en `SUBTIPOS`. Cada una tiene su color (`--cat-fer` … `--cat-sem`).
- **Sin estado:** el insumo no tiene campo de estado; el veredicto dice si se usa. Un registro que lo traiga de antes lo pierde al editarlo y guardarlo (`formulario.js`).
- **Código:** prefijo de la categoría y 3 dígitos (`FIT-001`; pasa a 4 después de 999). Lo asigna la app al guardar: el siguiente al mayor entre los insumos y `ultimosCodigosInsumo`, así que un número borrado no se reutiliza. La categoría y el código no cambian al editar.
- **Bodega:** `queda = cantidadEnBodega − salidas posteriores al conteo` (`resumirBodega`). **Se calcula, nunca se guarda**: a los formularios y las vistas van copias con `bodega` (`conBodega`), que no se guardan. `cantidadEnBodega` es lo contado más las compras; `conteoBodega`, cuándo se contó (si falta, `actualizado`), y una compra no lo mueve; `minimoBodega`, el aviso. Son salidas las aplicaciones con `codigoInsumo` y las entradas de alimento tomadas de Insumos. La cantidad solo se cambia en `#/insumos/<código>/bodega`.
- **Dosis por uso:** `dosisEtiqueta` es `[{ uso, minimo, maximo, unidad, por, medida, nota }]`: "de `minimo` a `maximo` `unidad` por cada `por` `medida`" (`"L"` de agua o `"m2"`). El texto `dosis` se conserva. `categoriaToxicologica` es `I | II | III | IV | null`. A los insumos de la semilla sin estos campos (`undefined`) los completa `completarDosis`, sin cambiar `actualizado`; `[]` y `null` se respetan.
- **Mezcla:** el uso nunca viene elegido, y con un rango hay que elegir el valor antes de usarla o guardarla. Cada lugar recibe la parte que corresponde a sus litros o m². La carencia y los retiros no se llenan.
- **Historial de aplicaciones:** solo lee. Se corrige en el lugar de cada aplicación. Todo lo de un lote es "Salud animal"; en lo demás manda `actividadDe`.
- **Migración de códigos:** al arrancar, si queda algún `INS-NN`, `migrarInsumosSiHaceFalta` descarga `raiz-respaldo-antes-de-migrar-AAAA-MM-DD-HHMM.json` y aplica `planearMigracion` en una sola transacción (`cambiarVarios`): insumos, fotos y `codigoInsumo` de `aplicaciones` y `alimentos`. Si algo no está en `TABLA_MIGRACION` (o el nombre no coincide), no cambia nada y muestra un aviso fijo. Agregar un código viejo exige completar la tabla.
- **Árbol:** el estado **no se guarda en el árbol**. Sale de su revisión más reciente (por `fecha` y luego `creado`), con `resumirArbol(arbol, revisiones, hoy, aplicaciones)`. Igual que la banda, la fertilización, el manejo de plagas, la próxima tarea y las alertas: se calculan, nunca se guardan. Aquí `hoy` es texto `"AAAA-MM-DD"`. El modelo completo está en `specs/03-arboles.md` y `specs/07-foto-ampliada.md`.
- **Nombre científico:** `nombreCientifico` es el de la especie. Al arrancar y después de importar, los árboles de la semilla que no tienen el campo (`undefined`) lo reciben; `null` es que se dejó vacío y se respeta.
- **Especies:** 28 claves en `ESPECIES`. No se cambia ni se quita una que ya exista. Una nueva necesita su `--esp-*` (`base.css`) y su `.esp-<clave>` (`arboles.css`).
- **Rutina:** la revisión es todos los lunes; las plagas y la banda dependen del estado, y la fertilización es mensual. Las reglas están en `rutina.js`. Sin registros, el plazo corre desde `creado`. Un insumo `FIT-` o la labor "Control manual" cuentan como manejo de plagas; uno `FER-` o "Abono", como fertilización. La banda no cuenta como manejo de plagas.
- **Próxima revisión:** con `proximaElegida: true` se respeta la fecha escrita. En las revisiones viejas (sin el campo), si la fecha era la que proponía la app se usa la regla nueva, sin cambiar el dato.
- **Día de un árbol:** el formulario y el historial trabajan por día, pero se guardan como siempre en `revisiones` y `aplicaciones`. Registrar en un día que ya tiene revisión de `app` completa esa.
- **Código de árbol:** `ARB-NN`, el de la placa. No se reutiliza: los árboles se dan de baja (`baja: { fecha, motivo }`), no se borran.
- **Revisiones:** `origen` es `app | inventario | alta`. Todas se corrigen, pero solo las de `app` se pueden eliminar, para que ningún árbol quede sin estado.
- **Banda de Sáfertac:** poner o cambiar la banda en una revisión crea también una aplicación de `FIT-001` (`INSUMO_BANDA`) con su `revisionId`. Al corregir la revisión, la aplicación cambia con ella sin perder lo que ya tenía anotado (`cambiosDeBanda`); al eliminarla se borran juntas.
- **Cultivo:** su estado, próxima tarea, alertas y "No cosechar antes del…" también se calculan, con `resumirHuerta(datos, hoy)`. Los cultivos se terminan (`cierre: { fecha, motivo, nota }`) y las camas se dan de baja: no se borran. Los códigos `CAM-NN`, `CUL-NN` y `TAR-NN` los asigna la app. El modelo completo está en `specs/04-huerta.md`.
- **Tipos de huerto:** `TIPOS_HUERTO` es de solo lectura: no va en IndexedDB ni en el respaldo, y no se relaciona con las camas `CAM-NN`. Las claves son únicas en todo el catálogo, en kebab-case y sin tildes. Solo el subtipo guarda `disponible` (si tiene página); lo del tipo se calcula con `tipoDisponible`. Un tipo o subtipo nuevo necesita su dibujo en `tipos-ilustraciones.js`, con las variables de color de `:root`. `PESTANAS_HUERTO` es común a todos los subtipos y sus frases hablan del bancal: al darle página a otro hay que revisarlas. El modelo completo está en `specs/09-tipos-huerto.md`.
- **Guía de un subtipo:** sale de `GUIA_MESA_CULTIVO` (`subtipo: "mesa-cultivo"`), de solo lectura. El texto es el del manual, con las excepciones anotadas en `specs/10-guia-mesa-cultivo.md`. Las marcas son solo `**negrilla**` y `*cursiva*`: nunca HTML en los datos. Las fuentes van solo al final, en Fuentes, sin códigos dentro del texto. Las etiquetas de las figuras se ubican en fracciones de la imagen. Ir a una sección no vuelve a pintar la guía. Lo único editable es el bloque `enlaces` (sección Referencias): los enlaces van en el ajuste `enlacesGuias`, por subtipo, y solo se aceptan `http` y `https` (`urlSegura`); abren en otra pestaña. Para darle guía a otro subtipo: su `.json` y `.js` en `datos/guias/`, cargarlo en `index.html` y agregarlo a `GUIAS` (`guia-vista.js`).
- **Asociaciones de cultivos:** `ASOCIACIONES_CULTIVOS` es de solo lectura: no va en IndexedDB ni en el respaldo, y no se relaciona con los cultivos `CUL-NN`. La relación entre dos plantas mira las dos (un vecino anotado en una sola cuenta para ambas); si cualquiera evita a la otra, gana evitar, y es "de tradición" solo si todas sus marcas lo son. Los textos salen tal cual del `.json`; los códigos de fuente solo se muestran en "Qué está probado". Las pruebas (`revisarDatos`) revisan que las claves existan, que cada bancal tenga 8 × 3 cuadros y que ninguno ponga juntas, ni en diagonal, dos plantas que se evitan. El modelo completo está en `specs/10-guia-mesa-cultivo.md` (Parte 2).
- **Carencia:** `diasCarencia` lo escribe el usuario. La app **nunca** lo saca del texto de la etiqueta. Sin ese dato no da una fecha ni dice que ya se puede cosechar.
- **Aplicación a una cama:** vale para los cultivos que estaban en ella ese día (`aplicacionesDeCultivo`).
- **Lote:** su cantidad, estado, retiros, huevos, alimento, próxima tarea y alertas se calculan con `resumirAnimales(datos, hoy)`; nunca se guardan. La cantidad sale de los `movimientos`: un traslado resta en un lote y suma en el otro con un solo registro. Ningún día puede quedar con animales de menos (`saldoNegativo`, `saldoSinMovimiento`). Los lotes se terminan (`cierre: { fecha, motivo, nota }`) y se reabren: no se borran. Los códigos `LOT-NN` y `TAN-NN` los asigna la app. El modelo completo está en `specs/05-animales.md`.
- **Retiros:** `diasRetiroHuevos` y `diasRetiroCarne` los escribe el usuario; la app nunca los calcula. El retiro vigente es la mayor `fecha` más sus días, y viaja con los animales trasladados (`retiroVigente`). Solo advierte: nunca impide guardar.
- **Próxima dosis:** por producto vale la aplicación más reciente del lote (mismo `codigoInsumo`, o mismo `producto` sin tildes ni mayúsculas).
- **Alimento:** cuenta aparte, en gramos enteros, que descuenta la ración de cada día (`cuentaAlimento`). Un conteo fija lo que queda; después de agotarse, una entrada empieza desde cero. La ración no toca la bodega; una entrada tomada de Insumos sí descuenta.
- **Veredictos:** `usar | ultimoRecurso | soloCasa | soloPotreros | noUsar`. Las etiquetas están en `VEREDICTOS` (`modelo.js`).
- **Unidades:** `ml | L | g | kg | unidad | null`.
- **Fechas:**
  - Se guardan en ISO y hora local, sin zona (`ahoraIso()` → `2026-12-14T10:00:00`).
  - `vencimiento` es siempre `AAAA-MM-DD` (campo `type="date"`). La migración convierte los `AAAA-MM` viejos en el último día del mes (`finDeMes`).
  - En pantalla van en formato colombiano (`13/08/2028`).
- **Dinero:** `Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 })`.
- **Estado de vencimiento:** se calcula, nunca se guarda (`estadoVencimiento(insumo, dias, hoy)`, con `hoy` obligatorio). Devuelve `vencido | porVencer | vigente | sinFecha`.
- **Foto, en este orden de prioridad:**
  1. `fotoId` (blob en IndexedDB; la URL se cachea en `js/datos/fotos.js`).
  2. `foto` (ruta relativa).
  3. Ícono de reemplazo (`frasco` en Insumos, `arbol` en Árboles, `brote` en Huerta, `gallina` o `huella` en Animales; va en `data-icono`). El listener global de `error` (fase de captura, en `foto.js`) reemplaza cualquier `img.foto-insumo` rota.
- **Fotos subidas:** se reducen a un máximo de 1280 px por lado, en JPEG de calidad 0,8 (`reducirFoto`). Se escriben solo al guardar el formulario.
- **Búsqueda:** `normalizar()` quita tildes y mayúsculas. Busca en `CAMPOS_BUSQUEDA` y en las etiquetas de categoría, subtipo y tipo.
- **Enlaces en la ficha:** en `dondeSeUsa`, los códigos `ARB-NN`, `CUL-NN`, `CAM-NN` y de insumos que existen se vuelven enlaces (`textoConEnlaces`, después de escapar el texto).
- **Semilla:** los insumos se siembran solo si no existe el ajuste `semillaCargada` y los árboles solo si no existe `semillaArbolesCargada`. La semilla de insumos ya trae los códigos nuevos y sus rutas `fotos/insumos/FIT-001.jpg`; al sembrarla se guardan también `ultimosCodigosInsumo` y `migracionInsumos`.

## Rutas

Router por hash (`#/modulo/sub/accion`). Una ruta sin pantalla registrada redirige a la pantalla `porDefecto` (`#/insumos`).

| Ruta | Pantalla | Archivo |
| --- | --- | --- |
| `#/inicio`, `#/cronograma`, `#/visitas` | "Próximamente" | `modulos/proximamente.js` |
| `#/insumos` | Lista | `modulos/insumos/pantalla.js` |
| `#/insumos/FIT-004` | Ficha en el panel | |
| `#/insumos/nuevo` | Formulario nuevo | |
| `#/insumos/FIT-004/editar` | Formulario de edición | |
| `#/insumos/FIT-004/bodega` | Actualizar bodega | |
| `#/arboles` | Lista | `modulos/arboles/pantalla.js` |
| `#/arboles/ARB-05` | Ficha en el panel | |
| `#/arboles/nuevo`, `#/arboles/ARB-05/editar` | Formulario | |
| `#/arboles/ARB-05/registrar`, `/registrar/<actividad>` | Registrar lo hecho; con la actividad (`revisar`, `plagas`, `banda`, `fertilizar`, `labor`) ya marcada | |
| `#/arboles/ARB-05/dia/AAAA-MM-DD` | Corregir lo de un día (también en un árbol dado de baja) | |
| `#/huerta` | Camas y "Lo que toca hacer" | `modulos/huerta/pantalla.js` |
| `#/huerta/cama-nueva`, `#/huerta/nuevo`, `#/huerta/nuevo/CAM-01` | Formulario de cama o de cultivo | |
| `#/huerta/CAM-01` y `/editar`, `/aplicar` | Ficha de la cama y sus acciones | |
| `#/huerta/CUL-01` y `/editar`, `/revisar`, `/aplicar`, `/cosechar`, `/trasplantar` | Ficha del cultivo y sus acciones | |
| `#/huerta/CUL-01/revisar/<id>`, `/aplicacion/<id>`, `/cosechar/<id>`; `#/huerta/CAM-01/aplicacion/<id>` | Corregir un registro | |
| `#/huerta/tareas`, `#/huerta/tarea-nueva`, `#/huerta/tarea-nueva/CUL-01`, `#/huerta/TAR-01/editar` | Tareas | |
| `#/huerta/tipos` | Tipos de huerto. Pantalla completa, como las dos siguientes. Lo que no existe o no tiene página vuelve aquí | `modulos/huerta/tipos-vistas.js` |
| `#/huerta/tipos/elevado` | Subtipos de un tipo | |
| `#/huerta/tipos/elevado/bancal-madera` y `/guia`, `/calculadora`, `/bancales` | Página del subtipo, en esa pestaña (sin ella, Guía). Las tres dicen "En construcción" | |
| `#/huerta/tipos/elevado/mesa-cultivo` y `/guia`, `/guia/<sección>` | La guía de la mesa de cultivo, desde arriba o en esa sección (`medidas`, `riego`…, `referencias`). Calculadora y Mis bancales dicen "En construcción". Una sección que no existe vuelve a `#/huerta/tipos` | `modulos/huerta/guia-vista.js` |
| `#/huerta/asociaciones` y `/cultivos` | Asociaciones de cultivos, en Cultivos. Pantalla completa, como Tipos de huerto. Lo que no existe vuelve aquí | `modulos/huerta/asociaciones-vista.js` |
| `#/huerta/asociaciones/cultivos/<planta>` | Cultivos, con la ficha de esa planta en el panel | |
| `#/huerta/asociaciones/compatibilidad`, `/compatibilidad/<a>`, `/compatibilidad/<a>/<b>` | Compatibilidad, vacía, con una planta o con las dos | |
| `#/huerta/asociaciones/bancales`, `/bancales/<clave>` | Bancales de ejemplo, o uno dibujado | |
| `#/huerta/asociaciones/protectoras`, `/sucesiones`, `/manejo`, `/evidencia` | Las demás pestañas | |
| `#/animales` | Lotes y "Lo que toca hacer" | `modulos/animales/pantalla.js` |
| `#/animales/nuevo`, `#/animales/LOT-01/editar` | Formulario del lote | |
| `#/animales/LOT-01` | Ficha en el panel (también de un lote terminado) | |
| `#/animales/LOT-01/mover`, `/huevos`, `/revisar`, `/alimento` | Acciones de un lote activo (`/huevos` solo si anota huevos) | |
| `#/animales/LOT-01/aplicar`, `#/animales/LOT-01/aplicar/<id>` | Aplicar; con el id de una aplicación cuya dosis se recuerda, trae su clase y su producto | |
| `#/animales/LOT-01/revisar/<id>`, `/aplicacion/<id>`, `/huevos/<id>`, `/alimento/<id>`, `/mover/<id>` | Corregir un registro. El movimiento inicial se corrige en el formulario del lote | |
| `#/animales/tareas`, `#/animales/tarea-nueva`, `#/animales/tarea-nueva/LOT-01`, `#/animales/TAN-01/editar` | Tareas | |
| `#/dosificacion`, `#/dosificacion/producto/FIT-002` | Calculadora, vacía o con ese producto | `modulos/dosificacion/pantalla.js` |
| `#/dosificacion/usar` | Elegir el lugar de la mezcla. Sin mezcla, vuelve a la calculadora | |
| `#/dosificacion/historial`, `#/dosificacion/historial/<id>` | Historial y ficha de una aplicación | |
| `#/arboles/ARB-05/registrar/mezcla`, `#/huerta/CUL-01/aplicar/mezcla`, `#/huerta/CAM-01/aplicar/mezcla`, `#/animales/LOT-01/aplicar/mezcla` | El formulario del lugar, lleno con la mezcla en curso. Sin mezcla, sale el normal | |
| `#/aplicaciones` | Redirige a `#/dosificacion` | |
| `#/respaldo` | Respaldo y ajustes | `modulos/respaldo/pantalla.js` |

- El router pone el título de la pestaña con el `titulo` registrado; la pantalla puede sobrescribirlo (la ficha lo hace).
- Cada cambio de ruta toma un turno. Un render asíncrono toma el suyo con `tomarTurno()` y, antes de pintar, revisa `turnoVigente(turno)`: si otra ruta empezó después, no pinta.
- `alEnrutar(fn)` corre en cada cambio de ruta antes de pintar (menú activo, "Más" cerrado, panel cerrado, foto ampliada cerrada, insignia).
- Para cambiar de pantalla desde el código, usar `Raiz.router.navegar(hash)`, que también re-renderiza si el hash es el mismo.

## Patrones de interfaz

- **Panel:** `abrirPanel(html, titulo, hrefCerrar)` y `cerrarPanel()`. En escritorio es un panel lateral derecho sobre la lista; en celular ocupa la pantalla completa. Se cierra navegando a `hrefCerrar` (con la X, un clic en el fondo o `Esc`).
- **Foto ampliada:** vale para cualquier `.miniatura.foto-insumo` o `.foto-grande.foto-insumo`, sin conectar nada en el módulo: escucha en `document`. Con mouse, al pasar sale flotante; el clic o el toque la abre a pantalla completa, en captura, así que no llega a la fila ni al enlace. Decide por `pointerType`, no por el ancho. Al abrir agrega una entrada al historial con la misma dirección, para que Atrás la cierre.
- **Corregir un registro:** los formularios reciben `original` (o `dia`, en Árboles) y guardan sobre ese registro. Guardar sin tocar nada no debe cambiarlo.
- **Filtros con color:** `.chips-filtro.chips-categoria` con `.chip-filtro-categoria` y una clase que fije `--color-categoria`; la misma clase pinta los tramos de `htmlBarraResumen`.
- **Confirmación:** `await confirmar({ titulo, mensaje, textoAceptar, peligro, soloAceptar, html, alAceptar })` → `true | false`. El foco empieza en la opción segura, Tab queda dentro del modal y `Esc` cancela. Con `soloAceptar: true` sirve como aviso. Para pedir datos, `alAceptar(modal)` valida y guarda: si devuelve `false`, el modal sigue abierto (ver `arboles/baja.js`).
- **Errores de formulario:** se muestran en cada campo (`mostrarErrores`) y en un resumen arriba. Si hay errores, no se guarda nada. Un número que el navegador no entiende (`validity.badInput`) es error, no `null`.
- **Atajos:** `1`–`8` y `Esc` son fijos en `atajos.js`; cada módulo agrega los suyos con `registrarAtajo(teclas, fn, modulo?)`. Los de Insumos (`/` y `N`) valen en toda la app; los de Árboles, Huerta, Animales y Dosificación llevan `"arboles"`, `"huerta"`, `"animales"` o `"dosificacion"` y allí les ganan. Se ignoran dentro de campos de texto (salvo `Esc`) y cuando hay un modal abierto.
- **Insignia del menú:** cada módulo calcula la suya (`contarAlertas` de su repositorio) y la pinta con `ponerInsigniaMenu(ruta, total, titulo)`. Se refresca en cada cambio de ruta y con `alCambiar` de sus almacenes.
- **Íconos:** se agregan como `<symbol id="i-nombre">` en el sprite de `index.html` y se usan con `icono("nombre")`. Son de trazo, en una retícula de 24 × 24.
- **Colores:** siempre con las variables de `:root` (`css/base.css`). Cada veredicto tiene su color:

| Veredicto | Variable |
| --- | --- |
| usar | `--hoja` |
| ultimoRecurso | `--ambar` |
| soloCasa | `--tierra` |
| soloPotreros | `--oliva` |
| noUsar | `--terracota` |

- **Vencimiento:** vencido usa `--terracota` y por vencer usa `--ambar`.
- **Seguridad:** todo texto que venga de datos pasa por `escaparHtml()` antes de entrar a `innerHTML`.

## Respaldo y CSV

- **JSON:** se guarda como `raiz-respaldo-AAAA-MM-DD.json` con esta forma:
  ```js
  { app: "raiz", version: 5, exportado, insumos, arboles, revisiones, aplicaciones,
    camas, cultivos, revisionesCultivo, cosechas, tareas,
    lotes, movimientos, revisionesLote, posturas, alimentos, fotos: [{ id, tipo, fecha, base64 }], ajustes }
  ```
  - Las fotos de `fotos/` no se incluyen, porque viven en disco.
  - Importar valida `app` y `version` y la forma de los datos (`validarRespaldo`). Luego muestra un resumen, descarga una copia de lo actual (`raiz-respaldo-antes-de-importar-AAAA-MM-DD-HHMM.json`) y, con un segundo aviso, **reemplaza todo**.
  - Los respaldos de versión 1 se siguen importando: no traen árboles, así que los árboles, la huerta, su historial y sus fotos quedan como están.
  - Los de versión 2 también: no traen huerta, así que conservan la actual, sus fotos y las aplicaciones cuyo `arbolOCultivo` empieza por `CUL-` o `CAM-`.
  - Los de versión 3 no traen animales: conservan los lotes y sus almacenes, sus fotos (`lote:` y `revisionLote:`), las aplicaciones de `LOT-NN` y las tareas de Animales (`esTareaDeAnimales`). Los de versión 1 y 2 conservan también los animales.
  - Los de versión 1 a 4 traen insumos `INS-NN`: `migrarRespaldo` les aplica la misma migración del arranque (insumos, fotos y códigos en aplicaciones y alimentos) antes de importar. Si alguno no está en la tabla, el respaldo se rechaza. Un respaldo de versión 5 valida categoría y subtipo de cada insumo.
  - Si el respaldo no trae `semillaCargada`, se agrega, para que el próximo arranque no vuelva a sembrar.
  - Cambiar el formato exige subir `RESPALDO_VERSION` (`respaldo-json.js`) y decidir qué hacer con los respaldos viejos.
- **CSV:** `raiz-insumos-AAAA-MM-DD.csv`, `raiz-arboles-AAAA-MM-DD.csv`, `raiz-huerta-AAAA-MM-DD.csv`, `raiz-animales-AAAA-MM-DD.csv` y `raiz-aplicaciones-AAAA-MM-DD.csv`, pensados para Excel en Colombia. El de animales trae una fila por lote, también los terminados; el de aplicaciones, una por aplicación, de la más antigua a la más reciente. En el de insumos, la cantidad en bodega es lo que queda.
  - UTF-8 con BOM, separador `;`, fin de línea `\r\n` y coma decimal en los números.
  - Comillas dobles escapadas y sin fotos.
  - Las columnas están en `COLUMNAS_CSV`, `COLUMNAS_CSV_ARBOLES`, `COLUMNAS_CSV_HUERTA`, `COLUMNAS_CSV_ANIMALES` y `COLUMNAS_CSV_APLICACIONES` (`exportar-csv.js`).
  - Solo se exporta; importar CSV está fuera de alcance.

## Cómo probar

- **Prueba principal:** doble clic en `index.html` en Chrome o Edge (navegador objetivo), con la consola sin errores.
- **Pruebas de funciones puras:** doble clic en `pruebas/index.html`. El título de la pestaña dice "✓ N de N pruebas pasan" o cuántas fallan; la página muestra el detalle.
  - Corredor propio en `pruebas/mini-pruebas.js`: `describir`, `probar`, `esperarQue(x).sea / seaIgualA / seaNulo / seaVerdadero / seaFalso / contenga / noContenga`.
  - Una prueba nueva va en `pruebas/<tema>.prueba.js` y se carga en `pruebas/index.html` después del código que prueba.
  - Las pruebas fijan "hoy" en 2026-12-14 (Insumos, respaldo), en 2026-12-15 (Árboles, Huerta) en 2026-12-16 (Animales) o en 2026-12-19 (Dosificación) y usan `INSUMOS_SEMILLA` y `ARBOLES_SEMILLA`, como los criterios de las specs. Las de la guía y las asociaciones (`guia-huerto.prueba.js`, `guia-enlaces.prueba.js`, `asociaciones.prueba.js`) no dependen de la fecha: revisan los datos de `GUIA_MESA_CULTIVO` y `ASOCIACIONES_CULTIVOS` (conteos, texto exacto, claves y bancales).
  - `pruebas/insumos-viejos.js` guarda la semilla anterior a SPEC 06 (`INSUMOS_VIEJOS`, con `INS-NN`) para probar la migración. La app no la carga.
- **Pruebas automáticas:** Playwright y la extensión Claude in Chrome **no abren `file://`**. Para automatizar, levanta un servidor temporal y apágalo al terminar:
  ```
  python -m http.server 8765 --bind 127.0.0.1
  ```
  - Para probar en `file://` de verdad (arranque sin internet, descargas reales, borrar datos e importar), abre un Chrome aparte con `--headless=new --remote-debugging-port=9333 --user-data-dir=<carpeta temporal>` y manéjalo por CDP desde Node (`fetch` y `WebSocket` ya vienen incluidos). El perfil temporal no toca los datos del usuario; bórralo al terminar.
  - Para revisar criterios que dependen de la fecha, fija el reloj de la página antes de cargarla con `Page.addScriptToEvaluateOnNewDocument` (una subclase de `Date` que arranca en el día de la spec). Para "borrar los datos del sitio", navega a `about:blank` y usa `Storage.clearDataForOrigin` con el origen `file://`.
  - En `http://` aparece un 404 de `favicon.ico` que con `file://` no existe.
  - El navegador cachea los `.js`: después de editar un archivo, recarga sin caché (o `fetch(url, { cache: "reload" })`) antes de volver a probar.
- **Navegador preferido:** el usuario prefiere que las pruebas se hagan en **Chrome** (Claude in Chrome) en vez de Playwright.
- **Datos de prueba:** IndexedDB es por origen. Borra lo que crees al probar (insumos, fotos y ajustes) y deja la base como estaba: 22 insumos, 14 árboles, 14 revisiones, 0 aplicaciones, la huerta y los animales vacíos, 0 fotos y `diasPorVencer = 30`.
- **Descargas:** para revisar el JSON o el CSV sin bajar archivos, intercepta `HTMLAnchorElement.prototype.click` y lee el `href` (blob) del enlace con `download`. Reemplazar `Raiz.ui.descargar` no sirve: las pantallas toman la función al cargar. Al leer el CSV con `text()` el BOM desaparece; revisa los bytes si lo necesitas.
- **Celular:** para verlo sin cambiar el tamaño de la ventana, usa un `<iframe>` de 390 px con la misma URL. En `file://` no se puede leer el contenido del `<iframe>`: ahí usa `Emulation.setDeviceMetricsOverride` por CDP.
  - Para buscar desplazamiento horizontal, compara `document.documentElement.scrollWidth` con **390**, no con `innerWidth`: en la emulación móvil `innerWidth` crece con el contenido y el desborde no se nota.
  - Prueba también con nombres largos y con palabras largas sin espacios. Dentro de un `flex`, lo que lleva texto de datos necesita `min-width: 0` y `overflow-wrap: anywhere`; los `<select>` también necesitan el `min-width: 0`.
- **Excel:** si está instalado, abre el CSV por COM con `Workbooks.Open(…, Local = true)`, que usa la configuración regional igual que el doble clic.

## Integración continua

Tres scripts de Node (24 o más), sin dependencias. Terminan en 0 si todo está bien y en 1 si algo falla, y dicen qué archivo y por qué. Córrelos antes de abrir un PR:

```
node ci/revisar-datos.js        cada .json de datos/ igual a su .js
node ci/revisar-reglas.js       js/ sin comentarios: nada de alert( confirm( prompt( fetch( import ni export, y ≤ 300 líneas;
                                index.html sin type="module" y con todos sus archivos, con las mismas mayúsculas
node ci/revisar-navegador.js    Chrome por CDP: pruebas/index.html en ✓ y la app con una fila por insumo de la semilla, sin errores
```

- `revisar-navegador.js` recibe una carpeta (por defecto, la del proyecto, por `file://`) o una dirección `http(s)`. Con `--solo-app` se salta las pruebas. Busca Chrome o Edge; la variable `CHROME` indica otra ruta. Solo se permiten los errores de carga de `fotos/` y `favicon.ico`.
- `ci/` es de herramientas: ahí sí se usa `fetch()`.
- `.github/workflows/ci.yml` corre los tres en cada PR a `main` (trabajo `probar`, en `ubuntu-latest` con Node 24). Las acciones van fijadas por SHA completo, con la versión en un comentario.

## Flujo de trabajo con specs

- Cada cambio grande va en una spec de `specs/NN-slug.md`. Estados posibles: Borrador → En revisión → Aprobado → Implementado.
- Solo se implementa una spec **Aprobada**, en la rama `spec-NN-slug`, paso a paso según su plan, con pausa para revisar cada paso.
- Lo que no está en la spec no se implementa en su rama: se anota para una spec siguiente. Los cambios de alcance se escriben primero en la spec.
- **Nunca se hace commit automáticamente;** el commit lo pide el usuario.

| Spec | Contenido | Estado |
| --- | --- | --- |
| 01 | Base de la app + Insumos + Respaldo | Implementada |
| 02 | Arquitectura modular por componentes (`js/`, `css/`, espacio de nombres `Raiz`, pruebas en el navegador). Sin cambios visibles | Implementada |
| 03 | Módulo Árboles: revisiones, tratamientos, alertas, bandas de Sáfertac y respaldo versión 2 | Implementada |
| 04 | Módulo Huerta: camas, cultivos, carencia, cosechas, tareas y respaldo versión 3 | Implementada |
| 05 | Módulo Animales: lotes, movimientos, salud, huevos, alimento y respaldo versión 4 | Implementada |
| 06 | Insumos por categoría: códigos `FER/FIT/ALI/VET/DES/SEM-NNN`, migración automática, subtipo, campos unificados, lista agrupada y respaldo versión 5 | Implementada |
| 07 | Foto ampliada con zoom, corregir registros del historial y, en Árboles, nombre científico, rutina por estado, un solo formulario "Registrar", historial por día y barra y filtros por especie | Implementada |
| 08 | Módulo Dosificación: calculadora, mezcla repartida en los registros, favoritas e historial de aplicaciones; dosis por uso en Insumos y bodega que se descuenta sola | Implementada |
| 09 | Tipos de huerto en Huerta: catálogo de tipos y subtipos con ilustraciones y página del bancal de madera, con tres pestañas "En construcción" | Implementada |
| 10 | Guía de la mesa de cultivo (manual completo con figuras, índice y fuentes) y Asociaciones de cultivos en Huerta (cultivos, compatibilidad, 10 bancales de ejemplo, protectoras, sucesiones, manejo y evidencia) | Implementada |
| 11 | Despliegue continuo: chequeos de `ci/` y CI en cada PR, publicación en GitHub Pages al fusionar, protección de `main`, imagen Docker en GHCR con Trivy y Dependabot | Aprobada, en curso (PR 1: CI) |
| Próximas | Guía del bancal de madera, calculadora y registro de bancales; avisos de asociación en los cultivos `CUL-NN`; Inicio con resumen, Cronograma, Visitas | — |

En el contexto de la finca, la plaga principal es la arriera en los cítricos. El manejo es orgánico y lo químico se usa solo como último recurso. El detalle está en `datos/LEEME.md`.

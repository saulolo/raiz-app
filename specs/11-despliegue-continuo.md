# SPEC 11 — Despliegue continuo

> **Estado:** Aprobado
> **Depende de:** SPEC 02 y SPEC 10 (implementadas)
> **Fecha:** 2026-12-21
> **Objetivo:** Que cada cambio fusionado en `main` se pruebe y se publique solo, en GitHub Pages y como imagen Docker, aprendiendo DevOps en cada paso.

## Por qué existe esta spec

Tiene dos fines: publicar la app y que Saúl aprenda lo básico de DevOps. Por eso cada paso dice qué se aprende y qué hace Saúl con sus manos.

GitHub Pages no necesita Docker. La imagen es una segunda entrega del mismo código, para practicar contenedores con un uso real.

## Lo que encontré al leer el proyecto

- **La app sirve en Pages sin cambios.** Las rutas van por hash y `index.html` no tiene rutas absolutas.
- **El repo es público.** Pages, Actions y la protección de `main` no tienen costo.
- **No hay nada montado:** ni `.github/`, ni Pages, ni protección de `main`, ni `Dockerfile`.
- **Las pruebas corren en Chrome headless:** 541 de 541 pasan, y el resultado sale en el título de la página.
- **El arranque no se puede revisar con `--dump-dom`:** toma la página antes de que IndexedDB responda. Manejando Chrome por CDP desde Node sí funciona: 22 filas y ningún error.
- **Los 5 pares `.json` y `.js` de `datos/` coinciden hoy**, y existen todos los archivos que nombra `index.html`.
- **Ningún archivo de `js/` pasa de 300 líneas**, pero `animales/modelo.js` tiene exactamente 300.
- **`js/ui/modal.js` nombra `confirm()` en un comentario.** El chequeo de reglas debe ignorar los comentarios.
- **Las 37 fotos de la finca no están en el repo.** En la web sale el ícono de reemplazo.

## Alcance

**Entra:**

- **CI:** en cada PR, las pruebas, la comparación de datos, las reglas del proyecto y el arranque de la app.
- **CD:** publicar en `https://saulolo.github.io/raiz-app/` al fusionar en `main`, si CI pasa.
- Chequeo de la web después de publicar.
- Volver a una versión anterior, practicado una vez.
- Protección de `main`.
- Imagen Docker con nginx: local, probada en CI y publicada en GHCR.
- Revisión de vulnerabilidades con Trivy, y actualizaciones con Dependabot.
- `README.md` y `CLAUDE.md` al día.

**Fuera de alcance (specs futuras):**

- PWA y service worker. Es la siguiente spec: cambia una regla del proyecto y el código de la app.
- Pasar los datos reales a la web y subir las fotos. Se hace cuando la web abra sin internet.
- Sincronizar datos entre equipos.
- Dominio propio, ambientes de prueba y una vista previa por PR.
- Desplegar la imagen Docker en un servidor.
- Kubernetes, Terraform y Jenkins.
- Cambios en `js/`, `css/`, `datos/` o `index.html`.

## Uso de la web mientras tanto

La web **será la principal, pero todavía no**. Pages necesita internet para abrir, así que hasta la spec de PWA:

- La copia local (doble clic) sigue siendo la principal, con los datos reales.
- La web es para practicar y mostrar. Arranca con la semilla y no comparte datos con la copia local.

Al cambiar: se exporta un respaldo de la copia local, se importa en la web y se suben las fotos desde la app. Las fotos quedan privadas en el navegador; nunca van al repositorio.

## Modelo de datos

Esta spec no cambia la base, el respaldo ni los datos de la app. Solo agrega un archivo a lo publicado:

```
version.txt     el SHA completo del commit publicado, en una línea
```

Lo crea el workflow; no está en el repositorio ni lo lee la app. Sirve para comprobar qué versión está en línea.

## Cómo funciona

```
PR ──► ci.yml: probar ──► fusionar en main
                              │
              ┌───────────────┴────────────────┐
              ▼                                ▼
        desplegar.yml                      imagen.yml
  probar ► armar ► publicar ► verificar   construir ► probar ► Trivy ► GHCR
```

### Workflows

| Archivo | Cuándo corre | Trabajos |
| --- | --- | --- |
| `.github/workflows/ci.yml` | En cada PR a `main`, y llamado por `desplegar.yml` (`workflow_call`) | `probar` |
| `.github/workflows/desplegar.yml` | Push a `main` | `probar` (llama a `ci.yml`), `armar`, `publicar`, `verificar`. Cada uno necesita el anterior |
| `.github/workflows/imagen.yml` | PR a `main` y push a `main` | `imagen`: construir, probar el contenedor y Trivy. Solo en `main`, publicar |

- Corren en `ubuntu-latest`, que ya trae Chrome y Node.
- Permisos mínimos: `contents: read` por defecto. `publicar` agrega `pages: write` e `id-token: write`, y publicar la imagen agrega `packages: write`.
- No se crean secretos: basta el `GITHUB_TOKEN` de cada ejecución.
- Las acciones se fijan por SHA completo, con la versión en un comentario.
- `desplegar.yml` usa `concurrency: pages`, para que no haya dos despliegues a la vez.

### Chequeos

Scripts de Node sin dependencias, en `ci/`. También se ejecutan en el equipo de Saúl. Terminan con código distinto de 0 si algo falla, y el mensaje dice qué archivo y por qué.

| Script | Qué revisa |
| --- | --- |
| `ci/revisar-datos.js` | Que cada `.json` de `datos/` tenga el mismo contenido que su `.js`: insumos, árboles, tipos de huerto, guía de la mesa y asociaciones |
| `ci/revisar-reglas.js` | En `js/`, sin contar comentarios: nada de `alert(`, `confirm(`, `prompt(`, `fetch(`, `import` ni `export`, y máximo 300 líneas por archivo. En `index.html`: nada de `type="module"`, y que exista cada archivo que nombra, con las mismas mayúsculas |
| `ci/revisar-navegador.js <base>` | Con Chrome por CDP: que el título de `pruebas/index.html` empiece por `✓`, y que la app pinte tantas filas como insumos hay en la semilla, sin errores en la consola |

- `revisar-navegador.js` recibe una carpeta local o una dirección `http(s)`. Con `--solo-app` se salta las pruebas, que no se publican. Así sirve para CI, para el contenedor y para la web.
- `Raiz.ui.confirmar()` no es `confirm()`: la búsqueda es por palabra completa.
- `ci/` es de herramientas: la app no lo carga, y no aplica la regla de no usar `fetch()`.

### Qué se publica

`index.html`, `css/`, `js/`, `imagenes/` y los `.js` de `datos/`, más `version.txt`. Quedan fuera `references/`, `specs/`, `pruebas/`, `ci/`, `fotos/`, los `.json` y los `.md`. La imagen Docker lleva lo mismo, salvo `version.txt`: su versión va en la etiqueta.

"Armar" solo copia archivos. La app sigue sin paso de build.

### Verificar después de publicar

1. Pide `version.txt` hasta que traiga el SHA recién publicado, por 2 minutos como máximo.
2. Corre `revisar-navegador.js --solo-app` contra la web.

Si falla, el workflow queda en rojo y GitHub avisa por correo. **No vuelve atrás solo.**

### Volver a una versión anterior

- **Rápido:** en Actions, abrir la última ejecución buena de `desplegar.yml` y elegir "Re-run all jobs". Publica ese commit. GitHub lo permite por 30 días.
- **Definitivo:** `git revert` del cambio malo, en un PR. Sin esto, el siguiente despliegue vuelve a publicar el error.

### Protección de `main`

Una regla (*ruleset*) de GitHub sobre `main`:

- Todo entra por PR, con 0 aprobaciones: Saúl trabaja solo y GitHub no deja aprobar el PR propio.
- `probar` en verde es obligatorio; desde el PR 3, también `imagen`.
- No se puede borrar `main` ni forzar un push.

### Imagen Docker

- Sobre `nginx:alpine`, con lo mismo que se publica en Pages.
- Se publica como `ghcr.io/saulolo/raiz-app`, con las etiquetas `latest` y el SHA corto del commit.
- Trivy falla si hay vulnerabilidades `HIGH` o `CRITICAL` que ya tengan arreglo.

### Dependabot

Cada semana revisa las acciones (`github-actions`) y la imagen base (`docker`), y abre un PR si hay una versión nueva. El PR pasa por CI como cualquier otro.

## Cómo trabajamos

En cada paso:

1. Claude dice en qué paso vamos (por ejemplo, "Paso 3 de 10") y explica la idea nueva en pocas líneas.
2. Claude escribe el archivo y lo explica por partes.
3. Saúl lo ejecuta en su equipo, hace el commit y el push, y mira el resultado en GitHub.
4. Claude revisa el resultado con Saúl. Si algo falla, primero se lee el error juntos.
5. Se cierra con lo aprendido y lo que sigue. No se avanza sin el visto bueno de Saúl.

Claude no hace commit, push ni fusiones si Saúl no lo pide. Los ajustes en la web de GitHub los hace Saúl, con guía.

## Archivos

| Archivo | Cambio | PR |
| --- | --- | --- |
| `ci/revisar-datos.js`, `ci/revisar-reglas.js`, `ci/revisar-navegador.js` | Nuevos | 1 |
| `.github/workflows/ci.yml` | Nuevo | 1 |
| `.github/workflows/desplegar.yml` | Nuevo | 2 |
| `Dockerfile`, `.dockerignore` | Nuevos | 3 |
| `.github/workflows/imagen.yml` | Nuevo | 3 |
| `.github/dependabot.yml` | Nuevo | 3 |
| `README.md` | Insignia de CI y dirección de la web (PR 2). Cómo usar la imagen (PR 3) | 2 y 3 |
| `CLAUDE.md` | `ci/`, workflows, flujo con PR, volver atrás y tabla de specs | 1, 2 y 3 |

## Plan de implementación

Son 3 PR principales y 2 cortos (pasos 5 y 10). Cada rama sale de `main` actualizada: `spec-11-despliegue-continuo`, `spec-11-pages` y `spec-11-docker`; las de los cortos, `spec-11-verificar` y `spec-11-cierre`.

**PR 1 — Integración continua**

1. **Chequeos locales.** Los tres scripts de `ci/`. Saúl los corre con Node y daña un dato a propósito para verlos fallar. *Se aprende: qué se automatiza y qué es un código de salida.*
2. **Primer workflow.** `ci.yml`. Saúl abre el PR y mira la ejecución. *Se aprende: workflow, evento, trabajo, paso y runner.*
3. **Verlo fallar.** Saúl sube un commit con una prueba rota, lee el error en Actions, lo arregla y fusiona. *Se aprende: leer registros y para qué sirve CI.*

**PR 2 — Despliegue continuo**

4. **Publicar.** Saúl activa Pages con la fuente "GitHub Actions". `desplegar.yml` con `probar`, `armar` y `publicar`. Se fusiona y la app queda en línea. *Se aprende: artefactos, permisos, entornos y despliegue continuo.*
5. **Verificar.** El trabajo `verificar` y `version.txt`, en un PR corto. *Se aprende: smoke test y trazabilidad.*
6. **Proteger `main`.** Saúl crea la regla y comprueba que un push directo se rechaza. *Se aprende: puertas de calidad.*
7. **Volver atrás.** Saúl publica una versión anterior con "Re-run all jobs" y luego vuelve a la última. *Se aprende: rollback y revert.*

**PR 3 — Docker y seguridad**

8. **Docker local.** `Dockerfile` y `.dockerignore`. Saúl construye, ejecuta y abre la app en `http://localhost:8080`. *Se aprende: imagen, contenedor, capas y puertos.*
9. **Imagen en CI.** `imagen.yml`: construir, probar el contenedor, Trivy y publicar en GHCR. Tras fusionar, Saúl deja el paquete público, lo descarga y lo ejecuta. Luego agrega `imagen` a la regla de `main`. *Se aprende: registro, etiquetas y vulnerabilidades.*
10. **Dependabot y cierre.** `dependabot.yml`, documentos al día y esta spec como Implementada, en un PR corto. *Se aprende: mantener las dependencias al día.*

Los pasos 5 y 10 van en su propio PR corto porque lo anterior se tiene que ver funcionando en `main` primero.

## Criterios de aceptación

**Integración continua**

- [ ] Los tres scripts de `ci/` terminan en 0 con el código actual, en Windows y en Actions.
- [ ] Cambiar un valor en `datos/insumos.json` sin cambiar su `.js` hace fallar `revisar-datos.js`, y el mensaje nombra el archivo.
- [ ] Agregar `alert("x")` en un archivo de `js/` hace fallar `revisar-reglas.js`; escribirlo en un comentario, no.
- [ ] Quitar un `<script>` necesario de `index.html` hace fallar `revisar-navegador.js`.
- [ ] Un PR con una prueba rota deja `probar` en rojo.
- [ ] Un PR no publica nada en Pages ni en GHCR.

**Despliegue continuo**

- [ ] `https://saulolo.github.io/raiz-app/` abre en Insumos, con 22 insumos y sin errores en la consola, salvo los 404 de las fotos y de `favicon.ico`.
- [ ] Fusionar un PR publica solo, y `version.txt` trae el SHA de ese commit.
- [ ] Si `probar` falla en `main`, no se publica.
- [ ] `verificar` queda en rojo si la web no trae el SHA esperado.
- [ ] `/references/`, `/specs/`, `/pruebas/` y `/datos/insumos.json` dan 404 en la web.
- [ ] Se publicó una versión anterior y se volvió a la última.

**Protección**

- [ ] Un push directo a `main` se rechaza.
- [ ] GitHub no deja fusionar un PR con `probar` en rojo.

**Docker y seguridad**

- [ ] `docker build` termina bien, y la app abre en `http://localhost:8080` con 22 insumos.
- [ ] El contenedor no tiene `references/`, `specs/`, `fotos/` ni los `.json` de `datos/`.
- [ ] `docker pull ghcr.io/saulolo/raiz-app:latest` funciona sin iniciar sesión.
- [ ] La imagen tiene las etiquetas `latest` y el SHA corto.
- [ ] Trivy no encuentra vulnerabilidades `HIGH` ni `CRITICAL` con arreglo.
- [ ] Dependabot aparece activo para `github-actions` y `docker`.

**General**

- [ ] `git diff` no muestra cambios en `js/`, `css/`, `datos/`, `imagenes/` ni `index.html`.
- [ ] La app sigue abriendo con doble clic y sin internet.
- [ ] Todas las acciones de terceros y de GitHub están fijadas por SHA completo.
- [ ] El repositorio no tiene fotos de la finca, respaldos ni secretos.
- [ ] `README.md` y `CLAUDE.md` están al día.

## Decisiones

**Del usuario (2026-12-21):**

- **Sí:** las 7 etapas en una sola spec. **No:** separar Docker en otra, que era lo recomendado. A cambio, va en varios PR.
- **Sí:** CI/CD primero y Docker al final. La app queda en línea pronto.
- **Sí:** Claude escribe los archivos y los explica. Saúl ejecuta, hace commit y mira los resultados.
- **Sí:** la web será la principal, después de la spec de PWA. **No:** PWA en esta spec.
- **Sí:** subir las fotos desde la app. **No:** ponerlas en el repositorio público.
- **Sí:** publicar automáticamente al fusionar. **No:** aprobación manual ni publicar solo con versiones.
- **Sí:** CI revisa pruebas, datos, reglas y arranque.

**Técnicas:**

- **Sí:** GitHub Actions como fuente de Pages. **No:** publicar desde una rama: no esperaría a las pruebas y subiría todo el repositorio.
- **Sí:** scripts de Node sin dependencias. **No:** Playwright ni `package.json`: el proyecto no usa librerías.
- **Sí:** Chrome por CDP. **No:** `--dump-dom`, que no espera a IndexedDB.
- **Sí:** `ci.yml` reutilizado por `desplegar.yml`. Los chequeos se escriben una vez.
- **Sí:** acciones por SHA. Una etiqueta como `v4` se puede mover a otro código; un SHA no.
- **No:** rollback automático. Es más complejo, y primero conviene hacerlo a mano.

**Definido al escribir la spec, sin preguntarlo:**

- La imagen de GHCR es pública, como el repositorio.
- Los nombres `ci/`, `desplegar.yml`, `imagen.yml` y `version.txt`.
- Trivy bloquea con `HIGH` y `CRITICAL`, solo si ya hay arreglo.
- Dependabot revisa cada semana.
- No se publican los `.json` ni los `.md` de `datos/`: la app no los lee.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Anotar datos reales en la web y en la copia local, y que queden distintos | La copia local es la principal hasta la spec de PWA. El `README.md` lo dice |
| Perder los datos de la web al borrar los del navegador | Es igual que en la copia local: respaldo JSON |
| Pages guarda los archivos en caché unos minutos, y se mezclan `.js` viejos y nuevos | Recargar sin caché. `verificar` usa un perfil limpio |
| Linux distingue mayúsculas en los nombres y Windows no | `revisar-reglas.js` compara los nombres exactos, y CI corre en Linux |
| Una vulnerabilidad nueva en nginx bloquea un PR que no la causó | Actualizar la imagen base. Dependabot suele proponerlo |
| La protección deja a Saúl sin poder fusionar | Pide 0 aprobaciones, y la regla se puede desactivar en GitHub |
| La semilla (insumos, árboles, municipio) es pública | Ya lo es en el repositorio. Lo que se anota en la app no sale del navegador |

## Lo que **no** entra en esta spec

- PWA y uso de la web sin internet.
- Pasar los datos y las fotos a la web.
- Cambios en el código, los estilos o los datos de la app.
- Servidores, Kubernetes, Terraform y Jenkins.

Cada uno, si llega, va en su propia spec.

## Preguntas abiertas

Ninguna. Falta que el usuario revise lo [definido sin preguntarlo](#decisiones).

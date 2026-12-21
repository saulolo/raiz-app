Lee CLAUDE.md, datos/LEEME.md y las specs 04, 09 y 10 antes de empezar. Luego escribe la SPEC 11 en `specs/11-asociaciones-cultivos.md`, en estado **Borrador**, con el mismo formato de las anteriores ("Lo que encontré al leer el proyecto", Alcance, modelo, pantallas, plan por pasos, criterios de aceptación y preguntas). No implementes nada hasta que yo la apruebe.

## Qué quiero

Una sección nueva en Huerta, **Asociaciones de cultivos**, para planear mis bancales con control biológico y manejo orgánico. Es una guía de consulta: cuáles cultivos se ayudan, cuáles evitar, qué flores y aromáticas protegen, ejemplos de bancales armados cuadro por cuadro y cómo rotarlos. La finca está en Montebello, clima frío, y varios bancales van con arcos y plástico.

## Los datos

Todo el contenido está en `references/asociaciones-cultivos/asociaciones-cultivos.json`. Es la fuente: no inventes cultivos, vecinos ni textos, y no resumas los textos.

- `plantas` (60): clave, nombre, familia, `grupoRotacion`, `plastico` (`si | no | enLluvias`), `porCuadro` (plantas por cuadro de 30 × 30 cm; `null` = va fuera del bancal; 0,25 = una planta ocupa 4 cuadros), `vecinos` (claves), `evitar` (`{ clave, motivo, tradicion, fuente }`; `tradicion: true` significa que es solo tradición, sin ensayos), `rol` (`cultivo` y/o `protectora`), `especieHuerta` (la clave en `ESPECIES_HUERTA` cuando existe, si no `null`), `nota`, `funcionProtectora`, `donde`, `dentroDelBancal`, `ciclo` (`corto | medio | largo | perenne`), `diasCosechaAprox` y `raiz` (`superficial | media | profunda`).
- `bancalesEjemplo` (10): cada uno con `cuadros`, una matriz de 8 filas × 3 columnas (A, B, C). Cada cuadro es `{ planta, plantas, variedad? }`. `plantas: 0` es la continuación de una planta grande que ocupa varios cuadros (el calabacín). La fila 1 es el extremo norte.
- `sucesiones`: cultivos de ciclo corto, medio y largo sembrados juntos, que se cosechan en orden (por ejemplo rábano, lechuga y tomate).
- `efectosAsociacion`: los tipos de beneficio (acompañante, repelente o atrayente, sombrero, enraizamiento, humedad, volumen y crecimiento).
- `cuadricula`, `gruposRotacion`, `rotacion`, `notaRotacion`, `notaCiclos`, `evidencia` y `nivelesEvidencia`, `babosas`, `manejoPlastico` y `fuentes` (F1 a F9).

Sigue las reglas del proyecto: el `.json` es referencia y la app lee una copia `datos/asociaciones-cultivos.js` como global (`const ASOCIACIONES_CULTIVOS = …`), de solo lectura, igual que `TIPOS_HUERTO`: no va a IndexedDB ni al respaldo. Más adelante voy a agregar cultivos y bancales, así que agregar uno debe ser solo editar el JSON y su copia `.js`, sin tocar código.

## Lo que espero que proponga la spec (decide tú los detalles)

1. **Entrada:** desde Huerta, al lado de "Tipos de huerto". Ruta propuesta `#/huerta/asociaciones`, con pestañas.
2. **Cultivos:** catálogo con buscador (sin tildes ni mayúsculas) y filtros por familia, plástico y ciclo. La ficha de cada planta muestra cuántas caben por cuadro, su ciclo y días aproximados a cosecha, su tipo de raíz, buenos vecinos y qué evitar (como enlaces a sus fichas), con la marca "tradición" donde corresponda, su nota y su función si es protectora.
3. **Compatibilidad entre dos plantas:** elijo dos y me dice "Se ayudan", "Evitar", "Evitar (tradición)" o "Sin relación conocida". La relación vale en los dos sentidos: si A tiene a B en `vecinos` o B tiene a A, se ayudan; si cualquiera de las dos lo tiene en `evitar`, gana evitar.
4. **Bancales de ejemplo:** los 10, cada uno dibujado como una cuadrícula de 3 × 8 vista desde arriba, con el norte marcado, el nombre de la planta y el número de plantas en cada cuadro, y el calabacín ocupando sus 4 cuadros. Debajo, la lista de lo que lleva con el total de plantas, si va con plástico, su grupo de rotación y su nota. Que se vea bien en el computador y en el celular.
5. **Plantas protectoras:** las de `rol` protectora, con qué hacen y dónde van; separadas las que van dentro del bancal y las que van fuera.
6. **Sucesiones:** cada ejemplo con sus cultivos en orden de cosecha y sus días, y una explicación corta de los efectos de `efectosAsociacion`.
7. **Rotación, babosas y manejo bajo plástico:** los textos tal cual.
8. **Qué está probado:** la tabla de `evidencia` con su nivel y las fuentes al final, con sus enlaces.

Las reglas de compatibilidad, los totales del bancal y la búsqueda van en funciones puras (por ejemplo `js/modulos/huerta/asociaciones-modelo.js`), con pruebas en `pruebas/`. Incluye una prueba que revise que todas las claves de `vecinos`, `evitar` y `cuadros` existen en `plantas`, que cada bancal tiene 8 filas de 3 cuadros, y que ningún bancal de ejemplo pone juntas (en cuadros vecinos, también en diagonal) dos plantas que se evitan.

**Fuera de alcance** (anótalo para specs futuras): armar mis propios bancales con un planificador, avisar en la ficha de un cultivo `CUL-NN` qué tiene al lado, y conectarlo con la calculadora y "Mis bancales" de los tipos de huerto.

Haz respaldo antes de tocar nada, no rompas los módulos existentes, y nunca hagas commit sin que te lo pida.

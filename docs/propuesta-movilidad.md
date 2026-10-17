# Propuesta: movilidad y estiramientos en befit

Propuesta del 17-10-2026, escrita sobre el código de `main` (`d324db4`). **Solo es diseño**: no
cambia el catálogo. Sirve para que Migue vea una muestra y decida. Las decisiones abiertas están al
final, numeradas y con una recomendación en cada una.

## 1. Tipo nuevo o categoría

### Opción A: colección nueva (`content/<idioma>/movilidad/`, `estiramiento.schema.json`)

- A favor: un schema propio, sin campos que en fuerza no significan nada (`descanso`, `rir`).
- En contra: **todo lo que hay detrás de una ficha va por el id de la ficha**: `fichaPorId`,
  `FICHAS`, `limpiar(datos, idsCatalogo)`, favoritos, registro, `progreso()` de rutinas,
  calendario, «Hoy», el selector de ejercicios, carteles, `capturar`, `simular`, `etapas`, la
  referencia `dias[].ejercicios[].ejercicio → fichas` de `reglas.json`. Una colección aparte obliga a
  duplicar o generalizar todo eso, y una rutina que mezcle calentamiento y fuerza (lo normal) tendría
  que apuntar a dos colecciones.

### Opción B: el mismo tipo `Ficha`, con un campo `categoria` (recomendada)

- `categoria: "fuerza" | "movilidad"`, por defecto `fuerza`: las 104 fichas actuales no se tocan.
- Un estiramiento ES una ficha: nombre, resumen, pasos, material, nivel, músculos, matices, fuentes
  y maniquí. Lo que cambia (cómo se dosifica, por lado o no) son campos opcionales que ya tienen
  precedente en `medida` y `descanso`.
- Registro, rutinas, calendario, favoritos y exportar/importar funcionan sin cambios: solo ven ids.
- Lo que sí hay que tocar está localizado: el **volumen de `progreso.js`** (ver §3.4) y el
  temporizador de «Hoy» (§3.3).

«Estiramiento» y «movilidad» no son dos categorías: la diferencia es si se sostiene o se mueve, y
eso es `modalidad` (§2). Una sola categoría `movilidad` cubre las dos.

### Grupos

El catálogo agrupa por **patrón de movimiento** (`docs/MODELO-DE-CONTENIDO.md`). En movilidad el
equivalente es la **región** que se moviliza. Propuesta: grupos nuevos en `grupos.json`, con
`orden` después de `core`:

| id | Qué entra |
|---|---|
| `movilidad-cuello-hombros` | Cuello, trapecio superior, hombro, pectoral. |
| `movilidad-columna` | Columna torácica y lumbar, rotación y extensión. |
| `movilidad-cadera` | Flexores, aductores, glúteos, rotadores. |
| `movilidad-piernas` | Isquiotibiales, cuádriceps, gemelos y sóleo, tobillo. |

Cuatro acentos más × 2 temas, con 15° de separación de tono respecto a los ocho que hay: caben
(12 grupos → 30° de media), pero se aprietan. Alternativa: **un solo grupo `movilidad`** y la región
por el filtro de músculo. Es la decisión 2. Para la muestra basta con un grupo.

## 2. Qué campos cambian frente a fuerza

Todos opcionales en el schema; los que son obligatorios en movilidad los exige una regla (§4).

| Campo | Valores | Por qué |
|---|---|---|
| `categoria` | `fuerza` \| `movilidad` | Filtro principal, y lo que mira `progreso.js` para no sumar volumen. |
| `modalidad` | `estatico` \| `dinamico` | Estático: se sostiene (`medida: "tiempo"`). Dinámico: se repite controlado (`medida: "reps"`). Una regla exige esa coherencia. |
| `medida` | `reps` \| `tiempo` (ya existe) | **No** se añade `respiraciones`: la serie, el registro y las rutinas ya saben de segundos; la pauta respiratoria va en `ejecucion` («5 respiraciones lentas, unos 30 s»). Decisión 3. |
| `lateralidad` | `ambos` \| `por_lado` \| `alterno` | `ambos`: simétrico (gato-camello). `por_lado`: una serie es un lado y luego el otro (flexor de cadera). `alterno`: se van alternando dentro de la serie (libro abierto alterno). Sirve igual para fuerza: plancha lateral, zancada y peso muerto a una pierna lo necesitan hoy y lo dicen solo en el texto. |
| `pauta` | `{ series, min, max }` | Dosis sugerida cuando no se viene de una rutina: el valor por defecto del temporizador y de «añadir a rutina». Misma forma que un ejercicio de rutina; `min`/`max` en la unidad de `medida`, **por lado** si `lateralidad` no es `ambos`. |
| `precauciones` | lista de textos, 1-4, 20-200 caracteres | El aviso específico («sin rebotes», «tirantez sí, dolor punzante no», «con prótesis de cadera, consulta antes»). El aviso genérico (`pie.salud` de `ui.json`) sigue en el pie. En fuerza queda opcional. |
| `musculos` | igual que ahora | Mismo campo, para que el filtro y el mapa funcionen sin código. En movilidad `principal` = lo que se estira o moviliza; `sinergista` = lo que se estira de paso; `estabilizador` = lo que sostiene la postura. Se documenta en la descripción del schema. |
| `descanso` | ya existe | 15-30 s en los grupos de movilidad; el mínimo del schema (15) vale. |
| `borrador` | `true` | Solo para la muestra (§5). Fuera del catálogo, accesible por enlace. Desaparece al publicar. |

`campos_comunes` de fichas suma `categoria`, `modalidad`, `lateralidad`, `pauta` y `borrador`: no
son texto. `precauciones` sí es texto y se traduce.

**Mapa muscular.** `ZONAS` (`src/figura/musculos.ts`) no tiene cuello; lo más cercano es
`trapecio_superior`. Para la columna torácica: `erectores` + `trapecio_medio`. El resto
(isquios, gemelos, sóleo, flexores de cadera, aductores, pectoral, glúteos) ya existe. Una zona
`cuello` nueva solo hace falta si el SVG tiene ese trazado; si no, se anota en trapecio superior y
se dice en `matices`.

**Maniquí.** El cuello solo tiene `cuello.flexion` en `RANGOS` (`cinematica.js:111`): no hay
inclinación lateral ni rotación. Un estiramiento de trapecio superior (inclinar la cabeza hacia el
hombro) necesita `cuello.lateral` y `cuello.rotacion` en la cinemática: es código de `src/figura`,
no contenido. Decisión 4.

Ejemplo de ficha (muestra, `content/es/fichas/estiramiento-flexor-cadera.json`):

```json
{
  "id": "estiramiento-flexor-cadera",
  "grupo_id": "movilidad",
  "orden": 3,
  "categoria": "movilidad",
  "modalidad": "estatico",
  "medida": "tiempo",
  "lateralidad": "por_lado",
  "pauta": { "series": 2, "min": 30, "max": 45 },
  "borrador": true,
  "nombre": "Estiramiento de flexor de cadera en media rodilla",
  "resumen": "…",
  "movimiento_id": "estiramiento-flexor-cadera",
  "ejecucion": ["…"],
  "precauciones": ["Si la rodilla de apoyo molesta, ponle una toalla doblada debajo."],
  "material": ["ninguno"],
  "nivel": "inicial",
  "musculos": { "principal": ["flexores_cadera"], "sinergista": ["cuadriceps"], "estabilizador": ["gluteo_mayor", "abdomen"] },
  "matices": "…",
  "fuentes": [{ "titulo": "…" }]
}
```

## 3. Filtros, rutinas, sesión y calendario

### 3.1 Filtros del catálogo

- Faceta nueva `categoria` en `VALORES` y en la lista de facetas de `src/main.ts`, **antes** de
  grupo: es la que parte el catálogo en dos. Etiquetas en `ui.json` (`catalogo.categoria.fuerza`,
  `catalogo.categoria.movilidad`).
- Faceta `modalidad` (estático/dinámico), plegada, como nivel y material.
- `valoresDe()` de `contenido.ts` admite los dos campos nuevos.
- Los grupos de movilidad salen solos en la faceta de grupo; si se elige un solo grupo `movilidad`,
  la región se filtra por músculo, que ya existe.
- La tarjeta del catálogo lleva el mismo cartel; no cambia.

### 3.2 Rutinas

- Sin cambios de forma: `dias[].ejercicios[]` ya es `{ ejercicio, series, min, max }`, y `min`/`max`
  ya son «repeticiones o segundos según la `medida`». Se añade a la descripción: «por lado si la
  ficha es `por_lado`».
- Calentamiento y vuelta a la calma son **posición en la lista**: los de movilidad al principio o al
  final del día. Un campo `bloque` por ejercicio (`calentamiento | principal | vuelta_calma`) daría
  encabezados en «Hoy», pero cambia el schema de rutina, `normalizarRutina`, `aEnlace` y la
  importación. Recomendación: no en la primera versión (decisión 6).
- Rutina de inicio nueva de movilidad (p. ej. «Movilidad diaria, 10 minutos»): contenido, con
  fuentes, cuando haya fichas publicadas.

### 3.3 Sesión («Hoy» y el registro)

El crono de hoy (`src/app/vistas/registro.ts`, `htmlCrono`) cuenta **hacia arriba** tras una
preparación: sirve para una plancha, donde la marca es aguantar más. En movilidad no hay marca que
batir; hay una dosis. Propuesta:

- Si `categoria === "movilidad"` y `medida === "tiempo"`: **cuenta atrás** desde el objetivo (de la
  rutina, o `pauta.max`, o lo último anotado, o 30 s).
- Con `lateralidad: "por_lado"`: la cuenta corre **dos veces**, con aviso de cambio de lado
  (`avisos.ts`: pitido + vibración, como el descanso) y un rótulo «Lado izquierdo / Lado derecho».
  Al acabar el segundo lado se anota **una** serie con los segundos por lado.
- Dinámicos con `por_lado`/`alterno`: sin crono; el campo de repeticiones dice «por lado».
- Sin RIR en movilidad (ya se oculta con `tiempo`; se oculta también en los dinámicos).
- Descanso entre series: el corto del grupo; el temporizador de `descanso.ts` no cambia.
- La pantalla encendida (`pantalla.ts`) se pide durante la cuenta, como en el crono actual.

**La serie no cambia de forma** (`datos.js`, `VERSION` 1): no se añade `lado`. Una serie de un
estiramiento por lado es «izquierdo y derecho, N segundos cada uno». Guardar un lado por serie
duplicaría las series, rompería `progreso()` de rutinas (contaría 2 por serie) y obligaría a migrar.
Si algún día se quiere ver asimetrías, se añade `lado` opcional con su migración (decisión 5).

La lógica de «qué toca ahora: lado, segundos restantes, fin» va en una función pura con test
(`src/app/cuenta.js`, por ejemplo), como pide la regla 5 para lo que decide.

### 3.4 Progreso

`seriesPorMusculo` y `seriesPorGrupo` (`progreso.js`) cuentan series para **volumen de
hipertrofia**, con cortes de 1/5/10 series semanales por músculo (Schoenfeld 2017). Un estiramiento
de isquios no es una serie de isquios en ese sentido: si cuenta, el mapa de progreso se pinta de
trabajo que no lo es. Propuesta: **las series de movilidad no cuentan en el volumen** (se filtran
por `categoria` en la vista, con la función pura recibiendo `categoriaDe`, y test). Un contador
aparte («minutos de movilidad esta semana») es una mejora posterior.

`queSeSigue`, `mejorMarca` y `evolucion` (`calculos.js`): en movilidad no se enseña «mejor marca» ni
gráfica de evolución, que invitarían a forzar el estiramiento. Solo el historial.

### 3.5 Calendario

`calendario.js` planifica días de rutina; el día cuenta como hecho por las series anotadas. Un día
solo de movilidad cuenta como hecho, igual que cualquier otro: es lo que el visitante planificó.
Diferenciarlo con otro trazo es una mejora posterior (decisión 7).

## 4. Validadores y reglas que hay que tocar

| Qué | Cambio |
|---|---|
| `content/schema/ficha.schema.json` | Campos de §2 con enums y límites. Descripción de `musculos` en movilidad. |
| `content/schema/rutina.schema.json` | Solo la descripción de `min`/`max` («por lado»). |
| `content/reglas.json` | `campos_comunes.fichas` += `categoria`, `modalidad`, `lateralidad`, `pauta`, `borrador`. `longitudes.fichas.precauciones`. `rangos` para `pauta` (min ≤ max). |
| `scripts/validar-contenido.mjs` | **Ampliación genérica**: una regla `condicionales` en `reglas.json` («si `categoria` = `movilidad`, exige `modalidad`, `lateralidad`, `precauciones`, `pauta`»; «si `modalidad` = `estatico`, `medida` = `tiempo`»). El subconjunto de JSON Schema del motor no tiene `if/then`, y meter el caso a mano en el guion iría contra su regla de ser genérico. |
| `scripts/check-idiomas.mjs` | Nada en el guion; vigilará las claves nuevas de `ui.json`. |
| `scripts/check-contraste.mjs` | Nada; pide los acentos de los grupos nuevos (`--sugerir`). |
| `scripts/validar-movimiento.mjs` | Nada en principio. Riesgo: posturas de suelo (media rodilla, tumbado de lado) rozando «piel bajo el suelo»; se ve al animar. |
| `src/figura/cinematica.js` | Solo si se quiere el estiramiento de cuello: `cuello.lateral` y `cuello.rotacion` (decisión 4). |
| `tests/` | `progreso` sin movilidad, cuenta atrás por lado, `limpiar` con borradores. |

## 5. Muestra de 4 ejemplos, fuera del catálogo

### Los cuatro

| Región | Ficha | Modalidad | Lateralidad | Medida | Maniquí |
|---|---|---|---|---|---|
| Cuello/hombros | Estiramiento cruzado de hombro (deltoides posterior) — o trapecio superior, si se acepta tocar la cinemática del cuello | estático | por lado | 30 s | sin implementos |
| Columna torácica | Libro abierto (tumbado de lado, rotación torácica) | **dinámico** | por lado | 8-10 reps | `columna.rotacion`, en el suelo |
| Cadera | Flexor de cadera en media rodilla | estático | por lado | 30-45 s | rodilla en el suelo |
| Isquios/gemelos | Gemelo contra la pared (rodilla estirada; con rodilla doblada, sóleo) | estático | por lado | 30 s | implemento `pared`, ya existe |

Dos fuentes por ficha, como el resto: para los tiempos de estiramiento estático, la posición del
ACSM (30-60 s por músculo, 2-4 repeticiones) y las revisiones de Behm et al. (2016) sobre
estiramiento antes de entrenar, que van en `matices` porque el efecto en el rendimiento está en
discusión.

### El cambio mínimo

Lo justo para abrir las cuatro fichas con su maniquí, pasos, precauciones y pauta, sin que salgan en
el catálogo, en «Hoy» ni en los filtros:

1. **Contenido** (8 fichas = 4 × es/en, 4 movimientos, 1 grupo `movilidad` en los dos
   `grupos.json`, claves en los dos `ui.json`). Fichas con `borrador: true`.
2. **Schema y reglas**: los campos de §2 en `ficha.schema.json` y `campos_comunes`. La regla
   `condicionales` puede esperar a la publicación: para cuatro fichas basta revisarlas.
3. **`contenido.ts`**: `TODAS` (todas las fichas) y `FICHAS = TODAS.filter((f) => !f.borrador)`.
   `fichaPorId` busca en `TODAS`. `GRUPOS` del catálogo, solo los que tienen alguna ficha
   publicada (o el grupo `movilidad` sale en la faceta vacío).
4. **`almacen.ts:26`**: `idsCatalogo` sale de `TODAS`, **no** de `FICHAS`. Trampa: `limpiar()` borra
   las series de ids que no están en el catálogo, y si se anota algo en una ficha borrador se
   perdería en la siguiente carga.
5. **`rutas.ts` + `main.ts`**: vista `muestra` en `#/muestra`, sin enlace en la barra: una rejilla
   con las tarjetas de los borradores (mismo pintado que el catálogo) que abre `#/f/<id>`. En la
   ficha, `precauciones` como lista bajo los pasos y `pauta` + «por lado» junto a material y nivel.
6. **Carteles**: `generar-carteles.mjs` ya recorre el directorio entero, así que los saca; se
   versionan como los demás.
7. **Fuera de la muestra**: el crono con cuenta atrás por lado, la faceta `categoria`, el filtro de
   volumen en progreso y la rutina de movilidad. Se hacen si Migue decide seguir.

Comprobaciones: `npm run validar`, `npm run hoja` de los cuatro y **mirar la hoja**, `npm run
carteles`, recompilar, y `capturar` (que ya abre todas las fichas del directorio, borradores
incluidos). `simular` y `alineacion` no cambian porque el catálogo no cambia.

### Pasos para implementar (propuesta al jefe)

| # | Quién | Qué | Depende de |
|---|---|---|---|
| 1 | redactor + `revisor-de-contenido` | Las 4 fichas es/en con fuentes, grupo `movilidad`, claves de `ui.json`. | Decisiones 1-4 |
| 2 | implementador | Schema, `campos_comunes`, `borrador`, `TODAS`/`FICHAS`, `idsCatalogo`, vista `#/muestra`, precauciones y pauta en la ficha. Tests de `limpiar` con borradores. | — |
| 3 | 4 × `animador-de-movimiento` (worktrees) | Los 4 movimientos, hoja revisada. Las fichas en un commit ANTES de lanzarlos. | 1 |
| 4 | implementador | Carteles, recompilar, `validar` y `capturar`. | 2, 3 |
| 5 | Migue | Mira `#/muestra` y decide si sigue. | 4 |

## 6. Riesgos

- **El volumen de progreso se infla** si se publica movilidad sin el filtro de §3.4. No es opcional
  al publicar.
- **Fuentes en disputa**: el efecto del estiramiento sobre lesiones y rendimiento no está cerrado.
  Cada ficha lo dice en `matices`; la muestra no puede prometer «previene lesiones».
- **Posturas de suelo** en el validador de movimiento: puede que haga falta declarar apoyos de
  rodilla o de costado que hoy no existen. Se sabrá al animar el flexor de cadera y el libro abierto.
- **Acentos**: 4 grupos más aprietan la paleta. Con uno solo, no.

## 7. Alternativas descartadas

- **Colección aparte**: ver §1.
- **`medida: "respiraciones"`**: obliga a un campo nuevo en la serie y a una migración para algo que
  los segundos ya expresan.
- **Un ejercicio por lado** (`estiramiento-flexor-cadera-izquierdo`, `…-derecho`): duplica fichas,
  movimientos y carteles, y el texto diverge.
- **Una serie por lado en el registro**: §3.3.
- **Muestra en una rama aparte sin `borrador`**: no deja ver la muestra en el sitio publicado ni
  compararla con el resto sin mezclar el catálogo.

## 8. Decisiones para Migue

1. **Categoría en la misma ficha o colección aparte.** Recomiendo **categoría** (`categoria:
   "movilidad"` en la ficha de siempre): registro, rutinas, calendario y favoritos funcionan sin
   tocarlos.
2. **Un grupo `movilidad` o cuatro por región.** Recomiendo **uno** para la muestra; y cuatro al
   publicar solo si pasan de ~12 fichas, que es cuando el filtro de músculo deja de bastar.
3. **Dosis en segundos o en respiraciones.** Recomiendo **segundos**, con las respiraciones como
   indicación en los pasos.
4. **El de cuello/hombros: hombro cruzado (sin código) o trapecio superior (añadir `cuello.lateral` y
   `cuello.rotacion` a la cinemática).** Recomiendo **hombro cruzado** para la muestra y el cuello
   después, si se sigue.
5. **Por lado: una serie para los dos lados o una por lado.** Recomiendo **una para los dos**, sin
   migración de datos.
6. **Bloques de calentamiento / vuelta a la calma en las rutinas.** Recomiendo **no por ahora**: el
   orden de la lista basta.
7. **¿Cuenta la movilidad en «Progreso» y en el calendario?** Recomiendo: **fuera del volumen por
   músculo** (no es trabajo de fuerza) y **dentro del calendario** como día hecho.
8. **Cuenta atrás con cambio de lado en «Hoy».** Recomiendo **sí al publicar**, no en la muestra: la
   muestra es para juzgar el contenido y el maniquí.
9. **`lateralidad` también en las fichas de fuerza** (plancha lateral, zancadas, peso muerto a una
   pierna). Recomiendo **sí**, en una tanda aparte después.
10. **Dónde se ve la muestra:** `#/muestra`, sin enlace en la barra y fuera del catálogo, publicada
    con el sitio. Recomiendo **sí**; la alternativa es verla solo en local con `npm run dev`.

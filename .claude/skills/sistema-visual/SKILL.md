---
name: sistema-visual
description: Define o corrige el sistema de diseño de un sitio: tokens (design/tokens.json y tokens.css), tipografía, espaciado, movimiento, los dos temas claro y oscuro, y los acentos por familia con contraste WCAG AA verificado. Úsala al elegir la paleta de un proyecto nuevo, al añadir una familia, cuando check-contraste.mjs falle, o cuando haya que ajustar colores, tamaños de letra o tokens de cualquier tipo.
---

# Sistema visual

> **Copia de proyecto (befit).** Sustituye a la global en este repositorio. En befit las
> «familias» son los **grupos** (`content/<idioma>/grupos.json`, leídos por `check-contraste.mjs`
> vía `acentos` en `content/reglas.json`). Y hay **un solo acento vivo, el de la marca**: lo de
> «En befit», al final, manda sobre lo que choque de arriba. Fuente de verdad del encargo:
> `DECISIONES-comercial.md` §1.

## La regla que lo ordena todo

**Los valores no se escriben sueltos en el CSS.** Salen de `design/tokens.css`, que refleja
`design/tokens.json`. Un `2.3rem` perdido en una regla es el primer paso para tener cuatro escalas
tipográficas y ninguna razón que las explique.

Si hace falta un valor que no existe, la respuesta casi siempre es **añadirlo a los tokens**.

## Color

### El modo oscuro no es invertir

Cada familia declara **dos** acentos, no uno:

```json
"color_acento": { "claro": "#9C5526", "oscuro": "#CC7135" }
```

Un color calibrado para leerse sobre papel pierde contraste sobre un fondo casi negro. Al medir una
paleta de acento único, lo normal es que falle **la mitad** de las comprobaciones, casi todas en
oscuro. El schema exige los dos valores y `check-contraste.mjs` los verifica.

### Cómo elegirlos

1. Reparte el **tono** por la rueda en el orden en que las familias aparecen en el recorrido, con
   **≥15° de separación**. Dos acentos casi iguales no se distinguen, y un color que no orienta solo
   decora. El checker también valida esta separación.
2. Fija tono y saturación, y ajusta **solo la luminosidad** hasta pasar con margen (~4.8:1 sobre el
   4.5 exigido). El margen es deliberado: sin él, cualquier retoque posterior rompe el cumplimiento.
3. Verifica: `npm run validar:contraste -- --sugerir`. La sugerencia mantiene tono y saturación; un
   color corregido a ojo deja de parecerse a los demás de la paleta.

Se comprueban los acentos contra **los tres fondos** (`fondo`, `elevado`, `hundido`), no solo uno:
el caso peor no es el mismo en los dos temas —en claro es el hundido, en oscuro el elevado— y pasar
uno no garantiza los otros.

### Los tres roles, y ni uno más

En una visualización solo hay `neutro` (la estructura), `acento` (identifica la familia) y `senal`
(lo único que hay que mirar ahora). Una pieza con cuatro colores es una pieza en la que nada
destaca.

### `separador` está exento a propósito

Es una línea decorativa. WCAG 1.4.11 solo exige 3:1 cuando el borde es el **único** indicador del
componente. `borde_interactivo` y `foco` sí se comprueban.

## Atenuar: la regla que más se incumple

`ATENUADO` (0.35) se aplica a la **forma** —la caja, el trazo, el arco—, **nunca al texto**.

Atenuar un rótulo con opacidad no lo vuelve discreto, lo vuelve ilegible, y no es cuestión de afinar
el número: un secundario que da 6,2:1 a plena opacidad se queda en 1,7 al 0,35, y en tema claro ni
siquiera 0,75 llega al 4,5 exigido. **No existe una atenuación que sea a la vez perceptible y
legible.** El segundo plano se dice atenuando la forma y dejando el rótulo intacto; el estado ya
viaja además en el color y en el discontinuo del trazo.

## Tipografía

- Dos familias como mucho, variables, con licencia abierta, **servidas desde el propio dominio** en
  woff2 subseteado. Una fuente de Google es una petición que el visitante no pidió y un bloqueo de
  pintado que no controlas.
- **Tres pesos en total.** Cada peso extra es otra descarga y una decisión más en cada componente.
- Escala fluida con `clamp()`: el mínimo es el valor a 360px y el máximo a 1440px. Así el tamaño de
  letra no necesita media queries.
- Medida de línea: ~68ch para texto corrido, ~46ch para titulares y citas. Por debajo de 46 las
  frases quedan estranguladas lejos del borde de la visualización que acompañan.

## Tokens con unidades

Un token de longitud **lleva su unidad**. Declarar `3` en vez de `3px` invalida en silencio cada
regla que lo use —un `border-left: 3 solid X` no es un borde fino, es una regla que el navegador
descarta entera— y el CSS inválido no avisa: no sale en consola, simplemente no se dibuja.

## Los dos temas, sin destello

El tema se resuelve en un script **síncrono en `index.html`**, antes del primer pintado. Dejarlo
para el módulo principal produce el destello blanco al entrar en un sitio oscuro, y no se arregla
con CSS porque la preferencia guardada solo existe en JavaScript.

En CSS los **valores** se declaran una sola vez, con nombre propio y siempre disponibles
(`--claro-fondo`, `--oscuro-fondo`, …). Lo que eligen `:root[data-tema="claro"]`,
`:root[data-tema="oscuro"]` y el respaldo `@media (prefers-color-scheme: dark)` —guardado con
`:root:not([data-tema="claro"])` para que no le gane a la elección explícita— es **cuál de los dos
juegos está activo**, no los colores. Escribir la paleta tres veces es tenerla divergiendo a la
primera corrección.

Esa misma indirección es la que permite que una parada pida el tono contrario al del sitio con
`[data-tono]` sin una segunda paleta que nadie esté verificando. Ver la skill `escenografia`.

El acento de familia **no** se resuelve en `:root`: una variable se resuelve en el elemento donde se
declara, así que `--acento: var(--acento-claro)` escrito en `:root` leería el valor de `:root` —que
no existe— y todas las familias saldrían del mismo color. Lo aplica `main.ts`, que sabe el tono
efectivo de cada parada, y lo vuelve a aplicar al cambiar de tema: si no, los titulares se quedan
con el acento del tema anterior y pierden el contraste calibrado sin que falle nada visible.

(En befit ese acento de grupo ya solo pinta un **punto** junto al nombre del grupo: ver abajo.)

## Movimiento y escenografía

`movimiento` en `tokens.json` rige el de las **visualizaciones**; `escenografia`, el del
**documento** —entradas, paralaje, portadas, velos—. Están separados porque se afinan por motivos
distintos: uno por legibilidad de una pieza, el otro por el tono del sitio.

## En befit

### Un solo acento: el naranja de la marca

El naranja (`accion` en `design/tokens.json`: `#FF7A1A` en oscuro, `#B54708` en claro, que es el
mismo bajado hasta pasar AA sobre blanco) es **el único color vivo**: botones y lo que se pulsa,
cursor de la línea de tiempo, material de entreno y mapa muscular. Si aparece en adornos, deja de
significar «esto se toca». El nombre, el logo, ese naranja y el fondo `#0B0B0F` son intocables.

- **Acentos de grupo:** se quedan en `grupos.json` con sus dos valores (los valida `reglas.json`,
  separación de tono incluida, y el contenido no se toca), pero solo se pintan como **punto pequeño**
  junto al nombre del grupo (catálogo y ficha). Nunca como color de titular, de botón ni del mapa
  muscular: el mapa va en el naranja en tres opacidades. Un grupo nuevo sigue necesitando sus dos
  acentos con AA (`npm run validar:contraste -- --sugerir`).
- **Botón de reproducir:** naranja solo mientras reproduce; en pausa, neutro del tema.
- El **tema oscuro manda** (es el de marca); el claro no es una inversión.

### Tokens propios de befit (todos en `design/tokens.json` y reflejados en `design/tokens.css`)

| Token | Para qué |
|---|---|
| `color.<tema>.maniqui.cuerpo` / `.articulacion` | Yeso del maniquí, leído por `src/figura/visor.ts`. |
| `color.<tema>.escena.fondo_centro` / `.fondo_borde` / `.suelo` | Estudio: degradado radial detrás del lienzo (CSS en `src/estilos/figura.css`) y suelo. |
| `color.<tema>.entreno.implemento` | Material de entreno (discos, mancuernas, kettlebell, rodillos). |
| `tipo.poster` (`peso` 900, `interlineado` 0,92, `ficha`, `portada`) | Titulares póster: Inter variable en mayúsculas, **sin fuente nueva**. |
| `panel.*` (`ancho_lateral`, `hoja_plegada_minimo`, `lateral_recogido`, `tinte_principal`, `tinte_sinergista`) | Ficha fija y opacidades del tinte muscular. |
| `--alto-barra-inferior` (`src/estilos/app.css`) | Hueco de la barra inferior móvil; lo reservan `#sitio` y el `scroll-padding-bottom` de `html`. |

Valor nuevo: primero al token, luego al CSS. Lo vigila la lista de §4 («ningún color/tamaño suelto»).

### AA también sobre el panel

La hoja y el panel lateral (`.ficha-fija .hoja`, en `src/estilos/app.css`) se pintan sobre
`--fondo-elevado`; partes de la pieza, sobre `--fondo-hundido`.
`check-contraste.mjs` ya mide `accion` y `sobre_accion` contra los **tres** fondos en los dos
temas; si un componente de la ficha pone el naranja sobre un fondo que no sea uno de esos tres (un
`color-mix`, el degradado de la escena), ese par no lo mide nadie: o se usa uno de los tres fondos o
se añade la comprobación al guion.

### Tipografía

Titulares de ficha, portada, catálogo y vistas con `tipo.poster`. Newsreader ya se retiró (E3):
queda **una sola familia**, Inter variable. No se añade otra; si alguna vez cambia la fuente,
`npm run metricas` para la de respaldo.

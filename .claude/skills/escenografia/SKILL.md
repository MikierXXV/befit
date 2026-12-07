---
name: escenografia
description: Puesta en escena de befit: la escena de estudio detrás del maniquí (degradado, focos, suelo, sombra), la ficha fija con hoja inferior en móvil y panel lateral en web, el modo entreno y la barra inferior móvil. Cubre qué va en CSS, qué en el visor y qué en TypeScript, y las trampas que dejan contenido tapado o invisible. Úsala al tocar el aspecto de la ficha, la hoja o el panel, la escena 3D, la barra inferior o el modo entreno, o cuando capturar/alineacion avisen de algo tapado, desbordado o animando la maqueta.
---

# Escenografía (befit)

> **Copia de proyecto.** Sustituye a la global en este repositorio. La global describe el motor de
> paradas de la plantilla (registro de efectos, familias con tono, portadas, paralaje): **befit no
> lo tiene** y no hay que buscarlo;
> es una app de catálogo. Aquí la escena es el estudio del maniquí y la maqueta es la ficha fija.
> Fuente de verdad: `DECISIONES-comercial.md` §1, §3b-§3d y §8 (E1, E2, E5, E6).

## El reparto

| Dónde | Qué |
|---|---|
| `src/estilos/app.css` («LA FICHA FIJA») | Maqueta de la ficha fija: escena + hoja en móvil, escena + panel lateral a partir de 45rem **de contenedor** (`.ficha` es `container-type: inline-size`). Va en el CSS crítico porque reserva el hueco del maniquí antes de que llegue su módulo. Estados: `.abierta`, `.llena`, `.recogida`. |
| `src/estilos/figura.css` | Lo de dentro de la pieza: degradado de la escena detrás del lienzo, controles, línea de tiempo, mapa y minimapa. La importa `ficha.ts`. `src/figura/figura.css` no lo importa nadie: no se edita. |
| `src/figura/visor.ts` | Lo que va DENTRO del lienzo: luces, suelo, sombra, materiales, cámara. |
| `src/figura/ficha.ts` | La maqueta de la ficha (sin lógica de datos). |
| `src/app/panel.ts` | Abrir y cerrar hoja/panel: flecha, rueda, gesto, `aria-expanded`. |
| `src/app/entreno/` (`index.ts`, `serie.ts`, `fin.ts`) + `src/app/entreno.js` | Modo entreno, en un trozo perezoso que solo carga con `modo=entreno`. |
| `src/estilos/app.css` | Barra inferior móvil (`.barra-inferior`), catálogo, vistas. |
| `design/tokens.json` → `tokens.css` | Todo valor: `escena.*`, `maniqui.*`, `panel.*`, `tipo.poster`. |

## La escena de estudio

- **Fondo:** degradado radial del tema (`--escena-fondo-centro` → `--escena-fondo-borde`), pintado
  por el **CSS detrás del lienzo** (`figura.css`), no por three.js. El lienzo es transparente.
- **Luces** (`visor.ts`): relleno suave, la clave de siempre (la única que hace sombra), un
  contraluz y una rasante baja que da el brillo del suelo.
- **Suelo:** circular, color `--escena-suelo`, que se desvanece en el fondo. `roughness` 0,9: con
  0,35 la rasante dejaba un foco blanco descentrado en el suelo oscuro (E7c). **Sin `Reflector`**:
  pintaría la escena dos veces por fotograma.
- **Sombra de contacto** ligera; los carteles se generan sin ella y sin tinte (`?cartel`).
- Lo único vivo en la escena es el naranja del material de entreno (ver `figura-animada`).

## La ficha fija

**Móvil** (contenedor < 45rem): maniquí a pantalla casi completa y **hoja inferior** con asa.
- **Plegada:** nombre en póster, reps, minimapa muscular (`.minimapa`, 46×56 px) y, en entreno,
  el recorrido. Alto mínimo `panel.hoja_plegada_minimo`.
- **Desplegada = pantalla completa** (`.ficha-fija.llena`): Volver, flecha, estrella y título
  arriba; el contenido con su scroll. Tirando hacia abajo con el texto ya arriba del todo se
  repliega. No hay altura intermedia ni acercamiento de cámara: se quitaron en E1b (§3c). No
  existe `acercar` en el visor.
- **Volver y la estrella, siempre visibles y pulsables (≥ 44 px)**, también desplegada: ocultarlas
  dejaba el móvil sin salida.

**Web** (≥ 45rem): **panel lateral** derecho (`panel.ancho_lateral`), que **arranca recogido**
(`panel.lateral_recogido`) para ver el maniquí a todo el ancho; se abre con la flecha o con la
rueda hacia abajo sobre la ficha (con umbral, sin secuestrar el scroll cuando ya está abierto). El
estado va en `sessionStorage` dentro de `try/catch`, **no** en los datos del visitante.

«N de M» y reps: posición en la rutina/plan si se llega con `de=` (`src/app/posicion.js`), o
dentro del grupo si se llega del catálogo; reps = `min–max` de la rutina o la `medida` de la ficha.

## Modo entreno

Es la ficha fija con `de=` y `modo=entreno` en la ruta (`src/app/rutas.ts`). Recorrido (qué
ejercicio y serie tocan) en `entreno.js`, puro con `tests/entreno.test.mjs`. En móvil: sin línea de
tiempo ni velocidad, la pausa sobre la escena, barra segmentada que llena cada tramo por series
hechas, y el descanso en **una fila con su alto reservado** (si no, el lienzo se encogía a 93 px).
Pantalla encendida con `mantenerEncendida('entreno', …)` mientras dura. Al acabar, `#/fin`: para
el descanso (`pararDescanso`) y no deja ningún lienzo vivo. Al encadenar ejercicios el visor
anterior se destruye: un contexto WebGL vivo, nunca dos.

## Barra inferior móvil

Bajo 720 px la navegación es `.barra-inferior` fija con iconos de `src/app/iconos.ts` y
`env(safe-area-inset-bottom)`; el `padding-bottom` de `#sitio` y el `scroll-padding-bottom` de
`html` reservan `--alto-barra-inferior`. Las
acciones principales, en el tercio inferior y ≥ 48 px. **En la ficha fija la barra se oculta**
(manda la hoja). La barra de descanso de `descanso.ts` se apila **encima** de la hoja o de la barra,
nunca debajo; de `descanso.ts` solo se toca su posición en CSS. En web nada de esto cambia.

## Las trampas, todas reales

1. **Animar la maqueta.** Los estados de la hoja y del panel se cambian por clase, sin transición
   de `height`, `top`, `grid-template` ni `transition: all`: recalculan la página en cada fotograma
   y suben el CLS. Si algo se anima, `opacity` o `transform`. `capturar-sitio.mjs` recorre el CSS
   real y falla.
2. **Ocultar tocando la geometría.** Con la hoja a pantalla completa el maniquí se oculta con
   `visibility: hidden` (`.ficha-fija.llena .figura`), no con `display: none` ni `clip-path` a
   cero: sin tamaño, el visor se queda en blanco al volver y no falla nada. Lo caza `npm run
   simular` (maniquí en pantalla y pintado al abrir cada ejercicio).
3. **Algo fijo que tapa algo fijo.** Hoja, barra inferior, descanso y acciones compiten por el
   borde de abajo. Lo mide `npm run alineacion` (nada tapado por la barra; mide también la hoja
   desplegada) y lo miran las capturas en 390×844.
4. **Duraciones sueltas.** Toda transición usa las de los tokens (`--m-rapido`, …). La red global
   de `prefers-reduced-motion` está en `design/tokens.css`; lo que anime desde JS consulta además
   `movimientoReducido()` y salta al estado final.
5. **Texto en el código.** Todo rótulo nuevo («N de M», «Serie 2 de 3») a `content/{es,en}/ui.json`
   con `t()`. Y no nombres clases ni ids terminados en `-ado`, `-ada`, `-cion` o `-mente`:
   `check-idiomas.mjs` los toma por palabras españolas.
6. **JS crítico.** Está al límite: lo nuevo de la ficha o del entreno va en trozos perezosos
   (`import.meta.glob`, como `figura/ficha.ts` en `main.ts`), nunca en la carga inicial.

## Comprobar

```bash
npm run validar && npm run build && npx vite preview --port 4173
npm run alineacion   # nada tapado, hoja desplegada incluida. Bloquea.
npm run simular      # entreno en móvil hasta #/fin, maniquí visible en cada ejercicio. Bloquea.
npm run capturar     # 2 temas × 2 anchos: errores mudos, desbordes, CSS que anima la maqueta
npm run auditar      # 1 contexto vivo en la ficha y en modo entreno, 0 al volver
```

Y las capturas de ficha en sus estados (ver `auditar-sitio`): plegada/desplegada en 390×844 y
recogido/abierto en 1440×900, en los dos temas, a una hoja de contacto que mira un subagente.

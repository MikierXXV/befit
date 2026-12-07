---
name: auditar-sitio
description: Ejecuta e interpreta las comprobaciones de navegador de un sitio de contenido: capturar-sitio.mjs (errores mudos, huecos vacíos, legibilidad y objetivos táctiles en móvil, rótulos recortados o que se pisan), auditar.mjs (JS crítico, LCP, CLS, contextos WebGL vivos en la ficha y en modo entreno) y las tres que bloquean en befit (alineacion, simular, etapas), más la revisión a ojo de la ficha fija y del acento único. Úsala antes de publicar, cuando un presupuesto de presupuestos.json se incumpla, o cuando la app vaya a tirones o se vea mal en móvil.
---

# Auditar el sitio

> **Copia de proyecto (befit).** Sustituye a la global en este repositorio. Befit es una app de
> catálogo: no tiene paradas con tono ni índice fijo (de la tabla de abajo, los avisos de entradas
> de scroll casi nunca saltan aquí), y sí tiene ficha fija, modo entreno y tres
> comprobaciones propias que bloquean. Lo propio va en «En befit», al final. La lista de QA que
> manda es la §4 de `DECISIONES-comercial.md`.

## Cómo se corren

Necesitan el sitio **compilado y servido**, no el de desarrollo: en `dev` no hay chunks, ni
minificación, ni los tamaños reales.

```bash
npm run build
npx vite preview --port 4173 &
npm run capturar    # 2 temas × 2 anchos
npm run auditar     # presupuestos
```

## `capturar-sitio.mjs` — lo que nadie ve mirando

Recorre el sitio entero bajando poco a poco, porque las visualizaciones se montan al entrar en
pantalla: sin bajar, la mitad del sitio no llega a ejecutarse.

| Aviso | Qué significa |
|---|---|
| `error de consola` / `excepción sin capturar` | Una pieza reventó. No rompe la página, y por eso no se descubre solo. |
| `petición fallida` | Casi siempre la base de Vite. Ver la skill `publicar-sitio`. |
| `hueco de visualización vacío` | La pieza no llegó a montarse. Mecánica mal escrita en la ficha, o excepción en la fábrica. |
| `rótulo a N px` | Ilegible en móvil. La pieza dibuja en unidades del `viewBox` y no escala el texto: usa `crearSvg()`, que lo ajusta solo. |
| `objetivo táctil de N px` | Por debajo de los 24 px de la WCAG. Escucha `vis:escala` y aplica `radioTactil`. |
| `rótulo recortado por el borde` | Anclado al centro sobre un extremo. Ánclalo hacia dentro (`start` / `end`). |
| `rótulos que se pisan` / `rótulo encima de una marca` | Una distancia escrita a mano en unidades del `viewBox`. Rótulos y marcas crecen al estrechar la pantalla y esa distancia no. Recalcúlala en `vis:escala` con `tamRotulo` y `radioTactil`, como hace `eje.ts`. |
| `bloque que nunca entra` | Una entrada de scroll que no se revierte: el bloque se está viendo en blanco. Casi siempre es un estado inicial que toca la geometría —`clip-path` a cero deja al `IntersectionObserver` sin intersección—. Ver la skill `escenografia`. |
| `con prefers-reduced-motion … a opacidad 0` | El estado inicial se aplica aunque el motor no arranque. Va condicionado a `[data-escenografia="viva"]`. |
| `desbordamiento horizontal` | Una capa a sangre o una entrada lateral que se pasa. En móvil deja la página moviéndose de lado. |
| `[maqueta] … anima "height"` / `transition: all` | Recalcula la página en cada fotograma y sube el CLS. Solo se animan `opacity`, `transform`, `filter` y máscaras. |

Los rótulos y los objetivos táctiles **solo se miden en móvil y sobre el render real**, que es donde
aparecen: en el portátil donde se programó la pieza se ven perfectos. Se miden **pieza por pieza, con
cada una en el centro de la pantalla**. Antes se medía todo al volver arriba, y como las piezas se
desmontan al salir de vista, solo se medían las primeras.


Si marca un hueco vacío que en el navegador sí se ve, comprueba que no lo esté mirando desde otra
posición de scroll: el sitio desmonta las piezas al salir de pantalla **a propósito**, y esa es la
conducta correcta.

## `auditar.mjs` — los presupuestos

Se leen de `presupuestos.json` y se miden en dos escenarios: escritorio y un móvil de gama baja
(CPU ×4, 3G rápida).

| Presupuesto | Si se incumple |
|---|---|
| `js_critico_kb` | Ha entrado algo en la carga inicial que no debería. Mira si falta un `import()` dinámico. Three.js va aparte a propósito: solo lo descarga quien abre una escena. |
| `lcp_ms` | Normalmente una imagen o una fuente bloqueando. |
| `cls` | Casi siempre un hueco sin reservar: todo contenedor de visualización debe tener su `aspect-ratio` **antes** de montarse. |
| `contextos_webgl_vivos` | Alguna escena no llama a `destruir()`, o lo llama sin `forceContextLoss()`. Ver la skill `escena-3d`. |
| `three_no_bloquea_pintado` | Three.js terminó de cargar antes del primer pintado: está en el camino crítico. |
| `scroll_fotogramas_lentos_pct` | El sitio va a tirones al recorrerlo. Busca quién mide cajas dentro del evento de scroll en vez de dentro de un `requestAnimationFrame`. El umbral es laxo a propósito: lo que caza multiplica los fotogramas largos, no los sube un poco. |

### Dos formas de medir mal, ya corregidas

- Los tamaños se leen de `request.sizes()`, **no** de `content-length`: esa cabecera no viene en
  respuestas con codificación por bloques, y entonces todo sale a cero y la auditoría pasa siempre.
- Exigir que Three.js **no aparezca** en la carga inicial es incorrecto si la portada tiene una
  escena: entonces se pide, y con razón. Lo que se exige es que no bloquee el primer pintado.

## Subir un presupuesto

Se puede, pero se deja escrito **por qué** en `presupuestos.json`, junto al valor. Un presupuesto
que sube en silencio cada vez que estorba no es un presupuesto.

## En befit

### La pasada completa, en este orden

```bash
npm run validar                       # tests, contenido, contraste AA, idiomas, movimiento
npm run carteles                      # SOLO si cambió visor.ts o algún movimiento desde la última vez
npm run build && npx vite preview --port 4173   # un solo preview
npm run capturar                      # 2 temas × 2 anchos
npm run alineacion                    # bloquea: centrados, carril, desbordes, nada tapado por la barra
npm run simular                       # bloquea: entreno en móvil hasta #/fin, maniquí visible
npm run etapas                        # bloquea: rótulos de la línea de tiempo
npm run auditar                       # presupuestos, también en las rutas 3D
```

**Carteles antes de compilar.** `carteles` escribe en `public/`, que solo entra en `dist/` al
compilar: después de regenerarlos hay que **recompilar** antes de capturar, o las capturas enseñan
los viejos (pasó tres capturas seguidas). Y se regeneran **después del último cambio de
`src/figura/visor.ts`**: material, luces, discos o encuadre cambian todos los carteles.

### Lo que mide `auditar` en la ficha

`presupuestos.json` → `rutas_3d`: la ficha normal (`#/f/sentadilla-barra`) y la ficha en modo
entreno (`?de=hoy&modo=entreno`). En cada una: fotogramas lentos con el 3D en marcha
(`fotogramas_lentos_3d_pct`, 35), **1 contexto WebGL vivo** allí y **0 al volver**. En entreno el
visor del ejercicio anterior se destruye al pasar al siguiente: dos contextos ahí es un `destruir()`
que falta. JS crítico ≤ 200 kB y sin crecer: lo nuevo va en trozos perezosos.

### Lo que NO mide ningún guion, y se mira

`capturar-sitio.mjs` no abre la hoja ni el panel, y nada comprueba los colores de la escena. Así que,
además de los guiones:

1. **Capturas de la ficha en sus estados**, en los dos temas: móvil 390×844 con la hoja **plegada**
   y **desplegada** (pantalla completa: Volver, flecha y estrella visibles), y web 1440×900 con el
   panel **recogido** (arranca así) y **abierto**. Una ficha con barra y discos, otra con máquina.
   En modo entreno, además, la hoja plegada con el recorrido y el descanso en marcha.
2. **Un solo acento.** En cada captura, lo único naranja es lo que se pulsa, el cursor de la línea de
   tiempo, el material de entreno (discos, mancuernas, kettlebell, rodillos) y el tinte/mapa
   muscular. El color de grupo, solo como **punto** junto al nombre. Botón de reproducir en pausa,
   neutro. Metal y acolchado, neutros.
3. **Escena:** degradado detrás del lienzo, suelo sin foco blanco, maniquí de yeso legible en claro
   y oscuro; disco delante del cuerpo como aro con la cámara de lado.
4. **Barra inferior** en móvil: oculta en la ficha fija, nada tapado por ella, táctiles ≥ 44 px
   (≥ 48 en las acciones principales). En web, sin cambios.

Las capturas se juntan en **una hoja de contacto** y las mira un subagente (sonnet o haiku), que
devuelve la lista de fallos en texto; no se revisan una a una en la conversación principal.

### Lo que el validador de movimiento deja pasar

Un rodillo de máquina despegado o en mal sitio pasa en verde si un solo vértice queda a menos de
1,5 cm (ver `figura-animada`). En la revisión a ojo de máquinas, mirar dónde apoya el rodillo.

### `etapas` intermitente

Si `npm run etapas` falla a veces en la misma ficha, se corre 10 veces sobre ella y se mira si es
el rótulo o la espera (fuentes o maqueta sin asentar); el arreglo va en `scripts/check-etapas.mjs`
o en las `etiqueta` del movimiento, **nunca** subiendo la tolerancia.

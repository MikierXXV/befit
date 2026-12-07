# Decisiones · befit comercial (encargo e-62a9dd)

Rama `comercial`, nunca `main`, sin push. Referencias de Migue: The Clay Gym y 3DFitOver50.
Este documento es la fuente de verdad del encargo: lo que está aquí no se vuelve a discutir; lo que
falte se añade aquí antes de implementarlo.

**Intocable:** nombre «befit», logo y colores de marca (naranja de `design/tokens.json`, fondo
`#0B0B0F`); las 124 fichas, las 6 rutinas, los movimientos de `content/movimientos/`, la PWA sin
conexión (`public/sw.js`: si se toca, se sube `VERSION`) y las seis reglas de `CLAUDE.md`.
`C:/Users/migue/plantilla-sitio` no se toca.

**Rama de salida: `comercial` sale de `muestra-movilidad` (5680ee6), no de `main`.** Decidido en la
revisión t-58889c (2026-12-04), mirado con `git log` de solo lectura:
- `main` (d324db4 = `origin/main`, lo publicado) tiene **104 fichas**; las **124** que este documento
  declara intocables solo existen en `muestra-movilidad`: 127 commits por delante, con las 20 de
  movilidad (fichas es/en, movimientos, carteles), arreglos en `validar-movimiento.mjs`, `cinematica.js`,
  `visor.ts`, `ficha.ts`, vistas y tests. `main` no tiene nada que no esté en ella (avance rápido).
- No está publicada ni subida (no hay `origin/muestra-movilidad`), pero sí revisada: `docs/qa-lote-movilidad.md`
  y `docs/qa-naturalidad-movilidad.md` dicen «se puede fusionar», y los últimos commits son correcciones
  que pidió Migue a ojo. Salir de `main` perdería ese trabajo o obligaría a fusionarlo dos veces.
- Consecuencias: `muestra-movilidad` **tampoco se toca** (se congela en 5680ee6; si recibe más
  commits, se llevan a `comercial` con merge, no rebase); y `comercial` no puede llegar a `main` sin
  arrastrar el lote de movilidad: si Migue rechazara la movilidad, habría que rehacer la rama. Eso lo
  decide él al aprobar la demo, no se resuelve aquí.

---

## 1. Estilo (cerrado)

| Decisión | Cómo se concreta | Dónde |
|---|---|---|
| **Escenario de estudio** | Fondo de la escena en degradado radial del tema (no plano), suelo circular con reflejo suave (material con `roughness` ~0,35 y una segunda luz rasante; **sin** `Reflector` ni render extra: duplicaría el coste por fotograma), dos focos (clave + contraluz) y la sombra de contacto que ya existe. | `src/figura/visor.ts` (luces, suelo) |
| **Maniquí de arcilla/yeso con algo de brillo** | Un mismo tipo y parámetros de material (`MeshPhysicalMaterial`, o `MeshStandardMaterial` con `roughness` 0,55 y `clearcoat` bajo) — **una instancia por pieza, como hoy**: `despejar()` cambia la opacidad de cada pieza por separado (`visor.ts` ~l. 482), así que no se comparte un único material — en tono yeso cálido; articulaciones un punto más oscuras. Los colores salen de tokens (`--maniqui-cuerpo`, `--maniqui-articulacion`), leídos con `colorDelTema`, no de la constante `COLOR`. | `visor.ts`, `design/tokens.json` |
| **Un solo acento: el de la marca** | El naranja de marca es el único color vivo: botones, cursor de la línea de tiempo, **material de entreno** (discos, mancuernas, kettlebell, rodillos de máquina) y el mapa muscular (papeles y grados en tres opacidades del mismo naranja). Metal y acolchado, neutros. Los acentos de grupo **se quedan en `grupos.json`** (los valida `reglas.json` y no se toca contenido) pero dejan de pintarse fuera de un punto pequeño junto al nombre del grupo. | tokens, `visor.ts`, `musculos.ts` vía CSS, `src/main.ts` (`acentoDe` y la variable `--acento-chip`/acento de ficha que fija la vista de ficha, ~l. 130, 331, 406, 449) |
| **Tipografía póster en títulos** | Títulos de ficha y de portada en mayúsculas, peso 800-900, interlineado 0,9-0,95, con Inter variable (ya servida; **no** se añade fuente nueva: peso y LCP). Ojo: hoy Newsreader es `fuentes.titulo` en `tokens.json` (Inter es `texto`), así que esto cambia la fuente de los títulos. Newsreader se mantiene solo donde siga habiendo un titular no póster; si no queda ninguno, se retira en F2 (no en la demo) y se corre `npm run metricas`. | `design/tokens.json` (`tipo.poster`), CSS de ficha y catálogo |
| **Ficha fija** | Móvil (< 720 px de contenedor): maniquí a pantalla casi completa y **panel inferior** fijo (hoja con asa, dos alturas: plegada = nombre + «N de M» + reps; desplegada = pasos, músculos, registro). Web: panel **lateral** derecho fijo de 360-400 px con lo mismo. «N de M» es la posición del ejercicio en la rutina/plan de hoy si se llega desde ahí, o dentro del grupo si se llega del catálogo; reps = `min–max` de la rutina o la `medida` de la ficha. | `src/estilos/figura.css` (`@container`; es el que importa `ficha.ts`. `src/figura/figura.css` no lo importa nadie: no se edita), `src/figura/ficha.ts` (solo maqueta), vista de ficha en `src/main.ts`/`src/app/` |
| **Tokens y AA** | Todo valor nuevo va primero a `design/tokens.json`/`tokens.css`; `check-contraste.mjs` en los dos temas, AA 4,5 también para el naranja sobre el panel. El tema oscuro manda (es el de marca); el claro no es una inversión. | `design/` |

Todo texto nuevo («N de M», «Serie», etiquetas del panel) va a `content/{es,en}/ui.json` con `t()`.

## 2. Musculatura: veredicto **PARCIAL**

**Qué hay.** El maniquí es `public/modelos/maniqui.glb` (Quaternius, CC0, 151 kB con meshopt), una
malla con piel sin anatomía. La musculatura vive en el mapa SVG de `musculos.ts` (`body-muscles`,
22 músculos nuestros → zonas). Y lo decisivo: **el validador usa la piel de esa misma malla**
(`scripts/lib/maniqui-node.mjs`, `validar-movimiento.mjs`: piel bajo el suelo, barra dentro de un
miembro, autocolisiones, apoyos). Agarres (`npm run agarre`) y carteles también dependen de ella.

**No (descartado): cambiar la malla por una anatómica o esculpida.** Otra geometría mueve la piel
varios centímetros: los 124 movimientos tendrían que revalidarse y muchos corregirse, recalibrar
todos los agarres y regenerar los 124 carteles; además otro rig rompe `prepararEsqueleto`. Un
modelo muscular decente pesa 1-5 MB (presupuesto actual 151 kB) y una textura normal de músculos
necesita UV que hay que comprobar y suma 300-700 kB. Es reescribir el proyecto.

**Sí (se hace), sin tocar geometría ni esqueleto:**
1. **Músculos trabajados sobre el maniquí 3D**, como tinte del material: al cargar, se calcula un
   atributo por vértice (región = hueso dominante de `skinIndex/skinWeight` + cara dominante de la
   normal en el espacio del hueso, en reposo: delante/detrás/dentro/fuera; «dentro» del muslo =
   aductores, que en la sentadilla son sinergistas) y el shader tiñe con el naranja de marca las regiones de los
   músculos `principal` (opacidad alta) y `sinergista` (baja). Cero kB de descarga, cero pasadas
   extra, la piel del validador idéntica. Es aproximado (muslo delante = cuádriceps, detrás =
   isquios; pecho/espalda/hombro/brazo igual); músculos sin región clara (serrato, oblicuos,
   flexores de cadera, sóleo frente a gemelo) se quedan solo en el mapa SVG. Interruptor en la ficha.
2. **Mapa SVG más correcto**: revisar `ZONAS` contra los trazados (p. ej. tibial anterior, aductores
   y romboides no existen o están fusionados) y documentar cada fusión, como ya se hace con
   romboides → trapecio medio. Sin cambiar el vocabulario de las fichas.

Coste WebGL: un `onBeforeCompile` sobre el material existente; mismo número de draw calls. Se mide
con `auditar` (`fotogramas_lentos_3d_pct` 35) antes y después.

## 3. Demo (fase 1)

**Ejercicio: `sentadilla-barra`.** Es el más reconocible, el único de `rutas_3d` en
`presupuestos.json` (la auditoría 3D ya lo mide), lleva el material de entreno más visible (barra y
discos, que pasan a naranja) y sale en las rutinas, así que tiene «N de M» real.

### Fichas de ejecución (en orden; cada una, un commit en `comercial`)

**D0 · Rama.** `git switch -c comercial muestra-movilidad` (decidido arriba; comprobar antes que
`muestra-movilidad` sigue en 5680ee6 y que el árbol está limpio salvo este documento, que entra como
primer commit de `comercial`) y `npm run validar` en verde como línea base. Anotar también el JS
crítico de la línea base (`auditar`): el QA de movilidad lo dejó en 196,6 de 200 kB. Guardar capturas «antes» (`npm run capturar`) en
`capturas/antes/`.

**D1 · Tokens.** Ficheros: `design/tokens.json`, `design/tokens.css`. Añadir `maniqui.cuerpo`,
`maniqui.articulacion`, `escena.fondo_centro`, `escena.fondo_borde`, `escena.suelo`,
`entreno.implemento` (= acento de marca), `tipo.poster` (peso, interlineado, tamaños clamp) y
`panel.*` (ancho lateral, alturas de la hoja), en los dos temas. *No tocar:* colores de marca
existentes, acentos de grupo. *Acepta si:* `npm run validar` (contraste AA) pasa.

**D2 · Escenario y material.** Fichero: `src/figura/visor.ts` (y nada de `cinematica.js`). Luces
clave + contraluz, suelo con reflejo suave, fondo en degradado (CSS detrás del canvas con
`alpha: true`, no geometría), material yeso, implementos con `entreno.implemento`. Respetar: `?cartel`
sin suelo, `?sombras=0`, `despejar()` y `destruir()`. *No tocar:* geometría de implementos,
encuadre. *Acepta si:* hoja de `sentadilla-barra` igual de legible; `auditar` sin regresión
(contextos vivos = 1, fotogramas lentos 3D ≤ 35 %).

**D3 · Tinte muscular.** Ficheros: `src/figura/visor.ts`, `src/figura/ficha.ts` (pasa
`ficha.musculos` al visor), nuevo `src/figura/regiones.js` (puro: hueso+normal → región; con test en
`tests/regiones.test.mjs`). Todo en el trozo perezoso del visor (el que ya carga Three.js), nunca en
el JS crítico. *Acepta si:* en la sentadilla se tiñen cuádriceps y glúteo (alto) y aductores (bajo);
sóleo no se tiñe (solo mapa, ver §2) y no cuenta como fallo; en la lateral no se tiñe nada que no
trabaje; el test pasa; JS crítico igual que en D0.

**D4 · Ficha fija.** Ficheros: `src/estilos/figura.css` (y `src/estilos/app.css` si toca: su tope
del hueco reservado tiene que coincidir con el del lienzo, lo dice su comentario ~l. 596),
`src/figura/ficha.ts` (solo marcado), vista de ficha (`src/main.ts`, `src/app/`), `content/{es,en}/ui.json`.
Calcular «N de M» desde la ruta (de dónde se llegó) va en una función pura con test en `src/app/`,
no dentro de la vista. Con margen de 3 kB en el JS crítico, lo nuevo de la vista se mide: si no cabe,
se para y se avisa al jefe, no se sube el presupuesto. Panel inferior en móvil, lateral en web,
«N de M» + reps, título póster. Mantener la línea de tiempo con rótulos (`npm run etapas`) y el
registro de series. *Acepta si:* nada se pisa ni desborda (`alineacion`), objetivos táctiles ≥ 44 px,
el panel no tapa el maniquí plegado.

**D5 · Comprobar y preparar la vista previa.** `npm run build`, `npx vite preview --port 4173`,
`npm run carteles` **solo** si D2 cambió el aspecto de los carteles (en la demo, no: se deja para
F4) y `npm run alineacion`, `simular`, `etapas`, `auditar`, `capturar`; skill `auditar-sitio` para
interpretarlos. Capturas de móvil (390×844) y web (1440×900), claro y oscuro, de
`#/f/sentadilla-barra`, a `capturas/demo/` en una hoja de contacto.

**Vista previa para Migue:** en la rama `comercial`, `npm run build && npx vite preview --port 4173`
y abrir `http://localhost:4173/#/f/sentadilla-barra` (base `/` en local). En el móvil, misma red:
`npx vite preview --port 4173 --host` y la IP del PC. Un solo proceso de preview: la RAM va justa.

## 4. Lista de comprobación del QA (demo y final)

- [ ] Rama `comercial` salida de `muestra-movilidad` (5680ee6); `main` y `muestra-movilidad` sin cambios; sin push.
- [ ] JS crítico no crece respecto a la línea base de D0 (margen ~3 kB sobre 200).
- [ ] Marca intacta: nombre, logo, icono, `theme_color`, naranja.
- [ ] `npm run validar` verde (tests, contenido, contraste AA en dos temas, idiomas, movimiento).
- [ ] `npm run build` sin errores de `tsc`.
- [ ] 124 fichas (+ las nuevas en F5) y 6 rutinas (+ nuevas) en es y en; mismo número por idioma.
- [ ] Ningún texto visible fuera de `ui.json` (`check-idiomas`).
- [ ] Ningún color/tamaño suelto en CSS: todo de tokens.
- [ ] Un solo acento vivo en pantalla; material de entreno en naranja; acentos de grupo solo como punto.
- [ ] Escena: suelo con reflejo, focos, maniquí yeso; legible en claro y oscuro.
- [ ] Tinte muscular coincide con `principal`/`sinergista` de la ficha y con el mapa SVG.
- [ ] Ficha: panel inferior en móvil y lateral en web; «N de M» y reps correctos desde rutina y desde catálogo.
- [ ] `alineacion`, `simular`, `etapas` pasan (bloquean).
- [ ] `auditar`: JS crítico ≤ 200 kB, LCP ≤ 2,5 s, CLS ≤ 0,1, 1 contexto WebGL vivo y 0 al volver, fotogramas lentos 3D ≤ 35 %.
- [ ] `capturar`: 0 errores mudos, sin desbordes, sin rótulos recortados, táctiles ≥ 44 px, 2 temas × 2 anchos.
- [ ] PWA: instalada, abre sin conexión; si cambió `sw.js`, `VERSION` subida.
- [ ] Carteles regenerados **y luego recompilado** antes de capturar (F4/F6).
- [ ] Datos del visitante: favoritos, series y rutinas propias siguen ahí tras actualizar (no se toca la clave de `localStorage`).
- [ ] Lector de pantalla: canvas con `aria-label`, mapa con nombres en el idioma, pasos de `ejecucion` suficientes solos.
- [ ] Capturas antes/después adjuntas para Migue.

## 3b. Demo aprobada (04-12, Migue: «perfecto, procede») · ajustes decididos

- **Web: el panel lateral arranca RECOGIDO** y aparece con la flecha o al hacer scroll hacia abajo
  sobre la ficha. Recogido deja ver el maniquí a todo el ancho.
- **El disco cercano se queda como está, sin aro.**
- **Móvil: con la hoja desplegada, la cámara se acerca un poco** para que el maniquí se vea mayor
  en el hueco que queda (solo distancia de cámara; el encuadre del ciclo no cambia).

## 3c. Demo vista en el móvil (05-12, Migue) · E1b, sustituye lo que choque de §3b y §8 E1

- **El disco cercano se ve en todas las vistas**, opaco y en el naranja de marca; el material de
  entreno ya no se despeja nunca (el metal y el acolchado siguen velándose).
- **Móvil: la hoja desplegada ocupa toda la pantalla** (Volver, flecha, estrella y título arriba; el
  contenido con su scroll). Tirando hacia abajo con el texto ya arriba del todo se repliega. Con eso
  desaparecen el acercamiento de cámara y los controles en una fila de la hoja a media altura.

## 3d. Disco como aro (05-12, Migue) · E1c, sustituye «sin aro» de §3b

- **Con la cámara de lado, el disco que queda delante del cuerpo es un aro:** solo el borde (15 % del
  radio), opaco y naranja. El del otro lado, y las vistas de frente y tres cuartos, macizos. Vale
  para barra y mancuernas.
- **E1d (05-12):** con algún aro delante, el disco del otro lado no se pinta (sin ninguno, se queda);
  el aro mide como mínimo 22 mm (la mancuerna se leía como un hilo); y de lado el encuadre cuenta la
  altura de los discos, así que se aleja lo justo cuando van por encima del cuerpo (press de banca).

## 5. Fases 2 y 3 (esbozo original; el detalle que manda está en §8)

**Fase 2 · Aspecto comercial en todo el sitio + modo entreno (t-5a535e)**
1. Catálogo: tarjetas con cartel grande, título póster, punto de grupo; filtros como chips.
2. Carteles: regenerar los 124 con el escenario nuevo (`npm run carteles`, luego recompilar).
3. Portada / «Hoy»: cabecera póster y el plan del día como lista de tarjetas.
4. Modo entreno móvil: desde «Hoy» o una rutina, la ficha fija encadena ejercicios («N de M»,
   siguiente/anterior), registro de la serie en el panel y temporizador de descanso (`descanso.ts`)
   integrado; pantalla encendida (`pantalla.ts`).
5. Rutinas, Progreso y Tus datos con los mismos tokens y panel.
6. Tinte muscular en todas las fichas; revisar a ojo las 16 familias en una hoja de contacto.
7. Actualizar `CLAUDE.md` (el acento del grupo deja de ser el del mapa).

**Fase 3 · Más contenido (t-4561dd): 14 ejercicios y 3 rutinas.**

> **Corregido en la revisión t-58889c:** la lista anterior repetía ejercicios que ya están en
> `muestra-movilidad`: `estiramiento-pectoral-esquina`, `estiramiento-dorsal-nino`,
> `estiramiento-gemelo-pared`, `estiramiento-cuadriceps-de-pie`, `estiramiento-flexor-cadera`,
> `estiramiento-trapecio-superior` y `estiramiento-elevador-escapula` (cuello lateral), `gato-camello`;
> y en core `bicho-muerto` (dead bug), `perro-pajaro` (bird dog), `plancha-lateral`, `hollow-hold`
> y `press-pallof`. Hacerlos otra vez era trabajo doble. Los candidatos de abajo son solo los que no
> existen; el ejecutor vuelve a comprobarlo con `ls content/es/fichas` antes de escribir ninguno, y
> una variante (hollow rock, pallof con giro) entra solo si el gesto es distinto, no como copia.

- **8 estiramientos** (movilidad tiene 20, casi todos de suelo o de pie para tren inferior): tríceps
  por encima de la cabeza, dorsal colgado o en espaldera, pectoral en marco de puerta a 90/90 solo si
  se distingue de la esquina (si no, otro), bíceps/antebrazo en pared, rotadores de hombro con toalla,
  sóleo (gemelo con rodilla flexionada), lateral de tronco de pie, cuello en flexión/rotación (el lateral
  ya está). La lista definitiva la cierra el `investigador-de-tema` con fuentes.
- **6 de core** (core tiene 15): rueda abdominal, hollow rock, pallof con giro (o press pallof
  arrodillado), plancha lateral con elevación de pierna, copenhagen, mountain climber lento; mismas
  condiciones.
- **3 rutinas de 15 min**: movilidad diaria, core exprés, estiramiento post-entreno; con fuentes y
  `matices`, gemelas es/en.
- **Flujo del maniquí por ejercicio** (CLAUDE.md §Al añadir una ficha): fichas es+en en un commit
  previo → un agente `animador-de-movimiento` por ejercicio en su worktree y puerto → `validar`
  (48 fotogramas, sin listas de pendientes nuevas) → `npm run hoja <id>` y **mirarla** (subagente
  con hoja de contacto) → `agarre <id>` solo si hay barra/asas → al juntar, `orden`, carteles,
  recompilar, `etapas`, `capturar`. Al recoger: quitar el enlace `node_modules` antes de
  `git worktree remove`. `revisor-de-contenido` sobre las 14 fichas y 3 rutinas.

## 6. Skills a adaptar (copias en `befit/.claude/skills/`, hoy no existe la carpeta)

Se copian las cuatro de la instalación global a `befit/.claude/skills/<nombre>/` y solo se edita la
copia; la plantilla y las globales no se tocan.
- **sistema-visual**: un único acento de marca (los de grupo como punto), tokens de escena/maniquí/panel y `tipo.poster`, AA también del naranja sobre el panel.
- **escenografia**: añadir la «escena de estudio» (focos, suelo con reflejo, fondo en degradado detrás del canvas) y la ficha fija con panel inferior/lateral como patrones de befit.
- **figura-animada**: material yeso por tokens, tinte muscular por regiones (qué músculos se ven en 3D y cuáles solo en el mapa) y aviso de que la malla no se cambia porque la usa el validador.
- **auditar-sitio**: añadir a la pasada las capturas de ficha en móvil/web con panel plegado y desplegado, el chequeo de «un solo acento» y el de 0 contextos al volver de la ficha.

Ojo: una skill de proyecto con el mismo nombre que una global la sustituye en befit. Es lo que se
quiere, pero las copias se hacen **una vez**, en F2, y después de cerrar la demo (si se copian antes,
cada ajuste de la demo se escribe en dos sitios).

## 7. Revisión t-58889c (2026-12-04) · qué se cambió

- Rama de salida decidida: `muestra-movilidad`, con el porqué (bloque bajo «Intocable»); D0 y QA al día.
- `aplicarAcento` no existe: el acento de grupo lo pone `acentoDe` en `src/main.ts`.
- El CSS de la ficha es `src/estilos/figura.css`; `src/figura/figura.css` es un fichero muerto.
- Material yeso: una instancia por pieza, porque `despejar()` cambia opacidades por pieza.
- Tipografía: Newsreader es hoy la fuente de títulos; el cambio a Inter póster se dice explícito.
- Tinte: «dentro» del muslo como región, para que los aductores del criterio de aceptación existan;
  sóleo fuera del criterio.
- JS crítico a 196,6/200 kB: línea base en D0, tinte en el trozo perezoso, «N de M» puro y medido.
- Fase 3: 12 de los 14 candidatos ya existían o eran variantes de uno existente (solo tríceps y rueda
  abdominal eran nuevos); lista sustituida por ejercicios que no están.
- Skills: se copian en F2, no antes.
- Sin riesgos nuevos para las 124 fichas, la PWA ni los movimientos: ninguna ficha toca
  `content/movimientos/`, `cinematica.js`, la malla ni `sw.js`. `main` y `plantilla-sitio` no se tocan.

## 8. Fase 2 · fichas de ejecución (t-4e5fd7, 2026-12-04)

Reglas para todas: rama `comercial`, un commit por ficha, sin push. Texto nuevo a `ui.json` es+en con
`t()`; valores nuevos a `design/tokens.json`/`tokens.css`. **Presupuesto:** JS crítico en 197,5/200 kB:
nada nuevo entra en el JS crítico; va en trozos perezosos con `import.meta.glob` (el patrón que ya
usan `main.ts:35` para `figura/ficha.ts` y `vistas/progreso.ts:27` para `musculos.ts`). Cada ficha
anota en su commit el JS crítico de `auditar` antes y después; si sube, se para y se avisa al jefe.
Comprobación mínima de cada ficha de código: `npm run validar` y `npm run build`; las visuales,
además, `npx vite preview --port 4173` (un solo preview) y lo que diga la ficha.

**E0 · Hacer sitio en el JS crítico.** Hoy `main.ts` importa en estático todas las vistas
(`calendario`, `datos`, `hoy`, `progreso`, `rutinas`, `registro`: ~85 kB de fuente). Pasar a
`import.meta.glob` perezoso las que no pinta la primera pantalla: `calendario`, `datos`, `progreso`,
y `montarEditor`/`montarCompartida` de `rutinas` (sacarlas a `vistas/rutinas-editor.ts`). `hoy` y
`registro` se quedan si están en la primera pantalla; medirlo, no suponerlo. `pintarVista` pasa a
`async` con el mismo «último gana» que ya usa `pintarFicha` (si la ruta cambió mientras cargaba, no
pinta). *Ficheros:* `src/main.ts`, `src/app/vistas/rutinas.ts` (+ `rutinas-editor.ts`). *No tocar:*
la lógica de las vistas, `sw.js` (los trozos nuevos ya los precachea por el manifiesto del build;
comprobar que sí, y si no, subir `VERSION`). *Acepta si:* JS crítico ≤ 190 kB; `capturar` 0 errores
mudos; `simular` pasa; la app abre sin conexión en cada vista (preview + DevTools offline). **Va
primera y sola**: todas las demás tocan `main.ts` o necesitan el margen.

**E1 · Ficha: ajustes de la demo.** (a) Web: panel lateral recogido al entrar, se abre con la flecha
o con scroll hacia abajo sobre la ficha (un `wheel`/`scroll` con umbral, sin secuestrar el scroll de
la página cuando ya está abierto) y se recoge con la flecha; estado en `sessionStorage` con
try/catch, no en los datos del visitante. (b) Móvil: «Volver» y la estrella quedan SIEMPRE visibles y
pulsables (≥ 44 px), también con la hoja desplegada, sin taparse con la hoja (ocultarlas dejaba al
móvil sin salida); y con la hoja desplegada la cámara se acerca: el visor
expone `acercar(factor)` (distancia de cámara × factor, 1 = la de hoy; ~0,85 desplegada) que la
ficha llama al cambiar de altura; animado con la duración de movimiento de los tokens y sin animar
con `prefers-reduced-motion`. (c) En pausa el botón de reproducir deja de ser naranja (neutro del
tema); el naranja solo mientras reproduce. *Ficheros:* `src/estilos/figura.css`, `src/app/panel.ts`,
`src/figura/ficha.ts`, `src/figura/visor.ts` (solo `acercar`), `pintarFicha` en `src/main.ts`,
`ui.json`. *No tocar:* encuadre del ciclo, `cinematica.js`, disco cercano (se queda sin aro).
*Acepta si:* `alineacion`, `simular`, `etapas` pasan; capturas 390×844 plegada/desplegada y
1440×900 recogido/abierto, en los dos temas, a una hoja de contacto revisada por un subagente;
`auditar`: 1 contexto vivo, 0 al volver.

**E2 · Minimapa muscular delante/detrás.** En la hoja plegada (móvil) y en la cabecera del panel
(web), dos siluetas pequeñas (frente y espalda, ~56 px de alto) con solo los `principal` en el
naranja; tocarlas despliega la hoja hasta el mapa completo. Reutiliza `dibujar` de
`src/figura/musculos.ts` con una opción `compacto` (sin alternativa textual duplicada: el
`aria-label` dice «Trabaja: …» con los nombres del idioma; el mapa grande sigue siendo el completo).
Vive en el trozo de la ficha, que ya es perezoso. *Ficheros:* `musculos.ts`, `ficha.ts`/`panel.ts`,
`figura.css`, `ui.json`. *No tocar:* `ZONAS` ni el vocabulario de músculos. *Acepta si:* coincide
con el mapa grande y con el tinte en 5 fichas de familias distintas; táctil ≥ 44 px; `alineacion`.
*Hecho (05-12):* `pintarMinimapa` en `musculos.ts` (mismo `dibujar`, `compacto`); botón `.minimapa` en la cabecera de la hoja, montado desde `ficha.ts` (46×56 px). Al tocarlo despliega la hoja y baja al mapa. Con el panel web recogido la cabecera está oculta, así que se ve al abrirlo.

**E3 · Estilo en catálogo (índice) y portada.** Tarjetas con cartel grande, nombre en `tipo.poster`,
punto de grupo (el acento de grupo solo ahí), filtros como chips desplazables en una fila; cabecera
póster en la portada. Retirar Newsreader si ya no queda ningún titular que la use (quitar la fuente
de `index.html`/CSS y del precache, `npm run metricas`). *Ficheros:* `pintarCatalogo` en `main.ts`,
`src/estilos/app.css`, `sitio.css`, `design/tokens.*`, `ui.json`. *No tocar:* `rutas.ts` (búsqueda y
filtros siguen en el fragmento), carteles (se regeneran en E8). *Acepta si:* `capturar` en 2 temas ×
2 anchos sin desbordes ni rótulos recortados; LCP ≤ 2,5 s y CLS ≤ 0,1 en `auditar` (el cartel
grande es el candidato a LCP: `width`/`height` puestos y `loading="lazy"` salvo la primera fila).

**E4 · Rutinas: portada «N min • N ejercicios • material» y estilo de rutinas, Hoy, Progreso y Tus
datos.** Función pura `resumenDia(dia, fichaPorId)` en `src/app/rutinas.js` → `{minutos, ejercicios,
material}` con test en `tests/rutinas.test.mjs`. Minutos: por ejercicio, `series ×` trabajo (medida
`tiempo`: `max` s; `reps`: `max × 3 s`) `+ (series − 1) ×` `descansoDe` de la ficha `+ 30 s` de
cambio; redondeado al minuto. Material: unión de `material` de las fichas sin `ninguno`, en el orden
del día, con su nombre de `ui.json` (si `material` no tiene nombres traducidos ahí, se añaden). Se
pinta en la cabecera de `montarRutina`, en las tarjetas de `montarListaRutinas` y en la tarjeta de
«Hoy». El resto de vistas, mismos tokens, título póster y tarjetas que E3. *Ficheros:*
`src/app/rutinas.js`, `tests/rutinas.test.mjs`, `src/app/vistas/{rutinas,hoy,progreso,datos}.ts`,
`app.css`, `ui.json`. *No tocar:* contenido de rutinas, `datos.js`, la clave de `localStorage`.
*Acepta si:* test pasa con un día de reps y uno de tiempo; `capturar` sin errores; los minutos de
las 6 rutinas anotados en el commit para que Migue los vea razonables.

**E5 · Móvil: barra inferior y botones para el pulgar.** Bajo 720 px, la navegación (hoy en
`.barra` arriba, `app.css:51`) pasa a una barra inferior fija con 4-5 destinos e iconos de
`iconos.ts`, con `env(safe-area-inset-bottom)`; arriba queda solo el título y el menú. Las acciones
principales de cada vista (anotar serie, empezar rutina, siguiente) en el tercio inferior, ≥ 48 px.
Convivencia: en la ficha fija la barra inferior **se oculta** (manda la hoja); la barra de descanso
de `descanso.ts` se apila encima de la hoja o de la barra inferior, nunca debajo; `scroll-padding`
y el hueco inferior de `#app` igual al alto de la barra (token). *Ficheros:* `app.css`, `figura.css`,
`src/main.ts` (marcado de la barra), `iconos.ts` si falta un icono, `tokens.*`. *No tocar:*
`descanso.ts` salvo su posición en CSS. *Acepta si:* `alineacion` (nada tapado por la barra),
`simular`, `capturar` móvil sin táctiles < 44 px; en web nada cambia.

**E6 · Modo entreno.** Se entra desde «Hoy» o desde un día de rutina con «Empezar» y es la ficha
fija con el `de=` que ya existe (`posicion.js`), más `modo=entreno` en la ruta (`rutas.ts`). Se parte
en tres, en orden:
- **E6a · Recorrido.** Lógica pura nueva `src/app/entreno.js` (con `tests/entreno.test.mjs`):
  dado el día y las series anotadas hoy, qué ejercicio y qué serie tocan, anterior/siguiente, y si
  está terminado. En la hoja plegada: «3 de 5», barra de progreso por ejercicios (segmentada) y
  botones anterior/siguiente grandes; `mantenerEncendida('entreno', true)` mientras dure y `false`
  al salir. Todo en un trozo perezoso `src/app/entreno/` que solo carga con `modo=entreno`.
- **E6b · Temporizadores.** Al anotar una serie arranca el descanso (`iniciarDescanso` de
  `descanso.ts`, con `descansoPara`). En fichas de `medida: tiempo`, temporizador de la serie
  (cuenta atrás de `max` s, cuenta con la hora de fin como `descanso.ts`, aviso con `avisos.ts`) que
  al acabar propone anotarla; en reps, contador de serie «Serie 2 de 3». Sin texto en el código.
- **E6c · Pantalla final.** Al acabar el último ejercicio, `#/fin?de=…`: series hechas, tiempo
  total, mejor serie del día (de `calculos.js`, sin lógica nueva salvo lo que falte, pura y con
  test) y «Volver a Hoy». Sin confeti ni animación que no se pueda quitar.
*Ficheros:* `src/app/entreno.js`, `src/app/entreno/*`, `rutas.ts`, `pintarFicha` en `main.ts`,
`figura.css`, `app.css`, `ui.json`, tests. *No tocar:* `datos.js` (las series se guardan como hoy),
`sw.js` salvo que haya ruta nueva que precachear. *Acepta si:* tests; `simular` ampliado con un
recorrido de entreno completo (3 ejercicios, una serie cada uno, hasta la pantalla final) y sigue
bloqueando; `auditar` con la ficha en modo entreno: 1 contexto vivo al encadenar ejercicios (el
anterior se destruye) y 0 al salir.

**E7 · Revisión a ojo de las 124 y el etapas intermitente.** (a) Hoja de contacto por familia (16)
con un fotograma por ficha en la ficha real: disco, mancuernas, kettlebell, máquinas en naranja,
sombra y tinte muscular coherentes; la mira un subagente y devuelve la lista de fallos. Arreglos solo
en `visor.ts`/tokens; si un fallo es de movimiento, se anota para un `animador-de-movimiento`, no se
toca aquí. (b) `npm run etapas` falla a veces en `plancha-toque-hombro`: correrlo 10 veces sobre esa
ficha, ver si es el rótulo o la espera (fuentes o maqueta sin asentar); el arreglo va en
`scripts/check-etapas.mjs` (esperar `document.fonts.ready` y dos `requestAnimationFrame`) o en la
ficha de rótulos si es real, **nunca** subiendo la tolerancia. *Acepta si:* 10 de 10 seguidas.

**E8 · Carteles.** Después de E1-E7 (último cambio de `visor.ts`): `npm run carteles`, **recompilar**,
`capturar`. Los 124 (y los de F3 que ya estén) con el naranja nuevo. *Acepta si:* el generador no da
ninguno por vacío y la hoja de contacto del catálogo se ve uniforme.
*Diagnóstico de E5d (carteles desvaídos en claro: Puente, Plancha):* viene de la **generación de
carteles**, no de `visor.ts`. Son PNG transparentes de septiembre, de 308×174 o 206 (los de E7d son
de 308×308), sin implementos oscuros. Con `?cartel` el maniquí yeso va sin suelo ni sombra y su
luminancia media es ~0,70 sobre la tarjeta #FFF del claro: apenas contrasta (en oscuro sí). Al
regenerar, todos al mismo formato, y mirar la hoja de contacto **en claro**. Si sigue pálido,
valorar `--fondo-hundido` en la tarjeta del claro o un sombreado más oscuro solo en el cartel.

**E9 · Skills de proyecto.** Copiar `sistema-visual`, `escenografia`, `figura-animada` y
`auditar-sitio` de las globales a `befit/.claude/skills/<nombre>/` y editar solo la copia con lo de
§6, más lo aprendido en E1-E6 (hoja/panel, `acercar`, modo entreno, barra inferior). *No tocar:*
las globales ni `plantilla-sitio`. *Acepta si:* cada copia nombra ficheros que existen (Grep) y no
contradice este documento.

**E10 · CLAUDE.md y QA final.** Actualizar `CLAUDE.md` (mapa: `entreno.js`, `entreno/`,
`rutinas-editor.ts`; el acento de grupo ya no es el color del mapa) y pasar la lista de §4 entera.

### Orden y paralelo

1. **E0** sola.
2. En paralelo: **E1** (ficha) ∥ **E4** (rutinas.js y vistas sin `main.ts`) ∥ **E7b** (script).
3. Tras E1: **E2** (panel) ∥ **E3** (`pintarCatalogo` y `app.css`). E2 y E3 no comparten fichero
   salvo `ui.json`: reclamarlo solo al escribir.
4. Tras E3: **E5** (`app.css`, barra).
5. Tras E1 y E5: **E6a → E6b → E6c** (en serie: comparten la hoja y `entreno.js`).
6. **E7a** en cualquier momento tras E1 (solo mira; sus arreglos a `visor.ts` antes de E8).
7. **E8** cuando no quede cambio de `visor.ts` pendiente; **E9** tras E6; **E10** al final.

## 9. Fase 3 · lista definitiva (comprobada contra `content/es/fichas`, 2026-12-04)

Criterio: entra si no hay ficha con ese gesto. Descartadas por variante de una existente:
pectoral en marco de puerta (= `estiramiento-pectoral-esquina`), sóleo con rodilla flexionada
(= `rodilla-a-la-pared-tobillo`), cuello en flexión/rotación (= `estiramiento-elevador-escapula`),
hollow rock (= `hollow-hold` balanceándose), pallof con giro y arrodillado (= `press-pallof`),
plancha lateral con elevación de pierna (= `plancha-lateral`), isquios de pie (=
`estiramiento-isquios-tumbado`), antebrazo de pie (= `estiramiento-muneca-cuadrupedia`).
**Rueda abdominal: fuera de la fase 3** porque necesita un implemento nuevo (rueda que rueda por el
suelo: `cinematica.js`, visor y validador); si Migue la quiere, es un encargo aparte (jefe, con
`necesita_humano`). Rotadores con toalla, igual (no hay implemento toalla).

**Estiramientos (grupo `movilidad`), 5:**
| id | Gesto | Implemento |
|---|---|---|
| `estiramiento-triceps-cabeza` | Codo arriba, mano a la espalda, la otra empuja el codo | ninguno (vigilar mano en cabeza: autocolisión) |
| `estiramiento-dorsal-colgado` | Colgado pasivo de la barra, hombros relajados | `barra` alta, como `dominadas` (`agarre <id>`) |
| `estiramiento-biceps-pared` | Brazo extendido atrás, palma en la pared, giro del tronco | `pared` |
| `estiramiento-lateral-tronco` | De pie, brazos arriba, inclinación lateral | ninguno |
| `estiramiento-cobra` | Boca abajo, se empuja con las manos y se extiende la columna, pelvis en el suelo | ninguno |

**Core (grupo `core`), 5:**
| id | Gesto | Implemento |
|---|---|---|
| `plancha-oso` | Cuadrupedia con rodillas a 3 cm del suelo, isométrica | ninguno |
| `mountain-climber-lento` | Plancha alta llevando rodilla al pecho, alterno y controlado | ninguno |
| `plancha-inversa` | Boca arriba sobre manos y talones, cadera alineada | ninguno |
| `plancha-copenhagen` | Plancha lateral con la pierna de arriba en el banco | `banco` (apoyo `"con": "pies"`) |
| `lenador-polea` | Rotación diagonal de alta a baja con la polea | polea (como `face-pull`/`curl-polea`) |

**Ficha piloto: `plancha-oso`.** Estática, sin implemento, parte de una pose de cuadrupedia que ya
existe (`perro-pajaro`, `rotacion-toracica-cuadrupedia`) y entra en «core exprés»: prueba el flujo
entero (fichas es+en → movimiento en worktree → validar → hoja mirada → cartel → `orden` →
`etapas` → `revisor-de-contenido`) con el menor riesgo. Tras ella, las otras 9 con un
`animador-de-movimiento` cada una, en tandas de 3 (la RAM va justa: un preview por agente).

**3 rutinas de 15 min** (gemelas es/en, con fuentes y `matices`; minutos con `resumenDia` de E4,
entre 13 y 17). Ids y esqueleto; el contenido final lo cierra el `investigador-de-tema`:
- `movilidad-diaria`: `gato-camello`, `rotacion-toracica-cuadrupedia`, `noventa-noventa-cadera`,
  `estiramiento-flexor-cadera`, `rodilla-a-la-pared-tobillo`, `deslizamientos-pared`,
  `estiramiento-lateral-tronco`.
- `core-expres`: `plancha-oso`, `bicho-muerto`, `plancha-lateral`, `mountain-climber-lento`,
  `hollow-hold`, `press-pallof`.
- `estiramiento-post-entreno`: `estiramiento-cuadriceps-de-pie`, `estiramiento-isquios-tumbado`,
  `estiramiento-piriforme-figura-4`, `estiramiento-pectoral-esquina`, `estiramiento-dorsal-nino`,
  `estiramiento-triceps-cabeza`, `estiramiento-cobra`.
Una rutina no puede referenciar fichas que aún no existen: cada una se escribe cuando sus fichas
nuevas estén juntadas en `comercial` (la de movilidad y la de post-entreno pueden salir antes
con existentes en el hueco y cambiarse después, pero mejor una sola vez).

**Piloto hecho (t-32c61f, 07-12) · lo aprendido para las otras 9:**
- Commits: 4ae7f3c (fichas + `orden`), 7e7e5d8 (revisor), 6aef66d (movimiento). Plancha-oso en
  `orden` 5 de core (tras perro-pajaro); se corren +1 las de detrás en es **y** en (un script que
  cambia solo la línea `"orden"`, diff de 1 línea por fichero).
- Tiempos: fichas + fuente ~15 min; animador 2 pasadas de ~18 min (la primera hoja salió mal);
  revisor ~1 min; validar + build aparte + `etapas` ~5 min. Total ~1 h 15 min.
- **Etiquetas de etapa:** solo valen las que ya existen en `ui.json` (`figura.etapas`). Una
  inventada («aguanta») rompe `check-idiomas` y con él el `npm run build` de TODOS, aunque el
  movimiento esté sin commitear: se lee del árbol. Dile al animador que use las existentes
  (`inicio`, `sostener`…) o añade antes la clave en es y en.
- **El validador no ve manos flotando:** solo mira piel BAJO el suelo. Las cuadrupedias heredadas
  (perro-pajaro, rotacion-toracica) llevan muñeca a 0,09 con `mano_plana` y la palma a ~4 cm del
  suelo (sin medir en ellas: revisar). Pide al animador que mida la holgura palma-suelo con posado.
- **Brazo recto = objetivo de muñeca al alcance exacto**: fuera de alcance falla («faltan 1-2 cm»),
  dentro dobla el codo. Con respiración, el hombro se mueve ~1,4 cm y el codo se dobla: objetivo
  por pose o respiración baja (0,002). Para subir el hombro se inclina el tronco, no se sube la
  cadera (que arrastra la rodilla).
- Con apoyo en los dedos del pie, el tobillo de perro-pajaro (0,17) da dorsiflexión > 40°: 0,20.
- La hoja no enseña 3 cm (≈6 px): las alturas pequeñas se miden con posado, no se miran.
- Mirar la hoja con un subagente, pidiéndole la vista FRONTAL: la primera pasó el validador con
  codos en paréntesis y manos por fuera de los hombros, y solo se vio de frente.
- Revisor de contenido: casi seguro objeta (a) un estudio de una postura parecida citado como si
  midiera la del ejercicio, (b) «mucho más» sin tamaño de efecto, (c) recomendaciones que el
  estudio no prueba y (d) el manual NSCA genérico si no trata el ejercicio. Escribir ya con esa
  cautela. Para la plancha del oso no hay EMG revisado por pares: queda una sola fuente indirecta.
- Sin worktree basta para una ficha sola; `etapas` con build en carpeta aparte
  (`vite build --outDir <scratch>` + `vite preview --outDir … --port 4181`) para no pisar el
  `dist/` ni el 4173 de otro agente. Cartel: E8.

**Orden F3 respecto a F2:** el piloto puede empezar ya (no toca `src/`); los carteles de F3 se
generan en E8 o después; las rutinas, tras E4 (para medir los minutos) y tras sus fichas.

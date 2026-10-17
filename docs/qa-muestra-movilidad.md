# QA visual de la muestra de movilidad

Rama `muestra-movilidad`, build de `npm run build` (validar + tsc + vite pasan). Textos aún sin cerrar
(revisión de rigor en curso): esto es solo lo visual. Capturas en `capturas/muestra-movilidad/`
(rutas relativas a esa carpeta).

## Cómo verla

- Build servido (lo que se capturó): `npm run build && npx vite preview --port 4173` → http://localhost:4173/#/muestra
- Desarrollo: `npm run dev` → http://localhost:5173/#/muestra (puerto por defecto de Vite)
- Las fichas: `#/f/estiramiento-cruzado-hombro`, `#/f/libro-abierto-toracico`,
  `#/f/estiramiento-flexor-cadera`, `#/f/estiramiento-gemelo-pared`.
- Aviso: en esta máquina los puertos 4173-4185 estaban ocupados por otros procesos; las capturas se sacaron en el 4186.
- `npm run hoja <id>` funciona (con `BASE=http://localhost:<puerto>/` apuntando a tu servidor). No he corrido `capturar`/`auditar`:
  el encargo era visual y las capturas propias cubren los mismos temas y anchos.

## Qué pasa y qué no

- No aparece en el catálogo (104 tarjetas, ninguna de movilidad), ni en «Hoy», «Favoritos», «Progreso», ni en los
  filtros de grupo (no sale «Movilidad»). `catalogo-*.png`.
- No hay textos «PENDIENTE» en ninguna ficha, en ningún idioma. Sí aparece «Borrador · texto provisional» /
  «Draft · placeholder text» (intencionado).
- es y en coinciden: mismos bloques, misma pauta («por lado»), mismos rótulos de etapa traducidos, mismos músculos.
- Sin errores de página ni de consola (solo el aviso de precarga de `inter-latin.woff2`, ya existente).
- Rótulos de la línea de tiempo en móvil (390): ninguno se pisa ni se corta, en es ni en en (`etapas-movil-todas.png`).
- Mapa muscular correcto en las cuatro (`mapas-es.png`): gemelos oscuros y sóleo medio en la pared; flexores de cadera
  (ingle) oscuros en el flexor; erectores/oblicuos oscuros en el libro abierto; deltoides posterior + trapecio en el cruzado.

## Fallos

### Bloqueante

Ninguno que impida enseñarla. Lo más serio es lo del gemelo, que está en «importante» porque la vista por defecto sale bien.

### Importante

1. **Gemelo contra la pared: la pared tapa al maniquí en las vistas «de frente» y «tres cuartos».** En «de frente» solo
   se ve un rectángulo gris; en «tres cuartos» el cuerpo queda detrás. Solo «de lado» enseña el ejercicio. Y el
   **cartel de la rejilla** sale con el maniquí medio oculto tras la pared. Hace falta otra cámara (frontal desde el
   lado opuesto a la pared, o pared translúcida/recortada) y recentrar el cartel.
   `momentos-estiramiento-gemelo-pared.png`, `hoja-estiramiento-gemelo-pared.png`, `rejilla-esc-claro.png`.
2. **Flexor de cadera: el movimiento apenas se ve.** Las poses al 0, 25, 50 y 75 % son casi idénticas; la pelvis no
   avanza de forma perceptible entre «inicio» y «estirado». Es un estático, pero el maniquí no enseña el gesto clave
   (bascular la pelvis y avanzar el cuerpo). Con una sola etiqueta («estirado») la línea de tiempo no dice nada.
   `momentos-estiramiento-flexor-cadera.png`, `hoja-estiramiento-flexor-cadera.png`.
3. **No se distingue el lado.** Las fichas dicen «por lado», pero el maniquí hace solo un lado y nada indica cuál
   (derecho o izquierdo), ni hay forma de ver el otro. En el cruzado de hombro, en la vista frontal, ambos brazos
   se cruzan y no se sabe cuál es el que se estira. `momentos-estiramiento-cruzado-hombro.png`.
4. **«Tu registro» pide «Lastre (kg)» en estiramientos.** El campo no tiene sentido aquí (segundos sí). El cronómetro
   sí encaja. `ficha-estiramiento-gemelo-pared-en-esc.png`, `ficha-estiramiento-cruzado-hombro-es-esc.png`.

### Menor

5. **Libro abierto: maniquí diminuto** en el cartel y en la vista por defecto («tres cuartos»), sobre todo en móvil:
   ocupa un tercio del ancho del escenario. `movil-arriba-todas-es.png`, `rejilla-mov-oscuro.png`. El cartel del
   cruzado de hombro también sale pequeño.
6. **Móvil, scroll horizontal de 3 px** (el documento mide 393 con viewport 390) en es, en libro-abierto-toracico y
   estiramiento-gemelo-pared; en en no pasa. No he localizado el elemento (ninguno sobresale por `getBoundingClientRect`).
7. **Etiqueta «Pauta» en inglés = «Prescription»**: suena a medicina; mejor «Sets» o «Routine».
8. **Rejilla de la muestra**: cada tarjeta lleva el botón de favorito (estrella). Una ficha borrador se puede marcar,
   y el favorito va a «Favoritos» (verificar que no se pierde ni sale en listas, y que sale solo al enlazar).
9. **Cruzado de hombro: el mapa se lee como «trapecio»**: el deltoides posterior (principal) es una pequeña esquirla
   en el hombro, mientras el trapecio medio ocupa mucho más. No es un error de datos, solo de lectura.
10. **Escritorio**: bajo los controles del maniquí queda un hueco grande en la columna izquierda, porque el mapa
    muscular a la derecha es más alto. Presente en el resto de fichas, no es de la muestra.

### Posturas (sin fallos de colisión)

Mirada la hoja de revisión de los cuatro, sin manos atravesando el cuerpo ni pies flotando.
- Cruzado: el brazo cruzado queda a la altura del pecho, la otra mano lo sujeta por encima del codo. Natural.
- Libro abierto: la mano arrastra el arco, sube vertical al 25 % y cae al suelo detrás al 50 %; rodillas apiladas. Creíble.
- Flexor: media rodilla, pie delantero plano, rodilla trasera en el suelo, manos en el muslo. Natural, pero estática (ver 2).
- Gemelo: pierna de atrás estirada con el talón en el suelo; al 50 % la cabeza queda bajada entre los brazos y el
  tronco muy inclinado: aceptable, se puede enderezar un poco.

## Capturas buenas para enseñar al humano

- `rejilla-esc-claro.png`, `rejilla-mov-oscuro.png`, `rejilla-esc-oscuro.png`, `rejilla-mov-claro.png`
- Fichas completas (escritorio, es): `ficha-estiramiento-cruzado-hombro-es-esc.png`,
  `ficha-estiramiento-flexor-cadera-es-esc.png`, `ficha-libro-abierto-toracico-es-esc.png`,
  `ficha-estiramiento-gemelo-pared-en-esc.png` (en inglés; muestra también la ficha completa)
- Movimiento en 4 momentos × 3 vistas: `momentos-<id>.png` (cuatro). Las hojas de revisión: `hoja-<id>.png`.
- Mapas musculares: `mapas-es.png`. Móvil arriba de cada ficha: `movil-arriba-todas-es.png`. Precauciones en móvil:
  `movil-precauciones-todas-es.png`. Rótulos en móvil, es y en: `etapas-movil-todas.png`.
- Fichas completas en móvil: `ficha-<id>-<es|en>-mov.png` (tema oscuro).

Todas las capturas individuales: `momento-<id>-<vista>-<fase>.png`, `mapa-<id>-<idioma>[-mov].png`,
`etapas-<id>-<idioma>-mov.png`, `movil-arriba-<id>-<idioma>.png`.

## Arreglos tras este QA (rama `muestra-movilidad`)

Capturas rehechas en `capturas/muestra-movilidad/` (mismos nombres; nuevas: `espejo-<id>-es.png`).

1. **Gemelo**: la pared es ahora `despejable`: se hace translúcida cuando la cámara queda de su lado (de frente y tres
   cuartos ya enseñan al maniquí; la lateral no cambia). Cartel encuadrado solo por el cuerpo
   (`cartel.encuadre: "cuerpo"`, nuevo). Al 50 % el tronco va más erguido (pelvis 52° → 40°), cabeza a la altura de los
   brazos, talón en el suelo. **Hecho.**
2. **Flexor de cadera**: el ciclo tiene ahora inicio → retroversión → estirado → sostener → vuelta, con etapa «inicio»
   nueva (es/en). El inicio parte con la pelvis algo adelantada (lumbar arqueada) y el estirado la bascula hacia atrás
   (cambio de ~22°). **Parcial**: el avance de la pelvis es de solo ~7 cm, porque más avance saca la cadera de atrás del
   límite de −30° del validador (no se ha tocado). El gesto se lee en la vista de lado, pero es sutil. Sin etapa de
   salida: el ciclo vuelve a «inicio».
3. **Lado**: cada movimiento declara `lado` (y `lado_rotulo: "brazo"` donde se estira un brazo). La ficha rotula
   «Lado derecho» / «Brazo derecho» (cruzado) / «Brazo izquierdo» (libro abierto, el que se abre) y un botón
   «Ver el otro lado» espeja el lienzo y cambia el rótulo. **Hecho.**
4. **Registro**: las fichas de categoría movilidad ya no piden lastre; piden segundos o repeticiones, y avisan «Anota
   cada lado como una serie» si son por lado. **Hecho.**
5. **Encuadre**: libro abierto se mira de frente (el cuerpo tumbado ocupa el ancho) y su cartel también
   (`cartel.vista`, nuevo); carteles del libro y del cruzado encuadrados por la fase. **Hecho** (el cruzado, de pie,
   sigue siendo estrecho).
6. **Scroll horizontal de 3 px**: lo causaban los botones anterior/siguiente («Estiramiento de flexores de cadera»),
   con `white-space: nowrap`. Ahora pueden partir línea. Comprobado: 0 px de exceso en las 4 fichas, es/en, 390 px. **Hecho.**
7. **«Prescription» → «Dosage»** en `ficha.pauta` (en). **Hecho.**
8. **Favorito en borradores**: sin estrella en las tarjetas ni en la ficha de un borrador, para que no entren en la
   cuenta de Favoritos sin salir en la lista. **Hecho.**

Sin tocar: 9 y 10.

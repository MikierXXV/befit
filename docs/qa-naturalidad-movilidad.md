# QA final de naturalidad · movilidad (t-9ecec6)

Rama `muestra-movilidad` en `530922c` (incluye los commits de Cadera-2 del 90/90). Es una **parada**:
no se ha hecho push ni merge. Las capturas están en `capturas/` (carpeta ignorada por git):
`capturas/<id>.png` son las hojas de revisión y `capturas/qa-naturalidad/` el sitio.

## Veredicto

**Se puede fusionar.** Todo lo automático pasa salvo un presupuesto que fluctúa con la carga de la
máquina (LCP del móvil, ver F2). Tras mirar las 20 hojas, **un fallo importante** (el pie del
cuádriceps, F1) y el resto, menores o de encuadre. El hallazgo de G1 sobre las rodillas es real y
afecta también a ejercicios de fuerza (sección 3); solo se informa.

Arreglado por mí: las cuatro claves de i18n que bloqueaban `validar` (`figura.etapas.soltar` y
`figura.etapas.paso atrás`, en es y en). Los dos ficheros `ui.json` están sin commitear junto a este
informe y entran en el mismo commit.

## 1. Comprobaciones

| Comprobación | Resultado |
|---|---|
| `npm test` | 73/73 |
| `npm run validar` | **fallaba** por check-idiomas (4 claves, arregladas); ahora pasa, salida 0, 127 ✓ (incluye el 90/90) |
| `npm run build` | pasa (tsc + vite) |
| `etapas` | pasa: 124 fichas, 2 idiomas, 2 anchos |
| `simular` | pasa: 25/25, un solo lienzo |
| `alineacion` | pasa |
| `capturar` | pasa, sin errores mudos |
| `auditar` | **JS crítico 196,6 kB / 200 (pasa, +0,3 respecto a antes)**; escritorio pasa; **LCP del móvil de gama baja incumple a ratos** (F2) |

Corrieron de una en una, con un solo servidor (`vite preview --port 5199`, cerrado al acabar).
Tras llegar los commits de Cadera-2 repetí validar, build, etapas, simular, alineacion, capturar y
auditar: mismo resultado.

## 2. Fallos, por gravedad

### Importantes

- **F1. Cuádriceps de pie: el pie sigue sobresaliendo hacia atrás como un pincho, y la mano no lo
  sujeta.** En la vista lateral de la ficha (`capturas/qa-naturalidad/ficha-es-esc.png`) y en la hoja
  (`capturas/estiramiento-cuadriceps-de-pie.png`, fases 0.30–0.82) la espinilla sube y el pie sigue
  horizontal hacia atrás, mucho más largo que el resto del miembro; la mano libre cuelga a la altura
  del muslo en vez de agarrar el empeine o el tobillo. Es lo que el humano pedía comprobar: **no está
  resuelto**. El estiramiento real lleva el talón al glúteo con la mano en el tobillo.

### Menores

- **F2. LCP del móvil de gama baja inestable.** En 8 corridas con el mismo build: 376, 668, 2620,
  2844, 3432, 4016, 4480 ms (presupuesto 2500). Escritorio, siempre ~400-540 ms. La máquina tenía
  otros agentes trabajando; `docs/PLAN.md` ya anota que este número local es carga del equipo y que en
  CI pasa. No es atribuible a este lote (el JS crítico apenas cambia), pero con 196,6/200 kB el margen
  de JS es mínimo: la siguiente vista o ficha lo rompe. **Conviene que CI lo confirme antes de
  publicar.** No pude comparar con `main`: va 106 commits por detrás y su JS crítico es otro.
- **F3. Hojas de tumbados, vistas «frontal» y «lateral» intercambiadas** (isquios, figura 4, rotación
  lumbar; ya era M8 del QA anterior). En isquios y rotación lumbar la vista frontal enseña la pierna
  de punta y no se lee el gesto. Los carteles y la vista por defecto sí se entienden.
- **F4. Rodillas dobladas de pie** en trapecio superior, hombro cruzado (19°) y círculos de muñeca
  (15°): ver sección 3. Se nota en la vista lateral como una ligera media flexión.
- **F5. Muñeca en cuadrupedia:** la extensión de muñeca es muy sutil en las vistas normales; solo se
  lee en el «detalle». Aceptable.
- **F6. Aviso de consola** «`inter-latin.woff2` was preloaded but not used» en el sitio compilado,
  en los dos idiomas. Inocuo; anotado por si se quiere quitar el `preload`.

## 3. Hallazgo de G1: `rodilla.flexion: 0` no es pierna recta

**Confirmado, y con un patrón claro.** Medí el ángulo geométrico de la rodilla con las posiciones de
los huesos (muslo→pierna→pie), en 9 fases de cada uno de los 124 movimientos, contando solo las
fases de pie (pelvis > 0,85 m, pies en el suelo). La causa no es el 0 en sí sino la altura de la
pelvis: **a 0,905 m (el valor habitual del catálogo) la rodilla queda a 15-20° de flexión; a 0,918 m
(lo que usó G1) queda a ~2°.**

| Pelvis de pie | Rodilla real | Quién |
|---|---|---|
| 0,905-0,910 | **15-21°** | Movilidad: hombro cruzado, trapecio superior (19°), círculos de muñeca (15°). Fuerza: curl (barra, inverso, mancuernas, martillo, polea), elevación frontal y laterales, extensión de tríceps arriba, face-pull, press Pallof, buenos días (18°), peso muerto rumano (9°), zancadas (13-18°), turkish get-up |
| 0,918-0,925 | ~2° | Deslizamientos, gemelo en la pared, pectoral en esquina (arreglados en G1/G2) |
| otras alturas | 7-10° | encogimientos, press militar, jalón de tríceps |

Los de fuerza con rodilla flexionada a propósito (sentadillas, zancadas, remo, peso muerto) no
cuentan. Sí cuentan, por tanto, **al menos 12 ejercicios de fuerza de pie con brazos** (curls,
elevaciones, face-pull, Pallof, tríceps) que van con 15-21° de flexión sin motivo, y 3 de movilidad
(hombro cruzado, trapecio, círculos). No lo he tocado. Un arreglo posible, para quien lo haga:
subir la pelvis por defecto de 0,905 a 0,918 en los que no flexionan, y volver a validar y sacar
carteles. Script de medida: `scratchpad/rodillas.mjs` (no versionado; puedo dejarlo en `scripts/`).

## 4. Sitio

Catálogo con el filtro «Movilidad» (20 fichas, carteles nuevos incluidos el del 90/90), ficha,
«Hoy», «Progreso», en escritorio (1280) y móvil (390), español e inglés: sin desbordes horizontales y
sin errores de consola (solo F6). El filtro cuenta 20; los 20 carteles se leen, aunque algunos
(hombro cruzado, círculos de muñeca, gato-camello) quedan pequeños en la tarjeta. La ficha del 90/90
en inglés muestra las etapas «One side · Knees up · Other side · Knees up» y la segunda fila no se
pisa. Capturas: `capturas/qa-naturalidad/{catalogo,mov,ficha,ficha90,hoy,progreso}-{es,en}-{esc,mov}.png`.

## 5. Los 20, uno a uno

| Ejercicio | Veredicto | Nota |
|---|---|---|
| Estiramiento cruzado de hombro | aceptable | Cruza y la mano ayuda bien; rodillas 19° (F4) |
| Libro abierto torácico | natural | Brazo de abajo en el suelo, cabeza en el cojín; el gesto se ve en lateral y en tres cuartos |
| Flexor de cadera en media rodilla | natural | Manos en la cintura, rodilla sobre el tobillo |
| Gemelo contra la pared | natural | Paso atrás creíble, pierna de atrás recta, talón en el suelo |
| Trapecio superior | aceptable | Inclinación de cabeza limpia; rodillas 19° (F4) |
| Elevador de la escápula | natural | Una mano al asiento y otra a la nuca, bien |
| Pectoral en esquina | natural | Brazo arriba, tronco en la dirección correcta |
| Deslizamientos en la pared | natural | Codos y manos pegados a la pared todo el recorrido |
| Postura del niño (dorsal) | natural | Pelvis a los talones, brazos al frente |
| Gato-camello | natural | Vaca y gato bien marcados |
| Rotación torácica en cuadrupedia | natural | Codo hacia el techo y vuelta, sin forzar el cuello |
| Rotación lumbar tumbado | aceptable | Rodillas juntas y giro correctos; la vista lateral confunde (F3) |
| 90/90 de cadera | aceptable | Tronco erguido; el cambio de lado, con las dos piernas abiertas en una fase intermedia, es lo menos natural pero no se ve forzado |
| Piriforme en figura 4 | natural | Tobillo sobre la rodilla, manos tras el muslo |
| Aductores en mariposa | natural | Plantas juntas, rodillas abiertas, tronco inclinado; mejor en tres cuartos |
| Isquiotibiales tumbado | aceptable | Pierna recta con manos tras el muslo; la vista frontal no se lee (F3) |
| Cuádriceps de pie | **no** | Pie en pincho y mano sin agarrar (F1) |
| Rodilla a la pared | natural | Pie fijo, rodilla a la pared, talón pegado |
| Muñecas y antebrazos en cuadrupedia | aceptable | Palmas planas, extensión sutil (F5) |
| Círculos de muñeca | aceptable | Giro limpio en el detalle; rodillas 15° (F4) |

Total: 12 natural · 7 aceptable · 1 no.

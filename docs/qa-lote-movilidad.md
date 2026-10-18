# QA del lote de movilidad integrado

Rama `muestra-movilidad` en c5533e8 (incluye 14bd955, la integración). 20 ejercicios de movilidad: 4 de la
muestra + 16 del lote; el 90/90 es solo ficha, sin maniquí. Es una **parada**: nada se ha fusionado ni
subido. Las capturas están en `capturas/` (carpeta ignorada por git; rutas relativas a ella):
`<id>.png` son las hojas de revisión y `qa-lote/` el sitio en escritorio y móvil.

## Veredicto

**Sin bloqueantes.** Todo lo automático pasa y el sitio se ve coherente en es/en, escritorio y móvil, sin
desbordes ni errores de consola. Hay 4 fallos importantes (dos son de lectura del maniquí, uno de texto en
«Hoy», uno de la postura del niño) y varios menores. Se puede fusionar si el humano acepta los importantes
como deuda conocida; los arreglos propuestos son pequeños.

## 1. Comprobaciones

| Comprobación | Resultado |
|---|---|
| `npm test` | 72/72 |
| `npm run validar` (tests, contenido, contraste, idiomas, movimiento) | pasa, salida 0 |
| `npm run build` | pasa (tsc + vite) |
| `etapas` | pasa: 123 fichas, 2 idiomas, 2 anchos |
| `simular` | pasa: 25/25, un solo lienzo |
| `alineacion` | pasa, 2 temas × 2 anchos |
| `capturar` | pasa, sin errores mudos |
| `auditar` | pasa, pero justo (ver M9) |

`etapas` y `simular` corrieron de uno en uno, sin problemas de memoria. Sobre check-idiomas: las etapas de
la Tanda B **sí están** en `ui.json` en los dos idiomas (`vaca`, `gato`, `centro`; las demás, `cerrado`,
`abierto`, `un lado`, `otro lado`, ya estaban). «izquierda» y «derecha» **no son etapas de ningún
movimiento**: solo salen en comentarios de los JSON, así que no falta nada. Servidor de prueba propio en el
4190 (4173 y 4174 estaban ocupados por otros procesos); ya cerrado.

## 2. Fallos

### Bloqueante

Ninguno.

### Importante

**I1. Cuádriceps de pie: el maniquí no hace el estiramiento.** La mano no agarra el pie y el talón no
llega al glúteo: en el punto «estirado» la espinilla queda casi horizontal, el pie a la altura de la cadera
y la mano colgando junto al muslo, a 15-20 cm. Se lee como «levantar la pierna hacia atrás». La ficha lo
admite («lleva la mano al tobillo sin cerrarla sobre él»), pero el gesto que define el ejercicio no se ve.
`estiramiento-cuadriceps-de-pie.png`.
*Arreglo:* subir la flexión de rodilla hasta ~130° y llevar la mano al tobillo con `objetivo` de mano al
pie (o, sin agarre, mano pegada al empeine). Si no es viable ya, dejar el aviso de la ficha y apuntar la
deuda.

**I2. Dorsal en postura del niño: no parece postura del niño.** En la vista lateral la cadera queda
claramente por encima de los talones (los ~10 cm conocidos se ven como mucho más) y el conjunto se lee como
cuadrupedia con los brazos al frente. El paso 1 de la ficha dice «siéntate hacia atrás sobre los talones».
Tampoco se aprecia el desplazamiento al lado que carga el dorsal: las fases 0,30 a 0,85 casi no cambian.
`estiramiento-dorsal-nino.png`.
*Arreglo:* bajar la pelvis hasta casi tocar los talones (si el validador protesta por piel bajo el suelo,
abrir las rodillas) y marcar el desplazamiento lateral con `pelvis`/`columna.lateral` en la pose «estirado».

**I3. Pectoral en esquina: casi no se mueve y el brazo va muy alto.** Entre «inicio» y «estiramiento» el
cuerpo apenas cambia (el gesto es girar el pecho hacia delante), y en la vista lateral el brazo sube
vertical, con el codo por encima del hombro, justo lo que la ficha pide evitar cuando hay dolor delante o
inestabilidad. `estiramiento-pectoral-esquina.png`.
*Arreglo:* bajar el codo a la altura del hombro (abducción ~90°) y añadir en «estiramiento» un giro del
tronco o un paso adelante.

**I4. «Hoy» no dice «por lado».** La ficha del cuádriceps dice «2 series de 30 s por lado», pero en «Hoy»
el objetivo sale «2 × 30 s», y en la lista, «1/2 series · 30 s». Quien siga el plan sin abrir la ficha
puede hacer 30 s en total. `qa-lote/hoy-mov-ej-esc.png`, `hoy-es-mov-claro.png`. La cuenta atrás sí funciona
bien: Colócate → Lado izquierdo → Cambia de lado → Lado derecho (`cuenta-1/2/3-<esc|mov>.png`).
*Arreglo:* añadir «por lado» al objetivo y a la fila cuando la lateralidad sea `por_lado` (clave nueva en
`ui.json`, es/en).

### Menor

- **M1. Carteles del catálogo pequeños:** pectoral en esquina, trapecio superior, elevador, rotación
  torácica, gato-camello y rotación lumbar salen con el maniquí diminuto en la tarjeta
  (`qa-lote/filtro-movilidad-es-esc-claro.png`). *Arreglo:* `cartel.encuadre: "cuerpo"` o `"fase"` y
  regenerar con `npm run carteles`, y volver a compilar.
- **M2. Faceta «Grupo» inútil al filtrar solo movilidad:** todos los grupos salen en 0 y apagados
  (`filtro-movilidad-es-esc-claro.png`). *Arreglo:* ocultar la faceta cuando no tiene opciones, o
  quitarla con la categoría movilidad.
- **M3. Círculos de muñeca:** el movimiento casi no se ve en las tres vistas (mano pequeña, brazo
  extendido). `circulos-muneca.png`. *Arreglo:* cámara más cerca de la mano, o encuadre propio.
- **M4. Cruzado de hombro, poses de paso:** en t=0,85 la mano sube hacia la cara al soltar el brazo.
  Es transición, pero se ve raro. `estiramiento-cruzado-hombro.png`.
- **M5. Isquios tumbado, vuelta:** en t=0,80-0,90 la pierna cae hacia delante con las manos aún en el aire.
  El agarre de la mano izquierda no se aprecia ni a favor ni en contra. `estiramiento-isquios-tumbado.png`.
- **M6. Muñecas en cuadrupedia:** la vista frontal queda demasiado cerca (cabeza y hombros ocupan todo) y
  el cambio entre fases es sutil. `estiramiento-muneca-cuadrupedia.png`.
- **M7. Progreso en móvil:** las etiquetas de meses del gráfico de actividad se pisan («abrmay»).
  `qa-lote/progreso-es-mov-claro.png`. Probablemente anterior al lote; no se ha comprobado en main.
- **M8. Hojas de tumbados:** en rotación lumbar, isquios y figura 4 las vistas «frontal» y «lateral»
  muestran lo contrario de lo que dice la etiqueta (la cámara es del maniquí en vertical, y él está
  tumbado). No es un fallo, pero confunde al revisar. Sin arreglo propuesto.
- **M9. Poco margen de rendimiento:** JS crítico 196,2 kB sobre 200, y LCP en móvil de gama baja 2320 ms
  sobre 2500. Pasa, pero la siguiente ficha o vista nueva probablemente lo rompa.

### Falso negativo del validador (confirmado)

`cinematica.js:776-777`: en la rama de pierna con `objetivo`, `cadera.rotacion` no se anota ni se aplica,
así que el validador no puede mirar su rango. Con el código actual no he podido señalar un movimiento con
objetivo de pie que la declare (el 90/90, el único candidato claro, no tiene movimiento), así que hoy es
latente. *Arreglo:* anotar `cadera.rotacion` también en esa rama, o avisar si se declara junto a `objetivo`.

## 3. Límites conocidos: ¿se ven raros?, ¿basta con la ficha?

| Límite | Valoración |
|---|---|
| 90/90 sin animación | **Aceptable.** El catálogo dice «Sin maniquí todavía» y la ficha, sin maniquí, es completa y honesta (`ficha-90-90-en-mov-claro.png`). |
| Figura 4, cadera de apoyo a ~60° | **Aceptable.** Se ve una figura 4 reconocible y no hay nada raro. |
| Rodillas de la mariposa sin llegar al suelo | **Aceptable.** Poco perceptible en las tres vistas. |
| Hombros ~5° despegados (rotación lumbar) | **Aceptable.** No se aprecia. |
| Cadera ~10 cm sobre los talones (niño) | **No basta**: ver I2. |
| Mano del cuádriceps que no agarra | **No basta**: ver I1. |
| Mano de ayuda sin animar (trapecio, elevador) | **Aceptable.** La ayuda es opcional y la ficha la presenta así; la cabeza se inclina bien. |
| Agarre de la mano izquierda (isquios) | **Aceptable.** Imperceptible (ver M5 para la vuelta). |

## 4. Visual: lo que sí está bien

- Catálogo: 124 fichas, filtro «Tipo» con Fuerza 104 y Movilidad 20, chip «Movilidad» y etiqueta verde en
  cada tarjeta, en escritorio y móvil (claro y oscuro).
- Fichas: «Lado derecho» y «Ver el otro lado», registro sin lastre («Segundos por lado», «Una serie vale
  por los dos lados»), mapas musculares coherentes, sin desbordes en ninguna de las capturas (comprobado
  con scrollWidth).
- «Hoy» con un plan mixto, progreso (la movilidad no suma al mapa ni a los patrones, y lo dice) y calendario
  (los días con solo movilidad cuentan como hechos). Sin errores de página ni de consola.
- Hojas: sin manos atravesando el cuerpo ni pies flotando en los 19 movimientos animados. Buenos: gato-camello,
  rotación torácica, libro abierto, mariposa, figura 4, rodilla a la pared, gemelo (pared translúcida) y
  deslizamientos.

## 5. Rigor (16 fichas nuevas)

- **Frases prohibidas:** ninguna afirmativa. «Mejora la postura» y «previene lesiones» solo aparecen
  negadas («no se afirma», «no se promete») en es y en. Mismas claves, mismos pasos, mismas precauciones y
  mismas fuentes (URLs) en las 20 fichas de los dos idiomas.
- **Fuentes:** todas las fichas llevan al menos 2. Contrastadas con `docs/lote-movilidad.md`: rodilla a la
  pared (Bennell 1998, Medeiros y Martini 2018, Radford 2006), pectoral (Borstad y Ludewig 2006), 90/90
  (Bremner 2015), muñeca y círculos (solo ACSM y Behm, sin inventar ensayo), dorsal y gato-camello (solo
  fuentes generales). Rotación lumbar: los autores (Taniguchi, Tateuchi, Ibuki, Ichihashi, PLoS One 2017) y
  el resultado (15 + 15; rango máximo sin diferencias, cociente columna/pelvis 0,50 frente a 0,41) los
  verifiqué en PMC5645112; el documento los dejaba como «sin verificar».
- **«No hay ensayo»:** dicho en `matices` en círculos de muñeca, muñeca en cuadrupedia, dorsal, gato-camello,
  rotación lumbar, 90/90 y rodilla a la pared. En pectoral, isquios, cuádriceps y figura 4 (sí tienen estudio
  del músculo) se dice qué mide el estudio y qué no.
- **Pauta:** coincide con el resumen de pautas del lote (muñeca 20-30 s, 90/90 6-8 repeticiones, rodilla
  a la pared 10).
- **Sin comprobar:** las fichas del 1 al 4, el flexor de cadera y las de la muestra no se contrastaron una a
  una; solo se pasó el filtro automático de frases y de paridad.

## 6. Resumen de arreglos propuestos (ninguno aplicado)

1. I1 cuádriceps: más flexión de rodilla y mano al tobillo.
2. I2 niño: pelvis a los talones y desplazamiento lateral.
3. I3 pectoral: codo a la altura del hombro y giro del tronco.
4. I4 «Hoy»: «por lado» en el objetivo y en la fila (`ui.json` es/en).
5. M1 carteles con encuadre propio; M2 ocultar la faceta Grupo vacía.
6. Validador: anotar `cadera.rotacion` con `objetivo`.

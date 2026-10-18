# Lote de movilidad: 16 ejercicios para todo el cuerpo

Investigación del 18-10-2026 (tarea t-393db5), a partir de la muestra de cuatro (`docs/propuesta-movilidad.md`,
`docs/fuentes-movilidad.md`). **No cambia el catálogo**: es la lista, las fuentes y el reparto en tandas.

Marcas, como en `fuentes-movilidad.md`: **✔** = registro/resumen (Europe PMC, PubMed, revista) o texto
abierto leído en esta sesión; **◐** = vista solo citada en otra fuente o en un buscador, o recurso
divulgativo (abrir el original antes de citar cifras). Ninguna fuente de pago se leyó entera: las
cifras salen del resumen.

## Lo que hay que saber antes (léase primero)

1. **La evidencia de estos ejercicios es, en general, más débil que la de la muestra.** Solo hay
   ensayos que aíslen el ejercicio en isquios (estático), cuádriceps, trapecio superior/elevador y
   pectoral menor. Para gato-camello, 90/90, rotación lumbar, círculos de muñeca y la postura del niño
   **no he encontrado ningún ensayo que pruebe el ejercicio**; las fichas deben decirlo en `matices`
   como se hizo con el libro abierto. Esas pautas son práctica clínica, no prescripción probada.
2. **Fuentes comunes** (ya verificadas en `fuentes-movilidad.md` §0, se citan por clave): **C1** Behm
   2016, **C2** Garber/ACSM 2011, **C3** Warneke 2025 (Delphi), **C4** Konrad 2024. Dicen: 60 s por
   ejercicio acumulados (ACSM); 2-3 series de 30-120 s para rango a largo plazo (Delphi); más volumen
   no da más rango (Konrad); no se recomienda estirar para prevenir lesiones ni cambiar la postura
   (Delphi). **Ninguna ficha del lote puede decir «mejora la postura» ni «previene lesiones».**
3. **Una discrepancia interna**: Konrad 2024 (C4) no ve relación entre intensidad y ganancia de rango;
   Nakamura 2020 (cuádriceps, ejercicio 13) sí: solo la intensidad «100 %» bajó la rigidez del recto
   femoral y la de 80 % no ganó rango. Son medidas distintas (rango crónico vs rigidez aguda): la ficha
   del cuádriceps pide «tirantez clara pero tolerable», no «suave».
4. **Pautas**: todas las estáticas a `2 × 30 s` (dentro del ACSM y del Delphi; Bandy e Irion 1994 e
   isquios: 30 s = 60 s). Las dinámicas a `2 × 8-10` como el libro abierto, declarando que la cifra
   es práctica clínica. Excepción: cuello, donde 30 s tiene apoyo propio (Mansoori 2021) y 60 s tiene
   un aviso.
5. **Lo que el maniquí no tiene hoy** (comprobado en `src/figura/cinematica.js`): el cuello solo
   `cuello.flexion` (`RANGOS` l. 111); la escápula solo `elevacion` y `protraccion` (no rotación
   ascendente ni retracción); la muñeca solo `muneca.extension` (−80/95; sin desviación radial/cubital).
   Detalle en cada ejercicio y resumen en §«Cambios del maniquí».

## Tabla resumen

| # | id | Nombre es / en | Región | Músculo principal | Modalidad | Lateralidad | Medida · pauta | Anim. | ¿Maniquí nuevo? |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `estiramiento-trapecio-superior` | Estiramiento de trapecio superior / Upper trapezius stretch | Cuello | trapecio_superior | estático | por_lado | tiempo · 2 × 30 s | media | **Sí**: `cuello.lateral` |
| 2 | `estiramiento-elevador-escapula` | Estiramiento del elevador de la escápula / Levator scapulae stretch | Cuello | (elevador: sin zona; `trapecio_superior`) | estático | por_lado | tiempo · 2 × 30 s | media | **Sí**: `cuello.lateral` + `cuello.rotacion` |
| 3 | `estiramiento-pectoral-esquina` | Pectoral contra una esquina o marco / Doorway pectoral stretch | Pecho y hombro | pectoral_mayor | estático | por_lado | tiempo · 2 × 30 s | baja | No (usa `pared`) |
| 4 | `deslizamientos-pared` | Deslizamientos en la pared / Wall slides | Hombro y escápula | serrato, trapecio inferior | dinámico | ambos | reps · 2 × 8-10 | media | **Probable**: rotación escapular/retracción |
| 5 | `estiramiento-dorsal-nino` | Dorsal en postura del niño con brazos al frente / Child's-pose lat stretch | Dorsal | dorsal_ancho | estático | por_lado | tiempo · 2 × 30 s | media | No |
| 6 | `gato-camello` | Gato-camello / Cat-cow | Columna | erectores | dinámico | ambos | reps · 2 × 8-10 | media | No |
| 7 | `rotacion-toracica-cuadrupedia` | Rotación torácica en cuadrupedia / Quadruped thoracic rotation | Torácica | erectores, trapecio_medio | dinámico | por_lado | reps · 2 × 8-10 | media | No |
| 8 | `rotacion-lumbar-tumbado` | Rotación lumbar tumbado (rodillas a un lado) / Lying lumbar rotation | Lumbar | abdomen (oblicuos), erectores | dinámico | alterno | reps · 2 × 8-10 | media | No |
| 9 | `noventa-noventa-cadera` | 90/90 de cadera / 90/90 hip switch | Cadera | gluteo_mayor, gluteo_medio (rotadores) | dinámico | alterno | reps · 2 × 6-8 | **alta** | Revisar apoyos de suelo en el validador |
| 10 | `estiramiento-piriforme-figura-4` | Piriforme y glúteo en figura 4 / Figure-4 piriformis stretch | Cadera | gluteo_mayor, gluteo_medio | estático | por_lado | tiempo · 2 × 30 s | media | No |
| 11 | `estiramiento-aductores-mariposa` | Aductores en mariposa / Butterfly adductor stretch | Cadera | aductores | estático | ambos | tiempo · 2 × 30 s | media | No |
| 12 | `estiramiento-isquios-tumbado` | Isquiotibiales tumbado, pierna a la pared / Supine hamstring stretch | Isquios | isquios | estático | por_lado | tiempo · 2 × 30 s | baja | No (`pared` opcional) |
| 13 | `estiramiento-cuadriceps-de-pie` | Cuádriceps de pie, talón al glúteo / Standing quad stretch | Cuádriceps | cuadriceps | estático | por_lado | tiempo · 2 × 30 s | media | Mano que agarra el pie (objetivo) |
| 14 | `rodilla-a-la-pared-tobillo` | Rodilla a la pared (movilidad de tobillo y sóleo) / Knee-to-wall ankle mobilisation | Tobillo, sóleo | soleo (gemelos) | dinámico | por_lado | reps · 2 × 10 | baja | No (usa `pared`) |
| 15 | `estiramiento-muneca-cuadrupedia` | Muñecas y antebrazos en cuadrupedia / Quadruped wrist stretch | Muñeca y antebrazo | (flexores de antebrazo: sin zona) | estático | ambos | tiempo · 2 × 30 s | media | **Posible**: carga de la mano en el suelo con `muneca.extension` alta |
| 16 | `circulos-muneca` | Círculos de muñeca / Wrist circles | Muñeca | (antebrazo) | dinámico | ambos | reps · 2 × 10 | media | **Sí** si se quiere círculo real: desviación radial/cubital |

**9 estáticos, 7 dinámicos.** Sale una mitad algo desigual porque la cadera y el cuello se estiran
sobre todo en estático; el mapa de lo dinámico está en columna (6, 7, 8) y cadera (9, 14).
Zonas: `ZONAS` no tiene cuello, elevador, antebrazo ni oblicuos con ese nombre; los que llevan
paréntesis se anotan en la zona más cercana y se dice en `matices`, como ya decide la propuesta §2.

**Cobertura pedida**: cuello (1, 2), hombros y pecho (3, 4), dorsal (5), torácica (6, 7), lumbar
(6, 8), cadera: flexores *ya está en la muestra*, glúteo y piriforme (9, 10), aductores (11), cuádriceps
(13), isquios (12), tobillo, gemelo y sóleo (14; el gemelo ya está en la muestra), muñeca y antebrazo
(15, 16). Además de la muestra, ya cubre gemelo, flexor de cadera, hombro cruzado y torácica.

## Tandas propuestas (4 agentes × 4 ejercicios)

| Tanda | Ejercicios | Por qué juntos | Código del maniquí |
|---|---|---|---|
| **A · Cuello y hombro** | 1, 2, 3, 4 | De pie o sentado. 1 y 2 comparten el cuello nuevo; 3 y 4 la pared y la escápula | **Sí**: `cuello.lateral`, `cuello.rotacion` (1, 2) y probablemente escápula (4). Hacerlo ANTES de lanzar el resto de la tanda |
| **B · Columna** | 5, 6, 7, 8 | Cuadrupedia y suelo; el mismo reparto de `columna.*` | No |
| **C · Cadera** | 9, 10, 11, 12 | Sentado y tumbado en el suelo, rotación y abducción de cadera, mismos apoyos | No; 9 es el difícil y conviene que lo empiece el agente con más práctica en posturas de suelo |
| **D · Pierna y muñeca** | 13, 14, 15, 16 | De pie, pared y cuadrupedia; miembros distales | Posible (15, 16) |

Recomendación de orden: **B y C primero** (no dependen de código), **A** cuando haya cuello, **D** al
final. Si no se quiere tocar la cinemática del cuello, la tanda A pierde 1 y 2 y podría llevar en su
lugar dos de los suplentes (§Suplentes).

## Cambios del maniquí que piden estos ejercicios

| Qué | Para | Coste | Alternativa sin código |
|---|---|---|---|
| `cuello.lateral` (inclinación) y `cuello.rotacion` en `cinematica.js` + `RANGOS` + validador | 1, 2 | Medio: hereda el `margenCuello` que ya existe para la flexión | Sustituir 1 y 2 por suplentes (hombro, pectoral) |
| Escápula: rotación ascendente o retracción en el deslizamiento | 4 | Medio | Animar solo con `escapula.elevacion` + codos: se ve, pero no es el movimiento real; decirlo |
| `muneca.desviacion` (radial/cubital) | 16 | Medio-bajo | Hacer «muñeca flexión-extensión» con `muneca.extension` y llamarlo «flexión y extensión de muñeca» |
| Mano que sujeta el pie (objetivo del pie como punto de agarre) | 13 | Bajo-medio (hoy `objetivo` es barra/asa) | Dejar la mano cerca del tobillo sin agarre y decirlo; o hacerlo tumbado de lado |

Ningún ejercicio pide equipo nuevo ni implemento nuevo: todos van en el suelo o con `pared`. El 15 mide
una carga de la mano sobre el suelo con la muñeca en extensión alta (hasta 90° del rango): comprobar
que el validador no lo toma por «piel bajo el suelo».

## Suplentes (por si se descarta alguno)

| id | Qué | Por qué |
|---|---|---|
| `balanceo-pierna-pared` | Balanceo de pierna adelante-atrás con apoyo en la pared | Dinámico de isquios/flexores; animación media, sin código |
| `sentadilla-profunda-sostenida` | Sentadilla profunda con las manos en el pecho | Tobillo y cadera, estático-dinámico; fuente: Medeiros/Martini sobre dorsiflexión |
| `estiramiento-pecho-suelo` | Pectoral boca abajo, brazo en cruz | Alternativa a 3 sin marco ni esquina |
| `circulos-brazo` | Círculos de brazos | Dinámico de hombro; sin ensayo localizado |

---

# Fichas de investigación

Convención: «Fuentes» = lo que cabe en `fuentes[]` de la ficha. **Específicas** = hablan del ejercicio o
del músculo. **Comunes** = C1-C4. Cada ficha pide **≥2 fuentes** (una específica + una común vale si es
lo mejor que hay; se marca así).

## Aviso de salud común (texto base, del lote anterior)

Tirantez sí, dolor punzante no; sin rebotes; respirar con calma; parar si hay hormigueo,
adormecimiento o dolor articular; consultar antes con lesión aguda, prótesis, cirugía reciente,
hipermovilidad diagnosticada u osteoporosis. Se suma a lo propio de cada ejercicio.

---

## 1. Estiramiento de trapecio superior — estático, por lado, 2 × 30 s

**Músculos.** Trapecio superior (principal); sinergistas: elevador de la escápula, esternocleidomastoideo
(según la variante); estabilizador: trapecio medio/inferior y serrato (mantienen el hombro bajo).
**Anim.** media. **Maniquí**: hace falta `cuello.lateral` (inclinación de la cabeza al hombro) y algo de
`cuello.rotacion` (nariz algo hacia la axila contraria da el estiramiento clásico); sin ellos solo se
puede flexionar el cuello, que es otro músculo.

**Técnica (guías clínicas ◐; los ensayos citados no detallan la postura paso a paso):**
1. Sentado en banco o silla (o de pie), espalda larga, hombros relajados y bajos.
2. Inclinar la cabeza llevando la oreja hacia el hombro del mismo lado, sin subir el hombro.
3. Opcional: con la mano de ese lado, ayudar con una presión muy suave sobre la cabeza; la otra mano
   agarra el asiento o cuelga para fijar el hombro bajo.
4. Respirar sin contener el aire. Cambiar de lado.

**Errores comunes.** Subir el hombro hacia la oreja (se acorta el músculo que se quiere estirar);
girar la cabeza en vez de inclinarla; tirar de la cabeza con fuerza (el peso de la mano basta);
arquear el cuello hacia atrás.

**Dosificación.** Hay respaldo directo para 30 s: Mansoori et al. 2021 comparó 15, 30 y 60 s (3
repeticiones) en 100 personas con dolor miofascial y encontró que **30 y 60 s mejoraron el dolor y el
umbral de dolor a la presión más que 15 s o nada, sin ventaja de 60 s sobre 30 s, y que 60 s
empeoró señales de conducción nerviosa (potenciales evocados somatosensoriales C6-C8) hasta 2 h**.
Los autores concluyen que 30 s es lo óptimo. Se estiraban trapecio superior y elevador de la escápula
(flexión, rotación e inclinación). Por eso `pauta: 2 × 30 s` y se avisa de **no pasar de 30 s** en el
cuello.

**Fuentes.**

| # | Fuente | Tipo | Estado |
|---|---|---|---|
| N1 | Mansoori SS, Moustafa IM, Ahbouch A, Harrison DE. *Optimal duration of stretching exercise in patients with chronic myofascial pain syndrome: a randomized controlled trial.* J Rehabil Med 2021;53:jrm00142. doi:10.2340/16501977-2781 (NCT04190784). https://medicaljournals.se/jrm/content/html/10.2340/16501977-2781 | ECA, 100 pacientes, 15/30/60 s + control | ✔ texto abierto del resumen. Efectos medidos solo tras una sesión y a las 2 h; p-valores del resumen (< 0,001) y de resultados (< 0,05) no coinciden; muestra calculada con un piloto de 10 |
| N2 | Ylinen J, Kautiainen H, Wirén K, Häkkinen A. *Stretching exercises vs manual therapy in treatment of chronic neck pain: a randomized, controlled cross-over trial.* J Rehabil Med 2007;39(2):126-132. doi:10.2340/16501977-0015 (PMID 17351694) | ECA cruzado, 125 mujeres | ✔ resumen. Estirar 5 d/sem durante 4 semanas bajó el dolor (−19 mm EVA) algo menos que terapia manual (−26 mm), sin diferencia significativa en dolor. **El resumen no describe qué estiramientos** |
| C1-C4 | Behm 2016, Garber 2011, Warneke 2025, Konrad 2024 | Comunes | ✔ |

**Matices / disputa.**
- Los ensayos son en **dolor crónico** (cervical o miofascial); en personas sin dolor, el respaldo es
  la ganancia de rango (C4) y poco más. No decir «alivia el dolor de cuello» ni «postura de ordenador».
- N1 mide efectos agudos y a 2 h; no hay datos de uso diario.
- 60 s: los autores de N1 vieron cambios neurofisiológicos transitorios. No es un daño demostrado, pero
  justifica quedarse en 30 s.
- La mano que tira «ayuda» pero no hay ensayo que pruebe que la ayuda añada rango (◐). Pedir presión
  mínima.

**Precauciones.** Mareo, visión borrosa o dolor irradiado al brazo: parar. **Hernia cervical, estenosis
o radiculopatía**, antecedente de latigazo o cirugía de cuello: consultar antes. Nada de empujar la
cabeza ni rebotar. Fundamento: práctica clínica ◐; N1 para 30 s.

---

## 2. Estiramiento del elevador de la escápula — estático, por lado, 2 × 30 s

**Músculos.** Elevador de la escápula (principal; en el mapa se anota en `trapecio_superior` y se dice
en `matices`); sinergistas: esplenio, trapecio superior. **Anim.** media. **Maniquí**: `cuello.lateral`
y `cuello.rotacion` (la nariz hacia el bolsillo contrario) más `cuello.flexion` (que ya existe).

**Técnica (guías ◐):**
1. Sentado, una mano agarrando el asiento por debajo del muslo (fija el hombro bajo).
2. Girar la cabeza unos 45° hacia el lado contrario, como mirando hacia la axila opuesta.
3. Dejar caer la barbilla hacia el pecho en esa dirección, con la otra mano ayudando solo con el peso
   del brazo sobre la parte de atrás de la cabeza.
4. Tirantez entre el cuello y la parte alta del omóplato. Mantener y respirar. Cambiar de lado.

**Errores comunes.** Girar demasiado y estirar el cuello de lado (se pierde el elevador); subir el
hombro; empujar con la mano; encogerse al respirar.

**Dosificación.** Mismo respaldo que el 1 (N1 incluía el elevador). Una comparación de **posiciones**
(Jeong et al. 2017, 24 estudiantes con elevador acortado) vio que **sentado** daba más ganancia de
longitud del elevador y de rango cervical que cuadrupedia o boca abajo: por eso la ficha va sentada.

**Fuentes.**

| # | Fuente | Tipo | Estado |
|---|---|---|---|
| L1 | Jeong HJ, Cynn HS, Yi CH, Yoon JW, Lee JH, Yoon TL, Kim BB. *Stretching position can affect levator scapular muscle activity, length, and cervical range of motion in people with a shortened levator scapulae.* Phys Ther Sport 2017;26:13-19. doi:10.1016/j.ptsp.2017.04.001 (PMID 28578252) | Experimental, 24 universitarios | ✔ resumen. «Sentado fue lo más eficaz» según los autores. Muestra pequeña, efecto agudo |
| N1 | Mansoori 2021 (ver 1) | ECA | ✔ |
| C1-C4 | | | ✔ |

**Matices.** Mismos que el 1, más: **los dos ejercicios (1 y 2) se confunden** porque estiran estructuras
vecinas; la ficha debe diferenciar los pasos (inclinar vs girar y flexionar). Hay estudios registrados
(post-isometric relaxation vs estático en síndrome del elevador, NCT06686290 ◐) sin resultados.
Si es una ficha que no necesita su propia animación, plantearse **fusionar 1 y 2** en un solo
movimiento con dos variantes: ver §Decisiones.

**Precauciones.** Las del 1, y mucha atención al giro con **mareo o cirugía cervical**.

---

## 3. Pectoral contra una esquina o marco de puerta — estático, por lado, 2 × 30 s

**Músculos.** Pectoral mayor (principal; en el mapa `pectoral_mayor`), pectoral menor (el que más se
estudia), deltoides anterior (de paso); estabilizador: trapecio medio y romboides (la cintura escapular
se mantiene baja). **Anim.** baja. **Maniquí**: ninguno; el `pared`/marco existe y los brazos se
resuelven por objetivo o por ángulo (`escapula.protraccion` negativa para retraer).

**Técnica (guías ◐; Borstad y Ludewig describen la «autoestiramiento unilateral» ✔):**
1. De pie junto a una esquina o un marco, antebrazo y mano apoyados en él con el codo a la altura del
   hombro (90°) o algo más arriba.
2. Pie del lado del brazo adelantado; el pecho se acerca al marco girando ligeramente el tronco.
3. Tirantez en el pecho y la parte delantera del hombro. Hombro bajo, no se encoge.
4. Mantener, respirar. Cambiar de lado.

**Errores comunes.** Arquear la lumbar para «abrir» el pecho (el estiramiento se pierde en la lumbar);
hombro subido; codo por encima del hombro con dolor delante; empujar con todo el peso del cuerpo.

**Dosificación.** Apoyo directo, **solo para el pectoral menor y en sanos**: Borstad y Ludewig (2006)
midieron el alargamiento del pectoral menor en 50 personas sin patología con tres estiramientos: el
autoestiramiento unilateral dio **2,24 cm**, el manual en decúbito supino 1,69 cm y el manual sentado
0,77 cm, todos diferentes entre sí (P < 0,00001). Que ese «autoestiramiento unilateral» **es** el de
esquina/puerta lo dicen fuentes divulgativas (◐; el resumen solo lo llama «unilateral self-stretch»).
Los 30 s son práctica; el ACSM y el Delphi lo cubren. Ese estudio no mide dolor ni lesión.

**Fuentes.**

| # | Fuente | Tipo | Estado |
|---|---|---|---|
| P1 | Borstad JD, Ludewig PM. *Comparison of three stretches for the pectoralis minor muscle.* J Shoulder Elbow Surg 2006;15(3):324-330. doi:10.1016/j.jse.2005.08.011 (PMID 16679233) | Estudio de medición, 50 sin patología | ✔ resumen (Europe PMC). La identificación con el estiramiento de esquina es ◐ |
| P2 | Sin segunda fuente específica verificada | — | — |
| C1-C4 | | | ✔ |

> **Pendiente**: solo una fuente específica. Candidatas sin abrir: un ECA tailandés de 2019 con tres
> autoestiramientos y un registro de ensayo (NCT06307899) sobre estiramientos de pectoral menor.
> Antes de redactar, el redactor debe localizarla o dejar la ficha con P1 + C2/C3 y decirlo.

**Matices.** Efecto agudo en sanos; se justifica por «sentarse y llevar el hombro delante» solo como
hipótesis (el consenso Delphi no apoya estirar para cambiar la postura). **No** decir que corrige el
«hombro adelantado». Un comentario clínico dice que la esquina puede **cargar la cápsula anterior**
(◐): no forzar.

**Precauciones.** Antecedentes de **luxación anterior o inestabilidad de hombro**: el brazo en abducción
y rotación externa es la posición de riesgo (evitar el codo por encima del hombro). Dolor punzante
delante del hombro: bajar el codo. Cirugía de hombro o de pecho (mastectomía): consultar. Hormigueo en
la mano: parar (plexo/costoclavicular).

---

## 4. Deslizamientos en la pared — dinámico, ambos, 2 × 8-10

**Músculos.** Serrato anterior (principal en elevaciones > 90°), trapecio inferior y medio; también
manguito (infraespinoso) con una banda. **Anim.** media. **Maniquí**: antebrazos y manos en la pared
(`pared` existe), subida por encima de la cabeza con escápula en `elevacion`. **Probablemente**: la
rotación ascendente de la escápula que da su sentido al ejercicio no existe en el rig; sin ella el
codo sube pero el omóplato no rueda, y la animación enseña «un brazo que sube», no un deslizamiento
escapular. Decidir si se añade antes de animar.

**Técnica (guías ◐ + la descripción de los ensayos):**
1. De pie de espaldas a la pared (o de frente, según el estudio), antebrazos apoyados con los codos a
   90°, antebrazos y dorso de la mano en contacto.
2. Deslizar los brazos hacia arriba por la pared, empujando ligeramente contra ella, sin que las
   costillas se abran ni la lumbar se arquee.
3. Subir hasta donde las muñecas y los antebrazos sigan en contacto; bajar con control.

**Errores comunes.** Despegar los antebrazos (señal de que no se llega); arquear la lumbar; encoger el
hombro hacia la oreja; llevar el cuello adelante.

**Dosificación.** Sin pauta en los estudios (miden activación en una repetición). 8-10 es práctica; sigue la
forma de las dinámicas del lote.

**Fuentes.**

| # | Fuente | Tipo | Estado |
|---|---|---|---|
| W1 | Hardwick DH, Beebe JA, McDonnell MK, Lang CE. *A comparison of serratus anterior muscle activation during a wall slide exercise and other traditional exercises.* J Orthop Sports Phys Ther 2006;36(12):903-910. doi:10.2519/jospt.2006.2306 (PMID 17193867) | EMG, 20 sanos | ✔ resumen. El deslizamiento activa el serrato a ≥ 90° de elevación, igual que la elevación en plano escapular; |
| W2 | Uysal Ö, Akoğlu AS, Kara D, Sezik AÇ, Çalık M, Düzgün İ. *Theraband applications for improved upper extremity wall-slide exercises.* J Athl Train 2022;57(8):795-803. doi:10.4085/1062-6050-0305.21 | EMG, 20 varones sanos | ✔ resumen. Con banda (codo o muñeca) sube el trapecio medio e inferior; trapecio superior mínimo en todas las variantes |
| W3 | Garcia JF et al. *Variation of muscle recruitment during exercises performed below horizontal arm elevation that target the lower trapezius.* J Electromyogr Kinesiol 2023. doi:10.1016/j.jelekin.2023.102777 (PMID 37159974) | Transversal, asintomáticos | ✔ título y revista (Europa PMC). El deslizamiento en pared y la rotación externa tumbado de lado dieron los picos más altos de trapecio inferior (< 90°) pero un ~30 % menos que Y-prone (según un buscador ◐ sobre el resumen) |
| W4 | Kim SH et al. *Comparison of the effects of isometric horizontal abduction on shoulder muscle activity during wall push-up plus and wall slide in individuals with scapular winging.* J Sport Rehabil 2023. doi:10.1123/jsr.2022-0135 (PMID 36689994) | Experimental | ✔ solo título/revista |

**Matices / disputa.** **Resultados distintos entre estudios**: un estudio griego de 2021 con 13 personas
(◐, visto en un buscador) halló la menor activación de los cuatro músculos en el deslizamiento; W1 y W2 lo
dan por moderado (serrato ≈ 32 % del máximo con el deslizamiento normal, según W2/resumen de buscador).
Son estudios de activación muscular **en jóvenes sanos**, no de eficacia clínica ni de mejora de
movilidad. Decir «activa» no equivale a «corrige la discinesia». El nombre «deslizamiento escapular»
no prueba que la escápula haga lo que se anima.

**Precauciones.** Dolor al elevar el brazo por encima de 90° (pinzamiento): quedarse por debajo de
donde empieza; cirugía de hombro: consultar; no forzar si el hombro «choca».

---

## 5. Dorsal en postura del niño con brazos al frente — estático, por lado, 2 × 30 s

**Músculos.** Dorsal ancho (principal; `dorsal_ancho`), redondo mayor y serrato (de paso); estabilizador:
glúteo (la pelvis hacia los talones) y abdomen. **Anim.** media. **Maniquí**: ninguno. La postura es de
rodillas, cadera cargada hacia los talones y un brazo (o los dos) estirado al frente, con el tronco algo
desplazado hacia el lado contrario para cargar el dorsal de un lado. Cuidado con las rodillas bajo el
suelo y con la espinilla sobre el suelo, que el validador ha dado por «piel bajo el suelo» en posturas
de rodillas.

**Técnica (guías ◐: NASM, Zeel; no hay ensayo):**
1. A cuatro apoyos, sentarse hacia atrás sobre los talones, brazos estirados al frente en el suelo.
2. Caminar con las manos hacia un lado (derecha) para sentir el costado izquierdo del dorsal.
3. Hundir el pecho hacia el suelo; brazo y hombro largos, no encogidos.
4. Mantener y respirar. Cambiar de lado.

**Errores comunes.** Arquear la lumbar en vez de alargar el costado; separar la cadera de los talones;
encoger el hombro; si el hombro «pincha» arriba, subir a una variante con las manos más abajo o en un banco.

**Dosificación.** **No hay ensayo del ejercicio.** Un estudio de 2014 (J Sport Health Sci, ◐ no abierto)
midió en nadadores, piragüistas, jugadores de rugby y controles que la **longitud del dorsal condiciona
la flexión de hombro** (observacional). Un resumen de congreso de la Wichita State (2017, ◐) comparó
contraer-relajar con dinámico sobre la flexión de hombro en jóvenes jugadores de béisbol: aparentemente
mejor el contraer-relajar, sin diseño suficiente para concluir. La pauta es la común.

**Fuentes.**

| # | Fuente | Tipo | Estado |
|---|---|---|---|
| D1 | Estudio observacional sobre longitud del dorsal y flexión de hombro (J Sport Health Sci 2014; Salford) | Observacional | ◐ visto en un buscador; texto no abierto (403). Localizar autores antes de citar |
| D2 | Resumen de congreso Wichita State 2017, estiramiento del dorsal | Resumen | ◐ no apto como cita |
| C1-C4 | | | ✔ |

> **Esta es la ficha con peor respaldo.** Propuesta: citar solo C3/C4 como justificación general y D1
> si se verifica, con el texto «no hay ensayo de este ejercicio» en `matices`. O sustituir por un
> suplente.

**Precauciones.** Rodillas con artrosis o prótesis: toalla debajo o no hacerlo; hombro con dolor en
elevación: variante más baja; embarazo avanzado: abrir las rodillas.

---

## 6. Gato-camello — dinámico, ambos, 2 × 8-10

**Músculos.** Erectores de la columna (flexión-extensión sin carga), abdomen (en la fase redonda);
glúteos y serrato como estabilizadores. **Anim.** media. **Maniquí**: `columna.flexion` (y su reparto
25/35/40 %) para redondear y `columna.extension` si existe (el rango de `columna.flexion` es negativo
para arquear: comprobar); cuadrupedia con las manos bajo los hombros y las rodillas bajo las caderas,
cabeza que sigue la columna (`cuello.flexion` ✔).

**Técnica (McGill y guías ◐):**
1. A cuatro apoyos, manos bajo los hombros, rodillas bajo las caderas, espalda neutra.
2. Redondear la columna empujando el suelo con las manos (gato); cabeza abajo.
3. Pasar a arquear suavemente, pecho adelante y cabeza arriba (vaca), sin forzar el final.
4. Alternar despacio, con la respiración (exhalar al redondear, inhalar al arquear).

**Errores comunes.** Ir deprisa y a rebotes; forzar el final de cada rango; mover solo el cuello;
hundir los hombros entre los brazos; sentarse hacia atrás.

**Dosificación.** **Sin ensayo.** McGill lo describe como un ejercicio de **movilidad sin carga, no un
estiramiento**, para aliviar tensiones del momento antes de un programa de estabilidad, con unos 6
ciclos y pausas de 8-12 s según los resúmenes divulgativos (◐). No estaría bien traducirlo a «8-10 reps»
como dosis sin decir que es práctica; por eso se propone `2 × 8-10 ciclos` lentos.

**Fuentes.**

| # | Fuente | Tipo | Estado |
|---|---|---|---|
| G1 | McGill SM. Cat-camel como ejercicio de movilidad (*Ultimate Back Fitness and Performance*; resumen de ACE y de Backfitpro) | Libro / divulgación | ◐ solo resúmenes secundarios. La cita primaria no se abrió; localizar el artículo de McGill (p. ej. *Strength Cond J* 2010) antes de citar |
| G2 | Un estudio de 2025 de captura de movimiento sobre segmentación lumbar en ejercicios de flexo-extensión (Adequate Segmentation… Marker-Based Motion Capture, PMC12562070) | Metodológico | ◐ solo título; solo sirve para fijar que 2 segmentos lumbares bastan en el modelo |
| C1-C4 | | | ✔ |

**Matices.** La idea de que «lubrica» la columna o «reduce viscosidad» es un racional del programa
de McGill, no una medida (◐). **No decir que alivia el dolor lumbar ni que mejora la postura.** McGill
argumenta contra la flexión repetida bajo carga alta; aquí no hay carga, pero lleva a no forzar el
final del rango.

**Precauciones.** Dolor lumbar agudo que empeora con la flexión: reducir el rango; **hernia discal**
que irradia: parar con hormigueo; **osteoporosis**: no forzar la flexión (fuente de la muestra:
Osteoporosis Canada ◐); muñeca o rodilla dolorida: antebrazos o toalla.

---

## 7. Rotación torácica en cuadrupedia — dinámico, por lado, 2 × 8-10

**Músculos.** Rotación torácica (`erectores`, `trapecio_medio`), oblicuos y pectoral (el lado que
abre); estabilizan glúteos y hombro del brazo de apoyo. **Anim.** media. **Maniquí**: `columna.rotacion`
(ya lo usa el libro abierto) con cadera y rodillas fijas; mano en la nuca (variante «abrir») o el brazo
que pasa por debajo (variante «hilo y aguja»).

**Técnica (guías ◐; Murofushi 2024 la usa en la variante cuadrupedia):**
1. A cuatro apoyos, una mano en la nuca, el codo hacia abajo; el otro brazo apoyado.
2. Rotar abriendo el codo hacia el techo y siguiendo con la mirada; la cadera quieta.
3. Volver al principio con control; 8-10 repeticiones y cambiar de lado.

**Errores comunes.** Que la cadera se desplace hacia atrás (se mueve la lumbar, no la torácica); mover
solo el hombro; ir deprisa; contener el aire.

**Dosificación.** **Respaldo indirecto, pero hay ensayo de esta postura**: Murofushi et al. (2024)
compararon, en 39 sanos y 2 semanas, la rotación torácica en cuadrupedia con la de pie (flamenco)
y las dos mejoraron la rotación torácica de forma parecida: el ejercicio se puede elegir según el
entorno. Los dos ECA de programas de torácica de la muestra (T1, T2) son de apoyo.

**Fuentes.**

| # | Fuente | Tipo | Estado |
|---|---|---|---|
| Q1 | Murofushi K, Mitomo S, Hirohata K, Furuya H, Katagiri H, Kaneoka K, Yagishita K. *Comparative analysis of thoracic rotation exercises: range of motion improvement in standing and quadruped variants.* Acta Med Okayama 2024;78(3):251-258. doi:10.18926/AMO/67200 (PMID 38902213) | Experimental, 39 sanos, 2 semanas | ✔ resumen. Mejora similar de las dos variantes. No lleva grupo control |
| Q2 | Whetstone KS, Matsel KA, Patton AS, Gehres SE, Schwartzkopf-Phifer K. *Reliability and validity of visual estimation in determining thorax rotation mobility using the quadruped lumbar-locked position.* Int J Sports Phys Ther 2024. doi:10.26603/001c.116154 (PMID 38707852) | Estudio de medición | ✔ título. La cuadrupedia «bloqueada» limita la contribución lumbar: respalda que esta postura aísla la torácica |
| T1, T2 | Bayram 2026; Gunaydin 2026 (`fuentes-movilidad.md` §2) | ECA de programas | ✔ |

**Matices.** Q1 no tiene control; el efecto puede ser aprendizaje de la prueba o tiempo. T1 y T2
son de **programas**, no del ejercicio, con resultados mixtos. No decir «mejora la postura» ni
«reduce la cifosis» (T1 no cambió su resultado principal).

**Precauciones.** Osteoporosis o fractura vertebral: limitar el giro repetido y no forzar el final;
hernia con irradiación: parar; cirugía de hombro: el brazo que abre exige rango; dolor costal: no forzar.

---

## 8. Rotación lumbar tumbado (rodillas a un lado) — dinámico, alterno, 2 × 8-10

**Músculos.** Oblicuos y erectores lumbares (movilidad de baja amplitud), glúteo medio de paso.
**Anim.** media. **Maniquí**: `pelvis` con rotación sobre el eje largo y `columna.rotacion` pequeña,
hombros apoyados; las rodillas juntas a 90° de cadera y de rodilla, pies en el suelo.

**Técnica (guías ◐):**
1. Tumbado boca arriba, rodillas dobladas, pies en el suelo, brazos en cruz.
2. Dejar caer las rodillas juntas hacia un lado sin forzar, manteniendo los hombros apoyados.
3. Volver al centro y pasar al otro lado, despacio, alternando.

**Errores comunes.** Despegar el hombro del suelo; forzar la rodilla hacia el suelo con la mano;
mover rápido o a rebotes.

**Dosificación y evidencia.** **No hay ensayo del ejercicio.** Lo único relevante es observacional: en
una resonancia con personas con dolor lumbar crónico y controles, el grupo con dolor mostraba **más**
rotación L5/S1 en tumbado de lado a 45° (PMC5645112/PLoS ONE 2017 ◐ — autores no verificados, solo
visto en un buscador), y un estudio de 3D en rotación de pie vio que la rotación **no estaba reducida**
sino mal coordinada (relación columna-pelvis mayor). **Es decir: en el dolor lumbar el problema no
suele ser falta de rotación, y fomentar más puede no ser lo que se necesita.** Por eso la ficha va
como «movilidad suave» sin promesa terapéutica.

**Fuentes.**

| # | Fuente | Tipo | Estado |
|---|---|---|---|
| R1 | *Relative mobility of the pelvis and spine during trunk axial rotation in chronic low back pain patients: a case-control study.* PLoS One 2017 (PMC5645112) | Caso-control, 15+15 | ◐ visto en un buscador. Abrir y poner autores |
| R2 | Estudio de resonancia de rotación lumbar segmentaria en dolor lumbar crónico y controles | Transversal | ◐ no identificado con autor/año |
| C1-C4 | | | ✔ |

> **Evidencia mínima.** Dos de tres fuentes son ◐ y observacionales. Alternativa: fusionar con 6
> (gato-camello) en una tanda B de «columna» más corta, y dedicar el cuarto hueco a un suplente.

**Matices.** Una rotación ampliada no es mejor. **No prometer alivio lumbar.** Dependiente del
**giro de la pelvis**: si las rodillas no caen juntas, el ejercicio cambia.

**Precauciones.** Dolor lumbar agudo; **hernia con dolor radicular**: parar si baja a la pierna;
**osteoporosis**: no forzar la rotación; embarazo avanzado: acortar el recorrido.

---

## 9. 90/90 de cadera — dinámico, alterno, 2 × 6-8

**Músculos.** Rotadores de cadera: rotadores externos profundos y glúteo mayor/medio en la pierna de
delante (rotación externa); rotación interna en la de atrás (tensor de la fascia lata, glúteo medio).
**Anim.** **alta**: es una transición entre dos posturas de suelo sentadas, con las dos caderas y rodillas
a 90° y un cambio de lado en cada repetición; ambos muslos descansan en el suelo. **Maniquí**: sin
equipo nuevo, pero **hay riesgo de que el validador lo tome por «piel bajo el suelo»** o por
autocolisión de las piernas (como pasó con las posturas de suelo en la muestra). Probar pronto.

**Técnica (guías ◐):**
1. Sentado en el suelo, una pierna delante con rodilla y cadera a 90° (rotación externa), la otra al
   lado con rodilla y cadera a 90° (rotación interna). Tronco erguido.
2. Rotar las rodillas para pasar al otro lado sin usar las manos si se puede, o con ellas si no.
3. En cada lado, opcionalmente inclinar el tronco hacia el pie de delante.
4. Controlar la transición.

**Errores comunes.** Hundirse hacia atrás; rotar con la columna en lugar de con la cadera; ir con
dolor en la rodilla; forzar la rotación interna.

**Dosificación y evidencia.** **No hay ensayo del 90/90.** Hay un ensayo registrado (Duke, NCT03091530)
que compara el *sleeper stretch* con una elevación de cadera a 90/90 con balón en lanzadores, sin
resultados localizados (◐; además es otro ejercicio). Lo más cercano verificado: Bremner et al. 2015
(Int J Exerc Sci) no halló que la figura 4 ni la zancada modificada **añadieran** rango de rotación
interna sobre un calentamiento de 10 min en 30 adultos. Todo lo demás es divulgación (◐).

**Fuentes.**

| # | Fuente | Tipo | Estado |
|---|---|---|---|
| H1 | Bremner CB, Girouard TJ, Samuel MN, Turner CL, Santo AS, Mercer JA. *The acute effect of hip external rotator stretches on hip internal rotation range of motion.* Int J Exerc Sci 2015;8(1):75-84. doi:10.70252/IOJU9840 | ECA, 30 adultos | ✔ resumen. No mide el 90/90; sirve de contrapunto sobre el rango de rotación interna |
| H2 | Cotteret C et al. *The effects of gluteal stretching vs. Lightback on hip rotation range of motion and posterior chain flexibility in healthy subjects: a cross-over clinical trial.* PeerJ 2025 (PMC11806910) | ECA cruzado, 31 | ◐ visto en un buscador (no es el ejercicio) |
| H3 | NCT03091530 (Duke) | Registro | ◐ sin resultados |
| C1-C4 | | | ✔ |

> **Debilidad**: ningún ensayo trata el 90/90. La ficha debe presentarlo como ejercicio de **control
> de la rotación de cadera** habitual en rehabilitación y entrenamiento, sin cifra de beneficio.

**Matices.** Mucha gente no llega a la postura de forma pasiva: no es un test que haya que
superar. La rotación interna de cadera limitada **no** se ha demostrado causa de lesión. Un buen
fisio cita que necesita un mínimo de movilidad previa (Healthline ◐).

**Precauciones.** **Prótesis de cadera** o cirugía reciente: consultar (rotación e flexión extremas);
pinzamiento femoroacetabular: puede dar pinzamiento en la ingle, no forzar; rodillas: la torsión sobre
el pie fijo es un riesgo si la cadera no rota, así que se rota desde la cadera, no desde la rodilla.

---

## 10. Piriforme y glúteo en figura 4 — estático, por lado, 2 × 30 s

**Músculos.** Piriforme y rotadores profundos, glúteo mayor y medio (`gluteo_mayor`, `gluteo_medio`).
**Anim.** media. **Maniquí**: tumbado boca arriba, un pie en el suelo y el otro tobillo sobre la rodilla
contraria («4»); se tira del muslo de apoyo hacia el pecho. Es la forma de enseñarlo sin dolor
lumbar o de rodilla.

**Técnica (guías ◐; Itsuda 2024 la mide en posiciones de flexión):**
1. Tumbado boca arriba, rodillas dobladas. Cruzar el tobillo derecho sobre el muslo izquierdo, justo
   encima de la rodilla.
2. Llevar el muslo izquierdo hacia el pecho con las manos detrás del muslo, hasta notar tirantez en el
   glúteo derecho.
3. Mantener sin levantar la cabeza ni encoger los hombros. Cambiar de lado.

**Errores comunes.** Tirar de la rodilla en vez del muslo (tensión en la rodilla); levantar la pelvis;
forzar la rodilla de arriba con la mano.

**Dosificación.** **Estudio posicional**: Itsuda et al. (2024) midieron con elastografía de ondas de
cizalla la rigidez del piriforme en 12 posiciones en 21 jóvenes y vieron que **sube con más aducción y con
rotación externa**, con el máximo en rotación externa + 110° de flexión + 40° de aducción. Es decir, la
figura 4 con el muslo hacia el pecho y algo de aducción es más eficaz que el 4 «plano». Por otro lado,
**Bremner 2015 no encontró ganancia aguda de rotación interna** con la figura 4 frente a calentar (30
adultos). Las dos cosas caben: se estira el músculo, pero un cambio medible de rango agudo no se ve.

**Fuentes.**

| # | Fuente | Tipo | Estado |
|---|---|---|---|
| F1 | Itsuda H, Yagi M, Yanase K, Umehara J, Mukai H, Ichihashi N. *Effective stretching positions of the piriformis muscle evaluated using shear wave elastography.* J Sport Rehabil 2024;33(4):282-288. doi:10.1123/jsr.2023-0240 (PMID 38593993) | Observacional, 21 varones | ✔ resumen. Mide rigidez, no dolor ni función |
| H1 | Bremner 2015 (ver 9) | ECA, 30 | ✔ |
| F2 | Estudio de modelo con TC del piriforme, Med Eng Phys 2014 (más flexión y rotación externa alargan un 30-40 % más) | Modelo, 7 sujetos | ◐ buscador |

**Matices.** «Síndrome del piriforme» es un diagnóstico discutido; la ficha **no debe diagnosticar ni
tratar «ciática»**. Que el piriforme cambia de función con la flexión de cadera es una hipótesis
discutida (◐, ecografía en 25 adultos).

**Precauciones.** **Prótesis de cadera** o cirugía de cadera: **no** hacerlo sin consultar; pinzamiento
femoroacetabular; dolor lumbar con ciática: no insistir si baja a la pierna; rodilla de arriba dolorida:
bajar el pie.

---

## 11. Aductores en mariposa — estático, ambos, 2 × 30 s

**Músculos.** Aductores de la cadera (aductor largo, corto, magno; grácil), `aductores`. **Anim.** media.
**Maniquí**: sentado con las plantas de los pies juntas y las rodillas abiertas (abducción + rotación externa
de cadera, rodilla flexionada); los pies pueden estar lejos o cerca. La abducción de cadera ya existe en
`cadera.abduccion`; revisar el rango para que la rodilla caiga al suelo.

**Técnica (NASM y guías ◐):**
1. Sentado, espalda larga (sobre una manta si la pelvis cae hacia atrás), plantas de los pies juntas.
2. Dejar las rodillas caer hacia los lados por su peso.
3. Inclinar el tronco hacia delante desde las caderas, con la espalda larga; no empujar las rodillas.
4. Mantener 30 s respirando.

**Errores comunes.** Empujar las rodillas con los codos (rebotar); encorvar la espalda; sentarse con la
pelvis hacia atrás; traer los pies tan cerca que duela la ingle.

**Dosificación.** **Ensayos de rango en aductores, no de la mariposa.** Fjerstad et al. 2018: en 40
adultos sanos con poco rango de aductores, **60 s** de estiramiento estático pasivo o activo dio ganancias
de rango **pequeñas (~1°)** frente a ~0,6° del control, sin diferencias entre ellos y **sin perder
fuerza isométrica**. Es decir, el efecto agudo es mínimo. NASM propone 15-30 s para la mariposa (◐).
30 s es compatible con los comunes.

**Fuentes.**

| # | Fuente | Tipo | Estado |
|---|---|---|---|
| A1 | Fjerstad BM, Hammer RL, Hammer AM, Connolly G, Lomond KV, O'Connor P. *Comparison of two static stretching procedures on hip adductor flexibility and strength.* Int J Exerc Sci 2018;11(6):1074-1085. doi:10.70252/zfuc8076 | ECA cruzado, 40 | ✔ resumen. No es la postura de mariposa |
| A2 | NASM, *Static butterfly stretch* (biblioteca de ejercicios) | Divulgación | ◐ técnica y 15-30 s |
| C1-C4 | | | ✔ |

**Matices.** Los aductores son un lugar frecuente de **distensión inguinal** en deporte; **no se
afirma** que estirar la prevenga (C3: no recomendado). La rodilla no debe quedar «colgando» sin sostén.

**Precauciones.** **Distensión o pubalgia aguda**: no estirar; **prótesis de cadera**: consultar;
dolor de rodilla: apoyar la rodilla en un cojín; no empujar las rodillas con las manos.

---

## 12. Isquiotibiales tumbado — estático, por lado, 2 × 30 s

**Músculos.** Isquiotibiales (`isquios`), gemelo (de paso, si el pie va a dorsiflexión); estabilizador:
abdomen y el cuádriceps de la pierna elevada (rodilla extendida). **Anim.** baja. **Maniquí**: ninguno;
boca arriba, una pierna estirada hacia el techo o apoyada en una pared (`pared` existe), la otra en el
suelo. Con la pierna elevada hay que evitar que la pelvis rote.

**Técnica (guías ◐):**
1. Tumbado boca arriba, una pierna doblada con el pie en el suelo.
2. Subir la otra pierna, rodilla casi estirada, y sujetarla con las manos detrás del muslo (o apoyarla
   en una pared).
3. Acercarla al pecho hasta notar tirantez detrás del muslo, sin levantar la pelvis.
4. Mantener 30 s; cambiar de pierna.

**Errores comunes.** Tirar de la pantorrilla o del pie con la rodilla bloqueada (se estira el nervio
ciático, no el músculo); levantar la pelvis del suelo; forzar hasta el dolor.

**Dosificación.** **El mejor respaldado del lote.** Medeiros et al. (2016) revisaron 19 estudios en
jóvenes sanos: el estático mejora la flexibilidad frente al control (elevación pasiva de pierna recta
con tamaño de efecto 12,04; extensión pasiva de rodilla 8,58; activa 8,35). Bandy e Irion (1994):
en 57 adultos con isquios cortos, **30 s y 60 s ganaron más rango que 15 s o nada** y **no hubo
diferencia entre 30 s y 60 s** tras 6 semanas. Resultados parecidos de Bandy 1997 y Ford 2005 (◐, solo
vistos citados por un buscador).

**Fuentes.**

| # | Fuente | Tipo | Estado |
|---|---|---|---|
| I1 | Medeiros DM, Cini A, Sbruzzi G, Lima CS. *Influence of static stretching on hamstring flexibility in healthy young adults: systematic review and meta-analysis.* Physiother Theory Pract 2016;32(6):438-445. doi:10.1080/09593985.2016.1204401 | Revisión y meta-análisis, 19 estudios | ✔ resumen. **El resumen no da duraciones ni frecuencias**; los valores son tamaños de efecto estandarizados de ese resumen, no grados |
| I2 | Bandy WD, Irion JM. *The effect of time on static stretch on the flexibility of the hamstring muscles.* Phys Ther 1994;74(9):845-850. doi:10.1093/ptj/74.9.845 | ECA, 57 adultos, 6 semanas | ✔ resumen |
| I3 | Bandy 1997; Ford 2005 (duración de 30 a 120 s) | ECA | ◐ citados por un buscador |
| C1-C4 | | | ✔ |

**Matices.** El rango ganado puede deberse en parte a **tolerancia al estiramiento** y no a longitud del
músculo (hipótesis habitual en la literatura; ◐ no verificada aquí). No prometer prevención de
distensiones (C3: no recomendado). Estático antes de un esprint resta rendimiento (C1): mejor después.

**Precauciones.** **Distensión de isquios** reciente: no estirar; **tendinopatía proximal** (dolor en el
isquion al sentarse): evitar las posturas con flexión de cadera pronunciada; ciática o «tirón de
nervio»: doblar un poco la rodilla; hernia con dolor radicular: parar; no rebotar.

---

## 13. Cuádriceps de pie (talón al glúteo) — estático, por lado, 2 × 30 s

**Músculos.** Cuádriceps (`cuadriceps`), recto femoral (el que cruza la cadera), psoas (de paso si la
cadera extiende); estabilizadores: glúteo (de la pierna de apoyo), abdomen. **Anim.** media. **Maniquí**:
de pie sobre una pierna, mano de la misma pierna sujetando el empeine o el tobillo, rodilla flexionada a
unos 100-130°. Hace falta que la mano **agarre el pie**, que hoy el rig no hace (el objetivo de la
mano es barra, asa o paralelas): se puede aproximar dejando la mano pegada al tobillo sin agarre, o
evitarlo haciéndolo tumbado de lado (otro ejercicio). Apoyo con la otra mano en la pared (`pared`).

**Técnica (guías ◐):**
1. De pie, una mano en la pared. Doblar una rodilla y sujetar el pie o el tobillo con la mano del mismo lado.
2. Llevar el talón hacia el glúteo y las rodillas juntas; **pelvis algo atrás** (como en el flexor de
   cadera), caderas hacia delante solo un poco.
3. Notar tirantez delante del muslo. Mantener 30 s. Cambiar de lado.

**Errores comunes.** Arquear la lumbar y sacar las costillas; abrir la rodilla hacia fuera; tirar con
dolor en la rodilla; cerrar el equilibrio sin apoyo.

**Dosificación.** Nakamura et al. (2020/2021; 18 hombres sedentarios): **tres estiramientos de 60 s con 30 s de
pausa**, rodilla flexionada con la cadera a 30° de extensión. El rango de flexión de rodilla subió
con intensidades del 100 % y del 120 % (de la máxima tolerable) pero **no al 80 %**; la rigidez del recto
femoral bajó **solo al 100 %**. Autores: 100 % parece lo mejor en deporte. Un estudio posterior del
mismo grupo (Takeuchi et al. 2021, ◐ solo en buscador) vio que 110 % durante 3 minutos bajó la rigidez y
120 % no: sugieren que importa más la intensidad que la duración.

**Fuentes.**

| # | Fuente | Tipo | Estado |
|---|---|---|---|
| Q1 | Nakamura M, Sato S, Murakami Y, Kiyono R, Yahata K, Sanuki F, Yoshida R, Fukaya T, Takeuchi K. *The comparison of different stretching intensities on the range of motion and muscle stiffness of the quadriceps muscles.* Front Physiol 2020;11:628870. doi:10.3389/fphys.2020.628870 (PMID 33519530) | Experimental, 18 varones | ✔ resumen. Efecto agudo; solo varones sedentarios jóvenes |
| Q3 | Takeuchi et al., Front Physiol 2021 (10.3389/fphys.2021.709655) | Experimental | ◐ solo el enlace; abrir antes de citar |
| C1-C4 | | | ✔ |

**Matices.** Q1 usa «intensidad» como % de la tolerancia: en una ficha se traduce como «tirantez clara,
sin dolor». **Contradice** en parte a C4 (la intensidad no cambió la ganancia de rango crónico); son
medidas distintas (rigidez aguda vs rango a semanas), y la ficha lo dice. La caída de rendimiento
tras estático (C1) se aplica al cuádriceps igual que al resto.

**Precauciones.** **Rodilla con meniscos, ligamento cruzado o artrosis**: puede doler al flexionar al máximo;
**prótesis de rodilla**: consultar; distensión de cuádriceps: no estirar; equilibrio dudoso: mano a la pared.

---

## 14. Rodilla a la pared (movilidad de tobillo y sóleo) — dinámico, por lado, 2 × 10

**Músculos.** Sóleo y tibial posterior (rodilla flexionada), tendón de Aquiles; articulación del
tobillo (dorsiflexión). **Anim.** baja. **Maniquí**: ninguno; `pared` con el pie a unos 10 cm, la rodilla
avanza hacia la pared con el talón en el suelo y vuelve. Con `tobillo.dorsiflexion` y rodilla.

**Técnica (guías ◐; la postura es la del test de Bennell ✔):**
1. De cara a la pared, pie a unos 10 cm de ella (ajustar), dedos rectos.
2. Llevar la rodilla hacia la pared **sin levantar el talón** y sin que la rodilla se desvíe adentro.
3. Si se toca, alejar el pie un poco; si no llega, acercar.
4. Volver; 10 repeticiones con pausa de 1-2 s arriba. Cambiar de pie.

**Errores comunes.** Levantar el talón; rodilla hacia dentro (pie que colapsa); arco hundido; ir deprisa.

**Dosificación y evidencia.** La postura es la del **test de la zancada con carga** (weight-bearing
lunge test): Bennell et al. (1998) demostraron en 13 sanos que medir la distancia dedo gordo-pared o
el ángulo de la tibia es muy fiable (ICC 0,97-0,99). Eso valida la **medición**, no el ejercicio. En
cuanto a hacerlo como movilización: un estudio pequeño con técnicas de Mulligan (◐ buscador) y el
meta-análisis de Medeiros y Martini (2018, G1 de la muestra) para estiramiento estático (+5° de
dorsiflexión) son lo más cercano. No he localizado un ensayo con «rodilla a la pared» repetida como
ejercicio.

**Fuentes.**

| # | Fuente | Tipo | Estado |
|---|---|---|---|
| K1 | Bennell KL, Talbot RC, Wajswelner H, Techovanich W, Kelly DH, Hall AJ. *Intra-rater and inter-rater reliability of a weight-bearing lunge measure of ankle dorsiflexion.* Aust J Physiother 1998;44(3):175-180. doi:10.1016/s0004-9514(14)60377-9 | Fiabilidad, 13 sanos | ✔ resumen. Mide; no entrena |
| K2 | Medeiros DM, Martini TF. *Chronic effect of different types of stretching on ankle dorsiflexion range of motion.* Foot 2018;34:28-35. doi:10.1016/j.foot.2017.09.006 | Meta-análisis, 20 estudios | ✔ resumen (de `fuentes-movilidad.md` G1) |
| K3 | Baumbach SF et al. *The influence of knee position on ankle dorsiflexion.* BMC Musculoskelet Disord 2014;15:246 | Biométrico | ◐ (G3 de la muestra) |
| C1-C4 | | | ✔ |

**Matices.** Con la **rodilla flexionada se estira el sóleo** (el gemelo, que cruza la rodilla, deja de
limitar a unos 20° de flexión según K3 ◐): por eso este ejercicio **completa** al «gemelo contra la
pared» de la muestra. Los grados que se ganan son pocos (K2, Radford 2006: 2-5°) y de relevancia clínica
discutida. Un dorsiflexión limitada se **asocia** a sentadillas con talones despegados, pero no está
probado que ampliarla lo arregle.

**Precauciones.** **Esguince reciente** o pinzamiento anterior de tobillo: no empujar hasta el final; tendinopatía de
Aquiles irritada: no rebotar; diabetes con neuropatía: vigilar la intensidad; apoyo estable en la pared.

---

## 15. Muñecas y antebrazos en cuadrupedia — estático, ambos, 2 × 30 s

**Músculos.** Flexores y extensores del antebrazo (principal); sinergistas: pronador redondo; estabilizadores:
hombro y serrato (cargan el peso). Se anota en la zona más cercana y se dice en `matices`. **Anim.** media.
**Maniquí**: cuadrupedia con las palmas planas, dedos hacia delante (extensión), después dedos hacia
atrás o dorso de la mano en el suelo (flexión). `muneca.extension` va de −80 a 95° ✔, así que ambas
caben. **Posible problema**: carga de la mano contra el suelo; comprobar el validador.

**Técnica (guías ◐):**
1. A cuatro apoyos, manos bajo los hombros, palmas planas con los dedos hacia delante. Mover el peso hacia
   atrás y hacia delante despacio para notar los flexores.
2. Para los extensores: voltear las manos, dorso de la mano en el suelo, dedos hacia las rodillas, y
   cargar el peso muy poco a poco.
3. 30 s por posición; salir despacio.

**Errores comunes.** Cargar de golpe todo el peso (la muñeca no tiene que soportar nada en el dorso);
rebotar; pasar a la posición del dorso con dolor; hundir los hombros.

**Dosificación y evidencia.** **Débil.** Un ECA de 40 pacientes tras ictus (◐ buscador): 30 min diarios de
estiramiento de flexores de muñeca y dedos durante 4 semanas dieron **+5,1° (IC −0,9 a 11,1)** de extensión
pasiva, sin efecto claro. Un ensayo pequeño en 10 escaladoras (◐, Irán, no abierto) vio que holds de 30
a 240 s subían el rango de muñeca pero **bajaban la fuerza con los largos**, y sugieren holds cortos en
calentamiento. Nada con cuadrupedia. Por eso se propone **30 s o menos**.

**Fuentes.**

| # | Fuente | Tipo | Estado |
|---|---|---|---|
| M1 | ECA de estiramiento diario de la muñeca tras ictus (PEDro; 40 pacientes) | ECA | ◐ citado en buscador (autor no verificado: probablemente el grupo de Harvey) |
| M2 | Estiramiento estático de distinta duración sobre fuerza y rango de muñeca en escaladoras (Magiran) | ECA, n = 10 | ◐ resumen vía buscador; revista 403 |
| C1-C4 | | | ✔ |

> **Debilidad**: sin fuente específica verificada. Podría necesitar una segunda ronda de búsqueda en
> PubMed por «wrist» + «stretch» + «healthy».

**Matices.** No hay prueba de que estirar las muñecas prevenga túnel carpiano ni lesión por teclado:
**no afirmarlo**. Una clínica de escalada cita que los ejercicios cargados serían mejores que el estático
(◐, sin cita): no usar.

**Precauciones.** **Túnel carpiano o hormigueo en las manos**, artritis, fractura reciente de muñeca,
hipermovilidad: consultar; dolor agudo en el dorso de la muñeca: variar a antebrazos.

---

## 16. Círculos de muñeca — dinámico, ambos, 2 × 10

**Músculos.** Antebrazo (flexores y extensores) y estabilizadores de muñeca; movilidad articular
(radiocarpiana y mediocarpiana). **Anim.** media. **Maniquí**: el círculo necesita **desviación
radial y cubital**, que el rig no tiene (`muneca.extension` sí, ±). Se puede animar solo la flexión y la
extensión («barrido»), no el círculo.

**Técnica (guías ◐):**
1. De pie o sentado, brazos al frente a media altura o antebrazos apoyados, puños sueltos.
2. Dibujar círculos lentos con la mano, moviendo solo la muñeca.
3. 10 vueltas en un sentido y 10 en el otro.

**Errores comunes.** Mover el codo o el hombro; hacer círculos pequeños y rápidos; apretar los puños
con fuerza.

**Dosificación y evidencia.** **No he encontrado ningún ensayo ni documento científico específico.** Todo lo
que apareció (programas para oficina o escalada) son blogs y clínicas privadas (◐). Es un ejercicio
de calentamiento de práctica habitual; la pauta es convencional.

**Fuentes.**

| # | Fuente | Tipo | Estado |
|---|---|---|---|
| X1 | Guías divulgativas (The Climbing Doctor, Inquirer SportsDoc, UAlberta Livewell) | Divulgación | ◐ no citables como evidencia |
| C1, C3, C4 | | | ✔ |

> **Es el peor respaldado y el más caro de animar** (necesita desviación de muñeca nueva). Propongo
> **descartarlo** y sustituirlo por `balanceo-pierna-pared` o `sentadilla-profunda-sostenida` (§Suplentes),
> o fusionarlo con el 15 como «flexión y extensión de muñeca» dinámica.

**Matices.** No hay evidencia de que prevenga lesión por esfuerzo repetitivo. Cumple como «calentamiento»
solo en sentido práctico (C1/C4 prefieren dinámico antes de actividad).

**Precauciones.** Dolor al girar, chasquido doloroso o inflamación: parar; **túnel carpiano** o fractura
reciente: consultar.

---

# Resumen de pautas para el campo `pauta`

| id | series | min–max | unidad | Respaldo |
|---|---|---|---|---|
| 1 y 2 | 2 | 30–30 | s | Directo para 30 s (Mansoori 2021); no pasar de 30 s |
| 3 | 2 | 30–30 | s | Compatible; el estudio es de medición, no de pauta |
| 4 | 2 | 8–10 | reps | Práctica; sin pauta en los estudios |
| 5 | 2 | 30–30 | s | Compatible con C2/C3; sin ensayo del ejercicio |
| 6, 7, 8 | 2 | 8–10 | reps | Práctica; el 7 tiene estudio de la postura |
| 9 | 2 | 6–8 | reps | Práctica; sin ensayo |
| 10, 11 | 2 | 30–30 | s | Compatible; ensayos de rango pequeños |
| 12 | 2 | 30–30 | s | **Directo**: Bandy e Irion 1994 (30 s = 60 s) |
| 13 | 2 | 30–30 | s | Compatible; Nakamura usa 3 × 60 s |
| 14 | 2 | 10–10 | reps | Práctica; el test está validado, el ejercicio no |
| 15 | 2 | 20–30 | s | Débil; el límite superior de 30 s sale de la prudencia |
| 16 | 2 | 10–10 | reps | Convencional |

# Lo que no he podido verificar

- **Garber 2011, Behm 2016, Medeiros 2018** y otros de pago: cifras del resumen.
- **Mansoori 2021** (N1): texto abierto leído solo en su resumen y sus conclusiones; los p-valores del
  resumen y de resultados difieren.
- **Salford 2014** (dorsal) y **Wichita 2017**: no abiertos (403 y resumen de congreso).
- **Takeuchi 2021**, **Cotteret 2025**, **Duke NCT03091530**, **PMC5645112**, ECA de ictus y escaladoras,
  **Bandy 1997**, **Ford 2005**, **Radford 2006** (la última, en la muestra), el estudio griego de 2021 de
  wall slides y el CT del piriforme: solo vistos citados por un buscador.
- **Técnicas**: todas salen de bibliotecas de ejercicio y guías clínicas (◐); ningún ensayo localizado
  compara variantes de técnica.
- **Ejercicios con menos respaldo**: 5, 6, 8, 9, 15 y 16. Si hay que recortar, empezar por 16 y 8.

# Decisiones para Sócrates / Migue

1. **Cuello (1, 2)**: ¿se toca la cinemática? Recomiendo **sí**, un `cuello.lateral` y un
   `cuello.rotacion` en una sola tanda con ambos (la propuesta ya lo dejó para «si se sigue»).
2. **Fusionar 1 y 2** en una sola ficha con dos variantes: hoy las diferencia el giro de la cabeza,
   y el resto de pasos, errores y fuentes son iguales. Recomiendo **dos fichas** (el catálogo se
   entiende mejor) pero no es crítico.
3. **Ejercicio 16**: recomiendo **sustituirlo** por un suplente.
4. **Ejercicio 8**: dudo del valor; recomiendo **mantenerlo** como movilidad suave pero con matices
   fuertes, o sustituirlo si la tanda B se alarga.
5. **Fuentes pendientes** (3 y 15): antes de redactar, una segunda búsqueda de la fuente específica.

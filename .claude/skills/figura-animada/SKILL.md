---
name: figura-animada
description: Añade o corrige un movimiento del maniquí 3D en un proyecto con el módulo `figura` de la plantilla: poses anatómicas en JSON, agarres, cámara, mapa muscular y el bucle validar → hoja de revisión → mirar. Úsala al escribir un ejercicio nuevo, cuando el validador de movimiento falle, cuando una pose se vea rara o antinatural, o al decidir si algo necesita maniquí.
---

# Figura animada

> **Copia de proyecto (befit).** Sustituye a la global en este repositorio. Lo que manda en el
> encargo comercial es `DECISIONES-comercial.md` (§1, §2, §3b-§3d, §8); el detalle de implementos,
> agarres y máquinas está en `CLAUDE.md` («Al añadir una ficha»). Lo propio de befit va en
> «En befit», al final; si algo de arriba choca con eso, manda lo de abajo.

## Qué es esto y cuándo NO usarlo

El módulo `figura` pone en el proyecto un maniquí con esqueleto y un motor que convierte **poses
anatómicas escritas en JSON** en rotaciones de hueso. Sirve para enseñar cómo se mueve un cuerpo:
ejercicios, estiramientos, ergonomía, primeros auxilios.

**No lo uses para ilustrar.** Si el movimiento no es lo que se explica —si el texto se entiende sin
ver el cuerpo—, el maniquí es decoración cara: cuesta varias horas por movimiento y ese tiempo sale
del contenido. La prueba es la de siempre: escribe los pasos de ejecución **antes**. Si al leerlos
queda claro qué hace el cuerpo, no hace falta el maniquí.

## El modelo mental

El maniquí descansa en T, mirando a **+Z**, con su izquierda en **+X**. Al cargar, cada segmento
recibe una **postura neutra** —de pie, brazos colgando, palmas hacia los muslos— y a partir de ahí
todo se escribe en ángulos anatómicos, no en rotaciones de hueso:

```json
{
  "t": 0.5, "curva": "suave", "etiqueta": "abajo",
  "pelvis": { "posicion": [0, 0.46, -0.3], "orientacion": { "inclinacion": 35 } },
  "columna": { "flexion": 5 },
  "brazos": { "ambos": { "objetivo": "barra", "codo_hacia": [0.2, -1, -0.5], "cierre": 0.8 } },
  "piernas": { "ambos": { "objetivo": [0.17, 0.104, -0.13], "rodilla_hacia": [0.35, 0, 1], "pie_plano": true, "apertura": 20 } }
}
```

- **Metros y grados.** `posicion` de la pelvis en metros de mundo; el maniquí mide 1,83 m y sus
  caderas en pie quedan hacia y ≈ 0,90.
- **`ambos`** se refleja en X para el lado derecho. `i` y `d` mandan sobre `ambos` si están.
- **Un miembro se escribe de dos formas, no de tres:** con ángulos (`hombro`, `codo`) o con un
  `objetivo` que resuelve la cinemática inversa. Lo segundo para todo lo que toca algo —el suelo, un
  banco, una barra—, porque un pie escrito en ángulos se hunde o flota en cuanto cambia la cadera.
- **El polo no es opcional.** `codo_hacia` y `rodilla_hacia` dicen hacia dónde apunta el codo o la
  rótula. Sin ellos hay un círculo entero de soluciones y el solver elige una: rodillas hacia dentro
  incluidas, que es justo el fallo de técnica que la ficha advierte.

## Las cuatro cosas que más se tuercen

1. **Entre poses, no en las poses.** Lo normal es que arriba y abajo estén bien y el problema esté a
   media bajada: interpolar en línea recta baja la cadera antes de llevarla atrás, y el tobillo se
   pasa de rango. Se arregla con **poses intermedias**, no con tolerancias más anchas.
2. **La barra cruza la palma, no la muñeca.** El objetivo de una mano es la muñeca; el motor le suma
   el radio del implemento más medio palmo. Si el primer plano enseña un puño al lado de la barra,
   ese sumando falta o sobra. Y **de qué lado se coge no siempre es «por donde viene el brazo»**:
   colgado de una barra fija la mano va por encima (`agarre_desde: "arriba"`), y con la barra en el
   pecho va por debajo aunque quede bajo el hombro. Sin decirlo, el único recurso es mover la barra a
   una altura falsa hasta que el lado salga bien, que es mentir en la geometría para arreglar el
   dibujo. `agarre_holgura` ajusta la distancia al eje cuando la mano se engancha en vez de rodear.
3. **Los apoyos son planos.** Una mano que aguanta el peso en un banco lleva `mano_plana`; si sigue
   al antebrazo, los dedos entran en el acolchado. Con `mano_plana` el motor abre además el pulgar al
   plano de la palma: colgando, la mano asomaba 13,8 cm por debajo de la muñeca y obligaba a
   levantar el brazo entero, con la palma flotando. Un pie que pisa lleva `pie_plano` y su
   `apertura`; la dorsiflexión sale sola, y es lo que se valida.
4. **Cierra el ciclo.** La última pose debe ser idéntica a la primera o el maniquí salta al repetir.
   El validador lo exige.

## Que no parezca un muñeco

Las poses solas dan un movimiento correcto y muerto: todas las articulaciones salen y llegan a la
vez, los dos lados son clones y el ciclo repite idéntico. Tres cosas lo arreglan, y las tres son
deterministas —nada de azar— porque el validador tiene que ver el mismo movimiento que el visitante.

- **Retraso entre partes.** La cadera manda; el tronco y la cabeza llegan unas centésimas después.
  Va por defecto (`RITMO_POR_DEFECTO`) y se ajusta con `ritmo` en el movimiento. **Los brazos no
  llevan retraso cuando agarran algo**: su objetivo se resuelve contra la posición actual del
  implemento, así que retrasarlos despega las manos de la barra.
- **`asimetria`** (0 a 1): un lado va un pelo antes, la cadera se desplaza unos milímetros y el
  tronco gira un grado escaso. Un grado no se ve; se ve su ausencia.
- **`respiracion`**: `{ "amplitud": 0.004, "ciclos": 1 }`. Los ciclos, **enteros**: con uno y medio,
  el maniquí salta al repetir.

Y el ritmo dentro de cada tramo, con `curva`: `controlada` para la bajada, `esfuerzo` para la
subida —rápido al salir del punto bajo, lento donde se atasca—, `explosiva`, `lineal`.

**Por qué las curvas son como son:** todas empiezan y acaban con velocidad 1, o sea, sin cambiar la
velocidad en la pose. Con curvas normales (`x²` y compañía), cada pose intermedia era un frenazo: en
la sentadilla, la cadera pasaba de 1,56 a 0,27 m por ciclo en un fotograma. Y la interpolación entre
poses es un spline con tangentes acotadas, que pasa por las poses sin tirón y **sin pasarse de
largo**: pasarse en el punto bajo de una sentadilla es rebotar.

Si al mirar el movimiento algo va a trompicones, mide antes de tocar: saca la altura de la cadera
fotograma a fotograma y mira los saltos de velocidad. Es un guion de diez líneas y evita perseguir
la sensación equivocada.

## El bucle de trabajo, y no hay otro

```bash
npm run validar:movimiento          # posa el maniquí en 48 fotogramas y comprueba
npm run build && npx vite preview --port 4173 &
npm run hoja                        # capturas/<id>.png: todas las vistas × las fases
```

La hoja no pasa de ocho columnas: un movimiento de diez poses daba dieciocho viñetas y había que
recortar la imagen por zonas para revisarla. Una hoja que no se puede mirar de un vistazo no sirve
para lo único que existe.

Y entonces **mira la hoja**. El validador sabe si una rodilla pasa de 155°; no sabe si el ejercicio
parece lo que dice ser. Todo movimiento nuevo pasa por: validar → hoja → mirar → corregir. Para el
agarre, la ficha declara `camara.detalle` y la hoja añade una fila de primeros planos; una mano
ocupa treinta píxeles en un plano entero y ahí no se juzga nada.

## Lo que comprueba el validador

Rangos articulares (tabla AAOS con margen, en `src/figura/cinematica.js`), objetivos que no se
alcanzan —dice cuántos centímetros faltan—, piel bajo el suelo o dentro de un implemento sólido
—vértice a vértice, con la pose aplicada—, apoyos declarados que no apoyan, y el equilibrio de la
barra sobre el medio pie cuando la ficha lo pide. Las manos se ignoran en las colisiones: su
contacto con la barra es el agarre.

Si un límite estorba, **mira primero la pose**. La tolerancia se toca solo cuando se puede escribir
por qué, y se escribe en `content/reglas.json`, no en el guion.

## Implementos

`barra` (olímpica, con discos), `barra_fija` (la de las dominadas: sin discos y sujeta por arriba),
`mancuerna` y `banco`; en befit además `pared`, `paralelas`, `kettlebell` y `maquina` (con
`modelo`), descritos en `CLAUDE.md`. Si un ejercicio necesita geometría que no existe, **no lo resuelvas con la
barra olímpica puesta donde sea**: una dominada con dos discos de 45 cm colgando se ve mal en la
ficha y peor en el cartel. Añadir un tipo al módulo son diez líneas en `visor.ts` y una rama en el
validador de colisiones.

## El mapa muscular

Se declara por rol —`principal`, `sinergista`, `estabilizador`— y en befit se pinta con el naranja
de la marca en tres opacidades, **no** con el acento del grupo (§1 de `DECISIONES-comercial.md`). **No pongas porcentajes de activación**: la electromiografía no permite decir
«el pectoral trabaja al 70 %», y un degradado invita a leerlo así. El vocabulario de músculos vive
en `src/figura/musculos.ts` (`ZONAS`) y sus nombres visibles en el `ui.json` del módulo.

## Rendimiento

Un contexto WebGL vivo a la vez: el catálogo usa carteles (`npm run carteles`) y el maniquí solo se
monta en la ficha abierta. En el móvil de gama baja del escenario de auditoría, pintar cuesta más
que posar; si hay que recortar, por este orden: fusionar la geometría de cada implemento, quitar la
sombra, y solo entonces tocar la cinemática.

## En befit

### La malla no se cambia

`public/modelos/maniqui.glb` es también la piel del validador (`scripts/lib/maniqui-node.mjs`,
`scripts/validar-movimiento.mjs`), de `npm run agarre` y de los carteles. Otra malla o un rig
distinto mueven la piel centímetros: 124 movimientos que revalidar, agarres que recalibrar y
carteles que regenerar. Está descartado (§2). Lo que cambia el aspecto se hace en el **material**.

### Material de yeso y material de entreno

- El maniquí es yeso cálido con algo de brillo; articulaciones un punto más oscuras. Los colores
  salen de los tokens `maniqui.cuerpo` / `maniqui.articulacion` (`design/tokens.json`, en CSS
  `--maniqui-cuerpo`, `--maniqui-articulacion`), leídos en `src/figura/visor.ts` con
  `colorDelTema`; no de la constante `COLOR`.
- **Un material por pieza**, nunca uno compartido: `despejar()` cambia la opacidad de cada pieza por
  separado y la caché de three.js cuenta con ello.
- El **material de entreno** —discos, mancuernas, kettlebell, rodillos de máquina— va en el naranja
  (`entreno.implemento`, `--entreno-implemento`), opaco y **sin despejarse nunca** (§3c). Metal y
  acolchado, neutros, y esos sí se velan (`userData.despejable`).
- Con la cámara de lado, el disco que queda delante del cuerpo es un **aro** (borde del 15 % del
  radio, mínimo 22 mm) y entonces el disco del otro lado no se pinta (§3d). De lado, el encuadre
  cuenta la altura de los discos.

### Tinte muscular

Los músculos `principal` (opacidad `panel.tinte_principal`, 0,9) y `sinergista`
(`panel.tinte_sinergista`, 0,45) se tiñen de naranja en el propio maniquí con un `onBeforeCompile`
sobre el material de siempre: cero kB, cero pasadas, la piel del validador intacta. La región de
cada vértice la decide `src/figura/regiones.js` (puro, con `tests/regiones.test.mjs`): hueso
dominante + cara hacia la que mira en reposo. Es aproximado a propósito.

- **Qué se ve en 3D:** lo que `regiones.js` sabe asignar (cuádriceps delante del muslo, isquios
  detrás, aductores dentro, glúteo medio fuera de lo alto del muslo, pecho, espalda, hombro, brazo…).
- **Qué solo está en el mapa SVG** (`src/figura/musculos.ts`, `ZONAS`): serrato, oblicuos, flexores
  de cadera, sóleo frente a gemelo. Mejor no teñir que teñir lo que no es. Si añades una región,
  añade su test.
- El cartel se genera sin tinte. El minimapa de la hoja (`pintarMinimapa`, mismo `dibujar` con
  `compacto`) enseña solo los `principal`, y tiene que coincidir con el tinte y con el mapa grande.

### Cámara: los campos que hay

En `camara` del movimiento (tipo en `visor.ts`): `vista`, `detalle` (hueso de la vista de primer
plano), `proporcion`, `margen` por vista (`frontal`, `lateral`, `tres_cuartos` **y `detalle`**:
>1 aleja; la mano de los círculos de muñeca se salía del cuadro) y `desplazar: [x, y, z]` en metros,
que corre el punto al que mira (cajas de máquina descentradas). Un maniquí diminuto se arregla con
`margen` < 1, no tocando el encuadre del ciclo.

**No existe `acercar`.** Se añadió en E1 para acercar la cámara con la hoja desplegada y se quitó en
E1b, cuando la hoja pasó a pantalla completa (§3c). No lo vuelvas a poner.

### Lo que el validador NO caza

- **Un rodillo despegado.** `contactoMaquina` (`validar-movimiento.mjs`) da por bueno el contacto si
  UN vértice de la zona (media espinilla al tobillo, o el pie) queda a menos de
  `tolerancia_contacto` (1,5 cm). Un rodillo apoyado en el canto del talón, o separado del sitio
  donde debería empujar, pasa en verde: en el curl femoral tumbado iba sobre el talón y hubo que
  llevarlo a mano al tendón de Aquiles (`brazo`, `despegue`). Se mira en la hoja, con `detalle`.
- Que el ejercicio **parezca** lo que dice ser, que una postura parezca sentada cuando no lo es, o
  que los discos tapen el tronco (entonces `vista: "tres_cuartos"`). Todo eso es la hoja.

### Después de tocar el visor: carteles y luego compilar

Cualquier cambio de `visor.ts` (material, luces, discos, encuadre) o de un movimiento cambia su
cartel. `npm run carteles` va **después del último cambio del visor** y **antes de recompilar**:
`carteles` escribe en `public/`, que solo entra en `dist/` al compilar. Si se captura sin
recompilar, las capturas enseñan los carteles viejos. Orden: visor → `npm run carteles` (o con el
id) → `npm run build` → preview → capturar.

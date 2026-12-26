# Demostraciones de ejercicios

La página sigue siendo autónoma: abrir `index.html`. No necesita servidor ni dependencias de ejecución. No se han cambiado las claves de progreso ni los registros de repeticiones/peso.

## Motor

- `poseAt`: interpolación de ida/vuelta o secuencias cíclicas (`loop`). Normaliza tiempos y devuelve copias.
- `limb`: cinemática inversa que limita el objetivo al alcance real **antes** de calcular el codo/rodilla. Evita que el segundo segmento se estire.
- `sideRig`: torso y huesos de longitud constante. `armAngles`/`legAngles` describen movimientos de aislamiento sin desplazar los codos ni flexionar las tijeras.
- `sample`: trayectorias específicas para apoyos fijos, pedaleo o saltos. `otherHand` permite brazos independientes.
- Las dos vistas comparten un reloj por demostración. Pausa, velocidad y movimiento reducido no reinician el recorrido. Se cancela RAF al cerrar la última demostración, pausar todas o esconder la pestaña.
- Se elige la vista útil para cada movimiento. Los esquemas cenitales de apoyos son estáticos y se identifican como tales, en lugar de presentarlos como una segunda animación sincronizada.

Son esquemas 2D orientativos, no captura de movimiento: no representan todos los giros del tronco, agarres ni transiciones tridimensionales. La interfaz lo indica y conserva el enlace a la demostración completa.

Referencias localizadas para revisar movimientos que estaban confundidos:
- Congdon Locomotives (remos alternos): https://www.youtube.com/watch?v=MLXhqMubCTM
- Fly-Row-Press: https://www.youtube.com/watch?v=m2xDgE74ddg
- Guía de Ab Ripper X: https://discover.hubpages.com/health/P90x-Ab-Ripper-X-Step-by-Step-Guide

## Correcciones de animaciones (revisión una a una contra referencias)

- **Dominadas** (`pullup_*`, `chinup`): en la parte alta el hombro quedaba a
  la altura de la barra y el codo terminaba por encima de ella. Ahora el
  hombro se detiene bajo la barra y el codo flexiona hacia atrás y abajo,
  como en la técnica real. Refinamiento posterior: con el hombro a 14 px de
  la barra, en la vista frontal los codos quedan claramente por debajo de la
  barra, y en la lateral el codo describe su arco hacia fuera desde la mitad
  del recorrido en lugar de permanecer alineado con el torso.
- **Sentido de flexión de rodilla** (`dip`, `side_tri`, `curl_conc`,
  `dreya_roll`): la rodilla atravesaba la esterilla en la mitad del
  recorrido; se eligió el lado de flexión que la mantiene arriba (los
  sentados recogen la rodilla hacia el techo).
- **Flexiones** (familia `pushup*`, `plank`, `plyo_pushup`): se verificó
  numéricamente el lado del codo; el codo debe sobresalir hacia los pies
  (nunca por debajo del suelo ni hacia la cabeza).
- **Plyo/clap push-up**: antes el cuerpo se doblaba en la cadera con las
  manos fijas; ahora, tras el empuje, el cuerpo completo (manos incluidas)
  despega del suelo en línea recta.
- **Plank to Chaturanga Iso**: antes era un balanceo mínimo; ahora baja el
  cuerpo a chaturanga flexionando los codos con pausas en ambos extremos.
- **Weighted Circles**: la vista lateral mostraba codos flexionados; el
  ejercicio se ve de frente con los brazos extendidos dibujando círculos,
  así que se restauró la vista frontal y se ocultó la lateral.
- **Bow to Boat**: en «barca» los brazos y las piernas quedaban en lados
  opuestos; ahora el V (piernas y brazos hacia los pies) es coherente, y en
  «arco» las manos sujetan los tobillos por detrás.
- **Oblique V-Up**: la elevación de pierna y hombro era apenas perceptible;
  ahora la pierna y el hombro suben visiblemente el uno hacia el otro.
- **Lunge & Reach**: al subir, el brazo ahora se extiende por encima de la
  cabeza (la cue pedía «extiende el brazo por encima de la cabeza»), como
  en la demostración («reach up as if putting it on a shelf»).
- **Codos en vista frontal** (agarres estrechos, p. ej. `pullup_closed`): la
  flexión real del codo ocurre alrededor del eje z y la proyección 2D con un
  signo fijo lo metía hacia dentro del tronco. `drawFront` ahora elige el
  quiebre que no cruce la línea media (`limbFront`), y una auditoría barre las
  vistas frontales buscando codos hacia dentro: ya no hay ninguno.
- **Dominadas frontales (Reverse Grip Chin-Ups y resto)**: `pullupFrontElbow`
  negaba el ángulo para dibujar el brazo izquierdo como espejo (`rot * side`),
  lo que apuntaba el codo hacia donde no debía, y el ángulo objetivo lo barría
  hacia dentro y cruzaba la línea media. La flexión real es en el eje z (el
  codo viaja hacia dentro de la pantalla), así que en la vista frontal el codo
  ahora baja en **vertical**, manteniendo su x a la altura del hombro: sin
  abrirse ni cerrarse. Al pasar por la horizontal el brazo superior se escorza
  y el codo queda un instante detrás del hombro, como corresponde a la
  proyección.
- **Vistas cenitales de flexiones**: las manos del esquema «desde arriba»
  quedaban a la altura de la cintura; se han subido a la altura del pecho
  (`pushup`, `pushup_narrow`, `pushup_wide`, `pushup_diamond` y
  `one_arm_pushup`), que es donde se apoyan en una flexión.
- **Dominadas frontales, brazo extendido** (`pullup_wide`, `pullup_closed`,
  `chinup`, `pullup_switch`, `pullup_corncob`): colgado, el IK rígido doblaba
  el codo y brazo y antebrazo quedaban en quiebre. Ahora `pullupFrontElbow`
  coloca el codo sobre la recta hombro–mano mientras el brazo está extendido
  (colineales, como en la realidad) y, al flexionar, lo gira hasta abajo en
  vertical con la x fija a la altura del hombro.
- **Esquema cenital de flexiones, brazos extendidos**: en la vista «desde
  arriba» el brazo va estirado, así que `drawFront` dibuja hombro, codo y
  mano alineados en una recta (`frontStraightArms`), sin quiebre del IK ni
  mano proyectada.
- **Remo inclinado** (`row_bent` «Heavy Pants», `row_one` «Lawnmowers»):
  el torso estaba demasiado horizontal y los pies en zancada larga. Como en
  la referencia: torso a ~45° con espalda recta, brazos colgando casi rectos
  bajo los hombros y pies bajo la cadera con rodillas semiflexionadas hacia
  el frente.
- **Dive-Bomber Push-Ups**: la posición alta era una plancha inclinada; ahora
  el cuerpo forma una V con dos lados rectos —tronco y brazos en una recta
  (mano–hombro–cadera) y piernas en la otra (cadera–pie)—, con los apoyos en
  el suelo.

## Días de actividad completa con vídeo

Los días que son una sesión entera en vez de una serie de ejercicios (no hay
lista de ejercicios que registrar) muestran en el popup un enlace al vídeo de
la actividad completa en YouTube:

| Día | Vídeo |
| --- | --- |
| Plyometrics | https://www.youtube.com/watch?v=oUzX9LcQq5k |
| Yoga X | https://www.youtube.com/watch?v=-PXex6zLSX8 |
| Kenpo X | https://www.youtube.com/watch?v=hKeC-d7UX5c |
| X Stretch | https://www.youtube.com/watch?v=vzbmMT5wghY |

Los enlaces están en el campo `video` de cada entrada de `WORKOUTS` y se
renderizan en `#popVideo` desde `onCellClick`. Descanso y la semana de
preparación aeróbica quedan fuera (no hay un vídeo concreto que enlazar). Un
test (`tests/animations.test.cjs`) comprueba que toda actividad completa tenga
un enlace válido y que ninguna entrada con lista de ejercicios lo tenga.
- **Corn Cob Pull-Ups**: la pose alta dejaba el hombro sobre la barra y el
  codo por encima de ella; se bajó el hombro 14 px como en el resto de las
  dominadas.
- **Cues corregidas**: `In & Out` (brazos estirados arriba según la guía de
  Ab Ripper X, con las manos al suelo como modificación) y `Mason Twist`
  (manos unidas frente al pecho girando el tronco).

Verificadas y consideradas correctas tras la revisión: leg climb (trepar la
pierna con las manos), scissors, hip rock 'n roll / pulse-ups, steam engine,
scarecrows, throw the bomb, duck/deadlift squats, lunges y sus variantes,
skaters, jumps, dreya roll, prison cell push-up, superman/banana, v-up roll,
crunchy frog, bicycle, row/lawnmower, fly, curls y kickbacks.

## Calendario y avatares

- **Día actual resaltado en amarillo**: la cabecera del día y la celda (también
  cuando está completada) usan una paleta amarilla (`#fde047`/`#facc15`) en
  lugar del acento verde anterior.
- **Desplazamiento inicial**: `scrollToToday` alinea la columna `(hoy − 3)`
  con el borde del área de días (tras la columna fija de nombres), de modo que
  hoy queda como la **cuarta columna de días visible** desde la izquierda.
- **Vista ampliada de avatares**: al pasar el cursor por la foto de un
  participante se muestra una vista ampliada fija (132 px) junto al avatar,
  con delegación de eventos en el contenedor del calendario (`#avaPreview`).

## Pruebas

Sin dependencias:

```sh
node --test tests/animations.test.cjs
```

Comprueba cobertura, sintaxis, dimensiones de las poses, huesos de longitud constante en 241 muestras por patrón, apoyos de flexiones, codos fijos, tijeras extendidas, continuidad del bucle, alineación del brazo extendido en dominadas y esquemas cenitales, la V del dive-bomber, los pies bajo la cadera en el remo inclinado, que ninguna articulación atraviese el suelo y que `drawSide`/`drawFront` no lancen errores en ningún patrón ni vista (barrido de choque contra un DOM SVG simulado; fue lo que catchó el fallo que rompía las demostraciones de la familia de flexiones). No sustituye la revisión visual de la técnica.

Integración opcional con Playwright (instalación fuera del proyecto):

```sh
npm install --prefix /tmp/p90x-browser playwright
/tmp/p90x-browser/node_modules/.bin/playwright install chromium
PLAYWRIGHT_MODULE=/tmp/p90x-browser/node_modules/playwright node tests/browser.cjs
```

Abre los 118 ejercicios únicos, dibuja 1.104 estados de sus vistas y comprueba errores JavaScript/SVG, reproducción, pausa, velocidad, limpieza de RAF, movimiento reducido y dimensiones del popover en móvil.

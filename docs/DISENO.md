# Diseño

## Idea
Primer trabajo: turno de noche en la recepción de HIERRO 24. El gimnasio cierra a las 00:00, pero alguien sigue entrenando. Hay que aguantar hasta las 06:00.

## El malo: «El Chipi»
El entrenador de HIERRO 24. Enorme, tatuado, rapado, con bañador, cadena y pulsera. Lleva siempre la misma sonrisa, demasiado grande, y no parpadea. No habla. Nunca está quieto: siempre entrena, pega puñetazos al aire o se balancea de impaciencia. Lo que no se ve es cómo cambia de sitio: al volver a mirar, ya no está.

Ya está hecho en `public/models/malo.glb`: 39.485 triángulos, 5 materiales, esqueleto de 19 huesos y 3,2 MB. Se carga con `src/monster/Malo.js`. Mira al eje +z.

| Animación | Uso |
|---|---|
| `quieto` | De pie. De espaldas es lo mismo girándolo 180° |
| `caminar` | Pasillos y sombras. No avanza sola: hay que mover el objeto |
| `acechar` | Ladea la cabeza mirando a la cámara |
| `asomarse` | Se inclina desde detrás de una puerta |
| `sentado` | En bancos y máquinas, con el asiento a unos 0,5 m |
| `ataque` | Susto final, 1,2 s. Avanza unos 0,7 m |
| `espasmo` | Sacudida de cabeza de 1,2 s |
| `pressBanca`, `sentadilla`, `biceps` | Entrena con pesas. No están en el modelo: se generan en `src/monster/ejercicios.js`. Si lo miras mucho rato, se enfurece y va el triple de rápido |
| `posar`, `fotos` | Ante los espejos: marca músculo o se hace fotos con el móvil y flash. También generadas en `ejercicios.js` |
| Máquinas y rarezas | Usa todas las máquinas y mueve sus piezas. También cuelga boca abajo, anda como una araña, se da cabezazos o baila. Se generan en `src/monster/usarMaquinas.js` |
| `boxeo`, `impaciente`, `flexiones`, `abdominales`, `escuchar` | Lo que hace fuera de las máquinas, en las puertas y en el ventanal. En `src/monster/inquieto.js` |
| `pinchazo` | Escena del principio de la noche 2. En `src/monster/Pinchazo.js` |

**Cambio de forma.** Desde la noche 2 tiene más brazos, cuello y pecho, la piel roja y va más rápido (`forma` y `brio` en `NOCHES`). El modelo no se toca: `src/monster/Forma.js` ensancha lo que cuelga de cada hueso mientras se juega.

A veces entrena a un ritmo que no es normal: muy rápido, muy lento o a tirones (`RITMOS`). Si lo miras por cámara mientras entrena, sigue, pero gira la cabeza hacia ti.

Cómo darle miedo:
- Luz desde arriba o de lado, nunca de frente. Media cara a oscuras.
- Por cámara, llama a `malo.verPorCamara(true)`: los ojos brillan. En persona, `false`.
- Cambia de pose con la cámara cortada o cuando el jugador no mira, sin fundido.

## Controles
- Ratón a los lados: girar la vista dentro de la recepción.
- A / D: cerrar o abrir puerta izquierda / derecha.
- R: foco del ventanal (botón rojo), solo la noche 3 desde la 01:00.
- Q / E, mantener: luz del pasillo izquierdo / derecho. Pulsada rápido varias veces, ahuyenta a El Chipi si está en esa puerta.
- Espacio: abrir o cerrar el monitor. 1 a 6: cambiar de cámara.
- Todo también con botones en pantalla. Esc: pausa.

## Reglas
- Cada hora dura 1 min. La noche dura 6 min, sin contar las escenas, que paran el reloj.
- Batería: empieza en 100 %. Gasto fijo 0,12 % por segundo, más 0,24 por cada puerta cerrada, 0,24 por cada luz y 0,17 con el monitor abierto.
- Sin batería: se abren las puertas, se apaga todo, se oye el silbato, empieza a sonar una cajita de música cada vez más lenta y desafinada y, entre 9 y 20 s después, se corta de golpe y ataca. Si dan las 06:00 antes, el jugador se salva.
- Dificultad: un jugador normal pierde un 30 % de las veces la noche 1, un 60 % la 2 y un 90 % la 3. Jugando perfecto se ganan siempre las tres. Medido con simulaciones.
- La noche se complica poco a poco, sin saltos bruscos. De 00:00 a 06:00, en la noche 1 (las otras, en la tabla de noches):
  - El nivel sube de forma continua entre el valor de una hora y el de la siguiente.
  - El tiempo entre intentos de moverse baja de 8 s a 4,6 s.
  - La espera en las puertas baja de 8 s a 5 s.
- El malo intenta moverse cada cierto tiempo (en la noche 1, de 8 s a 4,6 s). Tira de 1 a 20: si sale menor o igual que su nivel, se mueve.
- Si el jugador lo mira por cámara, no se mueve. Tras 6 s seguidos mirándolo, la cámara se corta 4 s y queda libre.
- En una puerta espera de 8 s a 5 s, según la hora. Si está cerrada al acabar, da tres golpes que hacen temblar la recepción, grita, quita un 3 % de batería (1,5 % en la noche 2) y vuelve a la zona despejada. Si está abierta, ataca.
- Parpadearle la luz lo ahuyenta, con la puerta abierta o cerrada: 3 destellos en menos de 3 s la noche 1, 4 la noche 2 y 6 en 2 s la noche 3. Cada uno lo frena al menos 0,6 s y le hace dar un paso atrás. Casi no gasta batería. No sirve antes de que llegue, en la otra puerta ni en un apagón. La lógica está en `src/systems/destellos.js`.
- Nunca ataca sin aviso: antes siempre hay pasos o respiración en el lado correcto.

## Jugar dos
- Menú, «Jugar con un amigo»: uno crea la sala y le dice el código de 5 letras al otro. Solo caben dos.
- Dos sillas. Quien crea la sala se sienta a la izquierda y lleva la puerta (A) y la luz (Q) de ese lado; el otro, a la derecha, con D y E. Nadie puede tocar los mandos del compañero, pero ve si están encendidos.
- Las cámaras las usa uno cada vez. Al otro le sale «Cámaras ocupadas» y sigue viendo la recepción.
- La batería es común: gasta lo que usen los dos.
- Si El Chipi entra por cualquier puerta, pierden los dos. La pausa también es para los dos.
- Se ve al compañero: gira la cabeza hacia donde mira, alarga el brazo al usar su puerta o su luz y mira la pantalla cuando está en las cámaras.
- Elige la noche quien crea la sala, entre las que haya desbloqueado. Al superarla, avanzan los dos.
- Reglas en `src/systems/equipo.js`. Conexión en `src/red`: el ordenador de quien crea la sala lleva la partida y manda 15 copias por segundo; el otro las enseña. Los mensajes pasan por un servidor propio en Vercel (`api/sala.js`), así que funciona aunque cada uno esté en una red distinta. Vercel corta cada conexión a los 5 minutos: el juego abre otra antes, sin parar la partida.

## Carreras
A veces, en vez de andar, viene corriendo a una puerta (15 % la noche 1, 30 % las otras dos). Se oyen pisadas rápidas y gritos y se le ve cruzar por delante del ventanal. La luz no lo frena: hay que cerrar la puerta antes de que llegue (de 6 a 5 s la noche 1, de 4,4 a 3,6 la 2 y de 4,2 a 3,6 la 3). Da un solo golpe, que quita un 1 % de batería, y se va. Aquí el aviso nunca miente. Números en `CARRERA` y en `carrera`, dentro de `NOCHES`.

## Gritos
El Chipi grita cada 30 a 55 s la noche 1, 18 a 36 la 2 y 9 a 20 la 3, siempre desde donde está de verdad. Calla mientras escucha, mientras corre y en el baño. Lógica en `src/systems/gritos.js`.

## Voces
Todas hablan en andaluz, ceceando; los textos en pantalla van en castellano normal. La grabación de las normas está en `public/audio/voz` y los diálogos, en `public/audio/voz/dialogos`. Lo que dura cada diálogo está en `src/guion.js`: las escenas se ajustan solas.

## Escenas
La noche se para mientras duran, se ven a la vez en los dos ordenadores y se pueden saltar. Los tiempos están en `ESCENAS` y cada una tiene su archivo en `src/monster`.
- **vaso**, **llegada** y **charla**, antes de la noche 1 (solo al empezar partida, no al reintentar). Por la tarde, un cliente echa unas gotas en su vaso y El Chipi, todavía con su cara normal (`src/monster/Cara.js`), se lo bebe por error. El cliente se marcha. Ya solo, le da hipo, disimula y se transforma. A las 23:30 llegan los vigilantes (uno o dos) y el encargado les explica el puesto. Jugando dos, charlan ya sentados, algo huele raro, se oye un golpe y empieza la noche con la grabación de las normas. Personajes en `src/world/Persona.js`, escenas en `src/monster/Prologo.js`.
- **pinchazo**, al empezar la noche 2.
- **furia**, al empezar la noche 3: más rojo y enfadado, bebe una lata inventada («BRUTO») mirando una foto del vigilante (o de los dos, si juegan dos), se la come, se pincha tres veces y grita.
- **boton**, noche 3 a la 01:00: clava los tablones, se asoma entre ellos y se descubre el botón rojo de la mesa.
- **rotura**, noche 3 a las 03:00: rompe el ventanal.
- **huida**, al superar la noche 3: ve que son las 06:00, vuelve a su aspecto normal, empapado en sudor, y huye por la puerta principal. La calle (`src/world/Calle.js` y `src/world/casas.js`) es un decorado inspirado en una calle de pueblo con soportales, carril rojo, naranjos y coches aparcados. Todavía es de noche. No lleva nombres ni marcas reales.
- **maletin**, al recogerlo en la salida: se abre, está lleno de billetes inventados y, al levantar la vista, un encapuchado de negro mira desde la acera de enfrente.

## Salida andando
Tras la huida, el jugador se levanta y anda hasta la puerta principal. Ya no hay peligro ni prisa: no corre el reloj ni se gasta batería.
- W A S D para andar. El ratón controla la vista, con el cursor escondido; las flechas también giran. Escape suelta el cursor y abre la pausa, desde la que se llega a Opciones, donde está la sensibilidad (20 a 300 %). Al seguir, el ratón vuelve a mirar (si no, con un clic). Una flecha en pantalla indica la salida. En pantallas táctiles se mira arrastrando el dedo y hay un botón «Andar».
- Junto a la puerta hay un maletín. Se recoge con E o con su botón, y termina la noche.
- Jugando dos, cada uno mueve al suyo y ve andar al otro. Hay que llegar los dos; si uno no viene, a los 20 s se puede salir sin él.
- Reglas en `src/systems/escape.js`; por dónde se puede pisar se calcula con las piezas del gimnasio (`src/systems/suelo.js`). Números en `ESCAPE`.

## Asedio de la última noche
Noche 3, desde la 01:00: casi toda la noche atacando. La lógica está en `src/systems/asedio.js` y los números en `ASEDIO`.
- El Chipi clava 6 tablones en el ventanal y deja sin cámaras. Los efectos suenan casi el doble de fuertes y la música se calla.
- **Los ojos mienten, el sonido fuerte no.** Más de la mitad de las veces, el texto y el parpadeo de la luz señalan la puerta contraria. También hay avisos escritos sin sonido y pasos falsos: flojos, lejanos y sin respiración al final.
- Botón rojo (R): enciende un foco sobre el ventanal. Lo puede usar cualquiera de los dos jugadores y gasta como una luz. Mientras El Chipi escucha pegado a los tablones, seis destellos lo echan.
- Desde las 03:00 el ventanal está roto y también entra por ahí (4 de cada 10 visitas). No hay puerta: solo lo echa el foco.
- Para echarlo: cerrar su puerta y mantener su luz 1 s. Con la puerta cerrada pero sin luz, sigue golpeando y quita un 1,5 % de batería cada 3 s. Con la puerta abierta, la luz fija no sirve y entra. Parpadeársela (6 destellos en 2 s) lo echa con la puerta abierta o cerrada.
- **Te está escuchando:** a veces se pega a los tablones, se le ven los ojos por la rendija y susurra. No hay que tocar puertas ni luces hasta que se vaya. Si se hace ruido, va a una puerta y entra en 3 s.
- Descansa de 2 a 4 s entre visitas, y cada vez menos. En la puerta espera de 5,4 a 4,6 s, y cada destello lo frena.
- Simulación: el jugador perfecto gana siempre; el bueno, un 79 %; el normal, un 9 %.

## Noches
| Noche | Nivel por horas (00 a 05) | Novedad |
|---|---|---|
| 1 | 0, 13, 16, 17, 18, 19 | Un audio del encargado, con subtítulos, explica los controles |
| 2 | 15, 17, 18, 19, 20, 20 | Empieza con la escena del pinchazo (10 s, se puede saltar y no se repite al reintentar). Intentos de 4 a 2,4 s y espera en puertas de 4,7 a 3 s. Cada 40 a 70 s falla una cámara durante 8 s |
| 3 | 17, 20, 20, 20, 20, 20 | Extrema. Intentos de 3,4 a 2,4 s y espera en puertas de 6 a 4,5 s. La primera hora trae ruidos falsos cada 9 a 18 s y dos apagones de 6 s; a la 01:00 empieza el asedio |

Al superar cada noche: pantalla de 06:00 y una nota corta que cuenta algo de El Chipi. Tras la 3, final.

## Aspecto
- Realista pero sucio, tipo indie. Gimnasio casi a oscuras, con niebla ligera.
- Luz: tiras LED azules en el techo, luz cálida tras los espejos y rojo del reloj.
- Colores: amarillo `#E3C62B`, LED `#2F5BFF`, azul oscuro `#1F2350`, luz cálida `#FFD27A`, ladrillo `#B3AEC0`, suelo `#14151A`.
- Posprocesado: grano, viñeta, bloom suave y algo de aberración cromática.
- Cámaras: menos resolución, líneas, ruido, hora y nombre. Interferencia al cambiar.
- Texturas generadas por código: ladrillo, goma con motas, hormigón y metal gastado.

## Sonido
Música de fondo: la megafonía sigue puesta de madrugada. Un ritmo grave que parece venir de otra sala, un piano roto que intenta tocar la canción de la clase y unas cuerdas que rozan. Cada capa dura distinto, para que no se repita igual. Con la tensión manda el ritmo y las cuerdas. Se frena y se desafina con la tensión, baja si El Chipi está en una puerta, se para como una cinta en los apagones y sin batería, y cada noche suena más floja. Se decide en `src/systems/mezcla.js`.

Primero sintetizado con Web Audio, para no depender de archivos. Después se puede cambiar por grabaciones en `public/audio/`.
- Fondo: fluorescentes, ventiladores y nevera.
- Pistas: discos que chocan (máquinas), mancuerna que cae (mancuernas), cinta que arranca, puerta del WC y pasos en estéreo.
- El silencio también asusta: baja el fondo unos segundos antes de algo importante.
- Terror psicológico: el sonido tiene que hacer dudar al jugador, no solo sobresaltarlo.
  - Zumbido muy grave que crece poco a poco cuando El Chipi se acerca. Casi no se nota hasta que se corta.
  - Notas que desafinan despacio y nunca terminan de resolver.
  - Respiración lejana al ritmo de alguien que entrena, que se para cuando abres el monitor.
  - Alguien cuenta repeticiones en voz baja, sin que se entienda. Nunca llega a la última.
  - Pasos que se detienen justo cuando dejas de mirar, y golpes de disco en una zona vacía.
  - Latido del jugador con poca batería o con El Chipi en una puerta.
  - Los sonidos engañosos nunca suenan en las puertas: ahí el aviso siempre es verdad. Única excepción: el asedio de la última noche.
  - No se repiten seguidos y cambian cada noche. En la noche 3 la música es la más floja, pero los engaños casi no paran.
- Si se usan grabaciones, solo con licencia libre (CC0 o similar), y se apunta su origen en `public/audio/ORIGEN.md`.

## Miedo
Hecho en la fase 5: los números están en `MIEDO` e `IMAGEN` (`src/config.js`), cuándo ocurre cada cosa en `src/systems/miedo.js`, los sonidos en `src/audio/efectos.js` y los sucesos en `src/world/Sucesos.js`. A la tele, la polea y el reflejo se suma la pantalla de la mesa, que cambia de texto.

- Sucesos sin peligro, máximo 2 por noche: la tele se enciende sola, una polea se mueve, el malo se refleja en un espejo.
- Susto de ataque: menos de 1,5 s, imagen y sonido a la vez: `rugido.wav` y `grito.wav`, que siguen sonando sobre la pantalla de derrota.
- Opciones: volumen, brillo, música, reducir destellos y reducir temblor. Aviso de sustos y destellos al empezar.

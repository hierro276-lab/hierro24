# Mapa

Provisional: las medidas se han estimado a partir de «más de 300 m²» y de fotos. Todas van en `config.js` para corregirlas fácilmente.

Unidades en metros. `x`: de la pared de espejos (0) a la pared contraria (12). `z`: de la calle (0) al fondo (25). `y`: altura, techo a 3,5.

## Zonas
| Zona | x | z | Contenido |
|---|---|---|---|
| Despejada | 0–8 | 0–8 | Suelo libre, mancuernas pequeñas, escaparate en z=0 |
| Pared del reloj | 0–2 | 3–8 | Espejos con luz, reloj rojo con la hora de la partida, tele, ventiladores |
| Máquinas | 0–8 | 8–18 | Poleas en el centro, prensas y bancos |
| Mancuernas | 0–8 | 18–25 | Filas de mancuernas, bancos y ventanas |
| Pierna | 8–12 | 18–25 | Prensas, rincón estrecho |
| Bloque oscuro (WC) | 8,5–12 | 4–11,5 | Puerta en x=8,5 z=9 |
| Pasillo | 8,5–12 | 11,5–13 | Entre los dos bloques |
| Bloque amarillo (recepción) | 8,5–12 | 13–18 | Puesto del jugador |

Entrada en z=0, x de 8,8 a 10,4. Columnas de hormigón de 0,5 m en (2,5, 8), (8,2, 8) y (2,5, 18).

## Recepción (inventada)
El jugador está en (11, 15,5) y mira hacia x=0. Delante tiene el mostrador y un cristal que da a las máquinas.
- Puerta derecha: pared z=13, da al pasillo.
- Puerta izquierda: pared z=18, da a la zona de pierna.

## Cámaras
| Cámara | Posición (x, y, z) | Mira a |
|---|---|---|
| 1 Entrada | (1, 3, 7,5) | (9, 1, 0,5) |
| 2 Reloj | (7,5, 3, 2) | (0, 1,5, 6) |
| 3 Máquinas | (7,8, 3, 8,5) | (3, 1, 15) |
| 4 Mancuernas | (7,5, 3, 18,5) | (1, 1, 24) |
| 5 Pierna | (10,4, 3, 18,3) | (9,9, 1, 24) |
| 6 WC | (4,5, 3, 9) | (8,5, 1, 9) |

Comprueba que ninguna columna o máquina tapa la vista y ajusta si hace falta.

## Rutas del malo
Empieza en el WC. En cada movimiento elige un destino al azar de su fila.

| Desde | Puede ir a |
|---|---|
| WC | Despejada, Máquinas |
| Despejada | Reloj, Máquinas, WC |
| Reloj | Despejada, Máquinas, WC |
| Máquinas | Reloj, Mancuernas, Puerta derecha |
| Mancuernas | Máquinas, Pierna |
| Pierna | Mancuernas, Puerta izquierda |
| Puerta derecha o izquierda | Ataque o vuelta a Despejada |

En las puertas no lo ve ninguna cámara: solo se detecta con la luz del pasillo o el sonido.

Cuando vuelve al WC se le ve entrar por la cámara 6 y cerrar la puerta. Dentro no se le ve, pero se le oye y hay luz por debajo de la puerta.

La posición de cada máquina está en `MAQUINAS`, dentro de `src/config.js`. Los sitios exactos de cada zona, su pose y las cámaras que los ven están en `ZONAS`, dentro de `src/config.js`.

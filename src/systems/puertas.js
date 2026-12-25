// Puertas y luces de pasillo. `lado` es 'izquierda' o 'derecha'.
import { hayApagon } from './averias.js';
import { apuntarDestello } from './destellos.js';

const hayCorriente = (estado) => !estado.sinBateria && !estado.ataque && !estado.resultado;

export function alternarPuerta(estado, lado) {
  if (lado in estado.puertas && hayCorriente(estado)) estado.puertas[lado] = !estado.puertas[lado];
}

export function ponerLuz(estado, lado, encendida) {
  if (lado === 'ventana' && !estado.asedio.boton) return;
  const antes = estado.luces[lado];
  estado.luces[lado] = encendida && hayCorriente(estado) && !hayApagon(estado);
  if (estado.luces[lado] && !antes) apuntarDestello(estado, lado);
}

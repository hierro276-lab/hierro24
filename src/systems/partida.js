// Avanza la partida un instante. No sabe nada de Three.js ni de la pantalla.
import { MALO, NOCHES } from '../config.js';
import { avanzarReloj, nocheTerminada } from './reloj.js';
import { gastarBateria } from './bateria.js';
import { avanzarCortes } from './camaras.js';
import { avanzarAverias } from './averias.js';
import { avanzarMiedo } from './miedo.js';
import { avanzarAsedio } from './asedio.js';
import { avanzarMalo } from './ia.js';
import { avanzarGritos } from './gritos.js';
import { ponerEscena, seguirEscenas } from './escenas.js';
import { avanzarEscape, crearEscape } from './escape.js';
import { apagarLuces } from './luces.js';

function superarNoche(estado) {
  estado.resultado = 'superada';
  estado.monitor.abierto = false;
  apagarLuces(estado);
}

// Con las luces de los pasillos encendidas, para ver por dónde se anda.
function empezarSalida(estado) {
  estado.escape = crearEscape();
  estado.puertas.izquierda = estado.puertas.derecha = false;
  estado.luces.izquierda = estado.luces.derecha = true;
}

// La última noche, antes de acabar, se le ve huir y después salen los vigilantes.
function acabarNoche(estado) {
  const { final, escape } = NOCHES[estado.noche - 1];
  if (final && estado.cualEscena !== final) ponerEscena(estado, final);
  else if (escape) empezarSalida(estado);
  else superarNoche(estado);
}

export function avanzarPartida(estado, segundos, azar = Math.random) {
  if (estado.resultado) return;
  if (estado.escena || estado.siguen.length) {
    estado.escena = Math.max(0, estado.escena - segundos); // la noche está parada
    if (!estado.escena) seguirEscenas(estado);
    return;
  }
  if (estado.escape) {
    if (estado.cualEscena === 'maletin') superarNoche(estado);
    else avanzarEscape(estado, segundos);
    return;
  }
  if (estado.ataque) {
    estado.ataque.segundos += segundos;
    if (estado.ataque.segundos >= MALO.segundosAtaque) estado.resultado = 'derrota';
    return;
  }
  avanzarReloj(estado, segundos);
  if (nocheTerminada(estado)) {
    acabarNoche(estado);
    return;
  }
  gastarBateria(estado, segundos);
  avanzarCortes(estado, segundos);
  avanzarAverias(estado, segundos, azar);
  if (avanzarAsedio(estado, segundos, azar)) {
    if (!estado.ataque && !estado.escena) avanzarGritos(estado, segundos, azar);
    return;
  }
  avanzarMalo(estado, segundos, azar);
  avanzarGritos(estado, segundos, azar);
  if (!estado.ataque) avanzarMiedo(estado, segundos, azar);
}

// Entrega los avisos pendientes y vacía la lista.
export function recogerSucesos(estado) {
  return estado.sucesos.splice(0);
}

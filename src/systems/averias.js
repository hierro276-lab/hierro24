// Novedades de las noches 2 y 3: cámaras que fallan y apagones cortos.
import { CAMARAS, NOCHES, RELOJ } from '../config.js';
import { avisar } from './ia.js';
import { apagarLuces } from './luces.js';

const entre = ([minimo, maximo], azar) => minimo + azar() * (maximo - minimo);

export const hayApagon = (estado) => estado.averias.apagon > 0;

function fallarCamaras(estado, { cada, dura }, segundos, azar) {
  const { averias, monitor } = estado;
  averias.fallo = (averias.fallo ?? entre(cada, azar)) - segundos;
  if (averias.fallo > 0) return;
  const numero = 1 + Math.floor(azar() * CAMARAS.length);
  monitor.cortes[numero] = Math.max(monitor.cortes[numero] ?? 0, dura);
  averias.fallo = entre(cada, azar);
  avisar(estado, 'fallo');
}

// Se quedan sin corriente las cámaras y las luces. Las puertas siguen funcionando.
function empezarApagon(estado, dura) {
  estado.averias.apagon = dura;
  estado.monitor.abierto = false;
  apagarLuces(estado);
  avisar(estado, 'apagon');
}

function avanzarApagones(estado, { horas, dura }, segundos, azar) {
  const { averias } = estado;
  averias.apagones ??= horas.map((tramo) => entre(tramo, azar) * RELOJ.segundosPorHora);
  if (hayApagon(estado)) {
    averias.apagon = Math.max(0, averias.apagon - segundos);
    if (!averias.apagon) avisar(estado, 'vuelveLuz');
  }
  if (!averias.apagones.length || estado.segundos < averias.apagones[0]) return;
  averias.apagones.shift();
  empezarApagon(estado, dura);
}

export function avanzarAverias(estado, segundos, azar = Math.random) {
  if (estado.sinBateria) return;
  const { fallos, apagones } = NOCHES[estado.noche - 1];
  if (fallos) fallarCamaras(estado, fallos, segundos, azar);
  if (apagones) avanzarApagones(estado, apagones, segundos, azar);
}

// Cómo se complica la noche, poco a poco, de 00:00 a 06:00.
import { MALO, NOCHES, RELOJ } from '../config.js';

const mezclar = (a, b, t) => a + (b - a) * t;
const horasJugadas = (estado) => estado.segundos / RELOJ.segundosPorHora;
const avanceNoche = (estado) => Math.min(1, horasJugadas(estado) / RELOJ.horas);

const tiempos = (estado, cual) => NOCHES[estado.noche - 1][cual] ?? MALO[cual];

export function nivelMalo(estado) {
  const { niveles } = NOCHES[estado.noche - 1];
  const horas = horasJugadas(estado);
  const hora = Math.min(niveles.length - 1, Math.floor(horas));
  const siguiente = Math.min(niveles.length - 1, hora + 1);
  return mezclar(niveles[hora], niveles[siguiente], Math.min(1, horas - hora));
}

export function costeDeGolpe({ noche }) {
  return NOCHES[noche - 1].golpeBateria ?? MALO.golpeBateria;
}

export function segundosCarrera(estado) {
  return mezclar(...NOCHES[estado.noche - 1].carrera.segundos, avanceNoche(estado));
}

export function segundosEntreIntentos(estado) {
  return mezclar(...tiempos(estado, 'segundosEntreIntentos'), avanceNoche(estado));
}

export function segundosEnPuerta(estado) {
  return mezclar(...tiempos(estado, 'segundosEnPuerta'), avanceNoche(estado));
}

// Reloj de la noche: de 00:00 a 06:00.
import { RELOJ } from '../config.js';

const DURACION_NOCHE = RELOJ.horas * RELOJ.segundosPorHora;

export function avanzarReloj(estado, segundos) {
  estado.segundos = Math.min(DURACION_NOCHE, estado.segundos + segundos);
}

export function horaActual(estado) {
  return Math.floor(estado.segundos / RELOJ.segundosPorHora);
}

export function textoHora(estado) {
  const minutosTotales = Math.floor((estado.segundos / RELOJ.segundosPorHora) * 60);
  const dosCifras = (n) => String(n).padStart(2, '0');
  return `${dosCifras(Math.floor(minutosTotales / 60))}:${dosCifras(minutosTotales % 60)}`;
}

export function nocheTerminada(estado) {
  return estado.segundos >= DURACION_NOCHE;
}

export function saltarHora(estado) {
  estado.segundos = Math.min(DURACION_NOCHE, (horaActual(estado) + 1) * RELOJ.segundosPorHora);
}

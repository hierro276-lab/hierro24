// Escenas que cuentan algo. Mientras dura una, la noche está parada.
import { ESCENAS } from '../config.js';
import { apagarLuces } from './luces.js';

export function ponerEscena(estado, cual) {
  estado.cualEscena = cual;
  estado.escena = ESCENAS[cual].segundos;
  estado.monitor.abierto = false;
  apagarLuces(estado);
}

// Varias seguidas. Las que son solo para dos se quitan si juega uno.
export function ponerEscenas(estado, lista, jugadores = 1) {
  estado.siguen = lista.filter((cual) => jugadores > 1 || !ESCENAS[cual].soloADos);
  seguirEscenas(estado);
}

export function seguirEscenas(estado) {
  if (estado.siguen.length) ponerEscena(estado, estado.siguen.shift());
}

// Segundos que lleva la escena.
export const pasado = (estado) => ESCENAS[estado.cualEscena].segundos - estado.escena;

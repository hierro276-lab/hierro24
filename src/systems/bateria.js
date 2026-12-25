import { BATERIA } from '../config.js';
import { apagarLuces } from './luces.js';

const contar = (grupo) => Object.values(grupo).filter(Boolean).length;

// Cuántas cosas están gastando ahora mismo (de 0 a 5).
export function aparatosEncendidos({ puertas, luces, monitor }) {
  return contar(puertas) + contar(luces) + Number(monitor.abierto);
}

export function gastoPorSegundo({ sinBateria, puertas, luces, monitor }) {
  if (sinBateria) return 0;
  return BATERIA.gastoFijo
    + contar(puertas) * BATERIA.gastoPuerta
    + contar(luces) * BATERIA.gastoLuz
    + Number(monitor.abierto) * BATERIA.gastoMonitor;
}

export function gastarBateria(estado, segundos) {
  quitarBateria(estado, gastoPorSegundo(estado) * segundos);
}

export function quitarBateria(estado, cantidad) {
  estado.bateria = Math.max(0, estado.bateria - cantidad);
  if (estado.bateria === 0 && !estado.sinBateria) apagarTodo(estado);
}

// Sin batería se abren las puertas y no vuelve a funcionar nada.
function apagarTodo(estado) {
  estado.sinBateria = true;
  estado.puertas.izquierda = estado.puertas.derecha = false;
  apagarLuces(estado);
  estado.monitor.abierto = false;
}

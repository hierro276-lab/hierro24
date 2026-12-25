// Monitor de cámaras: abrir, cerrar y elegir.
import { CAMARAS } from '../config.js';
import { hayApagon } from './averias.js';

export function alternarMonitor(estado) {
  if (estado.sinBateria || estado.ataque || estado.resultado || hayApagon(estado) || estado.asedio.sinCamaras) return;
  estado.monitor.abierto = !estado.monitor.abierto;
}

export function elegirCamara(estado, numero) {
  if (!estado.monitor.abierto || !CAMARAS[numero - 1]) return;
  estado.monitor.camara = numero;
}

export function camaraCortada({ monitor }, numero = monitor.camara) {
  return monitor.cortes[numero] > 0;
}

export function avanzarCortes({ monitor }, segundos) {
  for (const numero of Object.keys(monitor.cortes)) {
    monitor.cortes[numero] -= segundos;
    if (monitor.cortes[numero] <= 0) delete monitor.cortes[numero];
  }
}

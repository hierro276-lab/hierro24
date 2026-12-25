// Reglas para jugar dos. Cada uno se sienta junto a una puerta y solo controla esa puerta y su luz.
// Las cámaras las usa uno cada vez y la batería es de los dos.
// `asiento` es 'izquierda' o 'derecha'. Jugando solo es null y se controla todo.
import { alternarPuerta, ponerLuz } from './puertas.js';
import { recogerMaletin } from './escape.js';
import { alternarMonitor, elegirCamara } from './camaras.js';

export const otroAsiento = (asiento) => (asiento === 'izquierda' ? 'derecha' : 'izquierda');

export function camarasOcupadas({ monitor }, asiento) {
  return Boolean(asiento) && monitor.abierto && monitor.quien !== asiento;
}

function usarMonitor(estado, asiento) {
  if (camarasOcupadas(estado, asiento)) return;
  alternarMonitor(estado);
  estado.monitor.quien = estado.monitor.abierto ? asiento : null;
}

// Hace lo que pide un jugador, si le toca. Lo que llega del otro ordenador pasa por aquí.
export function hacer(estado, asiento, { tipo, lado, encendida, numero }) {
  if (estado.escena) {
    if (tipo === 'saltar') estado.escena = 0;
    return;
  }
  if (estado.escape) {
    if (tipo === 'recoger') recogerMaletin(estado, asiento);
    return;
  }
  const esSuya = ['izquierda', 'derecha'].includes(lado) && (!asiento || lado === asiento);
  const esDeLosDos = lado === 'ventana'; // el botón rojo está en medio de la mesa
  if (tipo === 'puerta' && esSuya) alternarPuerta(estado, lado);
  if (tipo === 'luz' && (esSuya || esDeLosDos)) ponerLuz(estado, lado, Boolean(encendida));
  if (tipo === 'monitor') usarMonitor(estado, asiento);
  if (tipo === 'camara' && !camarasOcupadas(estado, asiento)) elegirCamara(estado, numero);
}

// La partida tal y como la ve un jugador: si las cámaras las usa el otro, él sigue viendo la recepción.
export function loQueVe(estado, asiento) {
  if (!camarasOcupadas(estado, asiento)) return estado;
  return { ...estado, monitor: { ...estado.monitor, abierto: false } };
}

// El invitado no decide nada: entre aviso y aviso solo mueve los relojes, para que no vaya a saltos.
export function adelantar(estado, segundos) {
  if (estado.ataque || estado.resultado || (estado.escape && !estado.escena)) return;
  if (estado.escena) {
    estado.escena = Math.max(0.01, estado.escena - segundos); // cuándo acaba lo dice el anfitrión
    return;
  }
  estado.segundos += segundos;
  estado.malo.enZona += segundos;
}

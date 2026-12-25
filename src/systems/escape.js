// Salida del gimnasio, después de las 06:00: se anda hasta la puerta y se recoge el maletín.
// Aquí ya no hay peligro. No sabe nada de Three.js.
import { ESCAPE } from '../config.js';
import { avisar } from './ia.js';
import { ponerEscena } from './escenas.js';

const YO_SOLO = 'solo';
// Ángulos que prueba al chocar, de menos a más, a un lado y a otro.
const DESVIOS = [0, 15, -15, 30, -30, 45, -45, 60, -60, 75, -75, 85, -85].map((grados) => (grados * Math.PI) / 180);
const { maletin } = ESCAPE;

export const crearEscape = () => ({ sitios: {}, espera: 0 });

export const distanciaAlMaletin = ({ x, z }) => Math.hypot(x - maletin.x, z - maletin.z);
export const estaCerca = (sitio, margen = 0) => Boolean(sitio) && distanciaAlMaletin(sitio) < ESCAPE.alcance + margen;
const haLlegado = (sitio) => estaCerca(sitio, ESCAPE.margen);

// Apunta por dónde va cada uno. Lo hace solo quien lleva la partida.
export function apuntarSitio(estado, asiento, { x, z }) {
  estado.escape.sitios[asiento ?? YO_SOLO] = { x, z };
}

// Desde que llega el primero se espera un rato al otro; si no viene, se puede salir sin él.
export function avanzarEscape(estado, segundos) {
  const { escape } = estado;
  if (Object.values(escape.sitios).some(haLlegado)) escape.espera += segundos;
}

export function recogerMaletin(estado, asiento) {
  const { sitios, espera } = estado.escape;
  if (!haLlegado(sitios[asiento ?? YO_SOLO])) return;
  const estanTodos = Object.values(sitios).every(haLlegado);
  if (estanTodos || espera > ESCAPE.segundosEspera) ponerEscena(estado, 'maletin');
  else avisar(estado, 'esperale', asiento);
}

// Un paso: `mandos` dice cuánto avanza y cuánto va de lado (de -1 a 1) y `suelo`, si se puede pisar.
// giro en grados: 0 mira hacia el ventanal y positivo es a la izquierda, como la vista del jugador.
export function andar({ x, z }, giro, { avance, lado }, segundos, suelo) {
  const largo = Math.hypot(avance, lado);
  if (!largo) return { x, z };
  const paso = (ESCAPE.velocidad * segundos) / Math.max(1, largo);
  const angulo = (giro * Math.PI) / 180;
  const dx = (-Math.cos(angulo) * avance - Math.sin(angulo) * lado) * paso;
  const dz = (Math.sin(angulo) * avance - Math.cos(angulo) * lado) * paso;
  // Si choca, se desvía lo justo para seguir: así resbala por las paredes y rodea las esquinas.
  for (const desvio of DESVIOS) {
    const [seno, coseno] = [Math.sin(desvio), Math.cos(desvio)];
    const destino = { x: x + (dx * coseno - dz * seno) * coseno, z: z + (dx * seno + dz * coseno) * coseno };
    if (suelo.libre(destino.x, destino.z)) return destino;
  }
  return { x, z };
}

// Hacia dónde queda el maletín respecto a donde mira: grados, positivo a la izquierda.
export function rumbo({ x, z }, giro) {
  const haciaEl = (Math.atan2(maletin.z - z, x - maletin.x) * 180) / Math.PI;
  return ((haciaEl - giro + 540) % 360) - 180;
}

// Último plano del juego: el maletín se abre, está lleno de dinero, y al levantar la vista
// hay alguien en la acera de enfrente. Vista desde los ojos del jugador.
import * as THREE from 'three';
import { ESCAPE } from '../config.js';
import { Cine, v } from './Cine.js';

const { smoothstep } = THREE.MathUtils;
const { maletin: { x, z }, encapuchado } = ESCAPE;
const DENTRO = v(x, 0.08, z);
const CARA = v(encapuchado.x, 1.62, encapuchado.z);
const ABRE = 1.3;
const LEVANTA = 5.4; // la vista
export const PLANOS = [
  { t: 0, desde: v(x + 0.1, 1.5, z + 1.15), mira: DENTRO, vision: 55 },
  { t: 2.6, desde: v(x + 0.02, 0.92, z + 0.55), mira: DENTRO, vision: 48 },
  { t: 4.9, desde: v(x, 0.8, z + 0.45), mira: DENTRO, vision: 44 },
  { t: LEVANTA + 0.9, desde: v(x - 0.05, 1.5, z + 0.35), mira: v(encapuchado.x, 1.3, encapuchado.z), vision: 50 },
  { t: 7.6, desde: v(x - 0.05, 1.55, z + 0.25), mira: v(encapuchado.x, 1.3, encapuchado.z), vision: 46 },
  { t: 11.4, desde: v(x - 0.1, 1.58, z - 0.1), mira: CARA, vision: 11 },
  { t: 13, desde: v(x - 0.1, 1.58, z - 0.1), mira: CARA, vision: 9 },
];
const SONIDOS = [[0.2, 'pasoPropio'], [ABRE - 0.25, 'cierres'], [ABRE, 'tapaAbre'], [2.7, 'papel'], [LEVANTA + 0.4, 'latidos'], [7, 'notaGrave'], [8.4, 'latidos'], [10.6, 'latidos'], [12.4, 'notaGrave']];

export const tapaMaletin = (s) => smoothstep(s, ABRE, ABRE + 0.9);
export const ladeo = (s) => smoothstep(s, 11.2, 12.9);

export class EscenaMaletin extends Cine {
  constructor() {
    super(null, null);
    this.sinMalo = true;
  }

  empezar() {
    this.antes = 0;
  }

  actualizar(s) {
    this.seguirPlanos(PLANOS, s, 0.0012);
    return this.queSuena(SONIDOS, s);
  }
}

// Final de la noche 3: ve que son las 06:00, vuelve a ser el de siempre, empapado en sudor,
// y sale corriendo por la puerta principal calle abajo.
import * as THREE from 'three';
import { ESCENAS } from '../config.js';
import { Cine, aCadaLado, agitar, girar, v } from './Cine.js';
import { mezclarPosturas } from './posturas.js';

const SEGUNDOS = ESCENAS.huida.segundos;
const { lerp, smoothstep, clamp } = THREE.MathUtils;
const VUELTA = Math.PI * 2;
const PIE = 0.087;

const SUSTO = 1.5;    // se lleva las manos a la cabeza
export const CORRE = 4.7;
export const ABRE = 6.9; // empuja la puerta
export const FUERA = 7.5; // la cámara ya está en la calle
const ZANCADAS = 2.1; // por segundo

const DE_PIE = aCadaLado((s) => ({ objetivo: v(s * 0.2, PIE, 0), polo: v(s * 0.3, 0, 1) }));
// Mira el reloj, cansado y con los puños cerrados.
const MIRA = {
  cadera: v(0, 1.02, 0), tronco: girar(0.06), cabeza: girar(-0.28), piernas: DE_PIE,
  brazos: aCadaLado((s) => ({ objetivo: v(s * 0.36, 1.02, 0.18), polo: v(s, 0, -1), palma: v(-s, 0, 0) })),
};
const HORROR = {
  cadera: v(0, 1.0, -0.05), tronco: girar(-0.08), cabeza: girar(-0.12), piernas: DE_PIE,
  brazos: aCadaLado((s) => ({ objetivo: v(s * 0.23, 1.8, -0.03), polo: v(s, 0.1, 0.5), palma: v(-s, -0.4, 0) })),
};

// Carrera a toda velocidad, sin moverse del sitio. fase: de 0 a 1, dos pasos.
export function esprintar(fase) {
  const onda = (f) => Math.sin((fase + f) * VUELTA);
  return {
    cadera: v(0, 0.97 + Math.abs(onda(0.1)) * 0.06, 0),
    tronco: girar(0.3, onda(0) * 0.16),
    cabeza: girar(0.06, 0, onda(0.25) * 0.04),
    brazos: aCadaLado((s) => {
      const alante = onda(s > 0 ? 0.5 : 0);
      return { objetivo: v(s * 0.24, 1.2 + alante * 0.16, 0.16 + alante * 0.3), polo: v(s * 0.5, -0.5, -1), palma: v(-s, 0, 0) };
    }),
    piernas: aCadaLado((s) => {
      const f = s > 0 ? 0 : 0.5;
      const sube = Math.max(0, onda(f + 0.25));
      return { objetivo: v(s * 0.11, PIE + sube * 0.36, onda(f) * 0.44 - 0.02), polo: v(s * 0.1, 0.2, 1), giro: girar(sube * 0.7) };
    }),
  };
}

export const HUIDA = {
  segundos: SEGUNDOS,
  postura: (t) => {
    const s = t * SEGUNDOS;
    if (s > CORRE + 0.35) return esprintar(((s - CORRE) * ZANCADAS) % 1);
    const quieto = mezclarPosturas(MIRA, HORROR, smoothstep(s, SUSTO, SUSTO + 0.45));
    const parado = agitar(quieto, s * 2.2, 0.012 + smoothstep(s, SUSTO, CORRE) * 0.02);
    return s < CORRE ? parado : mezclarPosturas(parado, esprintar(((s - CORRE) * ZANCADAS) % 1), smoothstep(s, CORRE, CORRE + 0.35));
  },
};

// [segundo, x, z]: del reloj a la puerta, y calle abajo por la acera.
const RUTA = [[0, 2.7, 4.6], [CORRE, 2.7, 4.6], [5.6, 6, 2.1], [6.6, 9.3, 1.3], [7.1, 9.6, 0], [7.8, 9.2, -2.2], [8.5, 7, -4], [SEGUNDOS, -25, -4.3]];

export function dondeVa(s) {
  const i = Math.max(0, RUTA.findLastIndex(([t]) => s >= t));
  const [t1, x1, z1] = RUTA[i];
  const [t2, x2, z2] = RUTA[Math.min(i + 1, RUTA.length - 1)];
  const avance = t2 > t1 ? (s - t1) / (t2 - t1) : 1;
  return { x: lerp(x1, x2, avance), z: lerp(z1, z2, avance) };
}

// Va perdiendo lo hinchado y lo rojo, y le cae el sudor.
export function formaFinal(s) {
  const queda = 1 - smoothstep(s, SUSTO + 0.2, CORRE - 0.3);
  return { ancho: 1.3 * queda, rojo: 2 * queda, sudor: smoothstep(s, SUSTO, CORRE - 0.8) };
}

const SONIDOS = [
  [0.1, 'alarma'], [0.6, 'bufido'], [SUSTO, 'alarido'], [SUSTO + 0.9, 'jadeo'], [SUSTO + 1.4, 'crujido'], [3.4, 'gemido'], [CORRE - 0.2, 'bramido'], [CORRE + 0.6, 'jadeo'],
  [ABRE, 'puertaCalle'], [8.6, 'jadeo'], [9.6, 'alarido'], [11, 'jadeo'], ...Array.from({ length: 22 }, (_, i) => [CORRE + 0.3 + i * 0.24, 'pisadaCinta']),
];

const GOTAS = 60;
const azar = (n) => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); };

export class Huida extends Cine {
  constructor(malo, esqueleto, escena) {
    super(malo, esqueleto);
    const agua = new THREE.MeshStandardMaterial({ color: '#cfe4f2', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.7 });
    this.gotas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0042, 6, 5).scale(1, 2.2, 1), agua, GOTAS);
    this.gotas.frustumCulled = false;
    escena.add(this.gotas);
    this.terminar();
  }

  empezar() {
    this.antes = 0;
  }

  terminar() {
    this.gotas.visible = false;
  }

  actualizar(s) {
    this.colocar(s);
    this.posar('huida', Math.min(s, SEGUNDOS - 0.05));
    this.abrirBoca(s > SUSTO ? 0.45 + Math.sin(s * 9) * 0.25 : 0);
    this.malo.objeto.updateMatrixWorld(true);
    this.sudar(s);
    this.moverCamara(s);
    return this.queSuena(SONIDOS, s);
  }

  // Parado mira al reloj; corriendo, hacia donde va.
  colocar(s) {
    const { x, z } = dondeVa(s);
    const [antes, luego] = [dondeVa(s - 0.12), dondeVa(s + 0.12)];
    const corriendo = Math.hypot(luego.x - antes.x, luego.z - antes.z) > 0.01;
    this.malo.colocar(x, z, corriendo ? Math.atan2(luego.x - antes.x, luego.z - antes.z) : -Math.PI / 2);
  }

  // Gotas que salen de la cabeza y los hombros y caen.
  sudar(s) {
    this.gotas.visible = s > SUSTO + 0.3;
    if (!this.gotas.visible) return;
    const matriz = new THREE.Matrix4();
    for (let i = 0; i < GOTAS; i++) {
      const dura = 0.45 + azar(i) * 0.4;
      const fase = (s / dura + azar(i + 200)) % 1;
      const cae = fase * dura;
      const lado = azar(i + 400) - 0.5;
      const punto = this.alMundo(v(lado * (0.24 + fase * 0.5), 1.78 - azar(i + 600) * 0.45 - 4.2 * cae ** 2, 0.14 + (azar(i + 800) - 0.6) * 0.3 - (s > CORRE ? cae * 1.6 : -cae * 0.2)));
      this.gotas.setMatrixAt(i, matriz.makeTranslation(punto.x, punto.y, punto.z));
    }
    this.gotas.instanceMatrix.needsUpdate = true;
  }

  moverCamara(s) {
    const { x, z } = this.malo.objeto.position;
    const el = v(x, 1.45, z);
    if (s < SUSTO) {
      this.seguirPlanos([{ t: 0, desde: v(4.5, 1.78, 5.35), mira: v(0.6, 2.25, 4.5), vision: 42 }, { t: SUSTO, desde: v(4.1, 1.8, 5.2), mira: v(0.6, 2.35, 4.5), vision: 34 }], s, 0.002);
    } else if (s < CORRE) {
      this.seguirPlanos([{ t: SUSTO, desde: v(0.75, 1.75, 3.9), mira: v(2.7, 1.55, 4.6), vision: 48 }, { t: CORRE, desde: v(1.15, 1.72, 4.1), mira: v(2.7, 1.62, 4.6), vision: 42 }], s, 0.004);
    } else if (s < FUERA) {
      this.seguirPlanos([{ t: CORRE, desde: v(6.5, 1.55, 4.9), mira: el, vision: 50 }], s, 0.012);
    } else {
      const lejos = clamp((s - FUERA) / 5, 0, 1);
      this.seguirPlanos([{ t: FUERA, desde: v(4.6 - lejos * 1.5, 1.75, -11.2), mira: v(lerp(6.4, x, smoothstep(s, FUERA + 0.6, FUERA + 2.6)), 2.1, lerp(-1, z, 0.6)), vision: lerp(62, 40, smoothstep(s, FUERA + 2, SEGUNDOS)) }], s, 0.003);
    }
  }
}

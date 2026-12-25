// Las dos escenas del ventanal, vistas desde la mesa de recepción:
// «boton» (01:00, clava los tablones y se descubre el botón rojo) y «rotura» (03:00, lo rompe).
import * as THREE from 'three';
import { ASEDIO, JUGADOR } from '../config.js';
import { Cine, v } from './Cine.js';

const { smoothstep } = THREE.MathUtils;
const OJOS = v(JUGADOR.x, JUGADOR.y, JUGADOR.z);
const MESA = v(10.0, 0.94, 15.2); // donde está el botón

// --- 01:00 ---
const TABLONES = Array.from({ length: ASEDIO.tablones }, (_, i) => 0.7 + i * 0.68);
const ESPIA = 4.7;
const TAPA = 6.9;
const DESTELLOS = [8.35, 8.65, 8.95, 9.25];
const PLANOS_BOTON = [
  { t: 0, desde: OJOS, mira: v(8.5, 1.72, 15.6), vision: 58 },
  { t: ESPIA, desde: v(9.75, 1.6, 15.5), mira: v(8, 1.74, 15.2), vision: 40 },
  { t: 5.8, desde: v(9.3, 1.73, 14.95), mira: v(8, 1.76, 14.82), vision: 24 },
  { t: 6.2, desde: v(10.85, 1.5, 15.4), mira: MESA, vision: 50, corte: true },
  { t: 7.5, desde: v(10.36, 1.2, 15.24), mira: MESA, vision: 34 },
  { t: 8, desde: v(10.36, 1.2, 15.24), mira: MESA, vision: 34 },
  { t: 8.6, desde: v(10.7, 1.5, 15.4), mira: v(8.5, 1.65, 15.1), vision: 46 },
];
const HUECO = [8.06, 14.8]; // por aquí se asoma entre los tablones
const SONIDOS_BOTON = [
  ...TABLONES.map((s) => [s, 'tablon']), [ESPIA + 0.1, 'escucha'], [5.6, 'bramido'], [6.1, 'corte'], [TAPA, 'tapaAbre'], [TAPA + 0.5, 'latidos'],
  ...DESTELLOS.map((s) => [s, 'luz']), [8.75, 'destello'], [9.05, 'destello'], [9.3, 'huye'],
];

// Lo que la escena le hace al ventanal y al botón en el segundo `s`.
export function ventanalBoton(s) {
  const puestos = TABLONES.filter((cuando) => s >= cuando).length;
  return {
    puestos,
    desdeUltimo: puestos ? s - TABLONES[puestos - 1] : Infinity,
    tapa: smoothstep(s, TAPA, TAPA + 0.35),
    foco: DESTELLOS.some((cuando) => s >= cuando && s < cuando + 0.17),
  };
}

// --- 03:00 ---
const GOLPES = [1, 1.8, 2.5];
export const ROMPE = 3.1;
const PLANOS_ROTURA = [
  { t: 0, desde: OJOS, mira: v(8.5, 1.72, 15.5), vision: 58 },
  { t: ROMPE - 0.1, desde: v(10.1, 1.55, 15.45), mira: v(8.5, 1.75, 15.4), vision: 50 },
  { t: ROMPE + 0.1, desde: v(10.55, 1.5, 15.45), mira: v(8.5, 1.7, 15.3), vision: 56 },
  { t: 4.6, desde: v(10.2, 1.5, 15.35), mira: v(8.5, 1.55, 15.15), vision: 48 },
  { t: 6.4, desde: v(9.6, 1.5, 15.25), mira: v(8.5, 1.52, 15.12), vision: 40 },
];
const SONIDOS_ROTURA = [
  [0.1, 'escucha'], ...GOLPES.flatMap((s) => [[s, 'maderaGolpe'], [s + 0.02, 'cristalCruje']]), [2.2, 'bramido'],
  [ROMPE, 'cristalRompe'], [ROMPE + 0.02, 'maderaGolpe'], [ROMPE + 0.15, 'rugido'], [4.7, 'alarido'], [5.9, 'bufido'],
];

export function ventanalRotura(s) {
  const ultimo = GOLPES.findLast((cuando) => s >= cuando);
  return {
    puestos: ASEDIO.tablones,
    desdeUltimo: Infinity,
    temblor: ultimo && s < ROMPE ? Math.max(0, 1 - (s - ultimo) / 0.35) : 0,
    roto: s >= ROMPE ? s - ROMPE : null,
    tapa: 1,
  };
}

const DATOS = {
  boton: { planos: PLANOS_BOTON, sonidos: SONIDOS_BOTON, sitio: [8, 15.7, [11, 15.6]] },
  rotura: { planos: PLANOS_ROTURA, sonidos: SONIDOS_ROTURA, sitio: [8.02, 15.1, [11, 15.4]] },
};

export class Ventanal extends Cine {
  constructor(malo, esqueleto, cual) {
    super(malo, esqueleto);
    Object.assign(this, { cual }, DATOS[cual]);
  }

  empezar() {
    this.antes = 0;
    const [x, z, mira] = this.sitio;
    this.malo.colocar(x, z, Math.atan2(mira[0] - x, mira[1] - z));
  }

  actualizar(s) {
    const { malo } = this;
    if (this.cual === 'boton') {
      if (s > ESPIA) malo.colocar(...HUECO, Math.PI / 2);
      this.enBucle(s < ESPIA ? 'clavar' : 'impaciente', s);
      malo.verPorCamara(s > ESPIA && s < 6.2); // los ojos entre los tablones
    } else {
      this.enBucle(s < ROMPE ? 'boxeo' : 'asomado', s);
      this.abrirBoca(s > ROMPE ? 0.75 + Math.sin(s * 25) * 0.25 : 0);
    }
    const fuerte = this.cual === 'rotura' ? smoothstep(s, ROMPE - 0.05, ROMPE) * Math.exp(-(s - ROMPE) * 0.6) : 0;
    this.seguirPlanos(this.planos, s, 0.002 + fuerte * 0.05);
    return this.queSuena(this.sonidos, s);
  }

  enBucle(nombre, s) {
    this.posar(nombre, s % this.malo.acciones[nombre].getClip().duration);
  }
}


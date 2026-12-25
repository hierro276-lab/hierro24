// Escena del principio de la noche 2: El Chipi se pincha y le cambia el cuerpo.
// Todo depende de `s`, los segundos que lleva la escena, así se ve igual en los dos ordenadores.
import * as THREE from 'three';
import { ESCENAS } from '../config.js';
import { Cine, aCadaLado, girar, v } from './Cine.js';
import { Jeringa } from './jeringa.js';
import { duracionPosturas, recorrerPosturas } from './posturas.js';

const SEGUNDOS = ESCENAS.pinchazo.segundos;
const { lerp, smoothstep } = THREE.MathUtils;
const ARRIBA = v(0, 1, 0);
const PIERNAS = aCadaLado((s) => ({ objetivo: v(s * 0.21, 0.087, s * 0.05), polo: v(s * 0.3, 0, 1) }));

const cuerpo = (cadera, tronco, cabeza, brazos) => ({ cadera, tronco, cabeza, brazos, piernas: PIERNAS });
const brazoQuieto = { objetivo: v(0.37, 0.98, 0.14), polo: v(1, 0, -1), palma: v(-1, 0, 0) };
const conJeringa = (x, y, z) => ({ objetivo: v(x, y, z), polo: v(-0.7, -1, 0.3), palma: v(0.6, 0, -1) });
const simetricos = (x, y, z, polo = [1, -0.4, -0.4]) => aCadaLado((s) => ({ objetivo: v(s * x, y, z), polo: v(s * polo[0], polo[1], polo[2]), palma: v(0, -1, -0.4) }));

const PASOS = [
  // La mira al trasluz y le da un golpecito
  { postura: cuerpo(v(0, 1.03, 0), girar(0.04), girar(-0.05, -0.2), { D: conJeringa(-0.13, 1.5, 0.36), I: { objetivo: v(0.13, 1.5, 0.3), polo: v(1, -1, 0), palma: v(-1, 0, 0) } }), quieto: 1.1, cambio: 0.8 },
  // La acerca al hombro y la clava
  { postura: cuerpo(v(0, 1.03, 0), girar(0.08, -0.1), girar(0.3, 0.65), { D: conJeringa(0.06, 1.44, 0.42), I: brazoQuieto }), quieto: 0.5, cambio: 0.12 },
  { postura: cuerpo(v(0, 1.02, 0), girar(0.12, -0.08), girar(0.34, 0.7), { D: conJeringa(0.17, 1.45, 0.26), I: brazoQuieto }), quieto: 0.7, cambio: 0.5 },
  // Aprieta con la cabeza hacia atrás
  { postura: cuerpo(v(0, 1.02, 0), girar(-0.06, -0.08), girar(-0.5, 0.1), { D: conJeringa(0.17, 1.46, 0.25), I: brazoQuieto }), quieto: 0.9, cambio: 0.2 },
  // La arranca y la tira
  { postura: cuerpo(v(0, 1.02, 0), girar(-0.05, -0.35), girar(-0.2, -0.2), { D: conJeringa(-0.55, 1.2, 0.12), I: brazoQuieto }), quieto: 0.2, cambio: 0.5 },
  // Se dobla de dolor
  { postura: cuerpo(v(0, 0.93, -0.12), girar(0.75), girar(1.1), simetricos(0.14, 1.06, 0.3)), quieto: 1.2, cambio: 0.6 },
  // Se hincha
  { postura: cuerpo(v(0, 0.99, -0.04), girar(0.34), girar(0.05), simetricos(0.15, 1.27, 0.4, [1, 0.15, -0.3])), quieto: 1.2, cambio: 0.35 },
  // Ruge hacia ti
  { postura: cuerpo(v(0, 1.0, 0.04), girar(-0.1), girar(-0.12), simetricos(0.55, 1.6, 0.26, [1, -0.5, -0.5])), quieto: 1.1, cambio: 0.15 },
];

// Segundo en el que empieza cada paso.
const INICIO = PASOS.map((_, i) => duracionPosturas(PASOS.slice(0, i)));
const [, ACERCA, CLAVA, APRIETA, ARRANCA, DUELE, HINCHA, RUGE] = INICIO;
const HOMBRO = v(0.31, 1.44, 0.1); // donde entra la aguja
const SONIDOS = [
  [0.5, 'bufido'], [ACERCA, 'bufido'], [CLAVA, 'pinchazo'], [APRIETA, 'bufido'], [ARRANCA + 0.7, 'jeringaCae'], [DUELE, 'crujido'], [DUELE + 0.1, 'gemido'],
  [DUELE + 0.7, 'crujido'], [HINCHA - 0.3, 'crujido'], [HINCHA + 0.3, 'latidos'], [HINCHA + 0.6, 'crujido'], [RUGE, 'rugido'],
];

// Nunca está quieto: respira, y desde que le hace efecto tiembla cada vez más.
function agitar(postura, s) {
  const temblor = smoothstep(s, DUELE - 0.4, RUGE) * 0.045 + (s > RUGE ? 0.03 : 0);
  const aire = Math.sin(s * 3.4) * 0.02;
  const cadera = postura.cadera.clone().add(v(Math.sin(s * 1.7) * 0.012 + Math.sin(s * 43) * temblor * 0.3, 0, 0));
  return {
    ...postura,
    cadera,
    tronco: girar(aire + Math.sin(s * 37) * temblor, 0, Math.sin(s * 29) * temblor).multiply(postura.tronco),
    cabeza: girar(Math.sin(s * 41) * temblor * 1.6, Math.sin(s * 2.1) * 0.05, Math.sin(s * 33) * temblor * 2).multiply(postura.cabeza),
  };
}

export const PINCHAZO = {
  segundos: SEGUNDOS,
  postura: (t) => agitar(recorrerPosturas(PASOS, Math.min(0.999, (t * SEGUNDOS) / duracionPosturas(PASOS))), t * SEGUNDOS),
};

// Cuánto ha cambiado: crece a golpes, como si bombeara.
export function cambioDeForma(s) {
  const avance = smoothstep(s, DUELE + 0.2, RUGE);
  const latido = avance > 0 && avance < 1 ? Math.max(0, Math.sin(s * 9)) * 0.22 : 0;
  return avance + latido;
}

// [segundo, sitio desde el que se ve, a dónde mira], respecto a él.
const PLANOS = [
  [0, v(0.6, 1.66, 1.95), v(0, 1.64, 0.1)],
  [ACERCA, v(0.85, 1.66, 1.6), v(0.08, 1.63, 0.1)],
  [ARRANCA, v(0.95, 1.66, 1.35), v(0.1, 1.62, 0.1)],
  [DUELE + 0.4, v(0.6, 1.4, 2.35), v(0, 1.3, 0)],
  [RUGE - 0.1, v(0.1, 1.15, 2.4), v(0, 1.45, 0)],
  [RUGE + 0.9, v(0, 1.45, 1.5), v(0, 1.72, 0)],
];

export class Pinchazo extends Cine {
  constructor(malo, esqueleto, escena) {
    super(malo, esqueleto);
    this.jeringa = new Jeringa();
    escena.add(this.jeringa.objeto);
  }

  empezar() {
    this.antes = 0;
  }

  terminar() {
    this.jeringa.objeto.visible = false;
  }

  // Devuelve los sonidos que tocan en este instante.
  actualizar(s) {
    this.posar('pinchazo', Math.min(s, SEGUNDOS - 0.05));
    this.malo.objeto.updateMatrixWorld(true);
    this.moverJeringa(s);
    this.moverCamara(s);
    return this.queSuena(SONIDOS, s);
  }

  moverJeringa(s) {
    this.jeringa.objeto.visible = s < ARRANCA + 2;
    this.jeringa.vaciar(smoothstep(s, CLAVA + 0.3, ARRANCA - 0.2));
    if (s > ARRANCA + 0.15) this.soltarJeringa(s - ARRANCA - 0.15);
    else this.sujetarJeringa(s);
  }

  sujetarJeringa(s) {
    const { sitio } = this.mano('D');
    const alHombro = this.alMundo(HOMBRO).sub(sitio).normalize();
    const apunta = ARRIBA.clone().lerp(alHombro, smoothstep(s, ACERCA - 0.7, ACERCA)).normalize();
    this.jeringa.apuntar(sitio, apunta);
    this.salida = { sitio, giro: this.jeringa.objeto.quaternion.clone() };
  }

  soltarJeringa(pasado) {
    if (!this.salida) return;
    const { position, quaternion } = this.jeringa.objeto;
    const lanza = this.alMundo(v(-1.1, 0.9, 0.5)).sub(this.malo.objeto.position);
    position.copy(this.salida.sitio).addScaledVector(lanza, Math.min(pasado, 0.7));
    position.y = Math.max(0.03, position.y - 4.9 * pasado ** 2);
    quaternion.copy(this.salida.giro).multiply(girar(0, 0, Math.min(pasado, 0.7) * 14));
  }

  moverCamara(s) {
    const i = Math.max(0, PLANOS.findLastIndex(([cuando]) => s >= cuando));
    const [desde, sitio, mira] = PLANOS[i];
    const [hasta, sitio2, mira2] = PLANOS[Math.min(i + 1, PLANOS.length - 1)];
    const avance = hasta > desde ? smoothstep(s, desde, hasta) : 1;
    this.camara.position.copy(this.alMundo(sitio.clone().lerp(sitio2, avance)));
    this.camara.lookAt(this.alMundo(mira.clone().lerp(mira2, avance)));
    const pulso = lerp(0.002, 0.014, smoothstep(s, DUELE, RUGE)) * (s > RUGE && !this.sinTemblor ? 2.2 : 1);
    this.temblar(s, pulso);
  }
}

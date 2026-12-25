// Lo que pasa antes de la primera noche, en tres escenas:
// «vaso» (por la tarde, El Chipi se bebe el vaso de otro), «llegada» (el encargado explica el trabajo)
// y «charla» (solo jugando dos). Las voces y sus tiempos están en guion.js.
import * as THREE from 'three';
import { ASIENTOS, ESCENAS, RECEPCION } from '../config.js';
import { TIEMPOS, VOCES, quienHabla } from '../guion.js';
import { Cine, aCadaLado, agitar, girar, v } from './Cine.js';
import { posturaEn } from './posturas.js';

const { smoothstep, lerp } = THREE.MathUtils;
const voces = (cual) => Object.entries(TIEMPOS[cual]).filter(([clave]) => clave in VOCES).map(([voz, t]) => [t, `voz:${voz}`]);
const fin = (cual, voz) => TIEMPOS[cual][voz] + VOCES[voz].segundos;

// Recorre puntos [segundo, x, z]. Devuelve dónde está, hacia dónde va y los metros que lleva.
function recorrer(ruta, s) {
  let metros = 0;
  for (let i = 0; i < ruta.length - 1; i++) {
    const [[t1, x1, z1], [t2, x2, z2]] = [ruta[i], ruta[i + 1]];
    const largo = Math.hypot(x2 - x1, z2 - z1);
    if (s < t2) {
      const avance = Math.max(0, (s - t1) / (t2 - t1));
      return { x: lerp(x1, x2, avance), z: lerp(z1, z2, avance), hacia: [x2 + (x2 - x1), z2 + (z2 - z1)], metros: metros + largo * avance, anda: largo > 0.01 && s >= t1 };
    }
    metros += largo;
  }
  const [[, x0, z0], [, x, z]] = ruta.slice(-2);
  return { x, z, hacia: [x + (x - x0), z + (z - z0)], metros, anda: false };
}

function llevar(persona, ruta, s, alPararMira) {
  const { x, z, hacia, metros, anda } = recorrer(ruta, s);
  persona.poner(x, z, anda ? hacia : alPararMira);
  if (anda) persona.andar(metros);
  persona.respirar(s);
}

// ---------- El vaso ----------
const V = TIEMPOS.vaso;
const VASO = v(8.72, 1.018, 2.5);           // encima del torno
const ECHAR = -0.42;                        // altura del brazo del cliente al echar las gotas
const SITIO = { x: 7.98, z: 2.62 };         // donde se para El Chipi
const PIERNAS = aCadaLado((s) => ({ objetivo: v(s * 0.2, 0.087, 0), polo: v(s * 0.3, 0, 1) }));
const cuerpo = (tronco, cabeza, D, I = { objetivo: v(0.36, 0.97, 0.12), polo: v(1, 0, -1), palma: v(-1, 0, 0) }, cadera = v(0, 1.03, 0)) => ({ cadera, tronco, cabeza, brazos: { D, I }, piernas: PIERNAS });
const mano = (x, y, z) => ({ objetivo: v(x, y, z), polo: v(-1, -0.6, 0), palma: v(1, 0, 0) });
const SECARSE = cuerpo(girar(0.12), girar(0.25), { objetivo: v(-0.1, 1.76, 0.24), polo: v(-1, -0.2, 0.2), palma: v(0, 0, -1) });
const ALCANZAR = cuerpo(girar(0.22, 0.1), girar(0.3), mano(-0.05, 1.12, 0.58));
const BEBER = cuerpo(girar(-0.1), girar(-0.42), mano(-0.13, 1.66, 0.29));
const PILLADO = cuerpo(girar(0.02, -0.25), girar(0.05, -0.75), mano(-0.22, 1.42, 0.4));
const PERDON = cuerpo(girar(0.05, -0.3), girar(0.1, -0.85), mano(-0.25, 1.3, 0.4), { objetivo: v(0.34, 1.36, 0.36), polo: v(1, -0.8, 0), palma: v(0, 0.4, 1) });
const RARO = cuerpo(girar(0.14), girar(0.35), { objetivo: v(-0.12, 1.3, 0.3), polo: v(-1, -0.4, -0.3), palma: v(0.4, 0, -1) }, { objetivo: v(0.13, 1.22, 0.3), polo: v(1, -0.4, -0.3), palma: v(-0.4, 0, -1) });
const SATISFECHO = cuerpo(girar(-0.04), girar(-0.04), mano(-0.27, 1.12, 0.3), { objetivo: v(0.36, 1.05, 0.02), polo: v(1, -0.1, -0.5), palma: v(-1, 0, 0) });
const HIPO = cuerpo(girar(-0.12), girar(-0.22), mano(-0.27, 1.2, 0.3), { objetivo: v(0.38, 1.12, 0.04), polo: v(1, -0.1, -0.5), palma: v(-1, 0, 0) }, v(0, 1.05, 0));
const MIRARSE = cuerpo(girar(0.05), girar(0.4), mano(-0.2, 1.34, 0.36), { objetivo: v(0.36, 1.05, 0.02), polo: v(1, -0.1, -0.5), palma: v(-1, 0, 0) });
const DOBLADO = cuerpo(girar(0.8), girar(1.05), { objetivo: v(-0.15, 1.02, 0.3), polo: v(-1, -0.3, -0.3) }, { objetivo: v(0.15, 1.02, 0.3), polo: v(1, -0.3, -0.3) }, v(0, 0.92, -0.14));
const LEVANTA = cuerpo(girar(-0.02), girar(0.08), { objetivo: v(-0.46, 1.08, 0.2), polo: v(-1, 0, -0.6) }, { objetivo: v(0.46, 1.08, 0.2), polo: v(1, 0, -0.6) });
const CLAVES = [
  { t: V.llega, postura: SECARSE, cambio: 0.3 }, { t: V.coge, postura: ALCANZAR, cambio: 0.5 }, { t: V.bebe, postura: BEBER, cambio: 0.6 },
  { t: V['cli-01'] + 0.5, postura: PILLADO, cambio: 0.35 }, { t: V['chi-02'], postura: PERDON, cambio: 0.5 },
  { t: V.seVa + 1.2, postura: SATISFECHO, cambio: 0.7 }, { t: V.hipo, postura: HIPO, cambio: 0.1 }, { t: V.hipo + 0.16, postura: SATISFECHO, cambio: 0.35 },
  { t: V.hipo + 1.1, postura: HIPO, cambio: 0.1 }, { t: V.hipo + 1.28, postura: MIRARSE, cambio: 0.4 }, { t: V.raro, postura: RARO, cambio: 0.5 }, { t: V.duele, postura: DOBLADO, cambio: 0.35 }, { t: V.mira, postura: LEVANTA, cambio: 0.9 },
];
export const TRAGO = {
  segundos: ESCENAS.vaso.segundos,
  postura: (t) => {
    const s = t * ESCENAS.vaso.segundos;
    return agitar(posturaEn(CLAVES, s), s, 0.004 + smoothstep(s, V.raro, V.duele) * 0.03);
  },
};
const SALE_CLIENTE = [[V.seVa, 5.6, 1.7], [V.seVa + 1.9, 9.4, 0.95], [V.seVa + 2.5, 9.6, -0.3], [V.solo, 8.6, -3.4]];
// La puerta de la calle, solo mientras sale el cliente.
export const puertaVaso = (s) => smoothstep(s, V.seVa + 1.5, V.seVa + 2) * (1 - smoothstep(s, V.solo - 0.5, V.solo));
const LLEGA_CHIPI = [[0, 5.2, 6.4], [V['chi-01'] - 0.9, 5.2, 6.4], [V.llega, SITIO.x, SITIO.z]];

// La cara normal le dura hasta que se queda solo. Con el primer apagón se le escapa un instante la otra,
// disimula, y con el último ya no vuelve.
const ESCAPES = [[V.raro + 0.55, V.raro + 0.75], [V.duele + 0.35, V.duele + 0.6], [V.cambia, Infinity]];
export const caraVaso = (s) => (ESCAPES.some(([desde, hasta]) => s >= desde && s < hasta) ? 0 : 1);
// Se va la luz justo al cambiar, para que no se vea el salto.
const APAGONES = ESCAPES.flatMap(([desde, hasta]) => [desde, hasta]).filter(Number.isFinite);
const seApaga = (s) => APAGONES.some((t) => Math.abs(s - t) < 0.07) || (s > V.cambia && s < V.cambia + 0.35);

// Se hincha un poco y enrojece, pero solo desde que empieza a sentarle mal.
export const formaVaso = (s) => {
  const nota = smoothstep(s, V.raro, V.mira);
  return { ancho: nota * 0.3 + (s > V.raro ? Math.max(0, Math.sin(s * 10)) * 0.12 * nota : 0), rojo: nota * 0.8, sudor: 0.2 };
};
const SONIDOS_VASO = [
  ...voces('vaso'), [V.gotas, 'gota'], [V.gotas + 0.45, 'gota'], [V.gotas + 0.9, 'gota'], [V.coge + 0.45, 'vasoRoza'], [V.bebe + 0.4, 'trago'], [V.bebe + 1.3, 'trago'],
  [V.seVa + 2.2, 'puertaCalle'], [V.hipo, 'hipo'], [V.hipo + 1.1, 'hipo'], [V.raro, 'latidos'], [V.raro + 0.3, 'tripas'], [V.raro + 0.55, 'chispa'], [V.duele, 'crujido'], [V.duele + 0.1, 'gemido'], [V.duele + 0.35, 'chispa'],
  [V.duele + 0.8, 'crujido'], [V.duele + 1, 'latidos'], [V.cambia - 0.05, 'vasoRompe'], [V.cambia, 'apagon'], [V.cambia + 0.35, 'vuelveLuz'], [V.mira + 0.35, 'rugido'],
];
const PLANOS_VASO = [
  { t: 0, desde: v(8.2, 1.42, 3.35), mira: v(8.68, 1.12, 2.4), vision: 40 },
  { t: V.gotas + 1.6, desde: v(8.32, 1.28, 3.05), mira: v(8.71, 1.08, 2.48), vision: 30 },
  { t: V.gotas + 1.9, desde: v(9.9, 1.6, 1.2), mira: v(7.3, 1.25, 3.2), vision: 52, corte: true },
  { t: V.llega + 0.4, desde: v(9.75, 1.55, 1.55), mira: v(8, 1.4, 2.6), vision: 46 },
  { t: V.bebe - 0.1, desde: v(9.5, 1.6, 2.2), mira: v(8.05, 1.62, 2.6), vision: 38 },
  { t: V['cli-01'] - 0.05, desde: v(9.6, 1.7, 3.9), mira: v(6.9, 1.3, 2.1), vision: 46, corte: true },
  { t: V['cli-02'] - 0.3, desde: v(9.4, 1.65, 3.8), mira: v(6.9, 1.3, 2.1), vision: 40 },
  { t: V['cli-02'] - 0.1, desde: v(6.5, 1.36, 2.35), mira: v(5.6, 1.34, 1.72), vision: 36, corte: true },
  { t: V.seVa - 0.05, desde: v(6.4, 1.36, 2.3), mira: v(5.6, 1.34, 1.72), vision: 32 },
  { t: V.seVa, desde: v(6.1, 1.62, 4.4), mira: v(8.9, 1.15, 0.9), vision: 50, corte: true },   // el cliente sale por la puerta
  { t: V.solo, desde: v(6.2, 1.62, 4.2), mira: v(8.9, 1.2, 1.1), vision: 47 },
  { t: V.solo + 0.05, desde: v(9.55, 1.6, 2.35), mira: v(8.05, 1.6, 2.62), vision: 42, corte: true }, // y El Chipi se queda solo
  { t: V.raro, desde: v(9.3, 1.6, 2.42), mira: v(8.05, 1.62, 2.62), vision: 38 },
  { t: V.duele, desde: v(9.6, 1.45, 2.15), mira: v(8.05, 1.42, 2.62), vision: 44 },
  { t: V.mira, desde: v(9.35, 1.4, 2.35), mira: v(8.05, 1.45, 2.62), vision: 42 },
  { t: ESCENAS.vaso.segundos, desde: v(9.0, 1.6, 2.5), mira: v(8.05, 1.74, 2.62), vision: 34 },
];

function crearVaso() {
  const vaso = new THREE.Group();
  const cristal = new THREE.MeshStandardMaterial({ color: '#dcebf2', transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const agua = new THREE.MeshStandardMaterial({ color: '#bfe0ee', transparent: true, opacity: 0.55, roughness: 0.05, emissive: '#3aa02a', emissiveIntensity: 0 });
  const liquido = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.029, 0.1, 24).translate(0, 0.056, 0), agua);
  const gota = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8).scale(1, 1.5, 1), new THREE.MeshStandardMaterial({ color: '#5fd03a', emissive: '#4fc02a', emissiveIntensity: 0.9 }));
  const frasco = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.055, 14), new THREE.MeshStandardMaterial({ color: '#2f5a24', roughness: 0.2, emissive: '#2c7a1c', emissiveIntensity: 0.25 }));
  vaso.add(new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.031, 0.13, 28, 1, true).translate(0, 0.065, 0), cristal), new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.006, 24).translate(0, 0.003, 0), cristal), liquido);
  return { vaso, liquido, gota, frasco };
}

export class EscenaVaso extends Cine {
  constructor(malo, esqueleto, escena, elenco) {
    super(malo, esqueleto);
    Object.assign(this, { elenco }, crearVaso());
    escena.add(this.vaso, this.gota, this.frasco);
    this.terminar();
  }

  empezar() {
    this.antes = 0;
  }

  // Donde hay que ponerse para que la mano quede justo encima del vaso.
  get juntoAlVaso() {
    if (!this.sitioCliente) {
      const { cliente } = this.elenco;
      cliente.poner(8.2, 1.85, [8.7, 2.6]);
      cliente.senalar(1, 0.05, ECHAR);
      const { x, z } = cliente.mano;
      this.sitioCliente = { x: 8.2 + VASO.x - x, z: 1.85 + VASO.z - z };
    }
    return this.sitioCliente;
  }

  terminar() {
    for (const pieza of [this.vaso, this.gota, this.frasco]) pieza.visible = false;
    this.elenco.cliente.quitar();
    this.elenco.cara.poner(0);
  }

  actualizar(s) {
    this.moverCara(s);
    this.moverChipi(s);
    this.moverCliente(s);
    this.moverVaso(s);
    this.sinLuz = seApaga(s);
    this.seguirPlanos(PLANOS_VASO, s, 0.0015 + smoothstep(s, V.duele, V.mira) * 0.014);
    return this.queSuena(SONIDOS_VASO, s);
  }

  // Parpadea de vez en cuando; justo después del hipo, dos veces seguidas.
  moverCara(s) {
    const { cara } = this.elenco;
    cara.poner(caraVaso(s));
    const parpadeos = [V.hipo + 0.3, V.hipo + 0.6, V.hipo + 1.4, V.raro + 0.15];
    const cerca = Math.min(s % 3.1, ...parpadeos.map((t) => Math.abs(s - t)));
    cara.parpadear(Math.max(0, 1 - cerca / 0.09));
  }

  moverChipi(s) {
    const { x, z, hacia, anda } = recorrer(LLEGA_CHIPI, s);
    const mira = anda ? hacia : [VASO.x, VASO.z];
    this.malo.colocar(x, z, Math.atan2(mira[0] - x, mira[1] - z));
    if (s < V.llega) this.posar('caminar', s % this.malo.acciones.caminar.getClip().duration);
    else this.posar('vaso', Math.min(s, ESCENAS.vaso.segundos - 0.05));
    const habla = quienHabla('vaso', s)?.startsWith('chi');
    const normal = caraVaso(s) === 1;
    this.abrirBoca(habla ? 0.06 + Math.abs(Math.sin(s * 12)) * 0.16 : normal ? 0 : s > V.mira + 0.3 ? 0.85 : 0.2);
    this.malo.verPorCamara(s > V.mira + 0.2);
    this.malo.objeto.updateMatrixWorld(true);
  }

  // Echa unas gotas en su vaso, se aparta, ve cómo se lo bebe otro y se quita de en medio.
  moverCliente(s) {
    const { cliente } = this.elenco;
    const { x, z } = this.juntoAlVaso;
    const ruta = [[0, x, z], [V.gotas + 1.7, x, z], [V.gotas + 3.6, 5.6, 1.7]];
    llevar(cliente, ruta, s, s < V.gotas + 1.7 ? [x + 0.5, z + 0.75] : [SITIO.x, SITIO.z]);
    if (s < V.gotas + 1.5) {
      cliente.senalar(1 - smoothstep(s, V.gotas + 1.1, V.gotas + 1.5), 0.05, ECHAR);
      cliente.mirar([VASO.x, VASO.z], 1, -0.55);
    }
    if (quienHabla('vaso', s)?.startsWith('cli')) cliente.hablar(s);
    if (s > V.seVa) llevar(cliente, SALE_CLIENTE, s, [9.6, -4]);
    else if (s > V['cli-02'] - 0.2) cliente.mirar([6.4, 2.6], 0.7, -0.2);
    if (s > V.solo - 0.1) cliente.quitar();
  }

  moverVaso(s) {
    const { vaso, liquido, gota, frasco } = this;
    const cogido = s > V.coge + 0.5;
    vaso.visible = s < V.cambia;
    if (cogido) {
      const { sitio } = this.mano('D');
      const bebiendo = smoothstep(s, V.bebe, V.bebe + 0.5) * (1 - smoothstep(s, V['cli-01'] + 0.5, V['cli-01'] + 0.8));
      vaso.position.copy(sitio).add(v(0, -0.06 - smoothstep(s, V.cambia - 0.35, V.cambia - 0.02) * 1, 0));
      const boca = this.enCuerpo('cabeza', v(0, 1.68, 0.14)).sitio.sub(sitio).setY(0).normalize();
      vaso.quaternion.setFromUnitVectors(v(0, 1, 0), v(0, 1, 0).lerp(boca.add(v(0, 0.25, 0)).normalize(), bebiendo * 0.85).normalize());
    } else {
      vaso.position.copy(VASO);
      vaso.quaternion.identity();
    }
    const queda = 1 - smoothstep(s, V.bebe + 0.4, V['cli-01'] + 0.3) * 0.95;
    liquido.scale.set(1, queda, 1);
    liquido.visible = queda > 0.1;
    // Las gotas tiñen el agua, pero enseguida casi no se nota.
    const tinte = smoothstep(s, V.gotas + 0.3, V.gotas + 1.2) * (1 - smoothstep(s, V.gotas + 1.6, V.gotas + 3) * 0.75);
    liquido.material.emissiveIntensity = tinte * 0.55;
    const caida = (s - V.gotas + 0.25) % 0.45;
    gota.visible = s > V.gotas - 0.25 && s < V.gotas + 1.05;
    gota.position.copy(VASO).add(v(0, 0.2 - 4.9 * caida ** 2, 0));
    frasco.visible = s < V.gotas + 1.35;
    frasco.position.copy(this.elenco.cliente.mano).add(v(0, -0.055, 0));
    frasco.rotation.set(0.35, 0, 2.6);
  }
}

// ---------- La llegada ----------
const L = TIEMPOS.llegada;
const PUESTO_JEFE = [8.05, 1.25];
const LLEGADAS = [[[0, 9.45, -2.6], [2.3, 9.35, 0.95]], [[0.5, 9.95, -3.1], [3, 9.95, 0.7]]];
const SALE_JEFE = [[L.sale, ...PUESTO_JEFE], [L.sale + 0.5, 8.5, 0.75], [L.sale + 1.4, 9.55, -0.2], [L.sale + 3, 9, -3]];
const SONIDOS_LLEGADA = [...voces('llegada'), [0.2, 'puertaCalle'], [L.chipi, 'discos'], [L.sale + 2.4, 'puertaCalle'], ...[0.4, 0.75, 1.1, 1.45, 1.8, L.sale + 0.3, L.sale + 0.7, L.sale + 1.1].map((t) => [t, 'pasoPropio'])];
const PUERTA = v(RECEPCION.puerta.x, 1.2, RECEPCION.z1);
const PLANOS_LLEGADA = [
  { t: 0, desde: v(6.5, 1.65, 3.3), mira: v(9.2, 1.15, 0.3), vision: 48 },
  { t: L['uno-01'] - 0.2, desde: v(6.8, 1.6, 2.9), mira: v(9.0, 1.2, 0.8), vision: 42 },
  { t: L['uno-01'] - 0.1, desde: v(8.15, 1.62, 1.95), mira: v(9.5, 1.28, 0.75), vision: 44, corte: true },
  { t: L['enc-02'] - 0.1, desde: v(9.1, 1.5, 1.9), mira: v(8.05, 1.36, 1.22), vision: 40, corte: true },
  { t: L['enc-02'] + 0.75, desde: v(5.6, 1.85, 13.4), mira: v(8.6, 1.7, 15.4), vision: 52, corte: true },
  { t: fin('llegada', 'enc-02') + 0.1, desde: v(6.3, 1.8, 13.9), mira: v(8.6, 1.7, 15.5), vision: 48 },
  { t: L.pregunta - 0.05, desde: v(8.15, 1.62, 1.95), mira: v(9.7, 1.28, 0.7), vision: 42, corte: true },
  { t: L['enc-03'] - 0.1, desde: v(9.55, 1.72, 15.9), mira: PUERTA, vision: 54, corte: true },
  { t: L.chipi - 0.05, desde: v(9.7, 1.66, 15.3), mira: PUERTA, vision: 50 },
  { t: L.chipi, desde: v(7.6, 1.6, 12.6), mira: v(3.3, 1.55, 16), vision: 34, corte: true },
  { t: fin('llegada', 'enc-03') + 0.15, desde: v(6.6, 1.62, 13.4), mira: v(3.3, 1.7, 16), vision: 24 },
  { t: L['enc-04'] - 0.05, desde: v(9.0, 1.48, 1.5), mira: v(8.05, 1.36, 1.24), vision: 44, corte: true },
  { t: L.sale + 0.2, desde: v(7.2, 1.7, 4.4), mira: v(9.4, 1.1, 0.2), vision: 48, corte: true },
  { t: ESCENAS.llegada.segundos, desde: v(7.1, 1.75, 4.9), mira: v(9.5, 1.1, 0.2), vision: 44 },
];
// La puerta de la calle: se abre al llegar y se cierra cuando se va el encargado.
export const puertaLlegada = (s) => 1 - smoothstep(s, L.sale + 2.1, L.sale + 2.6);

export class EscenaLlegada extends Cine {
  constructor(malo, esqueleto, elenco) {
    super(malo, esqueleto);
    this.elenco = elenco;
  }

  empezar({ jugadores }) {
    this.antes = 0;
    this.dos = jugadores === 2;
  }

  terminar() {
    const { encargado, vigilantes } = this.elenco;
    for (const persona of [encargado, ...vigilantes]) persona.quitar();
  }

  actualizar(s) {
    const habla = quienHabla('llegada', s, this.dos);
    this.moverChipi(s);
    this.moverJefe(s, habla);
    this.elenco.vigilantes.forEach((vigilante, i) => this.moverVigilante(vigilante, i, s, habla));
    this.seguirPlanos(PLANOS_LLEGADA, s, 0.0012);
    // La pregunta la hace el compañero, si lo hay.
    return this.queSuena(SONIDOS_LLEGADA, s).filter((suena) => suena !== (this.dos ? 'voz:uno-02' : 'voz:dos-02'));
  }

  // Al fondo, sin quitar ojo a la cámara.
  moverChipi(s) {
    this.malo.colocar(3.3, 16, Math.atan2(7 - 3.3, 12.9 - 16));
    this.posar('impaciente', s % this.malo.acciones.impaciente.getClip().duration);
    this.malo.verPorCamara(s > L.chipi + 1.2);
  }

  moverJefe(s, habla) {
    const { encargado } = this.elenco;
    if (s < L.sale) encargado.poner(...PUESTO_JEFE, [9.6, 0.7]);
    else llevar(encargado, SALE_JEFE, s, [9, -4]);
    encargado.respirar(s);
    if (habla?.startsWith('enc')) encargado.hablar(s);
    const senala = smoothstep(s, L['enc-02'], L['enc-02'] + 0.4) * (1 - smoothstep(s, L.pregunta, L.pregunta + 0.4));
    if (senala) {
      encargado.senalar(senala, -1.35);
      encargado.mirar([9, 13], senala * 0.8);
    }
  }

  moverVigilante(vigilante, i, s, habla) {
    if (i && !this.dos) {
      vigilante.quitar();
      return;
    }
    llevar(vigilante, LLEGADAS[i], s, PUESTO_JEFE);
    const { x, z } = recorrer(SALE_JEFE, s);
    if (s > L.sale) vigilante.mirar([x, z]);
    else if (this.dos && i === 0 && habla === 'dos-02') vigilante.mirar([9.95, 0.7], 0.6);
    const mia = i ? 'dos-02' : this.dos ? 'uno-01' : habla;
    if (habla === mia && !habla?.startsWith('enc')) vigilante.hablar(s);
  }
}

// ---------- La charla, solo jugando dos ----------
const C = TIEMPOS.charla;
const SONIDOS_CHARLA = [...voces('charla'), [C.golpe, 'embestida'], [C.golpe + 0.05, 'maderaGolpe'], [C.golpe + 0.35, 'bramido'], [C.golpe + 0.9, 'latidos']];
const { izquierda: SILLA1, derecha: SILLA2 } = ASIENTOS;
const PLANOS_CHARLA = [
  { t: 0, desde: v(9.35, 1.5, 15.45), mira: v(11, 1.28, 15.5), vision: 58 },
  { t: C['dos-03'] - 0.1, desde: v(9.55, 1.48, 15.48), mira: v(11, 1.28, 15.5), vision: 54 },
  { t: C['dos-03'], desde: v(10.05, 1.45, 15.55), mira: v(SILLA2.x, 1.36, SILLA2.z), vision: 40, corte: true },
  { t: C['uno-04'], desde: v(10.05, 1.45, 15.45), mira: v(SILLA1.x, 1.36, SILLA1.z), vision: 40, corte: true },
  { t: C.golpe - 0.1, desde: v(10.1, 1.45, 15.5), mira: v(SILLA1.x, 1.36, SILLA1.z), vision: 36 },
  { t: C.golpe, desde: v(9.4, 1.5, 15.45), mira: v(11, 1.3, 15.5), vision: 56, corte: true },
  { t: ESCENAS.charla.segundos, desde: v(9.8, 1.48, 15.47), mira: v(11, 1.32, 15.5), vision: 50 },
];

export class EscenaCharla extends Cine {
  constructor(elenco) {
    super(null, null);
    Object.assign(this, { elenco, sinMalo: true });
  }

  empezar() {
    this.antes = 0;
  }

  terminar() {
    for (const vigilante of this.elenco.vigilantes) vigilante.quitar();
  }

  actualizar(s) {
    const habla = quienHabla('charla', s);
    const susto = smoothstep(s, C.golpe + 0.08, C.golpe + 0.25);
    [SILLA1, SILLA2].forEach(({ x, z }, i) => {
      const vigilante = this.elenco.vigilantes[i];
      const otro = i ? SILLA1 : SILLA2;
      vigilante.poner(x, z, [x - 1, z], { sentado: true });
      vigilante.respirar(s);
      const atento = i ? smoothstep(s, 0.5, 0.9) : smoothstep(s, 0.1, 0.5) * (1 - smoothstep(s, fin('charla', 'uno-04') - 0.5, C.golpe));
      vigilante.mirar([otro.x, otro.z], atento * (1 - susto) * 0.85);
      if (susto) vigilante.mirar([4, 9], susto, 0.05);
      if (habla?.startsWith(i ? 'dos' : 'uno')) vigilante.hablar(s, { manos: false });
      vigilante.tronco.position.y = susto * (1 - smoothstep(s, C.golpe + 0.25, C.golpe + 0.5)) * 0.05; // bote en la silla
    });
    this.sinLuz = s > C.golpe && s < C.golpe + 0.75 && Math.sin(s * 53) > -0.2;
    this.seguirPlanos(PLANOS_CHARLA, s, 0.001 + (s > C.golpe ? Math.exp(-(s - C.golpe) * 3) * 0.06 : 0));
    return this.queSuena(SONIDOS_CHARLA, s);
  }
}

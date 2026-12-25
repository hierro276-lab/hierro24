// Ejercicios del malo: press banca, sentadilla y bíceps. Y lo que hace ante el espejo.
// Se calculan una vez al cargar y quedan como animaciones normales de Malo.js.
// Medidas en metros, con el malo en el origen mirando hacia +z.
import * as THREE from 'three';
import { Esqueleto } from './esqueleto.js';
import { INQUIETO } from './inquieto.js';
import { PINCHAZO } from './Pinchazo.js';
import { TRAGO } from './Prologo.js';
import { FURIA } from './Furia.js';
import { HUIDA, esprintar } from './Huida.js';
import { EN_MAQUINAS } from './usarMaquinas.js';
import { duracionPosturas, recorrerPosturas } from './posturas.js';

const { Vector3, Quaternion } = THREE;
const IMAGENES_POR_SEGUNDO = 20;
const PALMA = 0.09; // de la muñeca al centro de la mano
const EJE_X = new Vector3(1, 0, 0);

const v = (x, y, z) => new Vector3(x, y, z);
const girarX = (angulo) => new Quaternion().setFromAxisAngle(EJE_X, angulo);
const mezclar = THREE.MathUtils.lerp;
const suave = (t) => THREE.MathUtils.smoothstep(t, 0, 1);
const aCadaLado = (crear) => ({ I: crear(1), D: crear(-1) });

// 0 = arriba, 1 = abajo. Baja despacio, para un instante y sube con fuerza.
function repeticion(t) {
  if (t < 0.45) return suave(t / 0.45);
  if (t < 0.55) return 1;
  if (t < 0.85) return 1 - suave((t - 0.55) / 0.3);
  return 0;
}

function pressBanca(t) {
  const bajada = repeticion(t);
  const barra = v(0, mezclar(1.2, 0.86, bajada), mezclar(-0.45, -0.36, bajada));
  const tumbado = girarX(-Math.PI / 2);
  return {
    barra,
    cadera: v(0, 0.63, 0.06),
    tronco: tumbado,
    cabeza: girarX(-Math.PI / 2 + 0.25),
    brazos: aCadaLado((s) => ({ objetivo: v(s * 0.36, barra.y - PALMA, barra.z), polo: v(s, -0.5, 0.5), palma: v(0, 0, 1) })),
    piernas: aCadaLado((s) => ({ objetivo: v(s * 0.32, 0.087, 0.52), polo: v(s * 0.3, 1, 0.8) })),
  };
}

function sentadilla(t) {
  const bajada = repeticion(t);
  const inclinacion = mezclar(0.06, 0.62, bajada);
  const tronco = girarX(inclinacion);
  const cadera = v(0, mezclar(1.03, 0.6, bajada), mezclar(-0.02, -0.27, bajada));
  const barra = v(0, 0.52, -0.15).applyQuaternion(tronco).add(cadera);
  return {
    barra,
    cadera,
    tronco,
    cabeza: girarX(inclinacion * 0.15),
    brazos: aCadaLado((s) => ({ objetivo: barra.clone().add(v(s * 0.43, -0.07, -0.02)), polo: v(s * 0.5, -1, -0.5), palma: v(0, 0, 1) })),
    piernas: aCadaLado((s) => ({ objetivo: v(s * 0.21, 0.087, -0.01), polo: v(s * 0.45, 0, 1) })),
  };
}

function biceps(t) {
  const flexion = (fase) => mezclar(0.25, 2.25, 1 - repeticion((t + fase) % 1));
  const balanceo = Math.sin(t * Math.PI * 2) * 0.03;
  const brazo = (s) => {
    const angulo = flexion(s > 0 ? 0 : 0.5);
    const codo = v(s * 0.31, 1.235, 0.03);
    return { objetivo: codo.add(v(s * 0.02, -Math.cos(angulo) * 0.275, Math.sin(angulo) * 0.275)), polo: v(s * 0.25, -1, -0.6) };
  };
  return {
    cadera: v(0, 1.035, 0),
    tronco: new Quaternion().setFromEuler(new THREE.Euler(-0.04, 0, balanceo)),
    cabeza: girarX(0.08),
    brazos: aCadaLado(brazo),
    piernas: aCadaLado((s) => ({ objetivo: v(s * 0.2, 0.087, 0), polo: v(s * 0.2, 0, 1) })),
  };
}

// --- Ante el espejo ---

const girarY = (angulo) => new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), angulo);
const DE_PIE = aCadaLado((s) => ({ objetivo: v(s * 0.2, 0.087, 0), polo: v(s * 0.2, 0, 1) }));
const UN_PIE_DELANTE = { I: { objetivo: v(0.17, 0.087, 0.16), polo: v(0.15, 0, 1) }, D: { objetivo: v(-0.2, 0.087, -0.1), polo: v(-0.3, 0, 1) } };
const biceArriba = (s) => ({ objetivo: v(s * 0.4, 1.79, 0.03), polo: v(s, 0.12, 0), palma: v(-s, 0, 0.2) });

const DOBLE_BICEPS = {
  cadera: v(0, 1.035, 0), tronco: girarX(-0.08), cabeza: girarX(0.06), brazos: aCadaLado(biceArriba), piernas: DE_PIE,
};

// Pecho de lado: gira el cuerpo, junta las manos y sigue mirándose.
function pechoDeLado(s) {
  const tronco = girarY(s * 0.85);
  const punto = (x, y, z) => v(x, y, z).applyQuaternion(tronco);
  return {
    cadera: v(0, 1.02, 0),
    tronco,
    cabeza: girarY(s * 0.15),
    brazos: aCadaLado((l) => ({ objetivo: punto(l * 0.07, 1.22, 0.36), polo: punto(l, 0.1, -0.5), palma: punto(-l, 0, 0) })),
    piernas: UN_PIE_DELANTE,
  };
}

// El móvil va en la mano derecha, delante de la cara o a la altura del pecho.
function conMovil({ alto, giro, brazoLibre }) {
  return {
    cadera: v(0.03, 1.03, 0),
    tronco: girarY(giro),
    cabeza: girarY(giro * 0.3).multiply(girarX(0.08)),
    brazos: { D: { objetivo: v(-0.17, alto, 0.41), polo: v(-0.8, -1, 0), palma: v(1, 0, 0.2) }, I: brazoLibre },
    piernas: UN_PIE_DELANTE,
  };
}

const POSAR = [
  { postura: DOBLE_BICEPS, quieto: 0.7, cambio: 0.8 },
  { postura: pechoDeLado(1), quieto: 0.7, cambio: 0.8 },
  { postura: DOBLE_BICEPS, quieto: 0.5, cambio: 0.8 },
  { postura: pechoDeLado(-1), quieto: 0.7, cambio: 0.8 },
];
const FOTOS = [
  { postura: conMovil({ alto: 1.5, giro: 0, brazoLibre: biceArriba(1) }), quieto: 0.9, cambio: 0.7 },
  { postura: conMovil({ alto: 1.62, giro: -0.45, brazoLibre: { objetivo: v(0.32, 1.02, 0.1), polo: v(1, 0.2, -0.6), palma: v(-1, 0, 0) } }), quieto: 0.9, cambio: 0.7 },
  { postura: conMovil({ alto: 1.38, giro: 0.4, brazoLibre: biceArriba(1) }), quieto: 0.9, cambio: 0.7 },
];

// Clava los tablones: una mano sujeta y la otra golpea.
const clavando = (atras) => ({
  cadera: v(0, 1.03, 0),
  tronco: girarX(0.05),
  cabeza: girarX(0.04),
  brazos: {
    I: { objetivo: v(0.24, 1.6, 0.4), polo: v(1, -0.6, 0), palma: v(0, 0, 1) },
    D: { objetivo: atras ? v(-0.36, 1.86, 0.02) : v(-0.14, 1.62, 0.44), polo: v(-1, -0.3, -0.2), palma: v(1, 0, 0) },
  },
  piernas: UN_PIE_DELANTE,
});
const CLAVAR = [
  { postura: clavando(true), quieto: 0.1, cambio: 0.12 },
  { postura: clavando(false), quieto: 0.06, cambio: 0.22 },
];

// Entre postura y postura respira, aprieta los músculos y cambia el peso de pierna.
function conVida({ cadera, tronco, ...resto }, t) {
  const onda = (veces) => Math.sin(t * veces * Math.PI * 2);
  return {
    ...resto,
    cadera: cadera.clone().add(v(onda(2) * 0.025, onda(3) * 0.008, 0)),
    tronco: new Quaternion().setFromEuler(new THREE.Euler(onda(3) * 0.035, onda(12) * 0.02, onda(2) * 0.04)).multiply(tronco),
  };
}

const DISPAROS = [0.5, 2.1, 2.35, 3.7]; // segundos en los que salta el flash

export const EJERCICIOS = {
  pinchazo: PINCHAZO,
  vaso: TRAGO,
  furia: FURIA,
  huida: HUIDA,
  esprintar: { segundos: 0.46, postura: esprintar, suena: ['pisadaCinta', [0.05, 0.28]] },
  ...INQUIETO,
  clavar: { segundos: duracionPosturas(CLAVAR), postura: (t) => recorrerPosturas(CLAVAR, t) },
  posar: { segundos: duracionPosturas(POSAR), postura: (t) => conVida(recorrerPosturas(POSAR, t), t) },
  fotos: { segundos: duracionPosturas(FOTOS), postura: (t) => conVida(recorrerPosturas(FOTOS, t), t), peso: 'movil', fotos: DISPAROS, suena: ['obturador', DISPAROS] },
  pressBanca: { segundos: 3.4, postura: pressBanca, peso: 'barra' },
  sentadilla: { segundos: 4, postura: sentadilla, peso: 'barraSentadilla' },
  biceps: { segundos: 3.6, postura: biceps, peso: 'mancuernas' },
  ...EN_MAQUINAS,
};

function crearClip(nombre, { segundos, postura }, esqueleto) {
  const total = Math.round(segundos * IMAGENES_POR_SEGUNDO);
  const tiempos = [];
  const raiz = [];
  const giros = Object.fromEntries(esqueleto.nombres.map((n) => [n, []]));
  for (let i = 0; i <= total; i++) {
    tiempos.push((i / total) * segundos);
    esqueleto.poner(postura((i / total) % 1));
    raiz.push(...esqueleto.huesos.raiz.position.toArray());
    for (const n of esqueleto.nombres) giros[n].push(...esqueleto.huesos[n].quaternion.toArray());
  }
  const pistas = esqueleto.nombres.map((n) => new THREE.QuaternionKeyframeTrack(`${n}.quaternion`, tiempos, giros[n]));
  pistas.push(new THREE.VectorKeyframeTrack('raiz.position', tiempos, raiz));
  return new THREE.AnimationClip(nombre, segundos, pistas);
}

// Añade los ejercicios a las animaciones que ya trae el modelo.
export function ensenarEjercicios(malo) {
  const esqueleto = new Esqueleto(malo.objeto);
  for (const [nombre, ejercicio] of Object.entries(EJERCICIOS)) {
    malo.acciones[nombre] = malo.mezclador.clipAction(crearClip(nombre, ejercicio, esqueleto));
  }
  esqueleto.restaurar();
  return esqueleto;
}

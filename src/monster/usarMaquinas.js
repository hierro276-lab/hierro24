// Cómo usa el malo cada máquina. Las medidas son las de src/world/maquinas.js: la máquina
// está en el origen, mirando hacia +z. `piezas` dice cuánto se mueve cada parte móvil.
import * as THREE from 'three';

const { Vector3, Quaternion } = THREE;
const v = (x, y, z) => new Vector3(x, y, z);
const girar = (eje, angulo) => new Quaternion().setFromAxisAngle(eje, angulo);
const girarX = (angulo) => girar(v(1, 0, 0), angulo);
const girarY = (angulo) => girar(v(0, 1, 0), angulo);
const mezclar = THREE.MathUtils.lerp;
const aCadaLado = (crear) => ({ I: crear(1), D: crear(-1) });
const VUELTA = Math.PI * 2;
const TRONCO = 0.476; // de la cadera a los hombros
const PIE = 0.087;    // del suelo al tobillo

// 0 = reposo, 1 = esfuerzo. Tira rápido, aguanta y suelta despacio.
function tirar(t) {
  const suave = (x) => THREE.MathUtils.smoothstep(x, 0, 1);
  if (t < 0.3) return suave(t / 0.3);
  if (t < 0.45) return 1;
  if (t < 0.9) return 1 - suave((t - 0.45) / 0.45);
  return 0;
}

// Se sienta mirando a la torre, así que está al revés que la máquina.
function jalon(t) {
  const baja = mezclar(0.12, 0.72, tirar(t));
  const barra = 1.86 - baja;
  return {
    cadera: v(0, 0.66, -0.38),
    tronco: girarX(mezclar(-0.02, -0.22, tirar(t))),
    cabeza: girarX(-0.1),
    brazos: aCadaLado((s) => ({ objetivo: v(s * 0.42, barra - 0.08, -0.3), polo: v(s, -1, -0.4), palma: v(0, 0, 1) })),
    piernas: aCadaLado((s) => ({ objetivo: v(s * 0.2, PIE, 0.06), polo: v(s * 0.2, 0.6, 1) })),
    piezas: { polea: { baja } },
  };
}

function dominadas(t) {
  const sube = tirar(t);
  const y = mezclar(0.97, 1.33, sube);
  return {
    cadera: v(0, y, -1.04 + sube * 0.06),
    tronco: girarX(-0.1 - sube * 0.12),
    cabeza: girarX(-0.2 * sube),
    brazos: aCadaLado((s) => ({ objetivo: v(s * 0.42, 2.05, -0.74), polo: v(s, -1, -0.3), palma: v(0, 0, 1) })),
    piernas: aCadaLado((s) => ({ objetivo: v(s * 0.08, y - 0.6, -1.36), polo: v(0, 0, 1) })),
  };
}

// Colgado de la barra por las rodillas, cabeza abajo. Se columpia y agita los brazos.
function murcielago(t) {
  const vaiven = Math.sin(t * VUELTA) * 0.24;
  const tronco = girarX(Math.PI + vaiven);
  const cadera = v(0, 1.8, -0.98);
  const hombros = v(0, TRONCO, 0).applyQuaternion(tronco).add(cadera);
  return {
    cadera,
    tronco,
    cabeza: girarX(Math.PI + vaiven + 0.25),
    brazos: aCadaLado((s) => ({ objetivo: hombros.clone().add(v(s * (0.3 + Math.sin(t * VUELTA * 3) * 0.12), -0.52, -vaiven + s * Math.sin(t * VUELTA * 2) * 0.2)), polo: v(s, 0, 0.2) })),
    piernas: aCadaLado((s) => ({ objetivo: v(s * 0.13, 1.77, -0.52), polo: v(0, 1, 0.3), giro: girarX(1.9) })),
  };
}

const EJE_PECHO = v(0, 1.6, -0.46);
function pressPecho(t) {
  const giro = mezclar(0.16, -0.25, tirar(t));
  const asa = (s) => v(s * 0.4, 0.99, 0.34).sub(EJE_PECHO).applyQuaternion(girarX(giro)).add(EJE_PECHO);
  return {
    cadera: v(0, 0.66, 0.02),
    tronco: girarX(-0.2),
    cabeza: girarX(0),
    brazos: aCadaLado((s) => ({ objetivo: asa(s).add(v(0, 0, -0.09)), polo: v(s, -0.3, -0.4), palma: v(-s, 0, 0) })),
    piernas: aCadaLado((s) => ({ objetivo: v(s * 0.28, PIE, 0.5), polo: v(s * 0.4, 0.8, 1) })),
    piezas: { brazos: { giro } },
  };
}

// Cruce de poleas: abre los brazos y los junta delante. Los cables van de la polea a la mano.
function cruce(t) {
  const junta = tirar(t);
  return {
    cadera: v(0, 1.0, 0.75),
    tronco: girarX(0.16),
    cabeza: girarX(0.1),
    brazos: aCadaLado((s) => ({
      objetivo: v(s * mezclar(0.74, 0.08, junta), mezclar(1.52, 1.12, junta), mezclar(0.78, 1.24, junta)), polo: v(s, 0.1, -0.7), palma: v(-s, 0, 0.3),
    })),
    piernas: { I: { objetivo: v(0.16, PIE, 0.98), polo: v(0.1, 0, 1) }, D: { objetivo: v(-0.18, PIE, 0.5), polo: v(-0.2, 0, 1) } },
    piezas: { cables: true },
  };
}

function correr(t) {
  const SUELO = 0.195 + PIE;
  const pierna = (s) => {
    const fase = t * VUELTA + (s > 0 ? 0 : Math.PI);
    return { objetivo: v(s * 0.11, SUELO + Math.max(0, -Math.sin(fase)) * 0.24, Math.cos(fase) * 0.36 - 0.1), polo: v(0, 0.2, 1), giro: girarX(Math.max(0, -Math.sin(fase)) * 0.7) };
  };
  const brazo = (s) => {
    const fase = t * VUELTA + (s > 0 ? Math.PI : 0);
    return { objetivo: v(s * 0.25, 1.36 + Math.cos(fase) * 0.09, 0.08 + Math.cos(fase) * 0.24), polo: v(s * 0.4, -0.6, -1) };
  };
  return {
    cadera: v(0, 1.17 + Math.abs(Math.sin(t * VUELTA)) * 0.04, -0.12),
    tronco: girarX(0.13).multiply(girarY(Math.sin(t * VUELTA) * 0.12)),
    cabeza: girarX(0),
    brazos: aCadaLado(brazo),
    piernas: aCadaLado(pierna),
  };
}

const RODILLA = v(0, 0.73, 0.33);
function extension(t) {
  const sube = mezclar(0.12, 1.4, tirar(t));
  const tobillo = v(0, -Math.cos(sube), Math.sin(sube)).multiplyScalar(0.455).add(RODILLA);
  return {
    cadera: v(0, 0.76, -0.1),
    tronco: girarX(-0.25),
    cabeza: girarX(-0.05),
    brazos: aCadaLado((s) => ({ objetivo: v(s * 0.31, 0.74, -0.04), polo: v(s, 0.2, -1) })),
    piernas: aCadaLado((s) => ({ objetivo: tobillo.clone().setX(s * 0.13), polo: v(0, 1, 0.4), giro: girarX(-sube) })),
    piezas: { rodillo: { giro: -(sube - 0.12) } },
  };
}

// Tumbado a 45 grados, empuja la plataforma con los pies.
const crearPrensa = (alto) => (t) => {
  const carril = v(0, alto - 0.25, 1.7).normalize();
  const recorrido = mezclar(-0.1 - (alto - 1.55) * 0.5, -0.42 - (alto - 1.55) * 0.5, tirar(t));
  const placa = v(0, alto * 0.72, 0.12).addScaledVector(v(0, 0.68, 0.73), -0.12).addScaledVector(carril, recorrido);
  return {
    cadera: v(0, 0.57, -0.64),
    tronco: girarX(-0.75),
    cabeza: girarX(-0.35),
    brazos: aCadaLado((s) => ({ objetivo: v(s * 0.32, 0.5, -0.6), polo: v(s, 0, -0.6) })),
    piernas: aCadaLado((s) => ({ objetivo: placa.clone().setX(s * 0.17), polo: v(s * 0.5, 1, -0.3), giro: girarX(-2.32) })),
    piezas: { carro: { mueve: carril.multiplyScalar(recorrido) } },
  };
};

// Press con mancuernas en banco inclinado.
const crearInclinado = (inclinacion) => (t) => {
  const sube = 1 - tirar(t);
  const cadera = v(0, 0.62, 0.1);
  const tronco = girarX(-(Math.PI / 2 - inclinacion));
  const hombros = v(0, TRONCO, 0).applyQuaternion(tronco).add(cadera);
  return {
    cadera,
    tronco,
    cabeza: girarX(-(Math.PI / 2 - inclinacion) * 0.7),
    brazos: aCadaLado((s) => ({ objetivo: hombros.clone().add(v(s * mezclar(0.42, 0.24, sube), mezclar(0.14, 0.52, sube), 0.06)), polo: v(s, -0.6, 0.1), palma: v(0, 0, 1) })),
    piernas: aCadaLado((s) => ({ objetivo: v(s * 0.3, PIE, 0.5), polo: v(s * 0.3, 1, 0.8) })),
  };
};

function bici(t) {
  const fase = t * VUELTA;
  const pedal = (s) => {
    const a = fase + (s > 0 ? 0 : Math.PI);
    return { objetivo: v(s * 0.13, 0.46 - Math.sin(a) * 0.17, -0.1 + Math.cos(a) * 0.17), polo: v(s * 0.1, 0.4, 1) };
  };
  return {
    cadera: v(0, 1.07, -0.33),
    tronco: girarX(0.42),
    cabeza: girarX(0.05),
    brazos: aCadaLado((s) => ({ objetivo: v(s * 0.2, 1.17, 0.36), polo: v(s, -0.5, -0.4), palma: v(0, -1, 0) })),
    piernas: aCadaLado(pedal),
    piezas: { pedales: { giro: fase } },
  };
}

// Espalda en el banco: sube la cadera con el rodillo encima.
function empujeCadera(t) {
  const alto = mezclar(0.36, 0.64, tirar(t));
  const caida = 0.72 - alto;
  const lejos = Math.sqrt(TRONCO ** 2 - caida ** 2);
  const cadera = v(0, alto, -0.36 + lejos);
  return {
    cadera,
    tronco: girarX(-Math.acos(caida / TRONCO)),
    cabeza: girarX(-0.6),
    brazos: aCadaLado((s) => ({ objetivo: v(s * 0.36, alto + 0.2, cadera.z - 0.05), polo: v(s, 0.2, -0.5), palma: v(0, -1, 0) })),
    piernas: aCadaLado((s) => ({ objetivo: v(s * 0.22, 0.26, 0.64), polo: v(s * 0.25, 1, 0.3) })),
    piezas: { rodillo: { giro: -(alto - 0.4) / 0.6 } },
  };
}

// --- Rarezas, sin máquina ---

// Boca arriba, a cuatro patas y con la cabeza colgando. Se mueve a tirones.
function arana(t) {
  const paso = (fase) => Math.max(0, Math.sin((t * 3 + fase) * VUELTA)) ** 3;
  const tiron = Math.round(Math.sin(t * VUELTA) * 3) / 3;
  return {
    cadera: v(tiron * 0.04, 0.55 + paso(0.5) * 0.04, 0),
    tronco: girarX(-Math.PI / 2 - 0.05).premultiply(girarY(tiron * 0.12)),
    cabeza: girarX(-Math.PI * 0.86).premultiply(girarY(tiron * 0.5)),
    brazos: aCadaLado((s) => ({ objetivo: v(s * 0.44, 0.1 + paso(s > 0 ? 0 : 0.5) * 0.16, -0.58), polo: v(s, 0.4, -0.5) })),
    piernas: aCadaLado((s) => ({ objetivo: v(s * 0.34, PIE + paso(s > 0 ? 0.5 : 0) * 0.18, 0.44), polo: v(s * 0.5, 1, 0.4) })),
  };
}

// De cara a la pared, se da cabezazos sin parar.
const GOLPE_CABEZA = 0.62;
function cabezazos(t) {
  const atras = t < GOLPE_CABEZA ? Math.sin((t / GOLPE_CABEZA) * Math.PI * 0.5) : Math.max(0, 1 - (t - GOLPE_CABEZA) * 14);
  const inclina = mezclar(0.27, -0.12, atras);
  return {
    cadera: v(0, 1.03, 0),
    tronco: girarX(inclina),
    cabeza: girarX(inclina + 0.12),
    brazos: aCadaLado((s) => ({ objetivo: v(s * 0.31, 0.98, 0.02), polo: v(s, 0, -1) })),
    piernas: aCadaLado((s) => ({ objetivo: v(s * 0.13, PIE, 0), polo: v(s * 0.2, 0, 1) })),
  };
}

// Baila solo la canción del gimnasio, con los brazos arriba y sin mover la cara.
function bailar(t) {
  const lado = Math.sin(t * VUELTA);
  const bota = Math.abs(Math.sin(t * VUELTA * 2)) * 0.05;
  return {
    cadera: v(lado * 0.09, 0.99 - bota, 0),
    tronco: new Quaternion().setFromEuler(new THREE.Euler(0.04, lado * 0.35, -lado * 0.14)),
    cabeza: girarY(-lado * 0.1),
    brazos: aCadaLado((s) => ({ objetivo: v(s * 0.36 + lado * 0.16, 1.82 + s * lado * 0.13, 0.12), polo: v(s, 0.1, -0.2), palma: v(0, 0, 1) })),
    piernas: aCadaLado((s) => ({ objetivo: v(s * 0.22, PIE + Math.max(0, s * lado) * 0.07, 0), polo: v(s * 0.4, 0, 1) })),
  };
}

// suena: [efecto, segundos del ciclo en los que se oye]
export const EN_MAQUINAS = {
  jalon: { segundos: 3.6, postura: jalon, suena: ['placasFlojas', [0.1, 3.2]] },
  dominadas: { segundos: 3, postura: dominadas, suena: ['bufido', [0.4]] },
  murcielago: { segundos: 3, postura: murcielago, suena: ['chirrido', [0.4, 1.9]] },
  pressPecho: { segundos: 3.2, postura: pressPecho, suena: ['placasFlojas', [2.9]] },
  cruce: { segundos: 3.6, postura: cruce, suena: ['placasFlojas', [3.2]] },
  correr: { segundos: 0.72, postura: correr, suena: ['pisadaCinta', [0.1, 0.46]] },
  extension: { segundos: 3, postura: extension, suena: ['placasFlojas', [2.7]] },
  prensa: { segundos: 4, postura: crearPrensa(1.55), suena: ['chirrido', [0.2, 2]] },
  prensaAlta: { segundos: 4, postura: crearPrensa(1.85), suena: ['chirrido', [0.2, 2]] },
  inclinado60: { segundos: 3.4, postura: crearInclinado(0.6), peso: 'mancuernas', suena: ['bufido', [1.6]] },
  inclinado70: { segundos: 3.4, postura: crearInclinado(0.7), peso: 'mancuernas', suena: ['bufido', [1.6]] },
  inclinado90: { segundos: 3.4, postura: crearInclinado(0.9), peso: 'mancuernas', suena: ['bufido', [1.6]] },
  bici: { segundos: 1, postura: bici, suena: ['chirrido', [0.3]] },
  empujeCadera: { segundos: 3, postura: empujeCadera, suena: ['bufido', [0.4]] },
  arana: { segundos: 2.6, postura: arana, suena: ['crujido', [0.3, 1.1, 1.9]] },
  cabezazos: { segundos: 1.7, postura: cabezazos, suena: ['cabezazo', [1.2]] },
  bailar: { segundos: 1.9, postura: bailar, suena: ['pisadaCinta', [0.45, 1.4]] },
};

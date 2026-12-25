// Lo que hace el malo cuando no usa ninguna máquina. Nunca se queda parado.
import * as THREE from 'three';

const { Vector3, Quaternion } = THREE;
const v = (x, y, z) => new Vector3(x, y, z);
const girar = (x, y = 0, z = 0) => new Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const aCadaLado = (crear) => ({ I: crear(1), D: crear(-1) });
const mezclar = THREE.MathUtils.lerp;
const suave = THREE.MathUtils.smoothstep;
const VUELTA = Math.PI * 2;
const PIE = 0.087;

const onda = (t, veces = 1, fase = 0) => Math.sin((t * veces + fase) * VUELTA);
// Golpe seco: sale rápido y vuelve más despacio. `cuando` va de 0 a 1.
function golpe(t, cuando, dura = 0.14) {
  const pasado = (((t - cuando) % 1) + 1) % 1 / dura;
  if (pasado > 1) return 0;
  return pasado < 0.35 ? suave(pasado / 0.35, 0, 1) : 1 - suave((pasado - 0.35) / 0.65, 0, 1);
}

const guardia = aCadaLado((s) => ({ objetivo: v(s * 0.23, PIE, s * 0.13), polo: v(s * 0.35, 0, 1) }));

// Pega puñetazos al aire, dando botes.
function boxeo(t) {
  const izquierda = golpe(t, 0.05) + golpe(t, 0.3) + golpe(t, 0.68);
  const derecha = golpe(t, 0.17) + golpe(t, 0.46) + golpe(t, 0.82);
  const pega = { I: izquierda, D: derecha };
  return {
    cadera: v(onda(t) * 0.06, 0.97 + Math.abs(onda(t, 3)) * 0.03, 0.02),
    tronco: girar(0.16, (derecha - izquierda) * 0.38, onda(t) * 0.05),
    cabeza: girar(0.12, onda(t, 1, 0.2) * 0.12, onda(t, 2) * 0.05),
    brazos: aCadaLado((s) => {
      const p = pega[s > 0 ? 'I' : 'D'];
      return { objetivo: v(s * mezclar(0.17, 0.04, p), mezclar(1.4, 1.5, p), mezclar(0.26, 0.6, p)), polo: v(s, -0.8, -0.2), palma: v(0, mezclar(0, -1, p), mezclar(-1, 0, p)) };
    }),
    piernas: guardia,
  };
}

// No aguanta la espera: se balancea, se cruje el cuello y se pega puñetazos en la palma.
function impaciente(t) {
  const pega = golpe(t, 0.12, 0.1) + golpe(t, 0.26, 0.1) + golpe(t, 0.72, 0.1);
  const lado = onda(t);
  const cuello = Math.sign(onda(t, 2)) * Math.abs(onda(t, 2)) ** 0.4;
  return {
    cadera: v(lado * 0.07, 1.02 - Math.abs(lado) * 0.02, 0),
    tronco: girar(0.14 + onda(t, 4) * 0.025, lado * 0.16, -lado * 0.06),
    cabeza: girar(0.08, lado * 0.25, cuello * 0.32),
    brazos: {
      I: { objetivo: v(0.09, 1.18, 0.36), polo: v(1, -0.6, -0.3), palma: v(-1, 0, 0) },
      D: { objetivo: v(mezclar(-0.34, -0.04, pega), 1.19, mezclar(0.24, 0.36, pega)), polo: v(-1, -0.4, -0.4), palma: v(1, 0, 0) },
    },
    piernas: aCadaLado((s) => ({ objetivo: v(s * 0.2, PIE + Math.max(0, -s * lado) * 0.05, 0), polo: v(s * 0.3, 0, 1) })),
  };
}

// Flexiones: boca abajo, rápidas, sin dejar de mirar al frente.
function flexiones(t) {
  const baja = (1 - Math.cos(t * VUELTA)) / 2;
  const inclina = mezclar(1.28, 1.5, baja);
  const cadera = v(0, mezclar(0.42, 0.2, baja), -0.1);
  return {
    cadera,
    tronco: girar(inclina),
    cabeza: girar(inclina - 0.75, onda(t) * 0.12),
    brazos: aCadaLado((s) => ({ objetivo: v(s * 0.36, 0.06, 0.34), polo: v(s, 0.4, -0.6) })),
    piernas: aCadaLado((s) => ({ objetivo: v(s * 0.12, 0.13, -0.96), polo: v(0, -1, 0.2), giro: girar(1.2) })),
  };
}

// Abdominales en el banco, con los pies en alto.
function abdominales(t) {
  const sube = suave((1 - Math.cos(t * VUELTA)) / 2, 0.05, 0.95);
  const inclina = mezclar(-Math.PI / 2, -0.35, sube);
  const tronco = girar(inclina, onda(t, 0.5) * 0.1 * sube);
  const cadera = v(0, 0.63, 0.1);
  const cuello = v(0, 0.52, 0).applyQuaternion(tronco).add(cadera);
  return {
    cadera,
    tronco,
    cabeza: girar(inclina + 0.35),
    brazos: aCadaLado((s) => ({ objetivo: cuello.clone().add(v(s * 0.16, 0.06, -0.04)), polo: v(s, 0.1, 0) })),
    piernas: aCadaLado((s) => ({ objetivo: v(s * 0.3, PIE, 0.5), polo: v(s * 0.3, 1, 0.8) })),
  };
}

// Pegado al cristal: busca con la oreja y va arañando con las dos manos.
function escuchar(t) {
  const lado = onda(t);
  const arana = (fase) => ((t * 3 + fase) % 1);
  return {
    cadera: v(lado * 0.12, 0.98, 0.04),
    tronco: girar(0.2, lado * 0.15, -lado * 0.1),
    cabeza: girar(0.1, lado * 1.05, onda(t, 2) * 0.12),
    brazos: aCadaLado((s) => {
      const f = arana(s > 0 ? 0 : 0.5);
      return { objetivo: v(s * 0.34 + lado * 0.08, mezclar(1.78, 1.38, suave(f, 0, 0.75) - suave(f, 0.75, 1)), 0.42), polo: v(s, -0.7, 0), palma: v(0, 0, 1) };
    }),
    piernas: aCadaLado((s) => ({ objetivo: v(s * 0.22, PIE, 0), polo: v(s * 0.3, 0, 1) })),
  };
}

// Medio cuerpo dentro por el ventanal roto: agarra el marco, se lanza y vuelve a coger impulso.
function asomado(t) {
  const lanza = golpe(t, 0.1, 0.3) + golpe(t, 0.6, 0.3) * 0.7;
  const lado = onda(t);
  return {
    cadera: v(lado * 0.05, 1.0, 0.1 + lanza * 0.08),
    tronco: girar(0.5 + lanza * 0.22, lado * 0.2, -lado * 0.08),
    cabeza: girar(0.02 - lanza * 0.12, lado * 0.3, onda(t, 3) * 0.1),
    brazos: { I: { objetivo: v(0.42, 1.2, 0.62), polo: v(1, 0.3, -0.4), palma: v(0, -1, 0) }, D: { objetivo: v(mezclar(-0.42, -0.26, lanza), mezclar(1.2, 1.36, lanza), mezclar(0.62, 0.95, lanza)), polo: v(-1, 0.3, -0.4), palma: v(0, -1, 0) } },
    piernas: aCadaLado((s) => ({ objetivo: v(s * 0.22, PIE, s * 0.1), polo: v(s * 0.3, 0, 1) })),
  };
}

export const INQUIETO = {
  asomado: { segundos: 2.2, postura: asomado, suena: ['bufido', [0.3, 1.4]] },
  boxeo: { segundos: 2.6, postura: boxeo, suena: ['bufido', [0.2, 0.85, 1.85]] },
  impaciente: { segundos: 3.4, postura: impaciente, suena: ['pisadaCinta', [0.5, 0.98, 2.55]] },
  flexiones: { segundos: 1.3, postura: flexiones, suena: ['bufido', [0.7]] },
  abdominales: { segundos: 1.9, postura: abdominales, suena: ['bufido', [0.8]] },
  escuchar: { segundos: 3, postura: escuchar },
};

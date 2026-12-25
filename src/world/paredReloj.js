// Pared del reloj y zona despejada: espejos con luz, reloj, tele y ventiladores.
import * as THREE from 'three';

const HACIA_SALA = Math.PI / 2;
const ESPEJOS = [1.7, 3.6, 5.4, 7.0];
export const POSICION_RELOJ = { y: 2.62, z: 4.55 };

function espejoConLuz(t, mat, z, ancho = 0.95) {
  t.en(0, z, HACIA_SALA, () => {
    const alto = 1.85;
    const y = 1.32;
    t.lamina(mat.marcoLuz, ancho * 2, alto * (512 / 384), [0, y, 0.02]);
    t.caja('plastico', [ancho, alto, 0.02], [0, y, 0.05]);
    t.caja('espejo', [ancho - 0.02, alto - 0.02, 0.006], [0, y, 0.063]);
    for (const s of [-1, 1]) {
      t.caja('luzEspejo', [0.012, alto, 0.012], [s * (ancho / 2 + 0.004), y, 0.036]);
      t.caja('luzEspejo', [ancho, 0.012, 0.012], [0, y + s * (alto / 2 + 0.004), 0.036]);
    }
  });
}

export function ventilador(t, { x, y, z, giro, radio = 0.27, pie = false }) {
  t.en(x, z, giro, () => {
    for (const dz of [-0.05, 0.05]) {
      for (const k of [0.35, 0.7, 1]) t.aro('metalNegro', radio * k, 0.007, [0, y, dz + (k < 1 ? Math.sign(dz) * 0.03 : 0)]);
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2;
        const borde = [Math.cos(ang) * radio, y + Math.sin(ang) * radio, dz];
        t.tubo('metalNegro', [0, y, dz + Math.sign(dz) * 0.035], borde, 0.003, 4);
      }
    }
    for (let a = 0; a < 3; a++) {
      const ang = (a / 3) * Math.PI * 2;
      t.caja('metalGris', [radio * 0.8, radio * 0.42, 0.008], [Math.cos(ang) * radio * 0.45, y + Math.sin(ang) * radio * 0.45, 0], [0.35, 0, ang]);
    }
    t.cilindro('plastico', 0.06, 0.18, [0, y, -0.1], 'z');
    if (pie) {
      for (const s of [-1, 1]) {
        t.tubo('metalNegro', [s * (radio + 0.03), y, 0], [s * (radio + 0.03), 0.03, 0], 0.013);
        t.tubo('metalNegro', [s * (radio + 0.03), 0.03, -0.18], [s * (radio + 0.03), 0.03, 0.18], 0.013);
      }
    } else {
      t.tubo('metalNegro', [0, y, -0.15], [0, y - 0.12, -0.36], 0.018);
    }
  });
}

// Reloj de números rojos con la hora de la partida.
function crearReloj(t, mat) {
  const lienzo = document.createElement('canvas');
  lienzo.width = 256;
  lienzo.height = 96;
  const ctx = lienzo.getContext('2d');
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  let ultimo = null;
  const ponerHora = (texto) => {
    if (texto === ultimo) return;
    ultimo = texto;
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#120203';
    ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = '#ff3a26';
    ctx.shadowColor = '#ff1a0a';
    ctx.shadowBlur = 14;
    ctx.font = 'bold 82px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(texto, 128, 52);
    textura.needsUpdate = true;
  };
  ponerHora('00:00');
  t.en(0, POSICION_RELOJ.z, HACIA_SALA, () => {
    const { y } = POSICION_RELOJ;
    t.caja('plastico', [0.66, 0.28, 0.07], [0, y, 0.035]);
    t.lamina(new THREE.MeshBasicMaterial({ map: textura, color: new THREE.Color(1.6, 1.6, 1.6) }), 0.6, 0.225, [0, y, 0.072]);
    t.lamina(mat.haloRojo, 2.1, 1.5, [0, y, 0.08]);
  });
  return { ponerHora };
}

function tele(t) {
  t.en(0.32, 6.2, HACIA_SALA, () => {
    t.caja('plastico', [1.3, 0.76, 0.05], [0, 2.45, 0], [0.22, 0, 0]);
    t.caja('espejo', [1.24, 0.7, 0.004], [0, 2.445, 0.027], [0.22, 0, 0]);
    t.tubo('metalNegro', [0, 2.5, -0.03], [0, 2.75, -0.3], 0.025);
    t.tubo('metalNegro', [0, 2.75, -0.3], [0, 3.4, -0.3], 0.02);
  });
}

function mancuernasPequenas(t) {
  t.en(5.6, 0.45, 0, () => {
    for (const s of [-1, 1]) t.perfil('metalNegro', [s * 1.3, 0, -0.12], [s * 1.3, 1, -0.2], 0.05);
    for (const [fila, y] of [0.3, 0.62, 0.94].entries()) {
      t.caja('metalNegro', [2.7, 0.03, 0.3], [0, y, -0.05], [0.25, 0, 0]);
      for (let i = 0; i < 9; i++) t.mancuerna([-1.2 + i * 0.3, y + 0.08, -0.04], 0.95 - fila * 0.17, Math.PI / 2);
    }
  });
}

function pesaRusa(t, x, z, escala) {
  t.en(x, z, x * 5, () => {
    t.esfera('metalNegro', 0.11 * escala, [0, 0.11 * escala, 0]);
    t.aro('metalNegro', 0.06 * escala, 0.014 * escala, [0, 0.24 * escala, 0]);
  });
}

function saco(t, x, z) {
  t.cilindro('acolchado', 0.18, 1.1, [x, 1.35, z], 'y', 20);
  t.cilindro('metalAmarillo', 0.183, 0.09, [x, 1.62, z], 'y', 20);
  for (const a of [0, 2.1, 4.2]) t.tubo('cromo', [x + Math.cos(a) * 0.15, 1.9, z + Math.sin(a) * 0.15], [x, 2.3, z], 0.006, 5);
  t.tubo('cromo', [x, 2.3, z], [x, 3.5, z], 0.01, 6);
}

function esterillas(t) {
  for (const [i, color] of ['acolchado', 'acolchadoRojo', 'acolchado', 'metalAmarillo'].entries()) {
    t.cilindro(color, 0.075, 1.0, [0.2, 0.5, 0.45 + i * 0.17], 'y', 14);
  }
}

export function construirParedReloj(t, mat) {
  t.zona('despejada');
  for (const z of ESPEJOS) espejoConLuz(t, mat, z);
  const reloj = crearReloj(t, mat);
  tele(t);
  ventilador(t, { x: 0.4, y: 2.62, z: 2.65, giro: HACIA_SALA + 0.3 });
  ventilador(t, { x: 0.45, y: 0.42, z: 6.2, giro: HACIA_SALA - 0.3, radio: 0.36, pie: true });
  ventilador(t, { x: 0.4, y: 2.62, z: 19.4, giro: HACIA_SALA });
  t.lamina(mat.rotulo(['1'], { color: '#d7d3c4', ancho: 256, alto: 512 }), 1.15, 2.3, [1.75, 1.6, 0.012]);
  t.lamina(mat.rotulo(['AGUANTA'], { color: '#17181c' }), 1, 0.25, [0.012, 2.95, 3.6], [0, HACIA_SALA, 0]);
  mancuernasPequenas(t);
  [[3.2, 0.5, 1], [3.5, 0.45, 1.2], [3.85, 0.5, 1.4], [2.9, 0.6, 0.85]].forEach((p) => pesaRusa(t, ...p));
  saco(t, 2.2, 1.6);
  esterillas(t);
  // Cajones de salto y pelotas, contra la pared del WC
  t.caja('madera', [0.6, 0.75, 0.5], [8.1, 0.375, 5]);
  t.caja('madera', [0.55, 0.45, 0.5], [8.12, 0.225, 5.65], [0, 0.2, 0]);
  t.esfera('acolchadoRojo', 0.32, [8.08, 0.32, 6.5]);
  t.esfera('acolchado', 0.17, [7.9, 0.17, 7.1]);
  return reloj;
}

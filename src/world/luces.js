// Luces reales (pocas) y tiras LED del techo. Solo 3 luces hacen sombra.
import * as THREE from 'three';
import { COLORES, LUZ, RENDIMIENTO } from '../config.js';

const ALTO_LED = 3.14;
const AZUL_SUAVE = '#5b7cff'; // menos saturado que la tira, para no comerse el amarillo
const FOCO_CENTRAL = [6.9, 2.95, 12.7]; // ilumina la pared amarilla y la puerta del WC
// Rectángulos de LED: x1, z1, x2, z2
const RECTANGULOS = [
  [2, 1.4, 6.6, 6.8],
  [1.8, 9, 6.6, 11.9],
  [1.8, 13, 6.6, 17.2],
  [1.6, 19, 6.4, 23.4],
  [9, 19, 11.4, 23.2],
];
const FOCOS = [[1.2, 3.2], [1.2, 5.8], [3, 14.2], [5.6, 12.8], [5.6, 16], [2.6, 20.5], [5, 21.5], [10, 21.5]];

function tirasLed(t, mat) {
  t.zona('led');
  for (const [x1, z1, x2, z2] of RECTANGULOS) {
    const esquinas = [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];
    esquinas.forEach(([x, z], i) => {
      const [xb, zb] = esquinas[(i + 1) % 4];
      t.perfil('metalNegro', [x, ALTO_LED + 0.03, z], [xb, ALTO_LED + 0.03, zb], 0.045);
      t.perfil('led', [x, ALTO_LED, z], [xb, ALTO_LED, zb], 0.028);
      t.tubo('metalNegro', [x, ALTO_LED, z], [x, 3.5, z], 0.006, 5);
      const largo = Math.hypot(xb - x, zb - z) + 1.6;
      const giro = i % 2 ? Math.PI / 2 : 0;
      t.lamina(mat.haloLed, largo, 1.9, [(x + xb) / 2, 3.47, (z + zb) / 2], [Math.PI / 2, 0, giro]);
    });
  }
}

function focosTecho(t, mat) {
  for (const [x, z] of FOCOS) {
    t.cilindro('metalNegro', 0.045, 0.16, [x, 3.12, z], 'y', 12);
    t.tubo('metalNegro', [x, 3.2, z], [x, 3.5, z], 0.01, 5);
  }
  for (const x of [3, 5.6]) t.perfil('metalNegro', [x, 3.38, 8.6], [x, 3.38, 17.6], 0.035);
  // Los dos focos que alguien dejó encendidos
  t.cilindro('focoEncendido', 0.035, 0.01, [3, 3.035, 14.2], 'y', 12);
  t.lamina(mat.haloCalido, 1.1, 1.1, [3, 3.02, 14.2], [Math.PI / 2, 0, 0]);
  const [x, y, z] = FOCO_CENTRAL;
  t.cilindro('metalNegro', 0.07, 0.12, [x, y + 0.1, z], 'y', 14);
  t.tubo('metalNegro', [x, y + 0.1, z], [x, 3.5, z], 0.01, 5);
  t.esfera('focoEncendido', 0.04, [x, y + 0.03, z]);
}

function focoConSombra(escena, { color, fuerza, desde, hacia, angulo, alcance, suavidad = 0.7 }) {
  const foco = new THREE.SpotLight(color, fuerza, alcance, angulo, suavidad, 1.6);
  foco.position.set(...desde);
  foco.target.position.set(...hacia);
  foco.castShadow = true;
  foco.shadow.mapSize.setScalar(RENDIMIENTO.tamanoSombra);
  foco.shadow.camera.near = 0.3;
  foco.shadow.bias = -0.0008;
  foco.shadow.normalBias = 0.03;
  foco.shadow.radius = 3;
  escena.add(foco, foco.target);
  return foco;
}

function puntoLuz(escena, color, fuerza, posicion, alcance) {
  const luz = new THREE.PointLight(color, fuerza, alcance, 1.7);
  luz.position.set(...posicion);
  escena.add(luz);
  return luz;
}

export function construirTiras(t, mat) {
  tirasLed(t, mat);
  focosTecho(t, mat);
}

export function encenderLuces(escena) {
  const ambiente = new THREE.HemisphereLight('#6f7596', '#1c1814', LUZ.ambiente);
  escena.add(ambiente);
  return {
    ambiente,
    calle: focoConSombra(escena, { color: '#ffb877', fuerza: LUZ.calle, desde: [6.2, 4.4, -4.6], hacia: [4.4, 0, 4.5], angulo: 0.75, alcance: 18 }),
    patio: focoConSombra(escena, { color: '#ffb45e', fuerza: LUZ.patio, desde: [3.7, 2.9, 24.7], hacia: [3.9, 0.3, 19.5], angulo: 0.95, alcance: 12 }),
    foco: focoConSombra(escena, { color: COLORES.calida, fuerza: LUZ.foco, desde: [3, 3.1, 14.2], hacia: [3.4, 0, 14.5], angulo: 1.05, alcance: 9 }),
    led: [
      puntoLuz(escena, AZUL_SUAVE, LUZ.led, [4.8, 2.9, 5.2], 9),
      puntoLuz(escena, AZUL_SUAVE, LUZ.led, [5.2, 2.9, 11.8], 9),
      puntoLuz(escena, AZUL_SUAVE, LUZ.led, [5, 2.9, 20.4], 9),
      puntoLuz(escena, AZUL_SUAVE, LUZ.led * 0.7, [10, 2.8, 21.2], 7),
    ],
    central: puntoLuz(escena, COLORES.calida, LUZ.pasilloCentral, FOCO_CENTRAL, 8),
    espejos: puntoLuz(escena, COLORES.calida, LUZ.espejos, [0.7, 1.5, 4.5], 6),
    recepcion: puntoLuz(escena, '#e8cfa0', LUZ.recepcion, [10.35, 1.45, 15.8], 4.5),
  };
}

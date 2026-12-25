// Piezas de la calle: casas de pueblo, naranjos, coches aparcados y farolas.
// Las casas miran hacia el gimnasio (z crece) y `z` es donde está su fachada.
import * as THREE from 'three';
import { crearAzar } from './azar.js';

const ALTO_BAJO = 3.3; // donde acaba la planta baja

function reja(t, x, y, z, ancho, alto, sale = 0.14) {
  const [izq, der] = [x - ancho / 2, x + ancho / 2];
  const barras = Math.round(ancho / 0.13);
  for (let i = 0; i <= barras; i++) t.tubo('metalNegro', [izq + (i * ancho) / barras, y - alto / 2, z + sale], [izq + (i * ancho) / barras, y + alto / 2, z + sale], 0.011, 4);
  for (const h of [-0.46, 0, 0.46]) t.tubo('metalNegro', [izq, y + h * alto, z + sale], [der, y + h * alto, z + sale], 0.013, 4);
  for (const lado of [izq, der]) for (const h of [-0.46, 0.46]) t.tubo('metalNegro', [lado, y + h * alto, z], [lado, y + h * alto, z + sale], 0.013, 4);
}

// Persiana enrollable, bajada del todo o a medias; detrás, a veces, hay luz.
function hueco(t, x, y, z, ancho, alto, { bajada = 1, luz = false } = {}) {
  t.caja('piedra', [ancho + 0.34, alto + 0.34, 0.05], [x, y, z + 0.02]);
  t.caja(luz ? 'ventanaLuz' : 'cristalOscuro', [ancho, alto, 0.03], [x, y, z + 0.045]);
  const largo = alto * bajada;
  for (let h = 0.04; h < largo; h += 0.085) t.caja('persiana', [ancho, 0.072, 0.03], [x, y + alto / 2 - h, z + 0.065], [0.18, 0, 0]);
}

function balcon(t, x, y, z, ancho, datos) {
  hueco(t, x, y + 1.1, z, 1.05, 2.1, datos);
  t.caja('piedra', [ancho, 0.1, 0.55], [x, y - 0.02, z + 0.27]);
  const [izq, der, fuera] = [x - ancho / 2 + 0.04, x + ancho / 2 - 0.04, z + 0.52];
  for (const h of [0.1, 0.95]) {
    t.tubo('metalNegro', [izq, y + h, fuera], [der, y + h, fuera], 0.016, 5);
    for (const lado of [izq, der]) t.tubo('metalNegro', [lado, y + h, fuera], [lado, y + h, z], 0.016, 5);
  }
  const barras = Math.round(ancho / 0.12);
  for (let i = 0; i <= barras; i++) t.tubo('metalNegro', [izq + ((der - izq) * i) / barras, y + 0.03, fuera], [izq + ((der - izq) * i) / barras, y + 0.95, fuera], 0.009, 4);
  for (const lado of [-0.3, 0.3]) t.aro('metalNegro', 0.09, 0.009, [x + lado * ancho, y + 0.52, fuera]); // adorno de forja
  for (const lado of [izq, der]) t.tubo('metalNegro', [lado, y - 0.35, z + 0.02], [lado, y - 0.06, fuera - 0.08], 0.014, 5);
}

function portal(t, x, z) {
  t.caja('piedra', [1.36, 2.5, 0.05], [x, 1.25, z + 0.02]);
  t.caja('portalMadera', [1.05, 2.28, 0.07], [x, 1.15, z + 0.05]);
  for (let i = -3; i <= 3; i++) t.caja('tronco', [0.012, 2.2, 0.01], [x + i * 0.15, 1.15, z + 0.09]);
  t.esfera('cromo', 0.035, [x + 0.4, 1.1, z + 0.12]);
}

function aireAcondicionado(t, x, y, z) {
  t.caja('persiana', [0.82, 0.56, 0.32], [x, y, z + 0.24]);
  t.aro('metalGris', 0.2, 0.014, [x - 0.12, y, z + 0.41]);
  t.cilindro('cristalOscuro', 0.19, 0.01, [x - 0.12, y, z + 0.402], 'z', 20);
}

// bajo y alto: qué hay en cada planta, de izquierda a derecha según las x.
// 'puerta', 'reja', 'balcon', 'ventana', 'aire' o null.
export function casa(t, { x1, x2, z, alto, color, zocalo = 'piedra', bajo = [], arriba = [], teja = true, remate = false, fondo = 6 }, azar) {
  t.bloque(color, [x1, 0, z - fondo], [x2, alto, z]);
  t.bloque(zocalo, [x1, 0, z], [x2, 0.85, z + 0.035]);
  t.bloque('piedra', [x1, ALTO_BAJO - 0.05, z], [x2, ALTO_BAJO + 0.04, z + 0.05]);
  if (teja) {
    t.bloque(color, [x1, alto - 0.12, z], [x2, alto, z + 0.16]);
    for (let x = x1 + 0.1; x < x2; x += 0.24) t.tubo('teja', [x, alto + 0.05, z + 0.34], [x, alto + 0.55, z - 1.4], 0.1, 6);
    t.bloque('teja', [x1, alto, z - 1.4], [x2, alto + 0.08, z + 0.24]);
  } else {
    t.bloque('piedra', [x1, alto, z - 0.25], [x2, alto + 0.12, z + 0.12]);
  }
  if (remate) {
    const medio = (x1 + x2) / 2;
    t.bloque(color, [medio - 1.5, alto, z - 0.2], [medio + 1.5, alto + 0.75, z]);
    t.pieza(color, new THREE.CylinderGeometry(0.75, 0.75, 0.2, 28, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), t.matriz(medio, alto + 0.75, z - 0.1));
  }
  const repartir = (lista, poner) => lista.forEach((que, i) => { if (que) poner(que, x1 + ((x2 - x1) * (i + 0.5)) / lista.length); });
  const datos = () => ({ bajada: azar() < 0.6 ? 1 : 0.45, luz: azar() < 0.22 });
  repartir(bajo, (que, x) => {
    if (que === 'puerta') portal(t, x, z);
    else {
      hueco(t, x, 1.75, z, 1.15, 1.5, datos());
      reja(t, x, 1.75, z, 1.35, 1.75);
    }
  });
  repartir(arriba, (que, x) => {
    if (que === 'balcon') balcon(t, x, ALTO_BAJO + 0.35, z, 1.75, datos());
    if (que === 'aire') aireAcondicionado(t, x, ALTO_BAJO + 1.7, z);
    if (que === 'ventana' || que === 'reja') hueco(t, x, ALTO_BAJO + 1.4, z, 1, 1.5, datos());
    if (que === 'reja') reja(t, x, ALTO_BAJO + 1.4, z, 1.25, 1.85, 0.2);
  });
  t.tubo('plastico', [x1, ALTO_BAJO + 0.16, z + 0.05], [x2, ALTO_BAJO + 0.12, z + 0.05], 0.018, 4); // cables por la fachada
}

// Copa redonda y apretada, con alguna naranja.
export function naranjo(t, x, z, semilla) {
  const azar = crearAzar(semilla);
  const alto = 2.75 + azar() * 0.35;
  t.tubo('tronco', [x, 0, z], [x + 0.06, 1.4, z], 0.085, 8);
  for (const [dx, dz] of [[0.5, 0.2], [-0.45, 0.15], [0.05, -0.45]]) t.tubo('tronco', [x + 0.05, 1.35, z], [x + dx, 2.2, z + dz], 0.045, 6);
  const copa = new THREE.IcosahedronGeometry(1.25, 9);
  const { position } = copa.attributes;
  const punto = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    punto.fromBufferAttribute(position, i);
    const bulto = Math.sin(punto.x * 5.1 + semilla) * Math.sin(punto.y * 6.3) * Math.sin(punto.z * 5.7 + 1) * 0.16;
    const hojas = Math.sin(punto.x * 37) * Math.sin(punto.y * 41 + 2) * Math.sin(punto.z * 43 + 1) * 0.11;
    punto.multiplyScalar(1 + bulto + hojas);
    position.setXYZ(i, punto.x, Math.max(-0.72, punto.y * 0.88), punto.z);
  }
  copa.computeVertexNormals();
  t.pieza('hoja', copa, t.matriz(x, alto, z));
  for (let i = 0; i < 14; i++) {
    const [giro, sube] = [azar() * Math.PI * 2, azar() * 1.2 - 0.5];
    t.pieza('naranja', new THREE.IcosahedronGeometry(0.055, 1), t.matriz(x + Math.cos(giro) * Math.cos(sube) * 1.22, alto + Math.sin(sube) * 1.05, z + Math.sin(giro) * Math.cos(sube) * 1.22));
  }
}

const perfilDe = (puntos) => {
  const forma = new THREE.Shape();
  puntos.forEach(([x, y], i) => (i ? forma.lineTo(x, y) : forma.moveTo(x, y)));
  return forma;
};
const CARROCERIA = [[-2, 0.28], [-2.05, 0.62], [-1.95, 0.95], [-1.72, 1.02], [0.85, 0.98], [1.75, 0.82], [1.98, 0.66], [2.02, 0.3]];
const CABINA = [[-1.86, 0.98], [-1.5, 1.42], [-1.2, 1.5], [0.05, 1.5], [0.5, 1.38], [1.08, 0.96]];
const TECHO = [[-1.56, 1.44], [-1.2, 1.53], [0.05, 1.53], [0.52, 1.4], [0.05, 1.47], [-1.2, 1.47]];

// Utilitario de cinco puertas, sin marca. `mira`: 1 hacia las x altas, -1 hacia las bajas.
export function coche(t, x, z, color, mira = 1) {
  const pieza = (material, puntos, ancho) => t.pieza(material, new THREE.ExtrudeGeometry(perfilDe(puntos), { depth: ancho, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.07, bevelSegments: 2 }), t.matriz(0, 0, -ancho / 2));
  t.en(x, z, mira > 0 ? 0 : Math.PI, () => {
    pieza(color, CARROCERIA, 1.56);
    pieza('cristalOscuro', CABINA, 1.32);
    pieza(color, TECHO, 1.36);
    for (const lado of [-1, 1]) {
      for (const [a, b] of [[-0.55, -0.58], [0.42, 0.62]]) t.perfil(color, [a, 1.49, lado * 0.71], [b, 0.98, lado * 0.76], 0.06);
      for (const dx of [-1.25, 1.28]) {
        t.cilindro('plastico', 0.33, 0.2, [dx, 0.33, lado * 0.76], 'z', 22);
        t.cilindro('metalGris', 0.2, 0.02, [dx, 0.33, lado * 0.865], 'z', 14);
      }
      t.caja('faro', [0.05, 0.13, 0.32], [2.03, 0.68, lado * 0.58]);
      t.caja('piloto', [0.05, 0.2, 0.26], [-2.09, 0.8, lado * 0.62]);
      t.caja('plastico', [0.14, 0.1, 0.18], [0.72, 1.02, lado * 0.92]);
    }
    for (const lado of [-2.1, 2.08]) t.caja('persiana', [0.02, 0.11, 0.46], [lado, 0.48, 0]);
  });
}

// Farola alta de brazo, encendida, con un cono de luz fingido.
export function farola(t, x, z, hacia, mat) {
  t.tubo('metalGris', [x, 0, z], [x, 7.2, z], 0.065, 10);
  t.tubo('metalGris', [x, 7.15, z], [x, 7.5, z + hacia * 1.5], 0.04, 8);
  t.caja('metalGris', [0.24, 0.08, 0.62], [x, 7.52, z + hacia * 1.7]);
  t.caja('farola', [0.18, 0.02, 0.5], [x, 7.47, z + hacia * 1.7]);
  for (const giro of [0, Math.PI / 2]) t.lamina(mat.haloFarola, 3.4, 3.4, [x, 7.4, z + hacia * 1.7], [0, giro, 0]);
  t.lamina(mat.haloSuelo, 11, 11, [x, 0.03, z + hacia * 2], [-Math.PI / 2, 0, 0]);
}

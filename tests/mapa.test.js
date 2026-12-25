// Comprueba en el gimnasio real que las cámaras ven lo que tienen que ver.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { CAMARAS, CAMPO_VISION_CAMARAS, ZONAS } from '../src/config.js';
import { EJERCICIOS } from '../src/monster/ejercicios.js';
import { construirPiezas } from '../src/world/gimnasio.js';

const PARTE_VISIBLE = 0.5; // en una máquina basta con ver medio cuerpo
const TRANSPARENTES = ['cristal', 'lamina'];
const ALTURA_CABEZA = 1.85;
const ALTURA_PECHO = 1.4;
let solidos;

beforeAll(() => {
  // En los tests no hay navegador: el lienzo del reloj es de mentira.
  const ctx = new Proxy({}, { get: () => () => {}, set: () => true });
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) });
  const gris = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const materiales = new Proxy({}, { get: (_, nombre) => (nombre === 'rotulo' ? () => gris : gris) });
  const { grupo } = construirPiezas(materiales);
  grupo.updateMatrixWorld(true);
  solidos = grupo.children.filter((malla) => !TRANSPARENTES.includes(malla.name));
});

function crearCamara({ posicion, mira }) {
  const camara = new THREE.PerspectiveCamera(CAMPO_VISION_CAMARAS, 16 / 9, 0.05, 45);
  camara.position.set(...posicion);
  camara.lookAt(...mira);
  camara.updateMatrixWorld();
  return camara;
}

function ve(datosCamara, x, y, z) {
  const camara = crearCamara(datosCamara);
  const punto = new THREE.Vector3(x, y, z);
  const enPantalla = punto.clone().project(camara);
  if (Math.abs(enPantalla.x) > 0.95 || Math.abs(enPantalla.y) > 0.95 || enPantalla.z > 1) return false;
  const direccion = punto.clone().sub(camara.position);
  const rayo = new THREE.Raycaster(camara.position, direccion.clone().normalize(), 0.05, direccion.length() - 0.05);
  return rayo.intersectObjects(solidos).length === 0;
}

// Todos los sitios donde puede aparecer el malo, con su zona.
const PUESTOS = Object.entries(ZONAS).flatMap(([zona, { puestos }]) => (
  puestos.map((puesto, i) => ({ nombre: `${zona} ${i}`, ...puesto }))
));
const ALTURAS = { sentadilla: [1.2, 1.7], arana: [0.5], bailar: [1.2, 1.7] };
const alturas = ({ animacion }) => ALTURAS[animacion] ?? [ALTURA_PECHO, ALTURA_CABEZA];

// Puntos del cuerpo (cadera, pecho, cabeza y hombros) usando una máquina.
function puntosDelCuerpo({ x, z, mira, animacion }) {
  const { cadera, tronco } = EJERCICIOS[animacion].postura(0);
  const giro = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(mira[0] - x, mira[1] - z));
  return [[0, 0], [0, 0.3], [0, 0.75], [0.2, 0.45], [-0.2, 0.45]].map(([lado, alto]) => (
    new THREE.Vector3(lado, alto, 0).applyQuaternion(tronco).add(cadera).applyQuaternion(giro).add(new THREE.Vector3(x, 0, z))
  ));
}

function loVe(camara, puesto) {
  if (!puesto.maquina) return alturas(puesto).every((y) => ve(camara, puesto.x, y, puesto.z));
  const puntos = puntosDelCuerpo(puesto);
  return puntos.filter((p) => ve(camara, p.x, p.y, p.z)).length / puntos.length >= PARTE_VISIBLE;
}

describe('cámaras', () => {
  it.each(PUESTOS)('$nombre se ve justo por las cámaras que dice el mapa', (puesto) => {
    const lasQueVen = CAMARAS.flatMap((camara, i) => (loVe(camara, puesto) ? [i + 1] : []));
    if (process.env.VER_CAMARAS) console.log(`CAM|${puesto.maquina ?? ''}|${puesto.animacion}|${puesto.nombre}|${lasQueVen}`);
    expect(lasQueVen).toEqual(puesto.camaras);
  });
  it.each(['puertaDerecha', 'puertaIzquierda'])('ninguna cámara ve %s', (zona) => {
    const { x, z } = ZONAS[zona].puestos[0];
    for (const camara of CAMARAS) {
      for (const y of [0.3, 1, ALTURA_PECHO, 2]) expect(ve(camara, x, y, z)).toBe(false);
    }
  });
});

describe('puestos del malo', () => {
  const dePie = PUESTOS.filter(({ maquina }) => !maquina);
  it.each(dePie)('$nombre no está dentro de una máquina', ({ x, z }) => {
    for (let i = 0; i < 16; i++) {
      const angulo = (i / 16) * Math.PI * 2;
      const direccion = new THREE.Vector3(Math.cos(angulo), 0, Math.sin(angulo));
      for (const y of [0.5, 1, 1.5]) {
        const rayo = new THREE.Raycaster(new THREE.Vector3(x, y, z), direccion, 0, 0.15);
        expect(rayo.intersectObjects(solidos)).toHaveLength(0);
      }
    }
  });
});

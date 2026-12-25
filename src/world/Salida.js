// Lo que espera en la salida: el maletín con el dinero y el encapuchado de la acera de enfrente.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ESCAPE } from '../config.js';
import { CAPA_SOLIDOS } from '../systems/dibujo.js';

const { Vector3 } = THREE;

function malla(geometria, material) {
  const pieza = new THREE.Mesh(geometria, material);
  pieza.castShadow = pieza.receiveShadow = true;
  pieza.layers.enable(CAPA_SOLIDOS);
  return pieza;
}

const caja = (ancho, alto, fondo, x, y, z) => new THREE.BoxGeometry(ancho, alto, fondo).translate(x, y, z);

// Billetes inventados: verdes, con un 24.
function dibujarBillete() {
  const lienzo = document.createElement('canvas');
  lienzo.width = 256;
  lienzo.height = 112;
  const ctx = lienzo.getContext('2d');
  ctx.fillStyle = '#9db98f';
  ctx.fillRect(0, 0, 256, 112);
  ctx.strokeStyle = '#3f6a45';
  ctx.lineWidth = 5;
  ctx.strokeRect(9, 9, 238, 94);
  ctx.fillStyle = '#3f6a45';
  ctx.beginPath();
  ctx.ellipse(128, 56, 33, 37, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 34px Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('24', 45, 68);
  ctx.fillText('24', 211, 68);
  ctx.fillStyle = '#e8e2cf';
  ctx.fillRect(112, 0, 32, 112); // la faja que sujeta el fajo
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 4;
  return textura;
}

export class Maletin {
  constructor(escena) {
    const cuero = new THREE.MeshStandardMaterial({ color: '#1d1512', roughness: 0.42 });
    const metal = new THREE.MeshStandardMaterial({ color: '#b9a468', metalness: 0.9, roughness: 0.3 });
    const forro = new THREE.MeshStandardMaterial({ color: '#4a1118', roughness: 0.9 });
    this.objeto = new THREE.Group();
    this.objeto.position.set(ESCAPE.maletin.x, 0, ESCAPE.maletin.z);
    this.objeto.rotation.y = 0.16; // el asa queda hacia el que llega
    this.objeto.add(
      malla(mergeGeometries([caja(0.56, 0.02, 0.4, 0, 0.01, 0), ...[-1, 1].flatMap((s) => [caja(0.56, 0.11, 0.015, 0, 0.055, s * 0.193), caja(0.015, 0.11, 0.4, s * 0.273, 0.055, 0)])]), cuero),
      malla(caja(0.53, 0.004, 0.37, 0, 0.023, 0), forro),
      malla(new THREE.TorusGeometry(0.07, 0.012, 8, 18, Math.PI).rotateX(Math.PI / 2).translate(0, 0.075, 0.2), cuero),
    );
    this.tapa = new THREE.Group();
    this.tapa.position.set(0, 0.11, -0.2);
    this.tapa.add(
      malla(mergeGeometries([caja(0.56, 0.02, 0.4, 0, 0.045, 0.2), ...[-1, 1].flatMap((s) => [caja(0.56, 0.045, 0.015, 0, 0.0225, 0.2 + s * 0.193), caja(0.015, 0.045, 0.4, s * 0.273, 0.0225, 0.2)])]), cuero),
      malla(caja(0.53, 0.004, 0.37, 0, 0.033, 0.2), forro),
      malla(mergeGeometries([-0.17, 0.17].map((x) => caja(0.05, 0.05, 0.012, x, 0.005, 0.402))), metal),
    );
    this.objeto.add(this.tapa, this.crearDinero());
    escena.add(this.objeto);
    this.abrir(0);
  }

  crearDinero() {
    const papel = new THREE.MeshStandardMaterial({ color: '#c3cdb4', roughness: 0.9 });
    const cara = new THREE.MeshStandardMaterial({ map: dibujarBillete(), roughness: 0.8 });
    const fajo = new THREE.BoxGeometry(0.165, 0.03, 0.075);
    const dinero = new THREE.InstancedMesh(fajo, [papel, papel, cara, papel, papel, papel], 30);
    const matriz = new THREE.Matrix4();
    for (let i = 0; i < 30; i++) {
      const [capa, sitio] = [Math.floor(i / 15), i % 15];
      const giro = Math.sin(i * 7.3) * 0.05;
      matriz.makeRotationY(giro).setPosition(-0.176 + (sitio % 3) * 0.176, 0.042 + capa * 0.032, -0.152 + Math.floor(sitio / 3) * 0.076);
      dinero.setMatrixAt(i, matriz);
    }
    dinero.receiveShadow = true;
    dinero.layers.enable(CAPA_SOLIDOS);
    return dinero;
  }

  // 0 cerrado, 1 abierto.
  abrir(cuanto) {
    this.tapa.rotation.x = -cuanto * 1.85;
  }
}

// Una persona toda de negro, con la capucha puesta. Donde iría la cara no se ve nada.
export class Encapuchado {
  constructor(escena) {
    const tela = new THREE.MeshStandardMaterial({ color: '#0a0b10', roughness: 0.95, side: THREE.DoubleSide });
    const vacio = new THREE.MeshBasicMaterial({ color: '#000000', fog: false });
    const bola = (radio, [x, y, z], [ex, ey, ez]) => new THREE.SphereGeometry(radio, 22, 16).scale(ex, ey, ez).translate(x, y, z);
    const tubo = (a, b, radio) => {
      const [desde, hasta] = [new Vector3(...a), new Vector3(...b)];
      const largo = desde.distanceTo(hasta);
      const giro = new THREE.Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), hasta.clone().sub(desde).normalize());
      return new THREE.CapsuleGeometry(radio, largo, 5, 12).applyQuaternion(giro).translate(...desde.add(hasta).multiplyScalar(0.5).toArray());
    };
    const lados = [-1, 1].flatMap((s) => [
      tubo([s * 0.1, 0.9, 0], [s * 0.12, 0.1, 0.01], 0.085), bola(0.1, [s * 0.125, 0.05, 0.06], [0.75, 0.55, 1.5]),
      tubo([s * 0.23, 1.45, -0.01], [s * 0.31, 1.16, -0.03], 0.075), tubo([s * 0.31, 1.15, -0.02], [s * 0.15, 0.99, 0.14], 0.065), // manos en los bolsillos
    ]);
    this.objeto = new THREE.Group();
    this.objeto.add(malla(mergeGeometries([
      ...lados, bola(0.26, [0, 1.22, 0], [0.98, 1.42, 0.62]), bola(0.22, [0, 0.95, 0], [1.02, 0.7, 0.72]), tubo([-0.17, 1.48, 0], [0.17, 1.48, 0], 0.085),
    ]), tela));
    // Capucha abierta por delante, con pico
    const capucha = new THREE.SphereGeometry(0.17, 26, 18, Math.PI * 0.8, Math.PI * 1.4).scale(0.92, 1.18, 1.1);
    this.cabeza = new THREE.Group();
    this.cabeza.position.set(0, 1.66, 0.01);
    const borde = new THREE.TorusGeometry(0.128, 0.026, 8, 28).scale(0.92, 1.22, 1).translate(0, -0.005, 0.105);
    this.cabeza.add(malla(capucha.rotateY(0), tela), malla(borde, tela), new THREE.Mesh(new THREE.SphereGeometry(0.142, 20, 14).scale(0.9, 1.15, 0.86).translate(0, 0, 0.022), vacio), malla(bola(0.14, [0, -0.13, -0.01], [1.15, 0.6, 1]), tela));
    this.objeto.add(this.cabeza);
    this.objeto.position.set(ESCAPE.encapuchado.x, 0, ESCAPE.encapuchado.z);
    escena.add(this.objeto);
  }

  // No se mueve del sitio, pero no deja de mirarte.
  mirar({ x, z }, segundos) {
    const { position } = this.objeto;
    this.objeto.rotation.y = Math.atan2(x - position.x, z - position.z);
    this.cabeza.rotation.x = 0.1 + Math.sin(segundos * 0.7) * 0.012;
  }

  // De 0 a 1: ladea la cabeza, despacio.
  ladear(cuanto) {
    this.cabeza.rotation.z = cuanto * 0.34;
  }
}

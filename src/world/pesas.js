// Lo que el malo lleva en las manos: barras, mancuernas y el móvil de las fotos.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CAPA_SOLIDOS } from '../systems/dibujo.js';
import { EJERCICIOS } from '../monster/ejercicios.js';
import { fuerzaFlash } from '../monster/posturas.js';
import { BARRAS } from '../config.js';
import { geometriaDisco, geometriaMancuerna } from './Taller.js';

const { Vector3, Quaternion } = THREE;
const PALMA = 0.09;
const DISCOS_BARRA = [{ x: 0.7, radio: 0.225 }, { x: 0.75, radio: 0.225 }, { x: 0.8, radio: 0.17 }];
// La mancuerna está hecha a lo largo de x y en la mano va de delante atrás.
const A_LO_LARGO = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 2);

const tuboX = (radio, largo, x = 0) => new THREE.CylinderGeometry(radio, radio, largo, 10).rotateZ(Math.PI / 2).translate(x, 0, 0);

function crearMalla(geometria, material) {
  const malla = new THREE.Mesh(geometria, material);
  malla.castShadow = malla.receiveShadow = true;
  malla.layers.enable(CAPA_SOLIDOS);
  return malla;
}

function crearBarra(materiales) {
  const barra = new THREE.Group();
  const metal = [tuboX(0.014, 2.1), tuboX(0.025, 0.4, 0.86), tuboX(0.025, 0.4, -0.86)];
  const discos = DISCOS_BARRA.flatMap(({ x, radio }) => [-1, 1].map((s) => (
    geometriaDisco().scale(radio, 0.04, radio).rotateZ(Math.PI / 2).translate(s * x, 0, 0)
  )));
  barra.add(crearMalla(mergeGeometries(metal), materiales.cromo), crearMalla(mergeGeometries(discos), materiales.acolchado));
  return barra;
}

function crearMovil() {
  const movil = new THREE.Group();
  const carcasa = crearMalla(new THREE.BoxGeometry(0.085, 0.175, 0.011), new THREE.MeshStandardMaterial({ color: '#0c0c10', roughness: 0.35 }));
  // La pantalla mira hacia él y la cámara hacia el espejo.
  const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(0.076, 0.162), new THREE.MeshBasicMaterial({ color: new THREE.Color('#bcd2ff').multiplyScalar(1.5) }));
  pantalla.rotation.y = Math.PI;
  pantalla.position.z = -0.0065;
  movil.add(carcasa, pantalla);
  movil.visible = false;
  return movil;
}

// Destello blanco que se ve en el espejo al saltar el flash.
function crearDestello() {
  const lado = 64;
  const datos = new Uint8Array(lado * lado * 4);
  for (let i = 0; i < lado * lado; i++) {
    const distancia = Math.hypot((i % lado) - 31.5, Math.floor(i / lado) - 31.5) / 32;
    datos.fill(255 * Math.max(0, 1 - distancia) ** 2.5, i * 4, i * 4 + 4);
  }
  const textura = new THREE.DataTexture(datos, lado, lado);
  textura.needsUpdate = true;
  const destello = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false }));
  destello.scale.setScalar(1.7);
  destello.visible = false;
  return destello;
}

export class Pesas {
  constructor(materiales) {
    this.grupo = new THREE.Group();
    this.barras = {};
    for (const nombre of Object.keys(BARRAS)) {
      this.barras[nombre] = crearBarra(materiales);
      this.grupo.add(this.barras[nombre]);
    }
    this.mancuernas = ['I', 'D'].map((lado) => {
      const malla = crearMalla(geometriaMancuerna().scale(1.35, 1.35, 1.35), materiales.mancuerna);
      malla.userData.lado = lado;
      this.grupo.add(malla);
      return malla;
    });
    this.movil = crearMovil();
    this.destello = crearDestello();
    this.grupo.add(this.movil, this.destello);
    this.flash = 0;
    this.descansar();
  }

  // Para dibujarlo todo una vez al cargar y que no haya tirones después.
  ensenarTodo() {
    for (const objeto of [this.movil, this.destello, ...this.mancuernas]) {
      objeto.visible = true;
      objeto.traverse((o) => { o.frustumCulled = false; });
    }
  }

  descansar() {
    for (const [nombre, barra] of Object.entries(this.barras)) {
      const { x, y, z, giro } = BARRAS[nombre];
      barra.position.set(x, y, z);
      barra.rotation.set(0, giro, 0);
    }
    for (const mancuerna of this.mancuernas) mancuerna.visible = false;
    this.movil.visible = this.destello.visible = false;
    this.flash = 0;
  }

  // Coloca el peso en las manos del malo.
  // `barra`: cuál levanta, si hay varias iguales.
  seguir(malo, esqueleto, ejercicio, barraDelPuesto) {
    const { peso, postura, segundos } = EJERCICIOS[ejercicio];
    if (peso === 'mancuernas') {
      this.mancuernas.forEach((m) => this.ponerEnMano(m, esqueleto));
      return;
    }
    if (peso === 'movil') this.sujetarMovil(malo, esqueleto, EJERCICIOS[ejercicio]);
    const barra = this.barras[barraDelPuesto ?? peso];
    if (!barra) return;
    barra.position.copy(postura((malo.actual.time / segundos) % 1).barra);
    malo.objeto.updateMatrix();
    barra.position.applyQuaternion(malo.objeto.quaternion).add(malo.objeto.position);
    barra.quaternion.copy(malo.objeto.quaternion);
  }

  sujetarMovil(malo, { huesos }, { fotos, segundos }) {
    const muneca = huesos.manoD.getWorldPosition(new Vector3());
    const brazo = muneca.clone().sub(huesos.antebrazoD.getWorldPosition(new Vector3())).normalize();
    this.movil.visible = true;
    this.movil.position.copy(muneca).addScaledVector(brazo, PALMA + 0.02);
    this.movil.position.y += 0.05;
    this.movil.quaternion.copy(malo.objeto.quaternion);
    this.flash = fuerzaFlash(fotos, malo.actual.time % segundos);
  }

  ponerEnMano(mancuerna, { huesos, giroReposo }) {
    const { lado } = mancuerna.userData;
    const mano = huesos[`mano${lado}`];
    const muneca = mano.getWorldPosition(new Vector3());
    const direccion = muneca.clone().sub(huesos[`antebrazo${lado}`].getWorldPosition(new Vector3())).normalize();
    const giro = mano.getWorldQuaternion(new Quaternion()).multiply(giroReposo[`mano${lado}`].clone().invert());
    mancuerna.visible = true;
    mancuerna.position.copy(muneca).addScaledVector(direccion, PALMA);
    mancuerna.quaternion.copy(giro).multiply(A_LO_LARGO);
  }
}

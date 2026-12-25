// El ventanal en la última noche: los tablones que clava El Chipi, los golpes y la rotura.
// Todo sale de lo que diga la partida o la escena, así que se ve igual en los dos ordenadores.
import * as THREE from 'three';
import { RECEPCION } from '../config.js';
import { CAPA_SOLIDOS } from '../systems/dibujo.js';
import { crearAzar } from './azar.js';

const SEGUNDOS_GOLPE = 0.18;
const HOLGURA = 0.03; // queda una rendija entre tablones: por ahí se le ven los ojos
// Altura de cada uno, en el orden en que los clava, y cuánto se tuerce.
const COLOCACION = [[1.24, 0.03], [2.42, -0.02], [1.49, -0.015], [2.0, 0.01], [2.21, 0.025], [1.7, -0.33]];
const TROZOS = 90;
const GRAVEDAD = 9.8;
const { cristal, x1 } = RECEPCION;
const X_CRISTAL = x1 + 0.08;
// Donde caen los trozos: [x mínima, x máxima, z mínima, z máxima, altura].
const REPISAS = [[8.62, 9.25, 13.2, 17.8, 1.035], [9.75, 10.35, 14.45, 16.55, 0.905]];

function crearTablon(material, clavo, azar, [y, giro], i) {
  const largo = cristal.z2 - cristal.z1 + 0.25;
  const tablon = new THREE.Group();
  tablon.add(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.25 - HOLGURA, largo), material));
  for (const lado of [-1, 1]) {
    for (const dy of [-0.05, 0.05]) {
      const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), clavo);
      cabeza.position.set(0.02, dy, lado * (largo / 2 - 0.2 + azar() * 0.05));
      tablon.add(cabeza);
    }
  }
  tablon.traverse((o) => o.layers.enable(CAPA_SOLIDOS));
  const sitio = new THREE.Vector3(x1 - 0.03 - (i === COLOCACION.length - 1 ? 0.04 : 0), y, (cristal.z1 + cristal.z2) / 2);
  const vuelo = { x: 2.2 + azar() * 1.6, y: 0.6 + azar() * 1.8, z: (azar() - 0.5) * 2.4, giro: (azar() - 0.5) * 9 };
  tablon.userData = { sitio, giro, vuelo };
  return tablon;
}

// Los extremos que siguen clavados cuando el centro salta en pedazos.
function crearAstillas(material, azar) {
  const astillas = new THREE.Group();
  for (const [y, giro] of COLOCACION.slice(0, 5)) {
    for (const lado of [-1, 1]) {
      const largo = 0.25 + azar() * 0.4;
      const forma = new THREE.CylinderGeometry(0.015, 0.11, largo, 4).rotateY(Math.PI / 4).rotateX((-lado * Math.PI) / 2).scale(0.24, 1, 1);
      const astilla = new THREE.Mesh(forma, material);
      const borde = lado < 0 ? cristal.z1 : cristal.z2;
      astilla.position.set(x1 - 0.03, y + lado * giro * 1.8, borde - lado * (largo / 2 - 0.1));
      astilla.rotation.x = giro + lado * azar() * 0.18;
      astilla.layers.enable(CAPA_SOLIDOS);
      astillas.add(astilla);
    }
  }
  return astillas;
}

// Picos de cristal que se quedan en el marco.
function crearPicos(material, azar) {
  const puntos = [];
  const pico = (y, z, haciaY, haciaZ) => {
    const largo = 0.06 + azar() * 0.2;
    const ancho = 0.05 + azar() * 0.09;
    puntos.push(X_CRISTAL, y - haciaZ * ancho, z - haciaY * ancho, X_CRISTAL, y + haciaZ * ancho, z + haciaY * ancho, X_CRISTAL, y + haciaY * largo, z + haciaZ * largo);
  };
  for (let z = cristal.z1 + 0.1; z < cristal.z2; z += 0.13) {
    pico(cristal.y1 + 0.03, z, 1, 0);
    pico(cristal.y2 - 0.03, z, -1, 0);
  }
  for (let y = cristal.y1 + 0.1; y < cristal.y2; y += 0.13) {
    pico(y, cristal.z1 + 0.03, 0, 1);
    pico(y, cristal.z2 - 0.03, 0, -1);
  }
  const geometria = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(puntos, 3));
  geometria.computeVertexNormals();
  return new THREE.Mesh(geometria, material);
}

const alturaDebajo = (x, z) => REPISAS.find(([xa, xb, za, zb]) => x > xa && x < xb && z > za && z < zb)?.[4] ?? 0.012;

// Sale de un punto del cristal hacia dentro y cae en el suelo, el mostrador o la mesa.
function lanzarTrozo(azar) {
  const desde = new THREE.Vector3(X_CRISTAL, cristal.y1 + azar() * (cristal.y2 - cristal.y1), cristal.z1 + azar() * (cristal.z2 - cristal.z1));
  const empuje = new THREE.Vector3(0.6 + azar() * 4.2, -0.5 + azar() * 2.6, (azar() - 0.5) * 2.4);
  let t = 0;
  let punto = desde;
  do {
    t += 1 / 90;
    punto = desde.clone().addScaledVector(empuje, t);
    punto.y -= (GRAVEDAD / 2) * t ** 2;
  } while (punto.y > alturaDebajo(punto.x, punto.z) && t < 3);
  const eje = new THREE.Vector3(azar() - 0.5, azar() - 0.5, azar() - 0.5).normalize();
  return { desde, empuje, cae: t, eje, giro: 6 + azar() * 14, plano: azar() * 6, tam: 0.03 + azar() ** 2 * 0.13, suelo: alturaDebajo(punto.x, punto.z) };
}

export class Ventana {
  // `cristalEntero`: el cristal y el palo del centro, que desaparecen al romperse.
  constructor(escena, materiales, cristalEntero) {
    const azar = crearAzar(33);
    this.entero = cristalEntero;
    this.tablones = COLOCACION.map((sitio, i) => {
      const material = materiales.madera.clone();
      material.color.set('#8a6238').multiplyScalar(0.75 + azar() * 0.5);
      material.roughness = 0.9;
      return crearTablon(material, materiales.metalGris, azar, sitio, i);
    });
    const vidrio = new THREE.MeshStandardMaterial({ color: '#a9c3e6', transparent: true, opacity: 0.4, roughness: 0.08, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false });
    this.restos = new THREE.Group();
    this.restos.add(crearPicos(vidrio, azar), crearAstillas(this.tablones[0].children[0].material, azar));
    const triangulo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.6, -0.5, 0, 0.7, -0.35, 0, 0.05, 0.75, 0], 3));
    triangulo.computeVertexNormals();
    this.trozos = new THREE.InstancedMesh(triangulo, vidrio, TROZOS);
    this.trozos.frustumCulled = false;
    this.vuelos = Array.from({ length: TROZOS }, () => lanzarTrozo(azar));
    escena.add(...this.tablones, this.restos, this.trozos);
    this.actualizar({});
  }

  // puestos: tablones clavados. desdeUltimo: segundos desde el último. temblor: 0 a 1.
  // roto: segundos desde que se rompió, o null.
  actualizar({ puestos = 0, desdeUltimo = Infinity, temblor = 0, roto = null }) {
    const estaRoto = roto !== null;
    for (const pieza of this.entero) pieza.visible = !estaRoto;
    this.restos.visible = this.trozos.visible = estaRoto;
    this.tablones.forEach((tablon, i) => {
      tablon.visible = i < puestos && (!estaRoto || roto < 1.4);
      if (!tablon.visible) return;
      if (estaRoto) this.volar(tablon, roto);
      else this.sujetar(tablon, i === puestos - 1 ? desdeUltimo : Infinity, temblor * (1 + (i % 3) * 0.4));
    });
    if (estaRoto) this.esparcir(Math.min(roto, 3));
    else this.esparcido = null;
  }

  // El último entra de golpe y torcido, y se asienta contra la pared.
  sujetar(tablon, desdeUltimo, temblor) {
    const { sitio, giro } = tablon.userData;
    const fuera = Math.max(0, 1 - desdeUltimo / SEGUNDOS_GOLPE);
    tablon.position.copy(sitio);
    tablon.position.x += temblor * 0.09 - fuera * 0.35;
    tablon.rotation.set(giro + fuera * 0.12 + temblor * 0.03, 0, temblor * 0.12);
  }

  volar(tablon, t) {
    const { sitio, giro, vuelo } = tablon.userData;
    tablon.position.set(sitio.x + vuelo.x * t, Math.max(0.1, sitio.y + vuelo.y * t - (GRAVEDAD / 2) * t ** 2), sitio.z + vuelo.z * t);
    tablon.rotation.set(giro + vuelo.giro * t * 0.3, vuelo.giro * t * 0.4, vuelo.giro * t);
  }

  esparcir(t) {
    if (this.esparcido === t) return;
    this.esparcido = t;
    const matriz = new THREE.Matrix4();
    const giro = new THREE.Quaternion();
    const tumbado = new THREE.Euler();
    this.vuelos.forEach(({ desde, empuje, cae, eje, giro: rapidez, plano, tam, suelo }, i) => {
      const quieto = t >= cae;
      const s = Math.min(t, cae);
      const sitio = desde.clone().addScaledVector(empuje, s);
      sitio.y = quieto ? suelo : sitio.y - (GRAVEDAD / 2) * s ** 2;
      if (quieto) giro.setFromEuler(tumbado.set(-Math.PI / 2, 0, plano));
      else giro.setFromAxisAngle(eje, rapidez * s);
      this.trozos.setMatrixAt(i, matriz.compose(sitio, giro, new THREE.Vector3(tam, tam, tam)));
    });
    this.trozos.instanceMatrix.needsUpdate = true;
  }
}

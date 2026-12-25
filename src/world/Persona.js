// Personajes de las escenas: los vigilantes, el encargado y un cliente. Son muñecos sencillos,
// hechos con las mismas piezas que el compañero.
import * as THREE from 'three';
import { ESCAPE } from '../config.js';
import { CAPA_SOLIDOS } from '../systems/dibujo.js';
import { caja, geometriaBrazo, geometriaCabeza, geometriaCuerpo, geometriaPierna, geometriaPiernas } from './Companero.js';

const BRAZO_ABAJO = 0.85; // giro que deja el brazo colgando
const ROPA = {
  vigilante: { camiseta: '#d9b92a', pantalon: '#20242e', pelo: '#2a1c14', gorra: true },
  encargado: { camiseta: '#9db7d6', pantalon: '#3a3128', pelo: '#8b8780', gorra: false, bigote: true },
  cliente: { camiseta: '#c9402f', pantalon: '#4a4d55', pelo: '#191310', gorra: false },
};

export class Persona {
  constructor(escena, quien) {
    const ropa = ROPA[quien];
    this.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
    this.objeto = new THREE.Group();
    this.tronco = new THREE.Group();
    this.cabeza = new THREE.Group();
    this.cabeza.position.set(0, 1.34, 0.01);
    this.cabeza.rotation.order = 'YXZ';
    this.boca = this.malla(caja([0.05, 0.03, 0.012], [0, 0, 0], '#2a0f0d'));
    this.boca.position.set(0, 0.052, 0.106);
    this.cabeza.add(this.malla(geometriaCabeza(ropa)), this.boca);
    if (ropa.bigote) this.cabeza.add(this.malla(caja([0.078, 0.02, 0.022], [0, 0.074, 0.112], ropa.pelo)));
    this.brazos = [1, -1].map((lado) => {
      const brazo = this.malla(geometriaBrazo(lado, ropa));
      brazo.position.set(lado * 0.21, 1.25, 0);
      brazo.rotation.order = 'YXZ';
      this.tronco.add(brazo);
      return brazo;
    });
    this.tronco.add(this.malla(geometriaCuerpo(ropa)), this.cabeza);
    this.sentado = this.malla(geometriaPiernas(ropa));
    this.piernas = [1, -1].map((lado) => {
      const pierna = this.malla(geometriaPierna(ropa));
      pierna.position.set(lado * 0.095, 0.89, 0);
      return pierna;
    });
    this.objeto.add(this.tronco, this.sentado, ...this.piernas);
    this.objeto.visible = false;
    escena.add(this.objeto);
  }

  malla(geometria) {
    const malla = new THREE.Mesh(geometria, this.material);
    malla.castShadow = malla.receiveShadow = true;
    malla.layers.enable(CAPA_SOLIDOS);
    return malla;
  }

  // Postura neutra en un sitio. `mira`: punto [x, z] hacia el que se pone.
  poner(x, z, [mx, mz], { sentado = false } = {}) {
    this.objeto.visible = true;
    this.objeto.position.set(x, 0, z);
    this.objeto.rotation.y = Math.atan2(mx - x, mz - z);
    this.sentado.visible = sentado;
    for (const pierna of this.piernas) {
      pierna.visible = !sentado;
      pierna.rotation.set(0, 0, 0);
    }
    for (const brazo of this.brazos) brazo.rotation.set(sentado ? 0 : BRAZO_ABAJO, 0, 0);
    this.tronco.rotation.set(0, 0, 0);
    this.cabeza.rotation.set(0, 0, 0);
    this.boca.scale.y = 0.2;
  }

  // Da pasos según los metros que lleva andados.
  andar(metros) {
    const vaiven = Math.sin((metros / ESCAPE.zancada) * Math.PI) * 0.5;
    this.piernas.forEach((pierna, i) => { pierna.rotation.x = i ? -vaiven : vaiven; });
    this.brazos.forEach((brazo, i) => { brazo.rotation.x = BRAZO_ABAJO + (i ? vaiven : -vaiven) * 0.6; });
  }

  // Gira solo la cabeza hacia un punto, sin pasarse de lo que da el cuello. cuanto: de 0 a 1.
  mirar([x, z], cuanto = 1, alto = 0) {
    const { position, rotation } = this.objeto;
    const giro = Math.atan2(x - position.x, z - position.z) - rotation.y;
    const corto = Math.atan2(Math.sin(giro), Math.cos(giro));
    this.cabeza.rotation.y = Math.max(-1.35, Math.min(1.35, corto)) * cuanto;
    this.cabeza.rotation.x = -alto * cuanto;
  }

  // Mueve la boca, la cabeza y las manos mientras habla. `s`: segundos de escena.
  hablar(s, { manos = true } = {}) {
    const silaba = Math.abs(Math.sin(s * 11.3) * Math.sin(s * 7.1 + 1));
    this.boca.scale.y = 0.25 + silaba * 1.3;
    this.cabeza.rotation.x += Math.sin(s * 5.2) * 0.05;
    this.cabeza.rotation.z = Math.sin(s * 3.1) * 0.05;
    if (!manos) return;
    const [izquierdo, derecho] = this.brazos;
    izquierdo.rotation.x -= 0.35 + Math.sin(s * 4.3) * 0.25;
    derecho.rotation.x -= 0.5 + Math.sin(s * 5.1 + 1) * 0.3;
  }

  respirar(s) {
    this.tronco.rotation.x += Math.sin(s * 1.9) * 0.012;
  }

  // Extiende el brazo derecho (0) o el izquierdo (1) hacia delante o hacia un lado. cuanto: de 0 a 1.
  senalar(cuanto, haciaElLado = 0, alto = -0.72) {
    const brazo = this.brazos[1];
    brazo.rotation.x = THREE.MathUtils.lerp(brazo.rotation.x, alto, cuanto);
    brazo.rotation.y = THREE.MathUtils.lerp(brazo.rotation.y, haciaElLado, cuanto);
  }

  // Dónde queda la mano derecha, en el gimnasio.
  get mano() {
    this.objeto.updateMatrixWorld(true);
    return this.brazos[1].localToWorld(new THREE.Vector3(0.04, -0.25, 0.5));
  }

  quitar() {
    this.objeto.visible = false;
  }
}

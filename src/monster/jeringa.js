// Jeringa del pinchazo. La aguja apunta hacia +y y el origen está en la mano.
import * as THREE from 'three';
import { CAPA_SOLIDOS } from '../systems/dibujo.js';

const LARGO_AGUJA = 0.2; // de la mano a la punta
const ARRIBA = new THREE.Vector3(0, 1, 0);

export class Jeringa {
  constructor(color = '#7dff4a', brillo = '#58e02a') {
    this.objeto = new THREE.Group();
    const plastico = new THREE.MeshStandardMaterial({ color: '#dfe6ea', roughness: 0.25 });
    const pieza = (radio, largo, y, material) => {
      const malla = new THREE.Mesh(new THREE.CylinderGeometry(radio, radio, largo, 12).translate(0, y, 0), material);
      malla.layers.enable(CAPA_SOLIDOS);
      this.objeto.add(malla);
      return malla;
    };
    this.liquido = pieza(0.0175, 0.1, 0.06, new THREE.MeshStandardMaterial({ color, emissive: brillo, emissiveIntensity: 1.1, roughness: 0.3 }));
    const tubo = new THREE.MeshStandardMaterial({ color: '#e8f1f5', roughness: 0.15, transparent: true, opacity: 0.35, depthWrite: false });
    this.objeto.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0188, 0.0188, 0.115, 14).translate(0, 0.06, 0), tubo));
    pieza(0.019, 0.012, 0.122, plastico);
    pieza(0.0235, 0.005, 0.004, plastico);
    pieza(0.0022, 0.07, 0.165, new THREE.MeshStandardMaterial({ color: '#cfd6dc', metalness: 0.8, roughness: 0.25 }));
    this.embolo = new THREE.Group();
    this.embolo.add(pieza(0.006, 0.09, -0.045, plastico), pieza(0.0145, 0.005, -0.09, plastico));
    this.objeto.add(this.embolo);
    this.objeto.visible = false;
  }

  // 0 = llena, 1 = vacía.
  vaciar(gastado) {
    this.liquido.scale.y = Math.max(0.02, 1 - gastado);
    this.liquido.position.y = 0.11 * gastado;
    this.embolo.position.y = 0.09 * gastado;
  }

  apuntar(sitio, direccion) {
    this.objeto.position.copy(sitio);
    this.objeto.quaternion.setFromUnitVectors(ARRIBA, direccion);
  }

  // Con la punta metida en `punto`, viniendo desde `fuera`.
  clavar(punto, fuera) {
    this.apuntar(punto.clone().addScaledVector(fuera, LARGO_AGUJA - 0.045), fuera.clone().negate());
  }
}

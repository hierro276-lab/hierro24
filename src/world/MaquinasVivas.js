// Mueve las piezas de la máquina que está usando el malo y las deja quietas al irse.
import * as THREE from 'three';
import { CAPA_SOLIDOS } from '../systems/dibujo.js';

const POLEAS = { I: [1.06, 1.93, 0.2], D: [-1.06, 1.93, 0.2] };
const ARRIBA = new THREE.Vector3(0, 1, 0);

function crearCable(material) {
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 5), material);
  cable.layers.enable(CAPA_SOLIDOS);
  cable.visible = false;
  return cable;
}

export class MaquinasVivas {
  // moviles: { 'pressPecho1.brazos': grupo }. polea: la barra del jalón (Sucesos.js).
  constructor({ escena, moviles, polea, materiales }) {
    Object.assign(this, { moviles, polea });
    this.cables = { I: crearCable(materiales.plastico), D: crearCable(materiales.plastico) };
    escena.add(this.cables.I, this.cables.D);
  }

  descansar() {
    if (!this.enUso) return;
    for (const [nombre, pieza] of Object.entries(this.moviles)) {
      if (!nombre.startsWith(`${this.enUso}.`)) continue;
      pieza.position.set(0, 0, 0);
      pieza.rotation.set(0, 0, 0);
      pieza.visible = true;
    }
    this.polea.bajar(0);
    this.cables.I.visible = this.cables.D.visible = false;
    this.enUso = null;
  }

  seguir(maquina, piezas, huesos) {
    this.enUso = maquina;
    for (const [nombre, { giro = 0, mueve, baja }] of Object.entries(piezas)) {
      if (nombre === 'polea') this.polea.bajar(baja);
      const pieza = this.moviles[`${maquina}.${nombre}`];
      if (!pieza) continue;
      pieza.rotation.x = giro;
      if (mueve) pieza.position.copy(mueve);
    }
    if (piezas.cables) this.tensarCables(maquina, huesos);
  }

  // Un cable recto desde cada polea hasta la mano de ese lado.
  tensarCables(maquina, huesos) {
    const asas = this.moviles[`${maquina}.asas`];
    asas.visible = false;
    for (const lado of ['I', 'D']) {
      const desde = asas.parent.localToWorld(new THREE.Vector3(...POLEAS[lado]));
      const hasta = huesos[`mano${lado}`].getWorldPosition(new THREE.Vector3());
      const tramo = hasta.clone().sub(desde);
      const cable = this.cables[lado];
      cable.visible = true;
      cable.scale.y = tramo.length();
      cable.position.copy(desde).addScaledVector(tramo, 0.5);
      cable.quaternion.setFromUnitVectors(ARRIBA, tramo.normalize());
    }
  }
}

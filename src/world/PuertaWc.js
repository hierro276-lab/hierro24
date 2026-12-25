// Puerta del baño y la rendija de luz que se ve cuando hay alguien dentro.
import * as THREE from 'three';
import { BLOQUE_WC, WC } from '../config.js';

const ENTREABIERTA = 0.62;
const ABIERTA = 1.4;
const RAPIDEZ = 3.2;

export class PuertaWc {
  constructor(escena, puerta) {
    this.puerta = puerta;
    const { x1, puerta: { z, ancho } } = BLOQUE_WC;
    this.material = new THREE.MeshBasicMaterial({ color: '#ffd9a0', fog: false });
    this.rendija = new THREE.Mesh(new THREE.PlaneGeometry(ancho - 0.08, 0.035), this.material);
    this.rendija.position.set(x1 + 0.03, 0.02, z);
    this.rendija.rotation.y = -Math.PI / 2;
    this.tiempo = 0;
    escena.add(this.rendija);
  }

  // Cuánto debe estar abierta según lo que esté haciendo El Chipi.
  objetivo({ zona, puesto, enZona }) {
    if (zona !== 'wc' || puesto !== WC.puestoEntrar) return ENTREABIERTA;
    return enZona > WC.abre && enZona < WC.cierra ? ABIERTA : 0;
  }

  actualizar({ malo, escape }, segundos, { hayCorriente, sinDestellos }) {
    const falta = (escape ? 0 : this.objetivo(malo)) - this.puerta.rotation.y;
    this.puerta.rotation.y += Math.sign(falta) * Math.min(Math.abs(falta), RAPIDEZ * segundos);
    this.tiempo += segundos;
    const dentro = !escape && malo.zona === 'wc' && malo.puesto === WC.puestoEntrar && malo.enZona > WC.cierra;
    this.rendija.visible = dentro && hayCorriente;
    // De vez en cuando, una sombra tapa la luz: está justo detrás de la puerta.
    const sombra = Math.sin(this.tiempo * 0.9) > 0.55 ? 0.15 : 1;
    const parpadeo = sinDestellos ? 1 : 0.8 + 0.2 * Math.sin(this.tiempo * 23) * Math.sin(this.tiempo * 7);
    this.material.color.set('#ffd9a0').multiplyScalar(1.6 * sombra * parpadeo);
  }
}

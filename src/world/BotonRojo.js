// Botón rojo de la mesa y el foco que enciende al otro lado del ventanal.
// Solo está en la última noche, tapado hasta que se descubre a la 01:00.
import * as THREE from 'three';
import { LUZ, PUERTAS } from '../config.js';
import { CAPA_SOLIDOS } from '../systems/dibujo.js';

const SITIO = [10.0, 0.9, 15.2];
const HUNDIDO = 0.012;
const ROJO = new THREE.Color('#ff1d10');

export class BotonRojo {
  constructor(escena, materiales) {
    this.caja = new THREE.Group();
    this.caja.position.set(...SITIO);
    this.caja.rotation.y = Math.PI / 2; // mira al jugador
    this.poner(new THREE.BoxGeometry(0.17, 0.045, 0.17), materiales.metalAmarillo, [0, 0.022, 0]);
    this.poner(new THREE.CylinderGeometry(0.06, 0.064, 0.012, 24), materiales.metalNegro, [0, 0.05, 0]);
    this.luzBoton = new THREE.MeshStandardMaterial({ color: '#a30f08', emissive: ROJO, emissiveIntensity: 0, roughness: 0.3 });
    this.boton = this.poner(new THREE.CylinderGeometry(0.044, 0.047, 0.032, 24), this.luzBoton, [0, 0.07, 0]);
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), materiales.haloRojo.clone());
    this.halo.rotation.x = -Math.PI / 2;
    this.halo.position.y = 0.012;
    const rotulo = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.028), materiales.rotulo(['VENTANAL'], { color: '#e3c62b', fondo: '#17181c', ancho: 256, alto: 48 }));
    rotulo.position.set(0, 0.024, 0.0865);
    this.crearTapa(materiales);
    this.caja.add(this.halo, rotulo);
    this.crearFoco();
    escena.add(this.caja, this.foco, this.foco.target);
    this.brillo = 0;
    this.tiempo = 0;
  }

  poner(geometria, material, [x, y, z], padre = this.caja) {
    const malla = new THREE.Mesh(geometria, material);
    malla.position.set(x, y, z);
    malla.receiveShadow = true;
    malla.layers.enable(CAPA_SOLIDOS);
    padre.add(malla);
    return malla;
  }

  // Se abre hacia atrás, girando sobre su bisagra.
  crearTapa({ metalNegro, rotulo }) {
    this.tapa = new THREE.Group();
    this.tapa.position.set(0, 0.046, -0.085);
    this.poner(new THREE.BoxGeometry(0.17, 0.06, 0.17), metalNegro, [0, 0.03, 0.085], this.tapa);
    const aviso = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.05), rotulo(['NO TOCAR'], { color: '#ff5a48', fondo: '#17181c', ancho: 256, alto: 96 }));
    aviso.rotation.x = -Math.PI / 2;
    aviso.position.set(0, 0.0615, 0.085);
    this.tapa.add(aviso);
    this.caja.add(this.tapa);
  }

  // Encima del ventanal, por fuera, apuntando hacia abajo.
  crearFoco() {
    this.foco = new THREE.SpotLight('#ffe3c0', 0, 6, 0.95, 0.7, 1.1);
    this.foco.position.set(8.38, 3.15, 15.3);
    this.foco.target.position.set(7.85, 0.6, 15.3);
  }

  // tapa: 0 cerrada, 1 abierta.
  actualizar({ hay, tapa, encendido, hayCorriente }, segundos) {
    this.caja.visible = hay;
    this.tiempo += segundos;
    this.brillo = encendido ? Math.min(1, Math.max(0, this.brillo) + segundos / PUERTAS.segundosEncendido) : 0;
    this.foco.intensity = LUZ.ventanal * this.brillo;
    this.tapa.rotation.x = -tapa * 1.9;
    this.boton.position.y = 0.07 - (encendido ? HUNDIDO : 0);
    const late = hayCorriente ? tapa * (encendido ? 1 : 0.55 + 0.3 * Math.sin(this.tiempo * 4)) : 0;
    this.luzBoton.emissiveIntensity = late * 2.2;
    this.halo.material.opacity = late * 0.5;
  }
}

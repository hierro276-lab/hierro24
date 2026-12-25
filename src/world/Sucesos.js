// Cosas raras que pasan sin peligro: la tele se enciende sola, una polea se mueve,
// la pantalla de la mesa cambia y alguien se refleja en un espejo sin estar delante.
import * as THREE from 'three';
import { MIEDO } from '../config.js';
import { CAPA_SOLIDOS } from '../systems/dibujo.js';

const HACIA_SALA = Math.PI / 2;
const CAMARA_ESPEJOS = 2;
const NIEVE = { ancho: 48, alto: 27, porSegundo: 14, suave: 3 };

// Retrato del malo, hecho una vez con su propio modelo y casi sin luz.
export function retratar(render, malo) {
  const escena = new THREE.Scene();
  const luz = new THREE.DirectionalLight('#ffe2b0', 1.1);
  luz.position.set(-1.5, 3, 0.8);
  escena.add(malo.objeto, luz, new THREE.HemisphereLight('#5a6690', '#000000', 0.25));
  malo.colocar(0, 0, 0);
  malo.poner('quieto');
  malo.actualizar(0.01);
  const camara = new THREE.OrthographicCamera(-0.55, 0.55, 2.1, -0.1, 0.1, 6);
  camara.position.z = 3;
  const imagen = new THREE.WebGLRenderTarget(256, 512, { type: THREE.HalfFloatType, samples: 4 });
  const fondo = render.getClearAlpha();
  render.setClearAlpha(0);
  render.setRenderTarget(imagen);
  render.clear();
  render.render(escena, camara);
  render.setRenderTarget(null);
  render.setClearAlpha(fondo);
  escena.remove(malo.objeto);
  return imagen.texture;
}

function crearReflejo(retrato) {
  const material = new THREE.MeshBasicMaterial({ map: retrato, transparent: true, depthWrite: false });
  const reflejo = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.76), material);
  reflejo.position.set(0.075, 1.3, 3.6);
  reflejo.rotation.y = HACIA_SALA;
  return reflejo;
}

function crearTele(halo) {
  const { ancho, alto } = NIEVE;
  const datos = new Uint8Array(ancho * alto * 4).fill(255);
  const nieve = new THREE.DataTexture(datos, ancho, alto);
  const tele = new THREE.Group();
  const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.7), new THREE.MeshBasicMaterial({ map: nieve, color: new THREE.Color(1.1, 1.25, 1.5) }));
  pantalla.position.set(0, 2.445, 0.034);
  pantalla.rotation.x = 0.22;
  const material = halo.clone();
  material.color.set('#9fb8ff');
  const resplandor = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), material);
  resplandor.position.set(0, 2.3, 0.1);
  tele.add(pantalla, resplandor);
  tele.position.set(0.32, 0, 6.2);
  tele.rotation.y = HACIA_SALA;
  return Object.assign(tele, { nieve });
}

function pintarNieve(nieve) {
  const { data } = nieve.image;
  for (let i = 0; i < data.length; i += 4) data[i] = data[i + 1] = data[i + 2] = Math.random() ** 2 * 255;
  nieve.needsUpdate = true;
}

// Barra del jalón al pecho, colgada de su cable. El resto de la máquina está en maquinas.js.
function crearPolea({ cromo, plastico }) {
  const polea = new THREE.Group();
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 1, 5).translate(0, -0.5, 0), plastico);
  cable.position.set(0, 2.12, 0.28);
  const barra = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.7, 8).rotateZ(Math.PI / 2), cromo);
  for (const s of [-1, 1]) {
    const punta = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.255, 8), cromo);
    punta.position.set(s * 0.465, -0.055, 0);
    punta.rotation.z = s * 1.125;
    barra.add(punta);
  }
  polea.add(cable, barra);
  polea.traverse((o) => o.layers.enable(CAPA_SOLIDOS));
  polea.position.set(1.2, 0, 9.6);
  polea.rotation.y = HACIA_SALA;
  polea.bajar = (metros) => {
    cable.scale.y = 0.26 + metros;
    barra.position.set(0, 1.86 - metros, 0.28);
  };
  polea.bajar(0);
  return polea;
}

export class Sucesos {
  constructor({ escena, materiales, pantalla, retrato }) {
    this.pantalla = pantalla;
    this.normal = pantalla.material;
    this.rara = materiales.rotulo(['UNA MÁS', 'UNA MÁS', 'UNA MÁS'], {
      color: '#ff5a48', fondo: '#1d0706', ancho: 512, alto: 384, fuente: 'Consolas, monospace', escala: 0.5, brillo: 1.1,
    });
    this.tele = crearTele(materiales.haloLed);
    this.reflejo = crearReflejo(retrato);
    this.polea = crearPolea(materiales);
    escena.add(this.tele, this.reflejo, this.polea);
    this.parar();
  }

  parar() {
    this.quedan = { tele: 0, polea: 0, pantalla: 0, reflejo: 0 };
    this.visto = 0;
    this.relojNieve = 0;
    this.colocar(true);
  }

  empezar(cual) {
    this.quedan[cual] = { tele: MIEDO.segundosTele, polea: MIEDO.segundosPolea, pantalla: MIEDO.segundosPantalla, reflejo: MIEDO.segundosReflejo }[cual];
    this.visto = 0;
  }

  // Devuelve true cuando el reflejo se va delante del jugador, para tapar el cambio.
  actualizar(estado, segundos, { hayCorriente, sinDestellos, cortada }) {
    for (const cual of Object.keys(this.quedan)) this.quedan[cual] = Math.max(0, this.quedan[cual] - segundos);
    this.nevar(segundos, sinDestellos);
    const seFue = this.mirarReflejo(estado, segundos, cortada);
    this.colocar(hayCorriente);
    return seFue;
  }

  nevar(segundos, sinDestellos) {
    if (!this.quedan.tele) return;
    this.relojNieve -= segundos;
    if (this.relojNieve > 0) return;
    this.relojNieve = 1 / (sinDestellos ? NIEVE.suave : NIEVE.porSegundo);
    pintarNieve(this.tele.nieve);
  }

  mirarReflejo({ monitor }, segundos, cortada) {
    if (!this.quedan.reflejo || !monitor.abierto || monitor.camara !== CAMARA_ESPEJOS || cortada) return false;
    this.visto += segundos;
    if (this.visto < MIEDO.segundosVisto) return false;
    this.quedan.reflejo = 0;
    return true;
  }

  colocar(hayCorriente) {
    const { tele, polea, pantalla, reflejo } = this.quedan;
    this.tele.visible = tele > 0 && hayCorriente;
    this.reflejo.visible = reflejo > 0 && hayCorriente;
    this.pantalla.material = pantalla > 0 ? this.rara : this.normal;
    // Cuatro repeticiones lentas, como si alguien tirara de la barra.
    const pasado = MIEDO.segundosPolea - polea;
    if (polea > 0) this.polea.bajar(0.3 * (1 - Math.cos((pasado / (MIEDO.segundosPolea / 4)) * Math.PI * 2)));
    else if (this.poleaMovida) this.polea.bajar(0);
    this.poleaMovida = polea > 0;
  }
}

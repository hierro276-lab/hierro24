// Lo que lleva en las manos en las escenas: la lata y la foto de quien vigila.
import * as THREE from 'three';
import { CAPA_SOLIDOS } from '../systems/dibujo.js';

const RADIO = 0.034;
const ALTO = 0.17;

function malla(geometria, material) {
  const pieza = new THREE.Mesh(geometria, material);
  pieza.layers.enable(CAPA_SOLIDOS);
  return pieza;
}

// Bebida energética inventada: «BRUTO».
export function crearLata({ cromo, rotulo }) {
  const lata = new THREE.Group();
  const dibujo = rotulo(['BRUTO', '+ENERGÍA'], { color: '#c8ff3a', fondo: '#15161a', ancho: 512, alto: 256, escala: 0.7 });
  dibujo.map.wrapS = THREE.RepeatWrapping;
  dibujo.map.repeat.x = 2;
  Object.assign(dibujo, { roughness: 0.3, metalness: 0.35 });
  lata.add(
    malla(new THREE.CylinderGeometry(RADIO, RADIO, ALTO * 0.88, 24, 1, true), dibujo),
    malla(new THREE.CylinderGeometry(RADIO * 0.82, RADIO, ALTO * 0.06, 24).translate(0, ALTO * 0.47, 0), cromo),
    malla(new THREE.CylinderGeometry(RADIO, RADIO * 0.8, ALTO * 0.06, 24).translate(0, -ALTO * 0.47, 0), cromo),
  );
  return lata;
}

// Foto en papel. `retratar(cuantos)` la hace con los munecos de los vigilantes: uno o los dos.
export function crearFoto(render, persona, { papel, rotulo }) {
  const imagen = new THREE.WebGLRenderTarget(384, 384, { type: THREE.HalfFloatType, samples: 4 });
  const material = new THREE.MeshStandardMaterial({ map: imagen.texture, roughness: 0.45, emissive: '#ffffff', emissiveMap: imagen.texture, emissiveIntensity: 0.12 });
  const objeto = new THREE.Group();
  // El origen está abajo, para que los bocados se la coman desde arriba.
  const hoja = malla(new THREE.BoxGeometry(0.19, 0.225, 0.0015).translate(0, 0.075, 0), papel);
  const retrato = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17).translate(0, 0.093, 0.002), material);
  const pie = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.026).translate(0, -0.014, 0.002), rotulo(['TURNO DE NOCHE'], { color: '#22232a', ancho: 512, alto: 80 }));
  objeto.add(hoja, retrato, pie);

  const estudio = new THREE.Scene();
  estudio.background = new THREE.Color('#5d6a78');
  const luz = new THREE.DirectionalLight('#fff3dd', 2.6);
  luz.position.set(-1, 2, 2.4);
  const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 6);
  const munecos = [persona.clone(), persona.clone()];
  estudio.add(luz, new THREE.HemisphereLight('#cfd8ff', '#40362a', 1.4), ...munecos);

  const retratar = (cuantos) => {
    munecos.forEach((muneco, i) => {
      muneco.visible = i < cuantos;
      muneco.position.set(cuantos === 2 ? (i ? 0.25 : -0.25) : 0, 0, 0);
      muneco.rotation.set(0, cuantos === 2 ? (i ? -0.15 : 0.15) : 0, 0);
    });
    camara.position.set(0, 1.4, cuantos === 2 ? 2 : 1.5);
    camara.lookAt(0, 1.27, 0);
    render.setRenderTarget(imagen);
    render.clear();
    render.render(estudio, camara);
    render.setRenderTarget(null);
  };
  return { objeto, retratar };
}

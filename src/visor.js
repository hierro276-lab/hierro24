// Página para probar el modelo. No forma parte del juego.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Malo } from './monster/Malo.js';
import { FiltroCamara } from './ui/filtroCamara.js';

const render = new THREE.WebGLRenderer({ antialias: true });
render.shadowMap.enabled = true;
render.toneMapping = THREE.ACESFilmicToneMapping;
document.body.prepend(render.domElement);

const escena = new THREE.Scene();
escena.background = new THREE.Color(0x05060a);
escena.fog = new THREE.Fog(0x05060a, 4, 13);
const camara = new THREE.PerspectiveCamera(42, 1, 0.05, 40);
const controles = new OrbitControls(camara, render.domElement);

const suelo = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: 0x14151a, roughness: 0.9 }));
suelo.rotation.x = -Math.PI / 2;
suelo.receiveShadow = true;
const pared = new THREE.Mesh(new THREE.PlaneGeometry(30, 6), new THREE.MeshStandardMaterial({ color: 0x6b6877, roughness: 1 }));
pared.position.set(0, 3, -2.2);
pared.receiveShadow = true;
const ambiente = new THREE.HemisphereLight(0x5566aa, 0x0a0806, 0.5);
const foco = new THREE.SpotLight(0xffd27a, 38, 12, 0.5, 0.8);
foco.position.set(1.3, 3.4, 1.9);
foco.target.position.set(0, 1.1, 0);
foco.castShadow = true;
foco.shadow.bias = -0.0008;
foco.shadow.normalBias = 0.02;
const led = new THREE.PointLight(0x2f5bff, 14, 9);
led.position.set(-2, 3, -1);
escena.add(suelo, pared, ambiente, foco, foco.target, led);

const malo = await Malo.cargar();
escena.add(malo.objeto);

const compositor = new EffectComposer(render);
compositor.addPass(new RenderPass(escena, camara));
const filtro = new ShaderPass(FiltroCamara);
compositor.addPass(filtro);

const barra = document.querySelector('#botones');
const crear = (texto, alPulsar) => {
  const b = document.createElement('button');
  b.textContent = texto;
  b.onclick = () => alPulsar(b);
  barra.append(b);
  return b;
};
for (const nombre of Object.keys(malo.acciones)) crear(nombre, () => malo.poner(nombre));

const estado = { cctv: false, luz: false };
function verCctv(activo) {
  estado.cctv = activo;
  botonCctv.setAttribute('aria-pressed', activo);
  malo.verPorCamara(activo);
  if (activo) camara.position.set(2.1, 2.9, 3.4);
  else camara.position.set(0.35, 1.75, 2.7);
  controles.target.set(0, activo ? 1.05 : 1.3, 0);
}
function verLuz(activo) {
  estado.luz = activo;
  botonLuz.setAttribute('aria-pressed', activo);
  ambiente.intensity = activo ? 4 : 0.5;
}
const botonCctv = crear('cámara de seguridad', () => verCctv(!estado.cctv));
const botonLuz = crear('luz', () => verLuz(!estado.luz));
verCctv(false);
verLuz(false);

function ajustar() {
  render.setSize(innerWidth, innerHeight);
  compositor.setSize(innerWidth, innerHeight);
  camara.aspect = innerWidth / innerHeight;
  camara.updateProjectionMatrix();
}
addEventListener('resize', ajustar);
ajustar();

let antes = performance.now();
render.setAnimationLoop((ahora) => {
  const dt = Math.min((ahora - antes) / 1000, 0.1);
  antes = ahora;
  malo.actualizar(dt);
  controles.update();
  filtro.uniforms.tiempo.value = (ahora / 1000) % 100;
  filtro.uniforms.interferencia.value = Math.random() < 0.02 ? 0.7 : filtro.uniforms.interferencia.value * 0.85;
  if (estado.cctv) compositor.render();
  else render.render(escena, camara);
});
document.querySelector('#aviso')?.remove();
window.visor = { malo, verCctv, verLuz };

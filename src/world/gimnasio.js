// Monta el gimnasio completo a partir de sus partes.
import * as THREE from 'three';
import { COLORES, LUZ } from '../config.js';
import { Taller } from './Taller.js';
import { construirLocal } from './local.js';
import { construirParedReloj } from './paredReloj.js';
import { construirMaquinas } from './salaMaquinas.js';
import { construirRecepcion } from './recepcion.js';
import { construirPuertas, crearLucesPasillo } from './puertas.js';
import { Pesas } from './pesas.js';
import { crearApagon } from './apagon.js';
import { construirTiras, encenderLuces } from './luces.js';
import { Calle } from './Calle.js';
import { Ventana } from './Ventana.js';
import { medirSuelo } from './medirSuelo.js';
import { Encapuchado, Maletin } from './Salida.js';
import { BotonRojo } from './BotonRojo.js';

// Solo las piezas, sin luces ni reflejos. Los tests lo usan sin navegador.
export function construirPiezas(materiales) {
  const taller = new Taller();
  construirLocal(taller, materiales);
  const reloj = construirParedReloj(taller, materiales);
  construirMaquinas(taller);
  const pantalla = construirRecepcion(taller, materiales);
  const puertas = construirPuertas(taller, materiales);
  construirTiras(taller, materiales);
  return { grupo: taller.terminar(materiales), reloj, puertas, pantalla, moviles: taller.moviles };
}

// Fotografía el gimnasio una sola vez y la usa como reflejo de espejos y metales.
function prepararReflejos(render, escena, materiales) {
  const objetivo = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const camara = new THREE.CubeCamera(0.1, 40, objetivo);
  camara.position.set(1.6, 1.6, 5);
  escena.add(camara);
  camara.update(render, escena);
  escena.remove(camara);
  materiales.espejo.envMap = objetivo.texture;
  materiales.espejo.needsUpdate = true;

  const generador = new THREE.PMREMGenerator(render);
  escena.environment = generador.fromScene(escena, 0.03, 0.1, 40, { position: new THREE.Vector3(5.4, 1.8, 12.5) }).texture;
  escena.environmentIntensity = LUZ.reflejos;
  generador.dispose();
}

export function crearGimnasio(render, materiales) {
  const escena = new THREE.Scene();
  escena.background = new THREE.Color(COLORES.noche);
  escena.fog = new THREE.FogExp2(COLORES.noche, LUZ.niebla);
  const { grupo, reloj, puertas, pantalla, moviles } = construirPiezas(materiales);
  const pesas = new Pesas(materiales);
  moviles['wc.puerta'].rotation.y = 0.62; // entreabierta
  escena.add(grupo, pesas.grupo);
  const luces = encenderLuces(escena);
  crearLucesPasillo(escena, puertas);
  const deZona = (cual) => grupo.children.filter(({ userData }) => userData.zona === cual);
  const boton = new BotonRojo(escena, materiales);
  const ventana = new Ventana(escena, materiales, deZona('ventanal'));
  prepararReflejos(render, escena, materiales);
  const calle = new Calle(escena, materiales, luces, deZona('calle'));
  const [maletin, encapuchado] = [new Maletin(escena), new Encapuchado(escena)];
  const suelo = medirSuelo(grupo);
  const apagon = crearApagon({ escena, materiales, luces, pantallas: [pantalla] });
  return { escena, luces, reloj, puertas, apagon, pesas, pantalla, materiales, moviles, boton, ventana, calle, maletin, encapuchado, suelo };
}

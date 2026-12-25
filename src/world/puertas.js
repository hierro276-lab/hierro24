// Persianas, botoneras y luces de los dos accesos. Muestran lo que dice el estado.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LUZ, PUERTAS, RECEPCION } from '../config.js';

const LAMAS = 14;
const APAGADO = new THREE.Color('#1c1d22');
const ROJO = new THREE.Color('#ff2a1c').multiplyScalar(1.6);
const VERDE = new THREE.Color('#2ee57a');
const BLANCO = new THREE.Color('#fff3d6').multiplyScalar(1.6);

function geometriaPersiana({ ancho, alto }) {
  const paso = alto / LAMAS;
  const lamas = Array.from({ length: LAMAS }, (_, i) => (
    new THREE.BoxGeometry(ancho, paso * 1.04, 0.022).rotateX(0.16).translate(0, paso * (i + 0.5), 0)
  ));
  lamas.push(new THREE.BoxGeometry(ancho, 0.07, 0.05).translate(0, 0.035, 0));
  return mergeGeometries(lamas);
}

function crearPiloto(t, [x, y, z]) {
  const material = new THREE.MeshBasicMaterial({ color: APAGADO });
  t.suelta(material, new THREE.CylinderGeometry(0.04, 0.04, 0.03, 16).rotateX(Math.PI / 2), [x, y, z]);
  return material;
}

// `haciaDentro` vale 1 o -1: hacia dónde queda la recepción en el eje z.
function crearPuerta(t, mat, z, haciaDentro) {
  const { puerta: p } = RECEPCION;
  const persiana = t.suelta(mat.metalGris, geometriaPersiana(p), [p.x, p.alto, z - haciaDentro * 0.07]);
  persiana.visible = false;
  const xBotones = p.x - p.ancho / 2 - 0.26;
  const zBotones = z + haciaDentro * 0.085;
  const pilotoPuerta = crearPiloto(t, [xBotones, 1.43, zBotones]);
  const pilotoLuz = crearPiloto(t, [xBotones, 1.28, zBotones]);
  // Fluorescente del pasillo, por fuera de la puerta
  const tubo = new THREE.MeshBasicMaterial({ color: APAGADO });
  const zTubo = z - haciaDentro * PUERTAS.separacionLuz;
  t.suelta(tubo, new THREE.BoxGeometry(1.1, 0.05, 0.09), [p.x, 3.16, zTubo]);
  return { persiana, pilotoPuerta, pilotoLuz, tubo, cierre: 0, brillo: 0, temblor: 0, zPersiana: persiana.position.z, zLuz: zTubo };
}

export function construirPuertas(t, mat) {
  t.zona('recepcion');
  return {
    derecha: crearPuerta(t, mat, RECEPCION.z1 + 0.12, 1),
    izquierda: crearPuerta(t, mat, RECEPCION.z2 - 0.12, -1),
  };
}

// Luz real de cada pasillo. Apunta hacia abajo para no atravesar las paredes.
export function crearLucesPasillo(escena, puertas) {
  for (const puerta of Object.values(puertas)) {
    const luz = new THREE.SpotLight('#ffe9c4', 0, 6, 0.72, 0.8, 1.2);
    luz.position.set(RECEPCION.puerta.x, 3.1, puerta.zLuz);
    luz.target.position.set(RECEPCION.puerta.x, 0, puerta.zLuz);
    escena.add(luz, luz.target);
    puerta.luz = luz;
  }
}

function moverPersiana(puerta, cerrada, segundos) {
  const paso = segundos / PUERTAS.segundosCierre;
  puerta.cierre = THREE.MathUtils.clamp(puerta.cierre + (cerrada ? paso : -paso), 0, 1);
  puerta.persiana.visible = puerta.cierre > 0;
  puerta.persiana.position.y = RECEPCION.puerta.alto * (1 - puerta.cierre ** 2);
}

// El malo golpea la persiana por fuera.
export function golpearPuerta(puerta) {
  puerta.temblor = PUERTAS.segundosTemblor;
}

// El fluorescente falla un instante, justo cuando el malo aparece debajo.
export function parpadearLuz(puerta) {
  puerta.brillo = -1;
}

function temblar(puerta, segundos) {
  puerta.temblor = Math.max(0, puerta.temblor - segundos);
  const fuerza = puerta.temblor / PUERTAS.segundosTemblor;
  puerta.persiana.position.z = puerta.zPersiana + Math.sin(puerta.temblor * 90) * PUERTAS.temblor * fuerza;
}

function moverLuz(puerta, encendida, segundos) {
  // Arranca como un fluorescente viejo: sube en un instante, no de golpe.
  puerta.brillo = encendida ? Math.min(1, puerta.brillo + segundos / PUERTAS.segundosEncendido) : 0;
  const brillo = Math.max(0, puerta.brillo);
  puerta.luz.intensity = LUZ.pasillo * brillo;
  puerta.tubo.color.lerpColors(APAGADO, BLANCO, brillo);
}

export function actualizarPuertas(puertas, estado, segundos) {
  for (const [lado, puerta] of Object.entries(puertas)) {
    moverPersiana(puerta, estado.puertas[lado], segundos);
    temblar(puerta, segundos);
    moverLuz(puerta, estado.luces[lado], segundos);
    const hayCorriente = !estado.sinBateria;
    const colorPuerta = estado.puertas[lado] ? ROJO : VERDE;
    puerta.pilotoPuerta.color.copy(hayCorriente ? colorPuerta : APAGADO);
    puerta.pilotoLuz.color.copy(estado.luces[lado] ? BLANCO : APAGADO);
  }
}

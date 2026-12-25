// El otro vigilante: un muñeco sencillo sentado en su silla. Mueve la cabeza hacia donde mira
// el otro jugador, alarga el brazo a los botones y se inclina cuando usa las cámaras.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ASIENTOS, ESCAPE } from '../config.js';
import { CAPA_SOLIDOS } from '../systems/dibujo.js';
import { acercar } from '../systems/vista.js';

const PIEL = '#c98f68';
const POLO = '#d9b92a';
const OSCURO = '#20242e';
const PELO = '#2a1c14';
const NEGRO = '#0d0e11';
const BLANCO = '#ece9df';
const METAL = '#6d717a';
const HOMBRO = [0.21, 1.25, 0];
const SEGUNDOS_BOTON = 0.5;
// Grados para mirar la pantalla que hay en la mesa desde cada silla.
const VISTA_MONITOR = { izquierda: { giro: -11, inclinacion: -20 }, derecha: { giro: 54, inclinacion: -14 } };

function pintar(geometria, color) {
  const lista = geometria.index ? geometria.toNonIndexed() : geometria;
  const tono = new THREE.Color(color);
  const colores = new Float32Array(lista.attributes.position.count * 3);
  for (let i = 0; i < colores.length; i += 3) tono.toArray(colores, i);
  lista.setAttribute('color', new THREE.BufferAttribute(colores, 3));
  return lista;
}

// Cilindro de puntas redondas entre dos puntos: brazos, piernas y cuello.
function hueso(a, b, radio, color) {
  const [desde, hasta] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const direccion = hasta.clone().sub(desde);
  const geometria = new THREE.CapsuleGeometry(radio, direccion.length(), 5, 12);
  geometria.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direccion.normalize()));
  return pintar(geometria.translate(...desde.add(hasta).multiplyScalar(0.5).toArray()), color);
}

const bola = (radio, [x, y, z], color, [ex, ey, ez] = [1, 1, 1]) => pintar(new THREE.SphereGeometry(radio, 20, 14).scale(ex, ey, ez).translate(x, y, z), color);
export const caja = ([ancho, alto, fondo], [x, y, z], color) => pintar(new THREE.BoxGeometry(ancho, alto, fondo).translate(x, y, z), color);
const tubo = (radio, alto, [x, y, z], color) => pintar(new THREE.CylinderGeometry(radio, radio, alto, 18).translate(x, y, z), color);

const UNIFORME = { camiseta: POLO, pantalon: OSCURO, pelo: PELO, gorra: true };

// Todo mira hacia +z, con los pies en y = 0. La izquierda del muñeco es +x.
const geometriaSilla = () => mergeGeometries([
  tubo(0.23, 0.03, [0, 0.015, 0], METAL), tubo(0.03, 0.72, [0, 0.38, 0], METAL), tubo(0.21, 0.07, [0, 0.76, 0], NEGRO),
  caja([0.05, 0.4, 0.03], [0, 0.95, -0.22], METAL), caja([0.36, 0.24, 0.05], [0, 1.1, -0.21], NEGRO),
]);

export const geometriaPiernas = ({ pantalon } = UNIFORME) => mergeGeometries([-1, 1].flatMap((lado) => [
  hueso([lado * 0.09, 0.87, 0.02], [lado * 0.12, 0.85, 0.4], 0.075, pantalon),
  hueso([lado * 0.12, 0.83, 0.4], [lado * 0.12, 0.42, 0.34], 0.058, pantalon),
  caja([0.09, 0.08, 0.24], [lado * 0.12, 0.33, 0.39], NEGRO),
]));

// De pie. El origen está en la cadera, para dar pasos.
export const geometriaPierna = ({ pantalon } = UNIFORME) => mergeGeometries([
  hueso([0, 0, 0], [0, -0.42, 0.01], 0.074, pantalon), hueso([0, -0.42, 0.01], [0, -0.8, -0.01], 0.056, pantalon), caja([0.09, 0.08, 0.25], [0, -0.85, 0.05], NEGRO),
]);

export function geometriaCuerpo({ camiseta, pantalon } = UNIFORME) {
  return mergeGeometries([
    bola(0.2, [0, 1.06, 0], camiseta, [0.98, 1.35, 0.68]), bola(0.17, [0, 0.9, 0], pantalon, [1.05, 0.6, 0.85]),
    hueso([-0.15, 1.24, 0], [0.15, 1.24, 0], 0.075, camiseta), hueso([0, 1.28, 0], [0, 1.36, 0.01], 0.048, PIEL),
    caja([0.09, 0.055, 0.012], [0.09, 1.16, 0.128], NEGRO),
  ]);
}

// El origen está en el cuello, para girarla.
export function geometriaCabeza({ camiseta, pelo, gorra } = UNIFORME) {
  const cara = [-1, 1].flatMap((lado) => [
    bola(0.02, [lado * 0.042, 0.125, 0.098], BLANCO), bola(0.0105, [lado * 0.042, 0.124, 0.113], NEGRO),
    caja([0.042, 0.009, 0.012], [lado * 0.043, 0.158, 0.106], pelo), bola(0.024, [lado * 0.111, 0.11, 0], PIEL, [0.5, 1, 0.8]),
  ]);
  const visera = [
    pintar(new THREE.SphereGeometry(0.128, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.17, -0.005), OSCURO),
    pintar(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 20, 1, false, -Math.PI / 2, Math.PI).translate(0, 0.176, 0.09), OSCURO),
    caja([0.05, 0.035, 0.01], [0, 0.212, 0.112], camiseta),
  ];
  return mergeGeometries([
    ...cara,
    ...(gorra ? visera : []),
    bola(0.115, [0, 0.12, 0], PIEL, [0.95, 1.18, 1]), bola(0.017, [0, 0.095, 0.115], PIEL), caja([0.045, 0.007, 0.01], [0, 0.052, 0.104], '#7a4334'),
    bola(0.119, [0, 0.135, -0.012], pelo, [0.98, 1.1, 0.98]).applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.005, -0.012)),
  ]);
}

// Origen en el hombro. Descansa con la mano sobre la mesa.
export const geometriaBrazo = (lado, { camiseta } = UNIFORME) => mergeGeometries([
  hueso([0, 0, 0], [lado * 0.05, -0.2, 0.14], 0.056, camiseta), hueso([lado * 0.05, -0.22, 0.16], [-lado * 0.03, -0.27, 0.42], 0.038, PIEL),
  bola(0.046, [-lado * 0.04, -0.27, 0.47], PIEL, [0.9, 0.6, 1.2]),
]);

export class Companero {
  constructor(escena) {
    this.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
    this.sillas = Object.fromEntries(Object.keys(ASIENTOS).map((asiento) => [asiento, this.sentar(new THREE.Group(), asiento)]));
    for (const silla of Object.values(this.sillas)) silla.add(this.malla(geometriaSilla()));
    this.persona = new THREE.Group();
    this.tronco = new THREE.Group();
    this.cabeza = this.malla(geometriaCabeza());
    this.cabeza.position.set(0, 1.34, 0.01);
    this.cabeza.rotation.order = 'YXZ';
    this.brazos = { izquierda: this.brazo(1), derecha: this.brazo(-1) };
    this.tronco.add(this.malla(geometriaCuerpo()), this.cabeza, ...Object.values(this.brazos));
    this.sentado = this.malla(geometriaPiernas());
    this.dePie = new THREE.Group();
    this.pasos = [1, -1].map((lado) => {
      const pierna = this.malla(geometriaPierna());
      pierna.position.set(lado * 0.095, 0.89, 0);
      this.dePie.add(pierna);
      return pierna;
    });
    this.dePie.visible = false;
    this.persona.add(this.tronco, this.sentado, this.dePie);
    this.todo = new THREE.Group();
    this.todo.add(...Object.values(this.sillas), this.persona);
    escena.add(this.todo);
    this.quitar();
  }

  malla(geometria) {
    const malla = new THREE.Mesh(geometria, this.material);
    malla.receiveShadow = true;
    malla.layers.enable(CAPA_SOLIDOS);
    return malla;
  }

  brazo(lado) {
    const brazo = this.malla(geometriaBrazo(lado));
    brazo.position.set(lado * HOMBRO[0], HOMBRO[1], HOMBRO[2]);
    return brazo;
  }

  // Mirando al ventanal.
  sentar(grupo, asiento) {
    const { x, z } = ASIENTOS[asiento];
    grupo.position.set(x, 0, z);
    grupo.rotation.y = -Math.PI / 2;
    return grupo;
  }

  poner(asiento) {
    this.asiento = asiento;
    this.sentar(this.persona, asiento);
    this.todo.visible = true;
    Object.assign(this, { giro: 0, inclinacion: 0, inclinado: 0, pulsando: 0, tiempo: 0, mandos: '', recorrido: 0 });
    this.levantar(false);
  }

  quitar() {
    this.asiento = null;
    this.todo.visible = false;
  }

  // `actuan`: en esta escena los vigilantes los hacen los personajes de Persona.js, así que este se esconde.
  actualizar({ puertas, luces, monitor, ataque }, mirada, segundos, actuan = false) {
    const { asiento } = this;
    if (!asiento) return;
    this.tiempo += segundos;
    this.persona.visible = !actuan && ataque?.lado !== asiento; // si entra por su puerta, se lo lleva a él primero
    const enCamaras = monitor.abierto && monitor.quien === asiento;
    this.mirar(enCamaras ? VISTA_MONITOR[asiento] : mirada, segundos);
    this.inclinado = acercar(this.inclinado, Number(enCamaras), 6, segundos);
    this.tronco.rotation.x = this.inclinado * 0.06 + Math.sin(this.tiempo * 1.7) * 0.008; // respira
    this.moverBrazo(`${puertas[asiento]} ${luces[asiento]}`, luces[asiento], segundos);
  }

  levantar(dePie) {
    this.sentado.visible = !dePie;
    this.dePie.visible = dePie;
    for (const brazo of Object.values(this.brazos)) brazo.rotation.set(dePie ? 0.85 : 0, 0, 0);
    if (!dePie) for (const pierna of this.pasos) pierna.rotation.x = 0;
  }

  // Saliendo del gimnasio: anda hasta donde dice el otro ordenador, sin saltos.
  andar({ x, z, giro }, segundos) {
    if (!this.asiento || !(x || z)) return;
    if (!this.dePie.visible) this.levantar(true);
    const { position, rotation } = this.persona;
    const antes = position.clone();
    position.x = acercar(position.x, x, 9, segundos);
    position.z = acercar(position.z, z, 9, segundos);
    const andado = position.distanceTo(antes);
    this.recorrido += andado;
    const hacia = -Math.PI / 2 + THREE.MathUtils.degToRad(giro);
    const falta = Math.atan2(Math.sin(hacia - rotation.y), Math.cos(hacia - rotation.y));
    rotation.y += falta * (1 - Math.exp(-9 * segundos));
    this.cabeza.rotation.set(0, 0, 0);
    this.tronco.rotation.x = 0.04;
    const anda = segundos ? Math.min(1, andado / segundos / 1.2) : 0;
    const vaiven = Math.sin((this.recorrido / ESCAPE.zancada) * Math.PI) * 0.55 * anda;
    this.pasos.forEach((pierna, i) => { pierna.rotation.x = i ? -vaiven : vaiven; });
    this.brazos.izquierda.rotation.x = 0.85 - vaiven * 0.6;
    this.brazos.derecha.rotation.x = 0.85 + vaiven * 0.6;
  }

  mirar({ giro, inclinacion }, segundos) {
    this.giro = acercar(this.giro, giro, 9, segundos);
    this.inclinacion = acercar(this.inclinacion, inclinacion, 9, segundos);
    this.cabeza.rotation.y = THREE.MathUtils.degToRad(this.giro);
    this.cabeza.rotation.x = -THREE.MathUtils.degToRad(this.inclinacion);
  }

  // Alarga el brazo hacia su puerta al tocar un botón, y lo deja ahí mientras da la luz.
  moverBrazo(mandos, conLuz, segundos) {
    if (this.mandos && this.mandos !== mandos) this.pulsando = SEGUNDOS_BOTON;
    this.mandos = mandos;
    this.pulsando = Math.max(0, this.pulsando - segundos);
    const brazo = this.brazos[this.asiento];
    const hacia = this.asiento === 'izquierda' ? 1 : -1;
    const levantado = Number(conLuz || this.pulsando > 0);
    brazo.rotation.y = acercar(brazo.rotation.y, hacia * 0.95 * levantado, 14, segundos);
    brazo.rotation.x = acercar(brazo.rotation.x, -0.65 * levantado, 14, segundos);
  }
}

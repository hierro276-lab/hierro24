// Base de todas las escenas. Todo depende de `s`, los segundos que lleva la escena,
// así se ve igual en los dos ordenadores.
import * as THREE from 'three';

const { Vector3, Quaternion } = THREE;
const { lerp, smoothstep } = THREE.MathUtils;

export const v = (x, y, z) => new Vector3(x, y, z);
export const girar = (x, y = 0, z = 0) => new Quaternion().setFromEuler(new THREE.Euler(x, y, z));
export const aCadaLado = (crear) => ({ I: crear(1), D: crear(-1) });

// Respira y se balancea. `temblor` va de 0 a algo menos de 0,1.
export function agitar(postura, s, temblor) {
  return {
    ...postura,
    cadera: postura.cadera.clone().add(v(Math.sin(s * 1.7) * 0.012 + Math.sin(s * 43) * temblor * 0.3, 0, 0)),
    tronco: girar(Math.sin(s * 3.4) * 0.02 + Math.sin(s * 37) * temblor, 0, Math.sin(s * 29) * temblor).multiply(postura.tronco),
    cabeza: girar(Math.sin(s * 41) * temblor * 1.6, Math.sin(s * 2.1) * 0.05, Math.sin(s * 33) * temblor * 2).multiply(postura.cabeza),
  };
}

export class Cine {
  constructor(malo, esqueleto) {
    Object.assign(this, { malo, esqueleto, sinTemblor: false, antes: 0 });
    this.camara = new THREE.PerspectiveCamera(42, 1, 0.05, 220);
  }

  // Los sonidos que tocan en este instante. lista: [[segundo, efecto]]
  queSuena(lista, s) {
    const suenan = lista.filter(([cuando]) => cuando > this.antes && cuando <= s).map(([, efecto]) => efecto);
    this.antes = s;
    return suenan;
  }

  // Pone una animación en el segundo que toca, sin dejarla correr sola.
  posar(nombre, s) {
    const accion = this.malo.acciones[nombre];
    if (this.malo.actual !== accion) this.malo.poner(nombre);
    accion.time = Math.max(0, s);
    this.malo.actualizar(0);
  }

  // La boca. `cuanto` va de 0 (cerrada) a 1.
  abrirBoca(cuanto) {
    this.esqueleto.huesos.mandibula.rotateX(cuanto * 0.55);
  }

  // De las medidas del malo, en el origen, al sitio donde está.
  alMundo(punto) {
    const { quaternion, position } = this.malo.objeto;
    return punto.clone().applyQuaternion(quaternion).add(position);
  }

  // Un punto pegado a un hueso (medido con el malo de pie) y hacia dónde ha girado.
  enCuerpo(nombre, punto) {
    const hueso = this.esqueleto.huesos[nombre];
    const giro = hueso.getWorldQuaternion(new Quaternion()).multiply(this.esqueleto.giroReposo[nombre].clone().invert());
    const sitio = punto.clone().sub(this.esqueleto.reposo[nombre]).applyQuaternion(giro).add(hueso.getWorldPosition(new Vector3()));
    return { sitio, giro };
  }

  // Centro de la palma y dirección del antebrazo.
  mano(lado) {
    const { huesos } = this.esqueleto;
    const muneca = huesos[`mano${lado}`].getWorldPosition(new Vector3());
    const brazo = muneca.clone().sub(huesos[`antebrazo${lado}`].getWorldPosition(new Vector3())).normalize();
    return { sitio: muneca.addScaledVector(brazo, 0.1), brazo };
  }

  // planos: [{ t, desde, mira, vision, corte }]. Va de uno a otro; con `corte` salta de golpe.
  seguirPlanos(planos, s, temblor = 0) {
    const i = Math.max(0, planos.findLastIndex(({ t }) => s >= t));
    const ahora = planos[i];
    const luego = planos[i + 1]?.corte ? ahora : planos[i + 1] ?? ahora;
    const avance = luego.t > ahora.t ? smoothstep(s, ahora.t, luego.t) : 1;
    this.camara.position.copy(ahora.desde).lerp(luego.desde, avance);
    this.camara.lookAt(ahora.mira.clone().lerp(luego.mira, avance));
    this.camara.fov = lerp(ahora.vision ?? 42, luego.vision ?? 42, avance);
    this.camara.updateProjectionMatrix();
    this.temblar(s, temblor);
  }

  temblar(s, cuanto) {
    if (this.sinTemblor || !cuanto) return;
    this.camara.rotation.x += Math.sin(s * 31) * cuanto * 0.5;
    this.camara.rotation.z += Math.sin(s * 23) * cuanto * 0.5;
  }

  terminar() {}
}

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// El modelo mide 1,72 m. En el juego mide 2 m.
const ESCALA = 2 / 1.72;
const SIN_BUCLE = ['asomarse', 'ataque', 'espasmo'];

export class Malo {
  static async cargar(url = '/models/malo.glb') {
    return new Malo(await new GLTFLoader().loadAsync(url));
  }

  constructor(gltf) {
    this.objeto = gltf.scene;
    this.objeto.scale.setScalar(ESCALA);
    this.objeto.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      // Sin esto, la cabeza puede desaparecer en algunas poses.
      o.frustumCulled = false;
      if (o.material.name === 'Ojos') this.ojos = o.material;
    });
    this.brilloBase = this.ojos.emissiveIntensity;
    this.mezclador = new THREE.AnimationMixer(this.objeto);
    this.acciones = {};
    for (const clip of gltf.animations) {
      const accion = this.mezclador.clipAction(clip);
      if (SIN_BUCLE.includes(clip.name)) {
        accion.setLoop(THREE.LoopOnce);
        accion.clampWhenFinished = true;
      }
      this.acciones[clip.name] = accion;
    }
    this.poner('quieto');
  }

  // Cambia de animación. Con fundido = 0 el cambio es instantáneo.
  poner(nombre, fundido = 0) {
    const nueva = this.acciones[nombre];
    if (!nueva) throw new Error(`No existe la animación "${nombre}"`);
    if (nueva === this.actual) {
      nueva.reset().play();
      return;
    }
    nueva.reset().play();
    if (this.actual) {
      if (fundido > 0) nueva.crossFadeFrom(this.actual, fundido);
      else this.actual.stop();
    }
    this.actual = nueva;
  }

  colocar(x, z, giro = 0) {
    this.objeto.position.set(x, 0, z);
    this.objeto.rotation.y = giro;
  }

  // Por las cámaras los ojos reflejan la luz, como los de un animal.
  verPorCamara(activo) {
    this.ojos.emissiveIntensity = activo ? 22 : this.brilloBase;
  }

  actualizar(segundos) {
    this.mezclador.update(segundos);
  }
}

// Cambia la forma del malo mientras se juega: más ancho de brazos, cuello y pecho, y la piel roja.
// El modelo no se toca: solo se ensancha lo que cuelga de cada hueso. Las articulaciones siguen
// en su sitio, así que las manos y los pies llegan igual a las máquinas.
import * as THREE from 'three';

const { Matrix4, Vector3 } = THREE;
// Cuánto engorda cada parte con la forma a 1.
const ANCHO = {
  cuello: 0.3, pecho: 0.15, columna: 0.07, brazo: 0.32, antebrazo: 0.26, mano: 0.12, muslo: 0.16, gemelo: 0.14,
};
const PIEL = new THREE.Color(1, 0.68, 0.6);
const FURIOSO = new THREE.Color(1, 0.36, 0.28);
const MOJADO = 0.16; // rugosidad de la piel empapada
const BLANCO = new THREE.Color(1, 1, 1);
const PIELES = ['Cuerpo', 'Cabeza'];
const ARRIBA = new Vector3(0, 1, 0);

const parteDe = (hueso) => hueso.name.replace(/[ID]$/, '');

// Hacia dónde va el hueso: hasta el siguiente de su cadena.
function direccion(hueso) {
  if (!/[ID]$/.test(hueso.name)) return ARRIBA;
  const siguiente = hueso.children.find((h) => h.isBone);
  return siguiente ? siguiente.position.clone().normalize() : ARRIBA;
}

// Ensancha por los lados y deja igual el largo.
function ensanchar({ x, y, z }, cuanto) {
  const e = 1 + cuanto;
  const q = -cuanto;
  return new Matrix4().set(
    e + q * x * x, q * x * y, q * x * z, 0,
    q * x * y, e + q * y * y, q * y * z, 0,
    q * x * z, q * y * z, e + q * z * z, 0,
    0, 0, 0, 1,
  );
}

export class Forma {
  constructor(objeto) {
    this.materiales = [];
    objeto.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      this.huesos = o.skeleton;
      if (PIELES.includes(o.material.name)) this.materiales.push(o.material);
    });
    this.secos = this.materiales.map(({ roughness }) => roughness);
    this.pintado = '';
    this.normales = this.huesos.boneInverses.map((m) => m.clone());
    this.ahora = 0;
  }

  // ancho: 0 es la de siempre y 1 la de después del pinchazo. Puede pasar de 1.
  // rojo: 1 es el de la noche 2 y 2, el de la noche 3. sudor: de 0 a 1.
  poner(ancho, rojo = Math.min(1, ancho), sudor = 0) {
    this.ensanchar(ancho);
    const pintura = `${rojo} ${sudor}`;
    if (pintura === this.pintado) return;
    this.pintado = pintura;
    this.materiales.forEach((material, i) => {
      if (rojo <= 1) material.color.lerpColors(BLANCO, PIEL, rojo);
      else material.color.lerpColors(PIEL, FURIOSO, Math.min(1, rojo - 1));
      material.roughness = this.secos[i] + (MOJADO - this.secos[i]) * sudor;
    });
  }

  ensanchar(cuanta) {
    if (cuanta === this.ahora) return;
    this.ahora = cuanta;
    this.huesos.bones.forEach((hueso, i) => {
      const ancho = (ANCHO[parteDe(hueso)] ?? 0) * cuanta;
      this.huesos.boneInverses[i].multiplyMatrices(ensanchar(direccion(hueso), ancho), this.normales[i]);
    });
  }
}

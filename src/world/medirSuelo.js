// Lee las piezas del gimnasio y marca en el suelo las que estorban al andar.
import * as THREE from 'three';
import { Suelo } from '../systems/suelo.js';

// Lo que no choca: carteles, lo que se mueve suelto y las puertas: al salir, la principal está
// abierta y la del baño, cerrada.
const NO_CHOCA = (malla) => ['lamina', 'suelta'].includes(malla.name) || /^movil:(entrada|wc)/.test(malla.userData.zona) || malla.userData.zona === 'calle';

export function medirSuelo(grupo) {
  const suelo = new Suelo();
  const punto = new THREE.Vector3();
  const copia = new THREE.Matrix4();
  grupo.updateMatrixWorld(true);
  grupo.traverse((malla) => {
    if (!malla.isMesh || NO_CHOCA(malla)) return;
    const { index, attributes: { position } } = malla.geometry;
    const total = index ? index.count : position.count;
    for (let n = 0; n < (malla.isInstancedMesh ? malla.count : 1); n++) {
      const matriz = malla.matrixWorld.clone();
      if (malla.isInstancedMesh) {
        malla.getMatrixAt(n, copia);
        matriz.multiply(copia);
      }
      const leer = (i) => punto.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(matriz).toArray();
      for (let i = 0; i < total; i += 3) suelo.marcar(leer(i), leer(i + 1), leer(i + 2));
    }
  });
  return suelo;
}

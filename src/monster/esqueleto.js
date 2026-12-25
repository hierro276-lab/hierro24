// Coloca los huesos del malo para que manos y pies lleguen a un punto.
// No cambia el modelo: solo calcula giros, como haría una animación.
import * as THREE from 'three';

const { Vector3, Quaternion } = THREE;
const LADOS = ['I', 'D'];
const vectorDe = (hueso, posiciones) => posiciones[hueso].clone();

// Dónde queda el codo (o la rodilla) para llegar de `inicio` a `objetivo`.
// `polo` es hacia dónde se dobla. Si no alcanza, estira lo que puede.
export function resolverArticulacion(inicio, objetivo, largo1, largo2, polo) {
  const direccion = objetivo.clone().sub(inicio);
  const distancia = THREE.MathUtils.clamp(direccion.length(), Math.abs(largo1 - largo2) + 0.001, largo1 + largo2 - 0.001);
  direccion.normalize();
  const avance = (largo1 ** 2 - largo2 ** 2 + distancia ** 2) / (2 * distancia);
  const altura = Math.sqrt(Math.max(0, largo1 ** 2 - avance ** 2));
  const lateral = polo.clone().addScaledVector(direccion, -polo.dot(direccion)).normalize();
  return {
    codo: inicio.clone().addScaledVector(direccion, avance).addScaledVector(lateral, altura),
    extremo: inicio.clone().addScaledVector(direccion, distancia),
  };
}

export class Esqueleto {
  // Hay que crearlo con el malo sin mover ni girar.
  constructor(objeto) {
    objeto.updateMatrixWorld(true);
    this.huesos = {};
    this.reposo = {};
    this.giroReposo = {};
    objeto.traverse((o) => {
      if (!o.isBone) return;
      this.huesos[o.name] = o;
      this.reposo[o.name] = o.getWorldPosition(new Vector3());
      this.giroReposo[o.name] = o.getWorldQuaternion(new Quaternion());
    });
    this.nombres = Object.keys(this.huesos);
    this.guardado = this.nombres.map((n) => [this.huesos[n].position.clone(), this.huesos[n].quaternion.clone()]);
  }

  restaurar() {
    this.nombres.forEach((nombre, i) => {
      this.huesos[nombre].position.copy(this.guardado[i][0]);
      this.huesos[nombre].quaternion.copy(this.guardado[i][1]);
    });
  }

  tramo(desde, hasta) {
    return this.reposo[hasta].clone().sub(this.reposo[desde]);
  }

  // Coloca el cuerpo entero. Los giros son respecto a la postura de pie.
  poner({ cadera, tronco, cabeza, brazos, piernas }) {
    const giros = {};
    const sitios = {};
    for (const n of ['raiz', 'cadera', 'columna', 'pecho']) giros[n] = tronco.clone();
    giros.cuello = tronco.clone().slerp(cabeza, 0.5);
    giros.cabeza = giros.mandibula = cabeza.clone();
    const colocar = (hueso, padre) => { sitios[hueso] = sitios[padre].clone().add(this.tramo(padre, hueso).applyQuaternion(giros[padre])); };
    sitios.cadera = cadera.clone();
    colocar('columna', 'cadera');
    colocar('pecho', 'columna');
    for (const lado of LADOS) {
      colocar(`brazo${lado}`, 'pecho');
      colocar(`muslo${lado}`, 'cadera');
      this.extremidad(['brazo', 'antebrazo', 'mano'].map((n) => n + lado), brazos[lado], tronco, giros, sitios);
      this.extremidad(['muslo', 'gemelo', 'pie'].map((n) => n + lado), piernas[lado], tronco, giros, sitios);
      giros[`pie${lado}`] = piernas[lado].giro ?? new Quaternion();
      this.girarPalma(lado, brazos[lado].palma, giros, sitios);
    }
    this.aplicar(giros, cadera);
  }

  extremidad([alto, bajo, punta], { objetivo, polo }, giroPadre, giros, sitios) {
    const tramoAlto = this.tramo(alto, bajo);
    const tramoBajo = this.tramo(bajo, punta);
    const { codo, extremo } = resolverArticulacion(sitios[alto], objetivo, tramoAlto.length(), tramoBajo.length(), polo);
    giros[alto] = this.apuntar(tramoAlto, codo.clone().sub(sitios[alto]), giroPadre);
    giros[bajo] = this.apuntar(tramoBajo, extremo.clone().sub(codo), giros[alto]);
    giros[punta] = giros[bajo].clone();
    sitios[bajo] = codo;
    sitios[punta] = extremo;
  }

  // Giro más corto que lleva un hueso a su nueva dirección, partiendo de su padre.
  apuntar(tramo, direccion, giroPadre) {
    const ahora = tramo.clone().applyQuaternion(giroPadre).normalize();
    return new Quaternion().setFromUnitVectors(ahora, direccion.normalize()).multiply(giroPadre);
  }

  // Gira la muñeca para que la palma mire hacia `palma`; el antebrazo acompaña.
  girarPalma(lado, palma, giros, sitios) {
    if (!palma) return;
    const eje = vectorDe(`mano${lado}`, sitios).sub(sitios[`antebrazo${lado}`]).normalize();
    const plano = (v) => v.addScaledVector(eje, -v.dot(eje)).normalize();
    const actual = plano(new Vector3(lado === 'I' ? -1 : 1, 0, 0).applyQuaternion(giros[`mano${lado}`]));
    const deseada = plano(palma.clone());
    const angulo = Math.atan2(eje.dot(actual.clone().cross(deseada)), actual.dot(deseada));
    giros[`mano${lado}`].premultiply(new Quaternion().setFromAxisAngle(eje, angulo));
    giros[`antebrazo${lado}`].premultiply(new Quaternion().setFromAxisAngle(eje, angulo * 0.5));
  }

  aplicar(giros, cadera) {
    const { raiz } = this.huesos;
    raiz.position.copy(cadera).sub(this.reposo.cadera.clone().applyQuaternion(giros.raiz));
    raiz.parent.worldToLocal(raiz.position);
    const mundo = {};
    for (const nombre of this.nombres) mundo[nombre] = giros[nombre].clone().multiply(this.giroReposo[nombre]);
    for (const nombre of this.nombres) {
      const hueso = this.huesos[nombre];
      const padre = mundo[hueso.parent.name] ?? hueso.parent.getWorldQuaternion(new Quaternion());
      hueso.quaternion.copy(padre.clone().invert().multiply(mundo[nombre]));
    }
  }
}

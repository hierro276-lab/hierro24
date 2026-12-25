// Escena del principio de la noche 3: mira la foto de quien está en recepción mientras bebe,
// se la come y se pincha tres veces seguidas.
import * as THREE from 'three';
import { ESCENAS } from '../config.js';
import { Cine, aCadaLado, agitar, girar, v } from './Cine.js';
import { Jeringa } from './jeringa.js';
import { duracionPosturas, recorrerPosturas } from './posturas.js';

const SEGUNDOS = ESCENAS.furia.segundos;
const { smoothstep } = THREE.MathUtils;
const PIERNAS = aCadaLado((s) => ({ objetivo: v(s * 0.23, 0.087, s * 0.06), polo: v(s * 0.3, 0, 1) }));
const cuerpo = (tronco, cabeza, D, I, cadera = v(0, 1.02, 0)) => ({ cadera, tronco, cabeza, brazos: { D, I }, piernas: PIERNAS });
const conFoto = (x, y, z) => ({ objetivo: v(x, y, z), polo: v(0.8, -1, 0), palma: v(-0.5, 0, -1) });
const conLata = (x, y, z) => ({ objetivo: v(x, y, z), polo: v(-1, -0.7, 0), palma: v(1, 0, 0) });
const conAguja = (x, y, z) => ({ objetivo: v(x, y, z), polo: v(-1, -0.4, 0.2), palma: v(0.6, 0, -1) });
const DEL_BOLSILLO = conAguja(-0.33, 0.98, 0.16);
const PUNO = { objetivo: v(0.4, 1.02, 0.2), polo: v(1, 0, -1), palma: v(-1, 0, 0) };
const FOTO_ABAJO = conFoto(0.13, 1.36, 0.42);
const ambos = (x, y, z, polo) => aCadaLado((s) => ({ objetivo: v(s * x, y, z), polo: v(s * polo[0], polo[1], polo[2]), palma: v(0, -1, -0.4) }));
const conBrazos = (tronco, cabeza, { I, D }, cadera) => cuerpo(tronco, cabeza, D, I, cadera);

const PASOS = [
  // Mira la foto, con la lata en la otra mano
  { postura: cuerpo(girar(0.1, 0.08), girar(0.3, 0.16), conLata(-0.3, 1.2, 0.3), FOTO_ABAJO), quieto: 1.7, cambio: 0.6 },
  // Bebe sin parar
  { postura: cuerpo(girar(-0.1), girar(-0.42), conLata(-0.12, 1.68, 0.3), FOTO_ABAJO), quieto: 1.9, cambio: 0.35 },
  // Aplasta la lata delante de la foto y la tira
  { postura: cuerpo(girar(0.16, 0.1), girar(0.22, 0.05), conLata(-0.2, 1.42, 0.42), FOTO_ABAJO), quieto: 0.55, cambio: 0.18 },
  { postura: cuerpo(girar(0.05, -0.35), girar(0.1, -0.3), conLata(-0.66, 1.28, 0.1), FOTO_ABAJO), quieto: 0.15, cambio: 0.55 },
  // Se la acerca a la cara
  { postura: cuerpo(girar(0.16), girar(0.16), { objetivo: v(-0.09, 1.5, 0.42), polo: v(-0.8, -1, 0), palma: v(0.5, 0, -1) }, conFoto(0.09, 1.5, 0.42)), quieto: 1.7, cambio: 0.4 },
  // Se la come a bocados
  { postura: cuerpo(girar(0.14), girar(-0.05), { objetivo: v(-0.07, 1.6, 0.3), polo: v(-1, -0.8, 0), palma: v(0.5, 0, -1) }, conFoto(0.07, 1.6, 0.3)), quieto: 1.7, cambio: 0.35 },
  // Primera aguja, en el hombro
  { postura: cuerpo(girar(0.12), girar(0.2), DEL_BOLSILLO, PUNO), quieto: 0.1, cambio: 0.3 },
  { postura: cuerpo(girar(0.12, -0.08), girar(0.3, 0.6), conAguja(0.17, 1.45, 0.26), PUNO), quieto: 0.3, cambio: 0.25 },
  // Segunda, en el pecho
  { postura: cuerpo(girar(0.12), girar(0.2), DEL_BOLSILLO, PUNO), quieto: 0.05, cambio: 0.28 },
  { postura: cuerpo(girar(-0.02), girar(0.45, 0.05), conAguja(-0.06, 1.36, 0.36), PUNO), quieto: 0.3, cambio: 0.25 },
  // Tercera, en el cuello
  { postura: cuerpo(girar(0.12), girar(0.2), DEL_BOLSILLO, PUNO), quieto: 0.05, cambio: 0.28 },
  { postura: cuerpo(girar(0.02), girar(-0.15, -0.45, -0.2), conAguja(0.0, 1.56, 0.3), PUNO), quieto: 0.4, cambio: 0.35 },
  // Se dobla y estalla
  { postura: conBrazos(girar(0.7), girar(0.95), ambos(0.16, 1.08, 0.32, [1, -0.4, -0.4]), v(0, 0.94, -0.1)), quieto: 0.6, cambio: 0.3 },
  { postura: conBrazos(girar(-0.16), girar(-0.3), ambos(0.6, 1.62, 0.2, [1, -0.5, -0.5])), quieto: 1.1, cambio: 0.25 },
  { postura: conBrazos(girar(0.3), girar(-0.05), ambos(0.34, 1.12, 0.42, [1, 0.1, -0.4])), quieto: 2, cambio: 0.1 },
];

// Segundo en el que empieza cada paso.
const INICIO = PASOS.map((_, i) => duracionPosturas(PASOS.slice(0, i)));
const [, BEBE, APLASTA, TIRA, ACERCA, COME, SACA1, CLAVA1, SACA2, CLAVA2, SACA3, CLAVA3, DUELE, GRITA, GRITA2] = INICIO;
const BOCADOS = [0, 0.5, 1].map((n) => COME + n);
// Cada aguja: cuándo la saca, cuándo la clava, en qué hueso y punto, y desde dónde entra.
const AGUJAS = [
  { saca: SACA1, clava: CLAVA1, hueso: 'pecho', punto: v(0.3, 1.45, 0.1), fuera: v(-0.3, 0.25, 0.9) },
  { saca: SACA2, clava: CLAVA2, hueso: 'pecho', punto: v(0.1, 1.36, 0.15), fuera: v(-0.45, 0.1, 0.9) },
  { saca: SACA3, clava: CLAVA3, hueso: 'cuello', punto: v(0.075, 1.56, 0.05), fuera: v(-0.1, 0.1, 1) },
];
const SONIDOS = [
  [0.2, 'latidos'], [0.7, 'bufido'], [1.5, 'lataAbre'], [BEBE, 'trago'], [BEBE + 1, 'trago'], [APLASTA, 'lataAplasta'], [TIRA + 0.5, 'jeringaCae'],
  [ACERCA, 'bramido'], [ACERCA + 1, 'latidos'], ...BOCADOS.map((s) => [s, 'papel']), [COME + 1.2, 'mastica'],
  ...AGUJAS.map(({ clava }) => [clava, 'pinchazo']), [CLAVA2 + 0.1, 'bufido'], [CLAVA3 + 0.1, 'bramido'],
  [DUELE, 'crujido'], [DUELE + 0.3, 'gemido'], [DUELE + 0.6, 'crujido'], [GRITA, 'rugido'], [GRITA + 0.35, 'alarido'], [GRITA2 - 0.1, 'rugido'], [GRITA2 + 0.9, 'alarido'], [GRITA2 + 1.3, 'crujido'],
];

export const FURIA = {
  segundos: SEGUNDOS,
  postura: (t) => {
    const s = t * SEGUNDOS;
    const temblor = 0.006 + smoothstep(s, ACERCA, COME) * 0.008 + smoothstep(s, SACA1, GRITA) * 0.03;
    return agitar(recorrerPosturas(PASOS, Math.min(0.999, s / duracionPosturas(PASOS))), s, temblor);
  },
};

// Empieza con el cuerpo de la noche 2 y ya enfadado. Cada aguja lo hincha y lo pone más rojo.
export function formaFuriosa(s) {
  const latido = s > DUELE && s < GRITA2 ? Math.max(0, Math.sin(s * 11)) * 0.18 : 0;
  const agujas = AGUJAS.reduce((total, { clava }) => total + smoothstep(s, clava, clava + 0.5) / 3, 0);
  return { ancho: 1 + agujas * 0.3 + latido, rojo: 1.2 + smoothstep(s, 0, ACERCA) * 0.25 + agujas * 0.55 };
}

// Respecto a él. El de ACERCA es lo que ve con sus ojos: la foto en sus manos.
const PLANOS = [
  { t: 0, desde: v(0.75, 1.55, 2.0), mira: v(0.02, 1.5, 0.1) },
  { t: BEBE + 0.4, desde: v(-0.75, 1.5, 1.35), mira: v(-0.05, 1.62, 0.12) },
  { t: APLASTA + 0.2, desde: v(-0.5, 1.5, 1.45), mira: v(0, 1.5, 0.2) },
  { t: ACERCA - 0.25, desde: v(0.02, 1.78, 0.26), mira: v(0.0, 1.7, 0.56), vision: 66, corte: true },
  { t: ACERCA + 1.6, desde: v(0.01, 1.77, 0.29), mira: v(0.0, 1.7, 0.56), vision: 58 },
  { t: COME - 0.3, desde: v(0.42, 1.62, 1.3), mira: v(0, 1.62, 0.15), vision: 36, corte: true },
  { t: COME + 1.7, desde: v(0.2, 1.6, 1.05), mira: v(0, 1.63, 0.15), vision: 34 },
  { t: SACA1, desde: v(0.75, 1.5, 1.7), mira: v(0.03, 1.4, 0.1), corte: true },
  { t: CLAVA3, desde: v(0.6, 1.56, 1.25), mira: v(0.04, 1.5, 0.1) },
  { t: DUELE + 0.3, desde: v(0.2, 1.2, 2.3), mira: v(0, 1.25, 0) },
  { t: GRITA + 0.2, desde: v(0.05, 1.15, 2.1), mira: v(0, 1.5, 0) },
  { t: GRITA2 + 1.2, desde: v(0, 1.45, 1.35), mira: v(0, 1.52, 0.15) },
];

export class Furia extends Cine {
  // foto: { objeto, retratar(cuantos) }. lata: un objeto 3D de pie, con el centro en el origen.
  constructor(malo, esqueleto, escena, { foto, lata }) {
    super(malo, esqueleto);
    Object.assign(this, { foto, lata });
    this.agujas = AGUJAS.map((datos) => ({ ...datos, jeringa: new Jeringa('#ff5a3c', '#ff2a12') }));
    escena.add(foto.objeto, lata, ...this.agujas.map(({ jeringa }) => jeringa.objeto));
    this.terminar();
  }

  empezar({ jugadores }) {
    this.antes = 0;
    this.foto.retratar(jugadores);
  }

  terminar() {
    this.foto.objeto.visible = this.lata.visible = false;
    for (const { jeringa } of this.agujas) jeringa.objeto.visible = false;
  }

  actualizar(s) {
    this.posar('furia', Math.min(s, SEGUNDOS - 0.05));
    this.abrirBoca(this.boca(s));
    this.malo.objeto.updateMatrixWorld(true);
    this.moverFoto(s);
    this.moverLata(s);
    for (const aguja of this.agujas) this.moverAguja(aguja, s);
    const planos = PLANOS.map((plano) => ({ ...plano, desde: this.alMundo(plano.desde), mira: this.alMundo(plano.mira) }));
    this.seguirPlanos(planos, s, 0.002 + smoothstep(s, DUELE, GRITA) * 0.022);
    return this.queSuena(SONIDOS, s);
  }

  boca(s) {
    if (s > GRITA - 0.1) return 0.8 + Math.sin(s * 27) * 0.2;
    if (s > COME - 0.3 && s < SACA1 + 0.3) return 0.35 + Math.sin(s * 13) * 0.3;
    return s > BEBE - 0.2 && s < APLASTA - 0.2 ? 0.35 : 0;
  }

  // Cada bocado se lleva un tercio de la foto.
  moverFoto(s) {
    const { objeto } = this.foto;
    const mordida = BOCADOS.filter((cuando) => s >= cuando + 0.12).length;
    objeto.visible = mordida < BOCADOS.length;
    if (!objeto.visible) return;
    const [izquierda, derecha] = [this.mano('I').sitio, this.mano('D').sitio];
    const conDos = smoothstep(s, ACERCA - 0.3, ACERCA);
    const cabeza = this.enCuerpo('cabeza', v(0, 1.68, 0.1)).sitio;
    objeto.position.copy(izquierda).lerp(izquierda.clone().lerp(derecha, 0.5), conDos);
    objeto.position.y += 0.05 + conDos * 0.03;
    objeto.scale.y = 1 - mordida / BOCADOS.length;
    objeto.lookAt(cabeza);
  }

  moverLata(s) {
    const { lata } = this;
    lata.visible = s < TIRA + 1.2;
    if (!lata.visible) return;
    const aplastada = smoothstep(s, APLASTA, APLASTA + 0.12);
    lata.scale.set(1 + aplastada * 0.25, 1 - aplastada * 0.55, 1 - aplastada * 0.35);
    if (s > TIRA + 0.1 && this.suelta) {
      const pasado = s - TIRA - 0.1;
      lata.position.copy(this.suelta).add(this.alMundo(v(-1.6, 0.4, 0.3)).sub(this.malo.objeto.position).multiplyScalar(pasado));
      lata.position.y = Math.max(0.05, lata.position.y - 4.9 * pasado ** 2);
      lata.rotation.set(pasado * 9, 0, pasado * 13);
      return;
    }
    const { sitio } = this.mano('D');
    lata.position.copy(sitio);
    this.suelta = sitio;
    const bebiendo = smoothstep(s, BEBE - 0.4, BEBE) * (1 - smoothstep(s, APLASTA - 0.3, APLASTA));
    const boca = this.enCuerpo('cabeza', v(0, 1.66, 0.16)).sitio;
    const haciaBoca = boca.sub(sitio).normalize().add(v(0, -0.35, 0)).normalize();
    lata.quaternion.setFromUnitVectors(v(0, 1, 0), v(0, 1, 0).lerp(haciaBoca, bebiendo).normalize());
  }

  // Primero va en la mano; después se queda clavada y se mueve con el cuerpo.
  moverAguja({ jeringa, saca, clava, hueso, punto, fuera }, s) {
    jeringa.objeto.visible = s > saca + 0.05;
    if (!jeringa.objeto.visible) return;
    const { sitio, giro } = this.enCuerpo(hueso, punto);
    jeringa.vaciar(smoothstep(s, clava, clava + 0.5) * 0.7);
    if (s < clava) {
      const mano = this.mano('D').sitio;
      jeringa.apuntar(mano, sitio.sub(mano).normalize());
      return;
    }
    jeringa.clavar(sitio, fuera.clone().normalize().applyQuaternion(giro));
  }
}

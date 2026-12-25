import { describe, expect, it } from 'vitest';
import { MAQUINAS, RITMOS, WC, ZONAS } from '../src/config.js';
import { EJERCICIOS } from '../src/monster/ejercicios.js';
import { EN_MAQUINAS } from '../src/monster/usarMaquinas.js';
import { EFECTOS } from '../src/audio/efectos.js';
import { crearEstado } from '../src/state.js';
import { avanzarMalo, loMiran, moverA } from '../src/systems/ia.js';
import { recogerSucesos } from '../src/systems/partida.js';
import { crearAzar } from '../src/world/azar.js';

const PUESTOS = Object.values(ZONAS).flatMap(({ puestos }) => puestos);
const SIN_USO = ['arbol', 'mancuernero', 'jaulaSentadilla']; // de estas coge discos, mancuernas o la barra

describe('máquinas', () => {
  it('El Chipi puede usarlas todas', () => {
    const usadas = new Set(PUESTOS.map(({ maquina }) => maquina));
    for (const maquina of Object.keys(MAQUINAS)) if (!SIN_USO.includes(maquina)) expect(usadas).toContain(maquina);
  });
  it.each(Object.entries(EN_MAQUINAS))('%s se repite sin saltos y no se hunde en el suelo', (_, { postura }) => {
    const [inicio, final] = [postura(0), postura(0.9999)];
    expect(inicio.cadera.distanceTo(final.cadera)).toBeLessThan(0.03);
    for (let t = 0; t < 1; t += 0.05) {
      const { cadera, brazos, piernas } = postura(t);
      for (const { objetivo } of [brazos.I, brazos.D, piernas.I, piernas.D]) expect(objetivo.y).toBeGreaterThan(0.08);
      expect(cadera.y).toBeGreaterThan(0.3);
    }
  });
  it('todo lo que tiene que sonar existe', () => {
    const sonidos = Object.values(EJERCICIOS).flatMap(({ suena }) => (suena ? [suena[0]] : []));
    for (const sonido of [...sonidos, ...WC.sonidos]) expect(EFECTOS[sonido]).toBeTypeOf('function');
  });
  it('las probabilidades de los ritmos suman 1', () => {
    expect(RITMOS.reduce((suma, [, probabilidad]) => suma + probabilidad, 0)).toBeCloseTo(1);
  });
});

describe('baño', () => {
  const entrar = () => {
    const estado = crearEstado(2);
    moverA(estado, 'wc', crearAzar(2));
    Object.assign(estado.monitor, { abierto: true, camara: 6 });
    return estado;
  };
  it('al volver, siempre se le ve entrar; nunca aparece ya dentro', () => {
    for (let semilla = 1; semilla < 20; semilla++) {
      const estado = crearEstado(2);
      moverA(estado, 'wc', crearAzar(semilla));
      expect(estado.malo.puesto).toBe(WC.puestoEntrar);
    }
  });
  it('con la puerta cerrada ya no se le puede vigilar', () => {
    const estado = entrar();
    expect(loMiran(estado)).toBe(true);
    for (let s = 0; s < WC.cierra + 0.2; s += 0.1) avanzarMalo(estado, 0.1, () => 0.999);
    expect(loMiran(estado)).toBe(false);
  });
  it('dentro hace ruidos, sin repetir el último', () => {
    const estado = entrar();
    const azar = crearAzar(6);
    for (let s = 0; s < 80; s += 0.1) {
      estado.malo.intento = 99;
      avanzarMalo(estado, 0.1, azar);
    }
    const ruidos = recogerSucesos(estado).filter(({ tipo }) => tipo === 'wc').map(({ sonido }) => sonido);
    expect(ruidos.length).toBeGreaterThan(10);
    ruidos.forEach((ruido, i) => expect(ruido).not.toBe(ruidos[i - 1]));
  });
});

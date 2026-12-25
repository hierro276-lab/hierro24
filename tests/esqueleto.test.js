import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { resolverArticulacion } from '../src/monster/esqueleto.js';
import { EJERCICIOS } from '../src/monster/ejercicios.js';
import { fuerzaFlash } from '../src/monster/posturas.js';

const HOMBRO = new Vector3(0, 1.5, 0);

describe('codos y rodillas', () => {
  it('la mano llega al objetivo y los huesos no se estiran', () => {
    const objetivo = new Vector3(0.2, 1.2, 0.3);
    const { codo, extremo } = resolverArticulacion(HOMBRO, objetivo, 0.3, 0.28, new Vector3(1, -1, 0));
    expect(extremo.distanceTo(objetivo)).toBeCloseTo(0);
    expect(codo.distanceTo(HOMBRO)).toBeCloseTo(0.3);
    expect(codo.distanceTo(extremo)).toBeCloseTo(0.28);
  });
  it('se dobla hacia el lado que se le pide', () => {
    const objetivo = new Vector3(0, 1.1, 0);
    const doblar = (z) => resolverArticulacion(HOMBRO, objetivo, 0.3, 0.28, new Vector3(0, 0, z)).codo.z;
    expect(doblar(1)).toBeGreaterThan(0.1);
    expect(doblar(-1)).toBeLessThan(-0.1);
  });
  it('si está demasiado lejos, estira el brazo sin romperlo', () => {
    const { codo, extremo } = resolverArticulacion(HOMBRO, new Vector3(0, 1.5, 5), 0.3, 0.28, new Vector3(0, -1, 0));
    expect(extremo.distanceTo(HOMBRO)).toBeCloseTo(0.58, 2);
    expect(codo.distanceTo(HOMBRO)).toBeCloseTo(0.3);
  });
});

describe('fotos ante el espejo', () => {
  it('el flash salta en cada foto y se apaga enseguida', () => {
    expect(fuerzaFlash([1, 3], 0.9)).toBe(0);
    expect(fuerzaFlash([1, 3], 1)).toBe(1);
    expect(fuerzaFlash([1, 3], 1.5)).toBe(0);
    expect(fuerzaFlash([1, 3], 3)).toBe(1);
  });
  it('las posturas se repiten sin salto', () => {
    for (const { postura } of [EJERCICIOS.posar, EJERCICIOS.fotos]) {
      expect(postura(0).cadera.distanceTo(postura(0.9999).cadera)).toBeLessThan(0.01);
      expect(postura(0).brazos.D.objetivo.distanceTo(postura(0.9999).brazos.D.objetivo)).toBeLessThan(0.01);
    }
  });
});

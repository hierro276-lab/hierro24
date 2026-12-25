import { describe, expect, it } from 'vitest';
import { giroDeseado, acercar } from '../src/systems/vista.js';
import { ControlRendimiento, esGraficaLenta } from '../src/systems/rendimiento.js';
import { JUGADOR, RENDIMIENTO } from '../src/config.js';

describe('vista del jugador', () => {
  it('mira al frente con el ratón en el centro', () => {
    expect(giroDeseado({ x: 0, y: 0 }, JUGADOR).giro).toBeCloseTo(0);
  });
  it('gira hacia el lado del ratón sin pasarse del máximo', () => {
    expect(giroDeseado({ x: 5, y: 0 }, JUGADOR).giro).toBe(-JUGADOR.giroMaximo);
    expect(giroDeseado({ x: -5, y: 0 }, JUGADOR).giro).toBe(JUGADOR.giroMaximo);
  });
  it('gira igual de rápido con pocos o muchos FPS', () => {
    let rapido = 0;
    for (let i = 0; i < 4; i++) rapido = acercar(rapido, 60, 5, 0.025);
    expect(rapido).toBeCloseTo(acercar(0, 60, 5, 0.1));
  });
});

describe('control de rendimiento', () => {
  const simular = (control, fps, segundos) => {
    for (let i = 0; i < fps * segundos; i++) control.medir(1 / fps);
  };
  it('no toca la resolución si va fluido', () => {
    const control = new ControlRendimiento(RENDIMIENTO, 1);
    simular(control, 60, 10);
    expect(control.escala).toBe(1);
  });
  it('perdona un tirón suelto', () => {
    const control = new ControlRendimiento(RENDIMIENTO, 1);
    simular(control, 60, 4);
    simular(control, 20, 1);
    simular(control, 60, 6);
    expect(control.escala).toBe(1);
  });
  it('reconoce cuándo no hay tarjeta gráfica', () => {
    expect(esGraficaLenta('ANGLE (Google, SwiftShader driver)')).toBe(true);
    expect(esGraficaLenta('ANGLE (NVIDIA GeForce RTX 5060)')).toBe(false);
  });
  it('baja la resolución si va lento, pero nunca del mínimo', () => {
    const control = new ControlRendimiento(RENDIMIENTO, 1);
    simular(control, 25, 60);
    expect(control.escala).toBe(RENDIMIENTO.escalaMinima);
  });
});

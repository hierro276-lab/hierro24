import { beforeEach, describe, expect, it } from 'vitest';
import { crearEstado } from '../src/state.js';
import { crearCodigo, leerCodigo } from '../src/red/codigo.js';
import { adelantar, camarasOcupadas, hacer, loQueVe } from '../src/systems/equipo.js';
import { gastoPorSegundo } from '../src/systems/bateria.js';
import { atacar, loMiran } from '../src/systems/ia.js';
import { oirDesde } from '../src/systems/miedo.js';
import { ASIENTOS, RECEPCION, ZONAS } from '../src/config.js';

const MONITOR = { tipo: 'monitor' };
let estado;
beforeEach(() => { estado = crearEstado(1); });

describe('dos sillas', () => {
  it.each([['izquierda', 'derecha'], ['derecha', 'izquierda']])('en la silla %s no se toca la puerta %s', (asiento, otra) => {
    hacer(estado, asiento, { tipo: 'puerta', lado: otra });
    hacer(estado, asiento, { tipo: 'luz', lado: otra, encendida: true });
    expect([estado.puertas[otra], estado.luces[otra]]).toEqual([false, false]);
    hacer(estado, asiento, { tipo: 'puerta', lado: asiento });
    hacer(estado, asiento, { tipo: 'luz', lado: asiento, encendida: true });
    expect([estado.puertas[asiento], estado.luces[asiento]]).toEqual([true, true]);
  });
  it('jugando solo se controla todo', () => {
    for (const lado of ['izquierda', 'derecha']) hacer(estado, null, { tipo: 'puerta', lado });
    hacer(estado, null, MONITOR);
    hacer(estado, null, { tipo: 'camara', numero: 4 });
    expect(estado.puertas).toEqual({ izquierda: true, derecha: true });
    expect(estado.monitor).toMatchObject({ abierto: true, camara: 4 });
    expect(loQueVe(estado, null)).toBe(estado);
  });
  it('no hace caso de lados inventados', () => {
    const antes = JSON.stringify(estado);
    hacer(estado, 'derecha', { tipo: 'puerta', lado: 'techo' });
    hacer(estado, null, { tipo: 'puerta' });
    expect(JSON.stringify(estado)).toBe(antes);
  });
});

describe('cámaras por turnos', () => {
  beforeEach(() => hacer(estado, 'izquierda', MONITOR));
  it('mientras las usa uno, el otro no puede abrirlas, cerrarlas ni cambiarlas', () => {
    hacer(estado, 'derecha', MONITOR);
    hacer(estado, 'derecha', { tipo: 'camara', numero: 5 });
    expect(estado.monitor).toMatchObject({ abierto: true, quien: 'izquierda', camara: 1 });
    expect([camarasOcupadas(estado, 'derecha'), camarasOcupadas(estado, 'izquierda')]).toEqual([true, false]);
  });
  it('al cerrarlas las puede coger el otro', () => {
    hacer(estado, 'izquierda', MONITOR);
    hacer(estado, 'derecha', MONITOR);
    expect(estado.monitor).toMatchObject({ abierto: true, quien: 'derecha' });
  });
  it('el que no las usa sigue viendo la recepción, pero El Chipi sí se siente mirado', () => {
    Object.assign(estado.malo, { zona: 'despejada', puesto: 0 });
    [estado.monitor.camara] = ZONAS.despejada.puestos[0].camaras;
    expect(loQueVe(estado, 'derecha').monitor.abierto).toBe(false);
    expect(loQueVe(estado, 'izquierda').monitor.abierto).toBe(true);
    expect(loMiran(estado)).toBe(true);
  });
  it('si las cierra el juego, quedan libres', () => {
    atacar(estado, 'derecha');
    expect(camarasOcupadas(estado, 'derecha')).toBe(false);
  });
});

it('la batería se gasta con lo que usan los dos', () => {
  const solo = gastoPorSegundo(estado);
  hacer(estado, 'izquierda', { tipo: 'puerta', lado: 'izquierda' });
  const conUna = gastoPorSegundo(estado);
  hacer(estado, 'derecha', { tipo: 'puerta', lado: 'derecha' });
  expect(gastoPorSegundo(estado) - conUna).toBeCloseTo(conUna - solo);
});

it('el invitado mueve los relojes, pero no gasta batería ni decide el final', () => {
  adelantar(estado, 700);
  expect(estado).toMatchObject({ segundos: 700, bateria: 100, resultado: null });
});

it('cada silla está más cerca de su puerta', () => {
  const lejos = (asiento, z) => Math.abs(ASIENTOS[asiento].z - z);
  expect(lejos('derecha', RECEPCION.z1)).toBeLessThan(lejos('izquierda', RECEPCION.z1));
  expect(lejos('izquierda', RECEPCION.z2)).toBeLessThan(lejos('derecha', RECEPCION.z2));
  expect(oirDesde(11, 15.5, ASIENTOS.derecha).lado).toBeLessThan(0);
  expect(oirDesde(11, 15.5, ASIENTOS.izquierda).lado).toBeGreaterThan(0);
});

describe('código de sala', () => {
  it('siempre se puede volver a leer', () => {
    for (let i = 0; i < 200; i++) {
      const codigo = crearCodigo();
      expect(leerCodigo(` ${codigo.slice(0, 2)}-${codigo.slice(2).toLowerCase()} `)).toBe(codigo);
    }
  });
  it.each(['', 'ABC', 'ABCDEF', 'AB0DE', 'ñandu'])('«%s» no vale', (texto) => expect(leerCodigo(texto)).toBe(null));
});

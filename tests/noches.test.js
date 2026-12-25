import { beforeEach, describe, expect, it } from 'vitest';
import { MUSICA, OPCIONES, RELOJ, ZONAS } from '../src/config.js';
import { crearEstado } from '../src/state.js';
import { avanzarPartida, recogerSucesos } from '../src/systems/partida.js';
import { alternarMonitor, camaraCortada } from '../src/systems/camaras.js';
import { alternarPuerta, ponerLuz } from '../src/systems/puertas.js';
import { avanzarAverias } from '../src/systems/averias.js';
import { Guardado } from '../src/systems/guardado.js';
import { mezclar, tension } from '../src/systems/mezcla.js';
import { crearAzar } from '../src/world/azar.js';

const PASO = 0.1;

// Pasa la noche entera, sin el malo, y apunta cuándo ocurre cada avería.
function averiasDeLaNoche(noche, semilla) {
  const estado = crearEstado(noche);
  const azar = crearAzar(semilla);
  const lista = [];
  for (let s = 0; s < RELOJ.horas * RELOJ.segundosPorHora; s += PASO) {
    estado.segundos = s;
    avanzarAverias(estado, PASO, azar);
    lista.push(...recogerSucesos(estado).map(({ tipo }) => ({ tipo, s })));
  }
  return lista;
}

describe('averías', () => {
  it('la noche 1 no tiene ninguna', () => expect(averiasDeLaNoche(1, 1)).toEqual([]));

  it('en la noche 2 falla una cámara cada 40 a 70 segundos', () => {
    const fallos = averiasDeLaNoche(2, 3);
    expect(fallos.every(({ tipo }) => tipo === 'fallo')).toBe(true);
    fallos.forEach(({ s }, i) => {
      const pasados = s - (fallos[i - 1]?.s ?? 0);
      expect(pasados).toBeGreaterThan(39.8);
      expect(pasados).toBeLessThan(70.2);
    });
  });

  it('la cámara que falla vuelve a los 8 segundos', () => {
    const estado = crearEstado(2);
    estado.averias.fallo = 0.05;
    avanzarPartida(estado, 0.1, () => 0.999); // con ese número falla la 6
    expect(camaraCortada(estado, 6)).toBe(true);
    avanzarPartida(estado, 7.8, () => 0.999);
    expect(camaraCortada(estado, 6)).toBe(true);
    avanzarPartida(estado, 0.3, () => 0.999);
    expect(camaraCortada(estado, 6)).toBe(false);
  });

  it('la noche 3 tiene siempre dos apagones de 6 segundos', () => {
    for (let semilla = 1; semilla < 30; semilla++) {
      const lista = averiasDeLaNoche(3, semilla);
      expect(lista.map(({ tipo }) => tipo)).toEqual(['apagon', 'vuelveLuz', 'apagon', 'vuelveLuz']);
      expect(lista[1].s - lista[0].s).toBeCloseTo(6, 0);
    }
  });

  it('en un apagón no van las cámaras ni las luces, pero sí las puertas', () => {
    const estado = crearEstado(3);
    alternarMonitor(estado);
    estado.averias.apagones = [0];
    avanzarAverias(estado, PASO);
    expect(estado.monitor.abierto).toBe(false);
    alternarMonitor(estado);
    ponerLuz(estado, 'derecha', true);
    alternarPuerta(estado, 'derecha');
    expect(estado.monitor.abierto).toBe(false);
    expect(estado.luces.derecha).toBe(false);
    expect(estado.puertas.derecha).toBe(true);
  });
});

describe('guardado', () => {
  let datos;
  const almacen = () => ({ getItem: (k) => datos[k] ?? null, setItem: (k, v) => { datos[k] = v; } });
  beforeEach(() => { datos = {}; });

  it('empieza en la noche 1 y recuerda la alcanzada', () => {
    const guardado = new Guardado(almacen);
    expect([guardado.noche, guardado.hayPartida]).toEqual([1, false]);
    guardado.superar(1);
    expect([new Guardado(almacen).noche, new Guardado(almacen).hayPartida]).toEqual([2, true]);
  });
  it('repetir una noche antigua no quita progreso', () => {
    const guardado = new Guardado(almacen);
    guardado.superar(2);
    guardado.superar(1);
    expect(new Guardado(almacen).noche).toBe(3);
  });
  it('tras la noche 3 el juego está terminado', () => {
    new Guardado(almacen).superar(3);
    expect(new Guardado(almacen)).toMatchObject({ noche: 3, terminado: true });
  });
  it.each(['{roto', '{"noche":99,"opciones":{"volumen":"alto"}}', 'null'])('aguanta datos estropeados: %s', (texto) => {
    datos.hierro24 = texto;
    const guardado = new Guardado(almacen);
    expect(guardado.noche).toBeLessThanOrEqual(3);
    expect(guardado.opciones).toEqual(OPCIONES);
  });
  it('funciona aunque el navegador no deje guardar', () => {
    const guardado = new Guardado(() => { throw new Error('bloqueado'); });
    guardado.superar(1);
    expect(guardado.noche).toBe(2);
  });
});

describe('música', () => {
  const estado = (cambios = {}) => Object.assign(crearEstado(1), cambios);
  const conMalo = (zona) => { const e = estado(); e.malo.zona = zona; return e; };

  it('todas las zonas tienen su cercanía', () => expect(Object.keys(MUSICA.cercania).sort()).toEqual(Object.keys(ZONAS).sort()));
  it('la tensión sube con El Chipi cerca y con la hora, y no pasa de 1', () => {
    expect(tension(conMalo('puertaDerecha'))).toBeGreaterThan(tension(conMalo('wc')));
    expect(tension(estado({ segundos: 500 }))).toBeGreaterThan(tension(estado()));
    expect(tension(Object.assign(conMalo('puertaDerecha'), { segundos: 630, bateria: 0 }))).toBe(1);
  });
  it('baja cuando está en una puerta, para oír los pasos', () => {
    expect(mezclar(conMalo('puertaDerecha'), 'juego').volumen).toBeLessThan(mezclar(conMalo('wc'), 'juego').volumen);
  });
  it('se para sin batería, en un apagón y en el ataque', () => {
    const casos = [{ sinBateria: true }, { averias: { apagon: 3 } }, { ataque: { lado: 'derecha' } }];
    for (const caso of casos) expect(mezclar(estado(caso), 'juego').volumen).toBe(0);
  });
});

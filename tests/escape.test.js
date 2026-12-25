import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { ASIENTOS, ESCAPE, JUGADOR } from '../src/config.js';
import { crearEstado } from '../src/state.js';
import { andar, apuntarSitio, crearEscape, estaCerca, rumbo } from '../src/systems/escape.js';
import { hacer } from '../src/systems/equipo.js';
import { avanzarPartida, recogerSucesos } from '../src/systems/partida.js';
import { mirarConRaton } from '../src/systems/vista.js';
import { construirPiezas } from '../src/world/gimnasio.js';
import { medirSuelo } from '../src/world/medirSuelo.js';

const SALIDAS = Object.entries({ solo: JUGADOR, ...ASIENTOS });
const LIBRE = { libre: () => true };
const LEJOS = { x: 11, z: 15 };
let suelo;

beforeAll(() => {
  const ctx = new Proxy({}, { get: () => () => {}, set: () => true });
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) });
  const gris = new THREE.MeshBasicMaterial();
  suelo = medirSuelo(construirPiezas(new Proxy({}, { get: (_, nombre) => (nombre === 'rotulo' ? () => gris : gris) })).grupo);
});

// Metros hasta el maletín por el camino más corto, o Infinity si no se puede llegar.
function camino({ x, z }, paso = 0.1) {
  const clave = (i, j) => `${i},${j}`;
  const vistos = new Set([clave(0, 0)]);
  let borde = [[0, 0]];
  for (let metros = 0; borde.length; metros += paso) {
    const siguiente = [];
    for (const [i, j] of borde) {
      if (estaCerca({ x: x + i * paso, z: z + j * paso })) return metros;
      for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
        if (vistos.has(clave(a, b)) || !suelo.libre(x + a * paso, z + b * paso)) continue;
        vistos.add(clave(a, b));
        siguiente.push([a, b]);
      }
    }
    borde = siguiente;
  }
  return Infinity;
}

describe('salir andando', () => {
  it.each(SALIDAS)('desde la silla (%s) se llega a la puerta', (_, silla) => {
    expect(suelo.libre(silla.x, silla.z)).toBe(true);
    expect(camino(silla)).toBeLessThan(40);
  });
  // Alguien que solo mira hacia la puerta pasada la columna, y empuja: no se queda enganchado en las esquinas.
  it.each([[8.24, 4.4], [8.2, 4.4], [8, 4.4], [7.5, 11], [7, 11]])('empujando de frente desde %s, %s se llega sin atascarse', (x, z) => {
    let sitio = { x, z };
    for (let s = 0; s < 14 && !estaCerca(sitio); s += 1 / 60) {
      const giro = sitio.z > 1.9 ? -90 : rumbo(sitio, 0); // recto hasta pasar el torno y luego a la puerta
      sitio = andar(sitio, giro, { avance: 1, lado: 0 }, 1 / 60, suelo);
    }
    expect(estaCerca(sitio)).toBe(true);
  });
  it('no se atraviesan las paredes ni se sale a la calle', () => {
    for (const [x, z] of [[8.56, 16], [8.56, 6], [11.9, 20], [9.6, -1], [6, 0.1]]) expect(suelo.libre(x, z)).toBe(false);
  });
  it('W va hacia donde se mira y D, a su derecha', () => {
    const desde = { x: 5, z: 5 };
    const mover = (giro, mandos) => andar(desde, giro, { avance: 0, lado: 0, ...mandos }, 1, LIBRE);
    expect(mover(0, { avance: 1 }).x).toBeCloseTo(5 - ESCAPE.velocidad);
    expect(mover(0, { lado: 1 }).z).toBeCloseTo(5 - ESCAPE.velocidad); // la calle queda a su derecha
    expect(mover(-90, { avance: 1 }).z).toBeCloseTo(5 - ESCAPE.velocidad);
    const diagonal = mover(20, { avance: 1, lado: 1 });
    expect(Math.hypot(diagonal.x - 5, diagonal.z - 5)).toBeCloseTo(ESCAPE.velocidad);
  });
  it('siguiendo la flecha se acerca al maletín', () => {
    const giro = rumbo(LEJOS, 0);
    const luego = andar(LEJOS, giro, { avance: 1, lado: 0 }, 1, LIBRE);
    expect(rumbo(luego, giro)).toBeCloseTo(0);
    expect(luego.z).toBeLessThan(LEJOS.z);
  });
  it('la vista gira lo que se mueve el ratón, y quieto no gira', () => {
    const mirar = (x, y, sensibilidad = 1, desde = { giro: 10, inclinacion: 0 }) => mirarConRaton(desde, { x, y }, sensibilidad, ESCAPE);
    expect(mirar(0, 0)).toEqual({ giro: 10, inclinacion: 0 });
    expect(mirar(100, 0).giro).toBeCloseTo(10 - 100 * ESCAPE.giroRaton); // a la derecha
    expect(mirar(0, -100).inclinacion).toBeCloseTo(100 * ESCAPE.giroRaton); // hacia arriba
  });
  it('con más sensibilidad gira más, y no se da la vuelta mirando arriba', () => {
    const giro = (sensibilidad) => -mirarConRaton({ giro: 0, inclinacion: 0 }, { x: 50, y: 0 }, sensibilidad, ESCAPE).giro;
    expect(giro(2)).toBeCloseTo(giro(1) * 2);
    expect(mirarConRaton({ giro: 0, inclinacion: 60 }, { x: 0, y: -9000 }, 3, ESCAPE).inclinacion).toBe(ESCAPE.inclinacionMaxima);
  });
});

describe('recoger el maletín', () => {
  let estado;
  beforeEach(() => {
    estado = crearEstado(3);
    estado.escape = crearEscape();
  });
  const recoger = (asiento) => hacer(estado, asiento, { tipo: 'recoger' });

  it('hay que estar al lado', () => {
    apuntarSitio(estado, null, LEJOS);
    recoger(null);
    expect(estado.escena).toBe(0);
    apuntarSitio(estado, null, ESCAPE.maletin);
    recoger(null);
    expect(estado.cualEscena).toBe('maletin');
  });
  it('jugando dos hay que esperar al otro', () => {
    apuntarSitio(estado, 'izquierda', LEJOS);
    apuntarSitio(estado, 'derecha', ESCAPE.maletin);
    recoger('derecha');
    expect(estado.escena).toBe(0);
    expect(recogerSucesos(estado)).toContainEqual({ tipo: 'esperale', lado: 'derecha' });
    apuntarSitio(estado, 'izquierda', ESCAPE.maletin);
    recoger('derecha');
    expect(estado.cualEscena).toBe('maletin');
  });
  it('si el otro no viene, al rato se puede salir sin él', () => {
    apuntarSitio(estado, 'izquierda', LEJOS);
    apuntarSitio(estado, 'derecha', ESCAPE.maletin);
    avanzarPartida(estado, ESCAPE.segundosEspera + 0.1);
    recoger('derecha');
    expect(estado.cualEscena).toBe('maletin');
  });
  it('las puertas, las luces y las cámaras ya no hacen nada, ni se gasta batería', () => {
    for (const accion of [{ tipo: 'puerta', lado: 'derecha' }, { tipo: 'luz', lado: 'derecha', encendida: true }, { tipo: 'monitor' }]) hacer(estado, null, accion);
    avanzarPartida(estado, 60);
    expect([estado.puertas.derecha, estado.luces.derecha, estado.monitor.abierto, estado.bateria]).toEqual([false, false, false, 100]);
  });
});

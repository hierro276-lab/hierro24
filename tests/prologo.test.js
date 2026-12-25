import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { ESCENAS, NOCHES } from '../src/config.js';
import { TIEMPOS, VOCES, quienHabla } from '../src/guion.js';
import { EFECTOS } from '../src/audio/efectos.js';
import { EJERCICIOS } from '../src/monster/ejercicios.js';
import { caraVaso, formaVaso, puertaLlegada, puertaVaso } from '../src/monster/Prologo.js';
import { Companero } from '../src/world/Companero.js';
import { crearEstado } from '../src/state.js';
import { hacer } from '../src/systems/equipo.js';
import { ponerEscenas } from '../src/systems/escenas.js';
import { avanzarPartida } from '../src/systems/partida.js';
import { MENSAJE_ENCARGADO } from '../src/textos.js';

const AUDIO = 'public/audio/voz';
const PROLOGO = ['vaso', 'llegada', 'charla'];

function verTodas(jugadores, pasar) {
  const estado = crearEstado(1);
  const vistas = [];
  ponerEscenas(estado, NOCHES[0].escena, jugadores);
  for (let i = 0; i < 5000 && (estado.escena || estado.siguen.length); i++) {
    if (vistas.at(-1) !== estado.cualEscena) vistas.push(estado.cualEscena);
    pasar(estado);
  }
  return { estado, vistas };
}

// Segundos que dura un wav, leyendo su cabecera.
function duracion(archivo) {
  const b = readFileSync(archivo);
  for (let p = 12; p < b.length;) {
    const largo = b.readUInt32LE(p + 4);
    if (b.toString('latin1', p, p + 4) === 'data') return largo / b.readUInt32LE(28);
    p += 8 + largo;
  }
  return 0;
}

describe('antes de la primera noche', () => {
  it('solo: el vaso y la llegada. A dos, además, la charla', () => {
    expect(verTodas(1, (e) => avanzarPartida(e, 0.1)).vistas).toEqual(['vaso', 'llegada']);
    expect(verTodas(2, (e) => avanzarPartida(e, 0.1)).vistas).toEqual(PROLOGO);
  });
  it('después empieza la noche desde las 00:00, con toda la batería', () => {
    const { estado } = verTodas(2, (e) => avanzarPartida(e, 0.1));
    expect([estado.segundos, estado.bateria, estado.escena]).toEqual([0, 100, 0]);
    avanzarPartida(estado, 0.5);
    expect(estado.segundos).toBeCloseTo(0.5);
  });
  it('saltar pasa a la siguiente, no a la noche', () => {
    const { vistas } = verTodas(2, (e) => {
      hacer(e, 'derecha', { tipo: 'saltar' });
      avanzarPartida(e, 0.1);
    });
    expect(vistas).toEqual(PROLOGO);
  });
  it('El Chipi empieza normal y el vaso le va cambiando', () => {
    expect(formaVaso(1)).toMatchObject({ ancho: 0, rojo: 0 });
    expect(formaVaso(ESCENAS.vaso.segundos).rojo).toBeGreaterThan(0.5);
    expect(EJERCICIOS.vaso.segundos).toBe(ESCENAS.vaso.segundos);
  });
  it('la puerta de la calle está abierta al llegar y cerrada al final', () => {
    expect([puertaLlegada(1), puertaLlegada(ESCENAS.llegada.segundos)]).toEqual([1, 0]);
  });
});

describe('la transformación', () => {
  const V = TIEMPOS.vaso;
  it('ocurre en orden: bebe, el cliente se va, El Chipi espera y entonces cambia', () => {
    const orden = [V['chi-01'], V.bebe, V['cli-01'], V['chi-02'], V['cli-02'], V.seVa, V.solo, V.hipo, V.raro, V.cambia];
    expect(orden).toEqual(orden.toSorted((a, b) => a - b));
    expect(V.raro - V.solo).toBeGreaterThan(1.5);
  });
  it('tiene su cara y su cuerpo normales hasta que se queda solo', () => {
    for (let s = 0; s <= V.raro; s += 0.02) {
      expect(caraVaso(s)).toBe(1);
      expect(formaVaso(s)).toMatchObject({ ancho: 0, rojo: 0 });
    }
  });
  it('después cambia y ya no vuelve', () => {
    for (let s = V.cambia; s <= V.fin; s += 0.02) expect(caraVaso(s)).toBe(0);
  });
  it('el cliente sale por la puerta, que se cierra antes de que empiece el hipo', () => {
    expect(puertaVaso(V.seVa)).toBe(0);
    expect(puertaVaso(V.seVa + 2.2)).toBe(1);
    expect(puertaVaso(V.solo)).toBe(0);
  });
});

describe('una sola cabeza por persona', () => {
  it('las escenas con personajes esconden al compañero de la recepción', () => {
    for (const cual of PROLOGO) expect(ESCENAS[cual].conPersonajes).toBe(true);
    const companero = new Companero(new Scene());
    companero.poner('derecha');
    const ver = (actuan) => {
      companero.actualizar(crearEstado(1), { giro: 30, inclinacion: 0 }, 0.1, actuan);
      return companero.persona.visible;
    };
    expect([ver(true), ver(false)]).toEqual([false, true]);
  });
});

describe('voces', () => {
  it.each(PROLOGO)('en %s nadie pisa a otro y todas caben', (cual) => {
    const suyas = Object.keys(TIEMPOS[cual]).filter((voz) => VOCES[voz] && voz !== 'uno-02').sort((a, b) => TIEMPOS[cual][a] - TIEMPOS[cual][b]);
    suyas.forEach((voz, i) => {
      const acaba = TIEMPOS[cual][voz] + VOCES[voz].segundos;
      expect(acaba).toBeLessThanOrEqual((TIEMPOS[cual][suyas[i + 1]] ?? TIEMPOS[cual].fin) + 0.01);
    });
  });
  it('la segunda pregunta la hace el compañero, si lo hay', () => {
    const s = TIEMPOS.llegada.pregunta + 0.2;
    expect([quienHabla('llegada', s, false), quienHabla('llegada', s, true)]).toEqual(['uno-02', 'dos-02']);
  });
  it.each(Object.entries(VOCES))('%s está grabada y dura lo que dice el guion', (voz, { segundos }) => {
    expect(duracion(`${AUDIO}/dialogos/${voz}.wav`)).toBeCloseTo(segundos, 1);
  });
  it('hay una grabación por cada norma y ninguna de más', () => {
    MENSAJE_ENCARGADO.forEach((_, i) => expect(existsSync(`${AUDIO}/encargado-0${i + 1}.wav`)).toBe(true));
    expect(existsSync(`${AUDIO}/encargado-10.wav`)).toBe(false);
  });
  it('los ruidos nuevos existen', () => {
    for (const efecto of ['gota', 'vasoRoza', 'vasoRompe']) expect(EFECTOS[efecto]).toBeTypeOf('function');
  });
});

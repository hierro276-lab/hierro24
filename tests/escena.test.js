import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { ASEDIO, ESCAPE, ESCENAS, MALO, NOCHES, RELOJ, ZONAS } from '../src/config.js';
import { crearEstado } from '../src/state.js';
import { EFECTOS } from '../src/audio/efectos.js';
import { EJERCICIOS } from '../src/monster/ejercicios.js';
import { INQUIETO } from '../src/monster/inquieto.js';
import { cambioDeForma } from '../src/monster/Pinchazo.js';
import { adelantar, hacer } from '../src/systems/equipo.js';
import { avanzarPartida } from '../src/systems/partida.js';
import { apuntarSitio } from '../src/systems/escape.js';
import { ponerEscena } from '../src/systems/escenas.js';
import { formaFuriosa } from '../src/monster/Furia.js';
import { dondeVa, formaFinal } from '../src/monster/Huida.js';
import { ventanalBoton, ventanalRotura } from '../src/monster/Ventanal.js';

const SEGUNDOS = ESCENAS.pinchazo.segundos;
function enEscena() {
  const estado = crearEstado(2);
  ponerEscena(estado, 'pinchazo');
  return estado;
}

describe('escena del pinchazo', () => {
  it('mientras dura no corre la noche ni se gasta batería, y luego empieza', () => {
    const estado = enEscena();
    for (let s = 0; s < SEGUNDOS - 0.2; s += 0.1) avanzarPartida(estado, 0.1);
    expect([estado.segundos, estado.bateria]).toEqual([0, 100]);
    avanzarPartida(estado, 0.5);
    expect(estado.escena).toBe(0);
    avanzarPartida(estado, 0.5);
    expect(estado.segundos).toBeCloseTo(0.5);
  });
  it('se puede saltar, pero no tocar nada más', () => {
    const estado = enEscena();
    hacer(estado, null, { tipo: 'puerta', lado: 'derecha' });
    expect(estado.puertas.derecha).toBe(false);
    hacer(estado, 'derecha', { tipo: 'saltar' });
    expect(estado.escena).toBe(0);
  });
  it('jugando dos, el invitado no la acaba por su cuenta', () => {
    const estado = enEscena();
    adelantar(estado, 60);
    expect(estado.escena).toBeGreaterThan(0);
    expect(estado.segundos).toBe(0);
  });
  it('empieza con su cuerpo de siempre y acaba cambiado', () => {
    expect(cambioDeForma(0)).toBe(0);
    expect(cambioDeForma(SEGUNDOS)).toBe(1);
  });
});

describe('nunca se queda quieto', () => {
  const PUESTOS = Object.values(ZONAS).flatMap(({ puestos }) => puestos);
  it('en todos los sitios hace algo', () => {
    for (const { animacion } of PUESTOS) expect(animacion === 'caminar' || animacion in EJERCICIOS).toBe(true);
  });
  // En cada segundo se mueve el cuerpo o alguna mano o pie.
  const puntos = ({ cadera, tronco, brazos, piernas }) => [cadera, new Vector3(0, 0.5, 0).applyQuaternion(tronco), brazos.I.objetivo, brazos.D.objetivo, piernas.I.objetivo, piernas.D.objetivo];
  it.each([...new Set(PUESTOS.map(({ animacion }) => animacion))].filter((a) => a in EJERCICIOS))('%s no para', (nombre) => {
    const { postura, segundos } = EJERCICIOS[nombre];
    for (let s = 0; s < segundos; s += 0.25) {
      const antes = puntos(postura((s / segundos) % 1));
      const recorrido = [0.25, 0.5, 0.75, 1].map((mas) => {
        const luego = puntos(postura(((s + mas) / segundos) % 1));
        return Math.max(...antes.map((p, i) => p.distanceTo(luego[i])));
      });
      expect(Math.max(...recorrido)).toBeGreaterThan(0.01);
    }
  });
  it.each(Object.entries(INQUIETO))('%s se repite sin saltos y suena', (_, { postura, suena }) => {
    const [inicio, final] = [puntos(postura(0)), puntos(postura(0.9999))];
    inicio.forEach((p, i) => expect(p.distanceTo(final[i])).toBeLessThan(0.03));
    if (suena) expect(EFECTOS[suena[0]]).toBeTypeOf('function');
  });
  it('si lo miran mucho rato, le da tiempo a enfurecerse antes del corte', () => {
    expect(MALO.segundosEspasmo).toBeLessThan(MALO.segundosMirandolo);
  });
});

describe('escenas de la última noche', () => {
  const FINAL = RELOJ.horas * RELOJ.segundosPorHora;
  it('al dar las 06:00 huye, se sale andando y solo con el maletín se supera la noche', () => {
    const estado = crearEstado(3);
    estado.segundos = FINAL - 0.05;
    avanzarPartida(estado, 0.1, () => 0.999);
    expect([estado.cualEscena, estado.resultado]).toEqual(['huida', null]);
    avanzarPartida(estado, ESCENAS.huida.segundos + 0.1);
    avanzarPartida(estado, 0.1);
    expect(estado.escape).not.toBeNull();
    expect([estado.puertas.derecha, estado.luces.derecha]).toEqual([false, true]);
    avanzarPartida(estado, 300); // sin prisa: ya no hay peligro
    expect([estado.resultado, estado.ataque]).toEqual([null, null]);
    apuntarSitio(estado, null, ESCAPE.maletin);
    hacer(estado, null, { tipo: 'recoger' });
    avanzarPartida(estado, ESCENAS.maletin.segundos + 0.1);
    avanzarPartida(estado, 0.1);
    expect(estado.resultado).toBe('superada');
  });
  it('las otras noches acaban sin escena', () => {
    const estado = crearEstado(1);
    estado.segundos = FINAL - 0.05;
    avanzarPartida(estado, 0.1, () => 0.999);
    expect(estado.resultado).toBe('superada');
  });
  it('se enfada más con cada aguja y en la huida vuelve a ser el de siempre, sudando', () => {
    const [antes, luego] = [formaFuriosa(1), formaFuriosa(ESCENAS.furia.segundos)];
    expect(luego.rojo).toBeGreaterThan(antes.rojo);
    expect(luego.rojo).toBeCloseTo(NOCHES[2].rojo);
    expect(luego.ancho).toBeCloseTo(NOCHES[2].forma);
    expect(formaFinal(ESCENAS.huida.segundos)).toEqual({ ancho: 0, rojo: 0, sudor: 1 });
  });
  it('sale por la puerta principal y acaba lejos, en la calle', () => {
    const cruza = Array.from({ length: 150 }, (_, i) => dondeVa(i / 10)).find(({ z }) => z < 0);
    expect(cruza.x).toBeGreaterThan(8.9);
    expect(cruza.x).toBeLessThan(10.3);
    expect(dondeVa(ESCENAS.huida.segundos).x).toBeLessThan(-15);
  });
  it('clava todos los tablones, abre la tapa del botón y luego lo rompe todo', () => {
    expect(ventanalBoton(0.1)).toMatchObject({ puestos: 0, tapa: 0 });
    expect(ventanalBoton(8)).toMatchObject({ puestos: ASEDIO.tablones, tapa: 1 });
    expect(ventanalRotura(1).roto).toBeNull();
    expect(ventanalRotura(5).roto).toBeGreaterThan(0);
  });
  it.each(['furia', 'huida'])('%s cabe en su duración y no tiene posturas rotas', (cual) => {
    const { postura, segundos } = EJERCICIOS[cual];
    expect(segundos).toBe(ESCENAS[cual].segundos);
    for (let t = 0; t < 1; t += 0.01) {
      const { cadera, tronco, brazos } = postura(t);
      for (const n of [...cadera.toArray(), ...tronco.toArray(), ...brazos.I.objetivo.toArray(), ...brazos.D.objetivo.toArray()]) expect(Number.isFinite(n)).toBe(true);
    }
  });
});

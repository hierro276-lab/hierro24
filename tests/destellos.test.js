import { beforeEach, describe, expect, it } from 'vitest';
import { DESTELLOS, NOCHES, RELOJ, ZONAS } from '../src/config.js';
import { crearEstado } from '../src/state.js';
import { avanzarPartida, recogerSucesos } from '../src/systems/partida.js';
import { moverA } from '../src/systems/ia.js';
import { avanzarGritos } from '../src/systems/gritos.js';
import { hacer } from '../src/systems/equipo.js';
import { crearAzar } from '../src/world/azar.js';

const PASO = 1 / 60;
const NUNCA = () => 0.999;
let estado;
let sucesos;

beforeEach(() => {
  estado = crearEstado(1);
  sucesos = [];
});

function pasar(segundos, azar = NUNCA) {
  for (let i = 0; i < Math.round(segundos / PASO); i++) {
    avanzarPartida(estado, PASO, azar);
    sucesos.push(...recogerSucesos(estado));
  }
}

// Enciende y apaga `veces`, una cada `cada` segundos.
function parpadear(lado, veces, { cada = 0.3, asiento = null, azar } = {}) {
  for (let i = 0; i < veces; i++) {
    hacer(estado, asiento, { tipo: 'luz', lado, encendida: true });
    pasar(cada / 2, azar);
    hacer(estado, asiento, { tipo: 'luz', lado, encendida: false });
    pasar(cada / 2, azar);
  }
}
const contar = (tipo) => sucesos.filter((s) => s.tipo === tipo).length;

describe.each([1, 2, 3])('parpadear la luz, noche %i', (noche) => {
  const { destellos } = NOCHES[noche - 1];
  describe.each([['puertaIzquierda', 'izquierda'], ['puertaDerecha', 'derecha']])('%s', (zona, lado) => {
    beforeEach(() => {
      estado = crearEstado(noche);
      moverA(estado, zona);
    });
    it('lo ahuyenta con la puerta abierta y casi sin gastar', () => {
      parpadear(lado, destellos);
      expect(sucesos).toContainEqual({ tipo: 'huye', lado });
      expect(estado.malo.zona).toBe('despejada');
      expect(estado.ataque).toBeNull();
      expect(100 - estado.bateria).toBeLessThan(1);
    });
    it('con uno menos no basta', () => {
      parpadear(lado, destellos - 1);
      expect(estado.malo.zona).toBe(zona);
    });
    it('la luz del otro lado no hace nada', () => {
      parpadear(lado === 'derecha' ? 'izquierda' : 'derecha', destellos + 2);
      expect(contar('destello')).toBe(0);
      expect(contar('huye')).toBe(0);
    });
  });
});

describe('reglas del parpadeo', () => {
  it('dejar la luz encendida cuenta como un solo destello', () => {
    moverA(estado, 'puertaDerecha');
    hacer(estado, null, { tipo: 'luz', lado: 'derecha', encendida: true });
    hacer(estado, null, { tipo: 'luz', lado: 'derecha', encendida: true });
    pasar(1);
    expect(contar('destello')).toBe(1);
    expect(estado.malo.zona).toBe('puertaDerecha');
  });
  it('la noche 3 pide seis en dos segundos', () => {
    expect([NOCHES[2].destellos, NOCHES[2].plazo]).toEqual([6, 2]);
    estado = crearEstado(3);
    moverA(estado, 'puertaDerecha');
    estado.malo.espera = 60;
    parpadear('derecha', 9, { cada: 0.42 });
    expect(contar('huye')).toBe(0);
    parpadear('derecha', 6, { cada: 0.3 });
    expect(contar('huye')).toBe(1);
  });
  it('si parpadea despacio, no sirve', () => {
    moverA(estado, 'puertaDerecha');
    estado.malo.espera = 60;
    parpadear('derecha', 6, { cada: DESTELLOS.plazo * 0.6 });
    expect(contar('huye')).toBe(0);
  });
  it('los destellos de antes de que llegue no cuentan', () => {
    parpadear('derecha', 5);
    moverA(estado, 'puertaDerecha');
    parpadear('derecha', NOCHES[0].destellos - 1);
    expect(contar('huye')).toBe(0);
  });
  it('cada destello lo frena justo cuando iba a entrar', () => {
    moverA(estado, 'puertaDerecha');
    estado.malo.espera = 0.1;
    parpadear('derecha', NOCHES[0].destellos);
    expect(estado.ataque).toBeNull();
    expect(contar('huye')).toBe(1);
  });
  it('sale mucho más barato que cerrar la puerta', () => {
    const gastado = (defenderse) => {
      estado = crearEstado(1);
      moverA(estado, 'puertaDerecha');
      defenderse();
      return 100 - estado.bateria;
    };
    const cerrando = gastado(() => {
      hacer(estado, null, { tipo: 'puerta', lado: 'derecha' });
      while (ZONAS[estado.malo.zona].lado) pasar(PASO);
    });
    expect(gastado(() => parpadear('derecha', NOCHES[0].destellos))).toBeLessThan(cerrando / 10);
  });
  it('sin batería o en un apagón no funciona', () => {
    estado.averias.apagon = 5;
    moverA(estado, 'puertaDerecha');
    parpadear('derecha', 5);
    expect(contar('destello')).toBe(0);
  });
  it('jugando dos, cada uno ahuyenta solo en su puerta', () => {
    moverA(estado, 'puertaDerecha');
    parpadear('derecha', 5, { asiento: 'izquierda' });
    expect(contar('destello')).toBe(0);
    parpadear('derecha', 3, { asiento: 'derecha' });
    expect(contar('huye')).toBe(1);
  });
  it('en el asedio también se va, con la puerta abierta', () => {
    const azar = crearAzar(8);
    estado = crearEstado(3);
    estado.averias.apagones = [];
    NOCHES[2].carrera.probabilidad = 0;
    estado.segundos = NOCHES[2].asedio * RELOJ.segundosPorHora;
    for (let i = 0; i < 9000 && estado.asedio.fase !== 'puerta'; i++) pasar(PASO, azar);
    parpadear(ZONAS[estado.malo.zona].lado, NOCHES[2].destellos, { azar });
    NOCHES[2].carrera.probabilidad = 0.3;
    expect(contar('huye')).toBe(1);
    expect(estado.ataque).toBeNull();
  });
});

describe.each([1, 2, 3])('cuando viene corriendo, noche %i', (noche) => {
  beforeEach(() => {
    estado = crearEstado(noche);
    moverA(estado, 'puertaDerecha', NUNCA, true);
  });
  it('avisa, y la luz no lo para: entra', () => {
    parpadear('derecha', 10, { cada: 0.2 });
    expect(contar('carrera')).toBe(1);
    expect(contar('niLuz')).toBe(10);
    pasar(6);
    expect(contar('huye')).toBe(0);
    expect(estado.ataque.lado).toBe('derecha');
  });
  it('con la puerta cerrada da un solo golpe y se va', () => {
    hacer(estado, null, { tipo: 'puerta', lado: 'derecha' });
    pasar(6.5);
    expect(estado.ataque).toBeNull();
    expect(sucesos.filter(({ tipo }) => tipo === 'golpe')).toEqual([{ tipo: 'golpe', lado: 'derecha', uno: true }]);
    expect(estado.malo.zona).toBe('despejada');
  });
});

describe('gritos', () => {
  const gritosDe = (noche) => {
    let total = 0;
    for (let semilla = 1; semilla < 6; semilla++) {
      const azar = crearAzar(semilla);
      estado = crearEstado(noche);
      estado.segundos = 0;
      sucesos = [];
      moverA(estado, 'despejada', azar);
      for (let i = 0; i < 90 * 60; i++) {
        avanzarGritos(estado, PASO, azar);
        sucesos.push(...recogerSucesos(estado));
      }
      total += contar('grito');
    }
    return total;
  };
  it('cada noche grita más', () => {
    const [una, dos, tres] = [1, 2, 3].map(gritosDe);
    expect(una).toBeGreaterThan(0);
    expect(dos).toBeGreaterThan(una);
    expect(tres).toBeGreaterThan(dos);
  });
});

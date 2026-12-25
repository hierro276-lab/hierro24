import { describe, expect, it } from 'vitest';
import { CAMARAS, MIEDO, RECEPCION, RELOJ, SALA, ZONAS } from '../src/config.js';
import { crearEstado } from '../src/state.js';
import { recogerSucesos } from '../src/systems/partida.js';
import { avanzarMiedo, oirDesde } from '../src/systems/miedo.js';
import { mezclar } from '../src/systems/mezcla.js';
import { Cambios } from '../src/audio/Cambios.js';
import { EFECTOS } from '../src/audio/efectos.js';
import { crearAzar } from '../src/world/azar.js';

function noche(numero, semilla, zona = 'wc') {
  const estado = crearEstado(numero);
  estado.malo.zona = zona;
  const azar = crearAzar(semilla);
  const lista = [];
  for (let s = 0; s < RELOJ.horas * RELOJ.segundosPorHora; s += 0.1) {
    estado.segundos = s;
    avanzarMiedo(estado, 0.1, azar);
    lista.push(...recogerSucesos(estado));
  }
  return lista;
}

describe('ruidos que engañan', () => {
  it('nunca suenan con El Chipi en una puerta', () => {
    expect(noche(2, 4, 'puertaDerecha').filter(({ tipo }) => tipo === 'lejano')).toEqual([]);
  });
  it('no se repiten seguidos', () => {
    for (const n of [1, 2, 3]) {
      const sonidos = noche(n, n * 9).filter(({ tipo }) => tipo === 'lejano').map(({ sonido }) => sonido);
      expect(sonidos.length).toBeGreaterThan(4);
      sonidos.forEach((sonido, i) => expect(sonido).not.toBe(sonidos[i - 1]));
    }
  });
  it('vienen de la sala, no de las puertas, y existen', () => {
    for (const { sonidos } of MIEDO.lejanos) {
      for (const sonido of sonidos) {
        const [x, z] = MIEDO.origen[sonido];
        expect(EFECTOS[sonido]).toBeTypeOf('function');
        expect(x).toBeLessThan(RECEPCION.x1);
        expect(z).toBeLessThan(SALA.largo);
      }
    }
  });
  it('el sonido de cada zona existe', () => {
    for (const { sonido } of Object.values(ZONAS)) if (sonido) expect(EFECTOS[sonido]).toBeTypeOf('function');
  });
});

describe('sucesos sin peligro', () => {
  it('hay dos por noche como mucho, y distintos', () => {
    for (let semilla = 1; semilla < 25; semilla++) {
      const cuales = noche(1, semilla).filter(({ tipo }) => tipo === 'suceso').map(({ cual }) => cual);
      expect(cuales).toHaveLength(2);
      expect(cuales[0]).not.toBe(cuales[1]);
    }
  });
});

describe('de dónde viene cada sonido', () => {
  it('la puerta derecha suena a la derecha y la izquierda a la izquierda', () => {
    const [derecha, izquierda] = ['puertaDerecha', 'puertaIzquierda'].map((zona) => {
      const { x, z } = ZONAS[zona].puestos[0];
      return oirDesde(x, z).lado;
    });
    expect(derecha).toBeGreaterThan(0.7);
    expect(izquierda).toBeLessThan(-0.7);
  });
});

describe('respiración y latido', () => {
  const con = (zona, abierto = false, bateria = 100) => {
    const estado = crearEstado(1);
    estado.malo.zona = zona;
    estado.monitor.abierto = abierto;
    estado.bateria = bateria;
    return mezclar(estado, 'juego');
  };
  it('deja de respirar cuando abres las cámaras', () => {
    expect(con('mancuernas').respiracion).toBeGreaterThan(0);
    expect(con('mancuernas', true).respiracion).toBe(0);
  });
  it('el corazón se oye en las puertas y con poca batería', () => {
    expect(con('wc').latido).toBe(0);
    expect(con('puertaDerecha').latido).toBeGreaterThan(0.5);
    expect(con('wc', false, 5).latido).toBeGreaterThan(0.5);
  });
});

describe('cambios que suenan', () => {
  it('avisa una sola vez de cada puerta, luz y cámara', () => {
    const estado = crearEstado(1);
    const cambios = new Cambios();
    cambios.reiniciar(estado);
    estado.puertas.derecha = estado.luces.izquierda = true;
    expect(cambios.mirar(estado)).toEqual([{ que: 'luz', lado: 'izquierda' }, { que: 'puertaCierra', lado: 'derecha' }]);
    expect(cambios.mirar(estado)).toEqual([]);
    estado.monitor.abierto = true;
    expect(cambios.mirar(estado)).toEqual([{ que: 'monitorAbre' }]);
    estado.monitor.camara = CAMARAS.length;
    expect(cambios.mirar(estado)).toEqual([{ que: 'camara' }]);
  });
});

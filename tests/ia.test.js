import { beforeEach, describe, expect, it } from 'vitest';
import { MALO, NOCHES, RELOJ, ZONAS } from '../src/config.js';
import { crearEstado } from '../src/state.js';
import { avanzarPartida, recogerSucesos } from '../src/systems/partida.js';
import { avanzarMalo, moverA } from '../src/systems/ia.js';
import { costeDeGolpe, nivelMalo, segundosEnPuerta, segundosEntreIntentos } from '../src/systems/dificultad.js';
import { alternarMonitor, camaraCortada, elegirCamara } from '../src/systems/camaras.js';
import { alternarPuerta } from '../src/systems/puertas.js';
import { crearAzar } from '../src/world/azar.js';

const PASO = 1 / 30;
const SIEMPRE = () => 0;        // el dado siempre sale bien para el malo
const NUNCA = () => 0.999;
let estado;
beforeEach(() => { estado = crearEstado(2); }); // con los tiempos normales

function pasar(segundos, azar) {
  for (let i = 0; i < Math.round(segundos / PASO); i++) avanzarMalo(estado, PASO, azar);
}

function mirar(camara) {
  alternarMonitor(estado);
  elegirCamara(estado, camara);
}

const tipos = () => recogerSucesos(estado).map(({ tipo }) => tipo);

describe('rutas', () => {
  it('empieza en el WC', () => expect(estado.malo.zona).toBe('wc'));

  it('solo usa rutas permitidas, en miles de movimientos', () => {
    const azar = crearAzar(5);
    const usadas = new Set();
    for (let i = 0; i < 60000; i++) {
      if (i % 3000 === 0) estado = crearEstado(3); // al WC solo se vuelve empezando otra noche
      // Puertas cerradas a veces, para probar también la vuelta
      if (i % 200 === 0) estado.puertas.derecha = estado.puertas.izquierda = azar() < 0.7;
      const antes = estado.malo.zona;
      avanzarMalo(estado, 0.5, azar);
      estado.bateria = 100;
      estado.ataque = null;
      const despues = estado.malo.zona;
      if (antes === despues) continue;
      const permitidas = ZONAS[antes].lado ? [MALO.zonaTrasGolpear] : ZONAS[antes].destinos;
      expect(permitidas).toContain(despues);
      usadas.add(`${antes}-${despues}`);
    }
    const posibles = Object.values(ZONAS).reduce((n, z) => n + (z.lado === 'ventana' ? 0 : z.destinos?.length ?? 1), 0);
    expect(usadas.size).toBe(posibles); // y las usa todas
  });

  it('no se mueve si no le sale el dado', () => {
    pasar(120, NUNCA);
    expect(estado.malo.zona).toBe('wc');
  });
});

describe('mirarlo por cámara', () => {
  it('no se mueve mientras lo miro', () => {
    mirar(6);
    estado.malo.intento = 1;
    pasar(5.5, SIEMPRE);
    expect(estado.malo.zona).toBe('wc');
  });
  it('mirar otra cámara no lo para', () => {
    mirar(1);
    estado.malo.intento = 1;
    pasar(2, SIEMPRE);
    expect(estado.malo.zona).not.toBe('wc');
  });
  it('tras 6 segundos seguidos corta la cámara 4 segundos y queda libre', () => {
    mirar(6);
    estado.malo.intento = 1;
    pasar(5.9, SIEMPRE);
    expect(estado.malo.zona).toBe('wc');
    pasar(0.2, SIEMPRE);
    expect(camaraCortada(estado, 6)).toBe(true);
    expect(estado.malo.zona).not.toBe('wc');
    avanzarPartida(estado, 4.1, NUNCA);
    expect(camaraCortada(estado, 6)).toBe(false);
  });
  it('si dejo de mirar, la cuenta empieza de cero', () => {
    mirar(6);
    pasar(5, NUNCA);
    elegirCamara(estado, 1);
    pasar(0.5, NUNCA);
    elegirCamara(estado, 6);
    pasar(5, NUNCA);
    expect(camaraCortada(estado, 6)).toBe(false);
  });
  it('el espasmo sale una vez por noche como mucho', () => {
    mirar(6);
    for (let i = 0; i < 5; i++) {
      pasar(7, NUNCA);
      estado.monitor.cortes = {};
    }
    expect(tipos().filter((t) => t === 'espasmo')).toHaveLength(1);
  });
});

describe.each([['puertaDerecha', 'derecha'], ['puertaIzquierda', 'izquierda']])('%s', (zona, lado) => {
  it('avisa con pasos en el lado correcto al llegar', () => {
    moverA(estado, zona);
    expect(recogerSucesos(estado)).toContainEqual({ tipo: 'pasos', lado });
  });
  it('una puerta cerrada lo echa, y cuesta algo de batería', () => {
    alternarPuerta(estado, lado);
    moverA(estado, zona);
    pasar(segundosEnPuerta(estado) + 0.1, NUNCA);
    expect(estado.malo.zona).toBe('despejada');
    expect(estado.ataque).toBeNull();
    expect(estado.bateria).toBe(100 - costeDeGolpe(estado));
    expect(tipos()).toContain('golpe');
  });
  it('si está abierta al acabar la espera, ataca', () => {
    moverA(estado, zona);
    pasar(segundosEnPuerta(estado) - 0.5, NUNCA);
    expect(estado.ataque).toBeNull();
    pasar(0.6, NUNCA);
    expect(estado.ataque.lado).toBe(lado);
  });
  it('cerrar la otra puerta no sirve', () => {
    alternarPuerta(estado, lado === 'derecha' ? 'izquierda' : 'derecha');
    moverA(estado, zona);
    pasar(segundosEnPuerta(estado) + 0.1, NUNCA);
    expect(estado.ataque).not.toBeNull();
  });
});

describe('ataque', () => {
  it('cierra el monitor, para el reloj y acaba en derrota', () => {
    moverA(estado, 'puertaDerecha');
    mirar(1);
    avanzarPartida(estado, 8.1, NUNCA);
    const hora = estado.segundos;
    expect(estado.monitor.abierto).toBe(false);
    alternarMonitor(estado);
    alternarPuerta(estado, 'derecha');
    expect(estado.monitor.abierto || estado.puertas.derecha).toBe(false);
    avanzarPartida(estado, MALO.segundosAtaque, NUNCA);
    expect(estado.resultado).toBe('derrota');
    expect(estado.segundos).toBe(hora);
  });
  it.each([[() => 0, 9], [NUNCA, 20]])('sin batería ataca entre 9 y 20 segundos después', (azar, limite) => {
    estado.sinBateria = true;
    pasar(limite - 0.2, azar);
    expect(estado.ataque).toBeNull();
    pasar(0.4, azar);
    expect(estado.ataque).not.toBeNull();
    expect(tipos().slice(0, 4)).toEqual(['silbato', 'musica', 'silencio', 'ataque']);
  });
});

describe('dificultad', () => {
  it('cada hora empieza con el nivel de la tabla', () => {
    NOCHES.forEach(({ niveles }, n) => niveles.forEach((nivel, hora) => {
      const e = crearEstado(n + 1);
      e.segundos = hora * RELOJ.segundosPorHora;
      expect(nivelMalo(e)).toBeCloseTo(nivel);
    }));
  });
  it('la noche se complica sin bajar nunca y sin saltos', () => {
    let [nivel, intento, espera] = [0, Infinity, Infinity];
    estado = crearEstado(1);
    for (let s = 0; s <= RELOJ.horas * RELOJ.segundosPorHora; s++) {
      estado.segundos = s;
      expect(nivelMalo(estado) - nivel).toBeGreaterThanOrEqual(0);
      expect(nivelMalo(estado) - nivel).toBeLessThan(0.25);
      expect(segundosEntreIntentos(estado)).toBeLessThan(intento);
      expect(segundosEnPuerta(estado)).toBeLessThan(espera);
      [nivel, intento, espera] = [nivelMalo(estado), segundosEntreIntentos(estado), segundosEnPuerta(estado)];
    }
    expect([nivel, intento, espera]).toEqual([19, 3.2, 5]);
  });
});

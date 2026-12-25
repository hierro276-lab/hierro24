import { beforeEach, describe, expect, it } from 'vitest';
import { crearEstado } from '../src/state.js';
import { avanzarPartida } from '../src/systems/partida.js';
import { horaActual, saltarHora, textoHora } from '../src/systems/reloj.js';
import { aparatosEncendidos, gastoPorSegundo } from '../src/systems/bateria.js';
import { alternarPuerta, ponerLuz } from '../src/systems/puertas.js';
import { alternarMonitor, elegirCamara } from '../src/systems/camaras.js';

// Con un 20 en el dado, el malo nunca se mueve: aquí solo se prueba lo demás.
const QUIETO = () => 0.999;

let estado;
beforeEach(() => { estado = crearEstado(); });

// Avanza a 60 pasos por segundo, como en el juego.
function jugar(segundos) {
  for (let i = 0; i < Math.round(segundos * 60); i++) avanzarPartida(estado, 1 / 60, QUIETO);
}

function encenderTodo() {
  for (const lado of ['izquierda', 'derecha']) {
    alternarPuerta(estado, lado);
    ponerLuz(estado, lado, true);
  }
  alternarMonitor(estado);
}

describe('reloj', () => {
  it('empieza a las 00:00', () => expect(textoHora(estado)).toBe('00:00'));
  it('cada hora dura 1 minuto', () => {
    avanzarPartida(estado, 59.9, QUIETO);
    expect(horaActual(estado)).toBe(0);
    avanzarPartida(estado, 0.1, QUIETO);
    expect(textoHora(estado)).toBe('01:00');
  });
  it('muestra también los minutos', () => {
    avanzarPartida(estado, 60 * 2.5, QUIETO);
    expect(textoHora(estado)).toBe('02:30');
  });
  it('la noche se supera a las 06:00, a los 6 minutos', () => {
    jugar(359);
    expect(estado.resultado).toBeNull();
    jugar(1.1);
    expect(estado.resultado).toBe('superada');
    expect(textoHora(estado)).toBe('06:00');
  });
  it('se para al terminar', () => {
    avanzarPartida(estado, 1000, QUIETO);
    const bateria = estado.bateria;
    avanzarPartida(estado, 1000, QUIETO);
    expect(textoHora(estado)).toBe('06:00');
    expect(estado.bateria).toBe(bateria);
  });
  it('en debug salta a la hora en punto siguiente', () => {
    avanzarPartida(estado, 65, QUIETO);
    saltarHora(estado);
    expect(textoHora(estado)).toBe('02:00');
  });
});

describe('batería', () => {
  it('gasta 0,12 % por segundo sin usar nada', () => {
    jugar(100);
    expect(estado.bateria).toBeCloseTo(88);
  });
  it('sin usar nada sobra batería al final de la noche', () => {
    jugar(359);
    expect(estado.bateria).toBeCloseTo(100 - 359 * 0.12);
  });
  it('suma el gasto de cada aparato', () => {
    alternarPuerta(estado, 'izquierda');
    expect(gastoPorSegundo(estado)).toBeCloseTo(0.36);
    ponerLuz(estado, 'derecha', true);
    expect(gastoPorSegundo(estado)).toBeCloseTo(0.6);
    alternarMonitor(estado);
    expect(gastoPorSegundo(estado)).toBeCloseTo(0.77);
    expect(aparatosEncendidos(estado)).toBe(3);
  });
  it('con todo encendido se acaba antes de las 03:00', () => {
    encenderTodo();
    jugar(175);
    expect(estado.sinBateria).toBe(true);
    expect(estado.bateria).toBe(0);
  });
  it('al acabarse abre las puertas y apaga todo', () => {
    encenderTodo();
    jugar(300);
    expect(estado.puertas).toEqual({ izquierda: false, derecha: false });
    expect(estado.luces).toEqual({ izquierda: false, derecha: false, ventana: false });
    expect(estado.monitor.abierto).toBe(false);
  });
  it('sin batería ya no funciona nada', () => {
    encenderTodo();
    jugar(300);
    encenderTodo();
    expect(aparatosEncendidos(estado)).toBe(0);
  });
  it('si dan las 06:00 antes del ataque a oscuras, se salva', () => {
    jugar(350);
    estado.bateria = 0.01;
    jugar(11);
    expect(estado.sinBateria).toBe(true);
    expect(estado.resultado).toBe('superada');
  });
});

describe('monitor', () => {
  it('solo cambia de cámara si está abierto', () => {
    elegirCamara(estado, 4);
    expect(estado.monitor.camara).toBe(1);
    alternarMonitor(estado);
    elegirCamara(estado, 4);
    expect(estado.monitor.camara).toBe(4);
  });
  it('no acepta cámaras que no existen', () => {
    alternarMonitor(estado);
    elegirCamara(estado, 7);
    elegirCamara(estado, 0);
    expect(estado.monitor.camara).toBe(1);
  });
  it('recuerda la última cámara al cerrarlo', () => {
    alternarMonitor(estado);
    elegirCamara(estado, 3);
    alternarMonitor(estado);
    alternarMonitor(estado);
    expect(estado.monitor.camara).toBe(3);
  });
});

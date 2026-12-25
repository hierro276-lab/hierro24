import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { ASEDIO, ESCENAS, NOCHES, RELOJ, ZONAS } from '../src/config.js';
import { crearEstado } from '../src/state.js';
import { avanzarPartida, recogerSucesos } from '../src/systems/partida.js';
import { hacer } from '../src/systems/equipo.js';
import { alternarMonitor } from '../src/systems/camaras.js';
import { crearAzar } from '../src/world/azar.js';

const PASO = 1 / 30;
let estado;
let azar;
let sucesos;

const { probabilidad } = NOCHES[2].carrera;
afterEach(() => { NOCHES[2].carrera.probabilidad = probabilidad; });

beforeEach(() => {
  estado = crearEstado(3);
  estado.segundos = NOCHES[2].asedio * RELOJ.segundosPorHora;
  estado.averias.apagones = [];
  NOCHES[2].carrera.probabilidad = 0; // las carreras tienen sus propias pruebas
  azar = crearAzar(8);
  sucesos = [];
});

function pasar(segundos, hacer = () => {}) {
  for (let t = 0; t < segundos && !estado.resultado; t += PASO) {
    avanzarPartida(estado, PASO, azar);
    const nuevos = recogerSucesos(estado);
    sucesos.push(...nuevos);
    hacer(nuevos);
    estado.bateria = 100;
  }
}
const hasta = (fase) => { for (let i = 0; i < 20000 && estado.asedio.fase !== fase; i++) pasar(PASO, defender); };
const ladoReal = () => ZONAS[estado.malo.zona].lado;

// Cierra la puerta buena y le da con la luz.
function defender() {
  if (estado.asedio.fase === 'escucha') return;
  for (const lado of ['izquierda', 'derecha']) estado.puertas[lado] = estado.luces[lado] = ladoReal() === lado;
}

describe('asedio de la última noche', () => {
  it('no ocurre en las otras noches ni antes de su hora', () => {
    for (const [noche, hora] of [[1, 3], [2, 5], [3, NOCHES[2].asedio - 0.1]]) {
      const otro = crearEstado(noche);
      otro.segundos = hora * RELOJ.segundosPorHora;
      avanzarPartida(otro, PASO, () => 0.999);
      expect(otro.asedio.fase).toBeNull();
    }
  });
  it('clava todos los tablones y deja sin cámaras el resto de la noche', () => {
    alternarMonitor(estado);
    pasar(0.1);
    expect(estado.cualEscena).toBe('boton');
    expect(estado.asedio.sinCamaras).toBe(false);
    pasar(ESCENAS.boton.segundos + 0.2);
    expect(estado.asedio).toMatchObject({ tablones: ASEDIO.tablones, sinCamaras: true, boton: true });
    expect(estado.monitor.abierto).toBe(false);
    alternarMonitor(estado);
    expect(estado.monitor.abierto).toBe(false);
  });
  it('el sonido siempre dice la verdad, aunque el texto mienta', () => {
    pasar(250, (nuevos) => {
      for (const s of nuevos) if (s.tipo === 'pasos') expect(s.lado).toBe(ladoReal());
      defender();
    });
    const pasos = sucesos.filter(({ tipo }) => tipo === 'pasos');
    expect(pasos.some(({ lado, seVe }) => lado !== seVe)).toBe(true);
    expect(pasos.some(({ lado, seVe }) => lado === seVe)).toBe(true);
  });
  it('se le echa cerrando su puerta y dándole con la luz', () => {
    hasta('puerta');
    const lado = ladoReal();
    for (let t = 0; t < ASEDIO.segundosLuz + 0.2 && estado.asedio.fase === 'puerta'; t += PASO) pasar(PASO, defender);
    expect(sucesos).toContainEqual({ tipo: 'huye', lado });
    expect(estado.ataque).toBeNull();
  });
  it('con la puerta cerrada pero sin luz, no se va', () => {
    hasta('puerta');
    estado.puertas.izquierda = estado.puertas.derecha = true;
    estado.luces.izquierda = estado.luces.derecha = false;
    pasar(12);
    expect(estado.asedio.fase).toBe('puerta');
    expect(sucesos.filter(({ tipo }) => tipo === 'golpe').length).toBeGreaterThan(1);
  });
  it('la luz con la puerta abierta no sirve: entra', () => {
    hasta('puerta');
    estado.puertas.izquierda = estado.puertas.derecha = false;
    estado.luces.izquierda = estado.luces.derecha = true;
    pasar(ASEDIO.segundosEnPuerta[0] + 0.2);
    expect(estado.ataque).not.toBeNull();
  });
  it('si escucha y no tocas nada, se va; si haces ruido, va a por ti', () => {
    hasta('escucha');
    pasar(ASEDIO.segundosEscucha[1] + 0.1);
    expect(estado.asedio.fase).not.toBe('escucha');
    expect(sucesos.at(-1).tipo).not.toBe('teOye');
    hasta('escucha');
    pasar(ASEDIO.segundosGracia + 0.2);
    estado.puertas.derecha = !estado.puertas.derecha;
    pasar(0.1);
    expect(sucesos.some(({ tipo }) => tipo === 'teOye')).toBe(true);
    expect(estado.asedio.fase).toBe('puerta');
  });
  it('mientras escucha, el foco del botón rojo lo echa', () => {
    hasta('escucha');
    parpadearFoco(NOCHES[2].destellos);
    expect(sucesos).toContainEqual({ tipo: 'huye', lado: 'ventana' });
    expect(estado.asedio.fase).toBe('lejos');
  });
});

function parpadearFoco(veces) {
  for (let i = 0; i < veces; i++) {
    for (const encendida of [true, false]) {
      hacer(estado, 'derecha', { tipo: 'luz', lado: 'ventana', encendida });
      pasar(0.1);
    }
  }
}

describe('ventanal roto', () => {
  beforeEach(() => {
    pasar(ESCENAS.boton.segundos + 0.3, defender);
    estado.segundos = ASEDIO.rotura * RELOJ.segundosPorHora;
    hasta('rompiendo');
  });
  const hastaVentana = () => { for (let i = 0; i < 60000 && estado.malo.zona !== 'ventana' && !estado.resultado; i++) pasar(PASO, defender); };

  it('a las 03:00 lo rompe y desde entonces también entra por ahí', () => {
    expect(estado.cualEscena).toBe('rotura');
    pasar(ESCENAS.rotura.segundos + 0.2);
    expect(estado.asedio.roto).toBe(true);
    hastaVentana();
    expect(estado.malo.zona).toBe('ventana');
    pasar(ASEDIO.segundosEnPuerta[0] + 0.2);
    expect(estado.ataque.lado).toBe('ventana');
  });
  it('las puertas no sirven ahí, pero el foco sí', () => {
    hastaVentana();
    estado.puertas.izquierda = estado.puertas.derecha = true;
    parpadearFoco(NOCHES[2].destellos);
    expect(estado.ataque).toBeNull();
    expect(estado.malo.zona).toBe('despejada');
  });
});

it('el botón rojo no hace nada hasta que se descubre', () => {
  const otro = crearEstado(3);
  hacer(otro, null, { tipo: 'luz', lado: 'ventana', encendida: true });
  hacer(otro, null, { tipo: 'puerta', lado: 'ventana' });
  expect(otro.luces.ventana).toBe(false);
  expect(otro.puertas).toEqual({ izquierda: false, derecha: false });
});

// Música del gimnasio de madrugada. Son tres capas de distinta duración, así que casi
// nunca coinciden igual: un ritmo que parece venir de otra sala, un piano roto que intenta
// tocar la canción de la clase y unas cuerdas que rozan. Es original del juego.
import { crearAzar } from '../world/azar.js';

const MUESTRAS = 32000;
const LA = 440;
const PULSO = 60 / 66; // segundos por golpe: lento, como un corazón
const PARCIALES_PIANO = 7;
const DUREZA = 0.0007; // cuánto se separan los armónicos: más alto, más metálico y roto

const _ = null;
// Notas del piano: [semitonos desde el la, golpes hasta la siguiente].
const PIANO = [
  [0, 1], [3, 1], [0, 1.5], [7, 0.5], [6, 4],
  [0, 1], [3, 1], [0, 1.5], [8, 0.5], [7, 2.5], [6, 3.5],
  [_, 2], [12, 1.5], [11, 1.5], [8, 2], [6, 5],
  [0, 1], [3, 1], [0, 1.5], [7, 0.5], [6, 1], [6, 1.2], [6, 1.5], [6, 5],
  [-11, 3], [1, 0.4], [0, 6], [_, 4],
];
// Cada acorde de cuerdas: segundo en que entra, duración, voces y cuánto resbala (semitonos).
const CUERDAS = [
  { entra: 1, dura: 15, voces: [-24, -12, -11, -5], resbala: 0 },
  { entra: 13, dura: 14, voces: [-23, -12, -6, 1], resbala: -1 },
  { entra: 29, dura: 11, voces: [-24, -13, -12, 0, 1], resbala: 1 },
  { entra: 41, dura: 12, voces: [-29, -17, -6, -5], resbala: -2 },
];

const frecuencia = (semitonos) => LA * 2 ** (semitonos / 12);

export function crearRuido(ctx, segundos) {
  const ruido = ctx.createBuffer(1, Math.floor(ctx.sampleRate * segundos), ctx.sampleRate);
  const datos = ruido.getChannelData(0);
  for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;
  return ruido;
}

function filtrar(ctx, destino, type, hercios) {
  const filtro = ctx.createBiquadFilter();
  filtro.type = type;
  filtro.frequency.value = hercios;
  filtro.connect(destino);
  return filtro;
}

function sobre(ctx, destino, cuando, volumen, ataque, duracion) {
  const ganancia = ctx.createGain();
  ganancia.gain.setValueAtTime(0, cuando);
  ganancia.gain.linearRampToValueAtTime(volumen, cuando + ataque);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, cuando + duracion);
  ganancia.connect(destino);
  return ganancia;
}

function tono(ctx, destino, hercios, cuando, duracion, tipo = 'sine') {
  const oscilador = ctx.createOscillator();
  oscilador.type = tipo;
  oscilador.frequency.value = hercios;
  oscilador.connect(destino);
  oscilador.start(cuando);
  oscilador.stop(cuando + duracion);
  return oscilador;
}

function soplo(ctx, destino, ruido, cuando, duracion, azar) {
  const fuente = ctx.createBufferSource();
  fuente.buffer = ruido;
  fuente.loop = true;
  fuente.connect(destino);
  fuente.start(cuando, azar());
  fuente.stop(cuando + duracion);
}

// --- Ritmo: solo atraviesan la pared los graves ---

function golpeGrave(ctx, destino, cuando, fuerza) {
  const oscilador = tono(ctx, sobre(ctx, destino, cuando, fuerza, 0.008, 0.5), 82, cuando, 0.5);
  oscilador.frequency.exponentialRampToValueAtTime(38, cuando + 0.16);
}

function tocarRitmo(ctx, segundos, azar) {
  const pared = filtrar(ctx, ctx.destination, 'lowpass', 210);
  const golpes = Math.floor(segundos / PULSO);
  for (let i = 0; i < golpes; i++) {
    if (i % 24 >= 20) continue; // de vez en cuando se calla, y se echa de menos
    const cuando = i * PULSO + 0.02 + azar() * 0.02;
    golpeGrave(ctx, pared, cuando, 0.8);
    golpeGrave(ctx, pared, cuando + 0.27, 0.35 + azar() * 0.15);
    if (i % 8 === 6) tono(ctx, sobre(ctx, pared, cuando, 0.4, 0.3, PULSO * 2), frecuencia(i % 16 === 6 ? -36 : -35), cuando, PULSO * 2, 'sawtooth');
  }
}

// --- Piano: cada tecla está desafinada a su manera, y siempre igual ---

const desafinado = (semitonos) => Math.sin(semitonos * 12.9898) * 22;

function teclaPiano(ctx, destino, ruido, { semitonos, cuando, fuerza, azar }) {
  const base = frecuencia(semitonos) * 2 ** (desafinado(semitonos) / 1200);
  for (let n = 1; n <= PARCIALES_PIANO; n++) {
    const hercios = base * n * Math.sqrt(1 + DUREZA * n * n);
    const duracion = 4.2 / (1 + n * 0.55);
    const salida = sobre(ctx, destino, cuando, (fuerza * 0.2) / n ** 1.25, 0.003, duracion);
    tono(ctx, salida, hercios, cuando, duracion);
    tono(ctx, salida, hercios * 1.0045, cuando, duracion); // segunda cuerda, floja
  }
  const macillo = filtrar(ctx, sobre(ctx, destino, cuando, fuerza * 0.12, 0.001, 0.07), 'bandpass', 900);
  soplo(ctx, macillo, ruido, cuando, 0.07, azar);
}

function tocarPiano(ctx, segundos, azar) {
  const ruido = crearRuido(ctx, 2);
  let cuando = 0.5;
  for (const [semitonos, golpes] of PIANO) {
    if (semitonos !== null) {
      // Nadie toca clavado: cada nota llega un poco tarde y con distinta fuerza.
      teclaPiano(ctx, ctx.destination, ruido, { semitonos, cuando: cuando + azar() * 0.09, fuerza: 0.55 + azar() * 0.45, azar });
    }
    cuando += golpes * PULSO * (0.96 + azar() * 0.1);
  }
}

// --- Cuerdas: entran sin que se note y resbalan hacia donde no deben ---

function vozCuerda(ctx, destino, semitonos, { entra, dura, resbala }, azar) {
  const ganancia = ctx.createGain();
  ganancia.gain.setValueAtTime(0, entra);
  ganancia.gain.linearRampToValueAtTime(0.1, entra + dura * 0.6);
  ganancia.gain.linearRampToValueAtTime(0, entra + dura);
  ganancia.connect(destino);
  for (const separacion of [-8, 7]) {
    const oscilador = tono(ctx, ganancia, frecuencia(semitonos), entra, dura, 'sawtooth');
    oscilador.detune.setValueAtTime(separacion + azar() * 10, entra);
    oscilador.detune.setValueAtTime(separacion, entra + dura * 0.45);
    oscilador.detune.linearRampToValueAtTime(separacion + resbala * 100, entra + dura);
    const vibrato = ctx.createGain();
    vibrato.gain.value = 9;
    vibrato.connect(oscilador.detune);
    tono(ctx, vibrato, 3.6 + azar() * 1.8, entra, dura);
  }
}

// Aire que crece como si algo se acercara y se corta en seco.
function acercarse(ctx, destino, ruido, hasta, azar) {
  const dura = 5;
  const ganancia = ctx.createGain();
  ganancia.gain.setValueAtTime(0.0005, hasta - dura);
  ganancia.gain.exponentialRampToValueAtTime(0.5, hasta - 0.03);
  ganancia.gain.linearRampToValueAtTime(0, hasta);
  ganancia.connect(destino);
  const filtro = filtrar(ctx, ganancia, 'bandpass', 260);
  filtro.Q.value = 2.5;
  filtro.frequency.linearRampToValueAtTime(700, hasta);
  soplo(ctx, filtro, ruido, hasta - dura, dura, azar);
}

function tocarCuerdas(ctx, segundos, azar) {
  const apagadas = filtrar(ctx, ctx.destination, 'lowpass', 850);
  for (const acorde of CUERDAS) for (const voz of acorde.voces) vozCuerda(ctx, apagadas, voz, acorde, azar);
  const ruido = crearRuido(ctx, 2);
  for (const hasta of [12.8, 40.6]) acercarse(ctx, ctx.destination, ruido, hasta, azar);
}

// Duraciones que no encajan entre sí, para que la mezcla cambie siempre.
const CAPAS = {
  ritmo: { segundos: PULSO * 48, tocar: tocarRitmo },
  piano: { segundos: 62, tocar: tocarPiano },
  cuerdas: { segundos: 57, tocar: tocarCuerdas },
};

async function componerCapa({ segundos, tocar }, i) {
  const ctx = new OfflineAudioContext(1, Math.round(segundos * MUESTRAS), MUESTRAS);
  tocar(ctx, segundos, crearAzar(24 + i));
  return ctx.startRendering();
}

export async function componerMusica() {
  const buffers = await Promise.all(Object.values(CAPAS).map(componerCapa));
  return Object.fromEntries(Object.keys(CAPAS).map((nombre, i) => [nombre, buffers[i]]));
}

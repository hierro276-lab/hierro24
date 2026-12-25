// Cajita de música que suena sin batería. Melodía propia, en compás de tres.
// Empieza dulce y cada vez va más lenta y más desafinada, como si se acabara la cuerda.

// [semitonos desde el la, tiempos]. null es silencio.
const MELODIA = [
  [12, 1], [15, 1], [19, 1], [20, 1.5], [19, 0.5], [15, 1],
  [17, 1], [14, 1], [11, 1], [12, 2], [null, 1],
  [15, 1], [19, 1], [24, 1], [23, 1.5], [20, 0.5], [17, 1],
  [16, 1], [17, 1], [11, 1], [12, 2], [null, 1],
];
const BAJO = [0, 5, -1, 0, 3, 5, 7, 0]; // uno por compás
const LA = 440;
const TIEMPO = 0.4;
// Parciales de una lámina de metal: [múltiplo, volumen, duración]
const PARCIALES = [[1, 1, 1.5], [2.76, 0.28, 0.5], [5.4, 0.12, 0.16]];

const frecuencia = (semitonos) => LA * 2 ** (semitonos / 12);

function tocarNota(ctx, destino, semitonos, cuando, volumen, desafinado) {
  for (const [multiplo, fuerza, duracion] of PARCIALES) {
    const oscilador = ctx.createOscillator();
    const sobre = ctx.createGain();
    oscilador.frequency.value = frecuencia(semitonos) * multiplo;
    oscilador.detune.value = desafinado;
    sobre.gain.setValueAtTime(0, cuando);
    sobre.gain.linearRampToValueAtTime(volumen * fuerza, cuando + 0.004);
    sobre.gain.exponentialRampToValueAtTime(0.0001, cuando + duracion);
    oscilador.connect(sobre).connect(destino);
    oscilador.start(cuando);
    oscilador.stop(cuando + duracion + 0.05);
  }
}

// Eco apagado, como en una sala grande y vacía.
function crearEco(ctx, destino) {
  const entrada = ctx.createGain();
  const retardo = ctx.createDelay(1);
  const vuelta = ctx.createGain();
  const filtro = ctx.createBiquadFilter();
  retardo.delayTime.value = 0.31;
  vuelta.gain.value = 0.38;
  filtro.type = 'lowpass';
  filtro.frequency.value = 1700;
  entrada.connect(destino);
  entrada.connect(retardo).connect(filtro).connect(vuelta).connect(retardo);
  filtro.connect(destino);
  return entrada;
}

// Zumbido grave que crece por debajo de la melodía.
function tocarZumbido(ctx, destino, inicio, segundos) {
  const volumen = ctx.createGain();
  volumen.gain.setValueAtTime(0.0001, inicio);
  volumen.gain.linearRampToValueAtTime(0.22, inicio + segundos);
  volumen.connect(destino);
  for (const hercios of [55, 58.3]) {
    const oscilador = ctx.createOscillator();
    oscilador.frequency.value = hercios;
    oscilador.connect(volumen);
    oscilador.start(inicio);
    oscilador.stop(inicio + segundos);
  }
}

export function tocarMusica(ctx, destino, inicio, segundos) {
  const eco = crearEco(ctx, destino);
  tocarZumbido(ctx, destino, inicio, segundos);
  let cuando = inicio;
  let tiempos = 0;
  for (let i = 0; cuando < inicio + segundos; i++) {
    const avance = (cuando - inicio) / segundos;
    const desafinado = -160 * avance ** 2 + Math.sin(i * 2.4) * 22 * avance;
    const [nota, duracion] = MELODIA[i % MELODIA.length];
    if (nota !== null) tocarNota(ctx, eco, nota, cuando, 0.2, desafinado);
    if (tiempos % 3 === 0) tocarNota(ctx, eco, BAJO[(tiempos / 3) % BAJO.length] - 12, cuando, 0.12, desafinado);
    tiempos += duracion;
    cuando += duracion * TIEMPO * (1 + avance * 0.9);
  }
}

// Silbato de entrenador, con el temblor de la bolita.
export function tocarSilbato(ctx, destino, inicio, segundos = 0.9) {
  const volumen = ctx.createGain();
  volumen.gain.setValueAtTime(0, inicio);
  volumen.gain.linearRampToValueAtTime(0.13, inicio + 0.03);
  volumen.gain.setValueAtTime(0.13, inicio + segundos - 0.15);
  volumen.gain.linearRampToValueAtTime(0, inicio + segundos);
  const temblor = ctx.createOscillator();
  const fuerzaTemblor = ctx.createGain();
  temblor.frequency.value = 34;
  fuerzaTemblor.gain.value = 130;
  temblor.connect(fuerzaTemblor);
  for (const hercios of [2350, 2480]) {
    const oscilador = ctx.createOscillator();
    oscilador.type = 'triangle';
    oscilador.frequency.value = hercios;
    fuerzaTemblor.connect(oscilador.frequency);
    oscilador.connect(volumen);
    oscilador.start(inicio);
    oscilador.stop(inicio + segundos);
  }
  temblor.start(inicio);
  temblor.stop(inicio + segundos);
  volumen.connect(crearEco(ctx, destino));
}

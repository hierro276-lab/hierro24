// Voz del encargado: grabaciones pasadas por un teléfono, sin estropear la voz.
// Para poner una voz real basta con cambiar los archivos de public/audio/voz.
import { MENSAJE_ENCARGADO } from '../textos.js';
import { cargarAudio, reproducir } from './grabaciones.js';
import { crearRuido } from './musicaGimnasio.js';

const VOLUMEN = 1.8;
const RUIDO_LINEA = 0.006;

function filtro(ctx, type, frequency, Q = 0.7) {
  return new BiquadFilterNode(ctx, { type, frequency, Q });
}

// Altavoz pequeño que satura un poco cuando la voz sube.
function curvaAltavoz() {
  return Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 1.3) / Math.tanh(1.3));
}

export class Voz {
  constructor(ctx, salida) {
    this.ctx = ctx;
    this.crearTelefono(salida);
    this.frases = MENSAJE_ENCARGADO.map(() => null);
    MENSAJE_ENCARGADO.forEach((_, i) => {
      const numero = String(i + 1).padStart(2, '0');
      cargarAudio(ctx, `voz/encargado-${numero}.wav`).then((buffer) => { this.frases[i] = buffer; });
    });
  }

  crearTelefono(salida) {
    const { ctx } = this;
    this.entrada = filtro(ctx, 'highpass', 190);
    const volumen = new GainNode(ctx, { gain: VOLUMEN * 0.5 });
    // Rebote corto: el encargado habla desde una habitación, no desde la nada.
    const cuarto = new DelayNode(ctx, { delayTime: 0.023 });
    this.entrada
      .connect(new WaveShaperNode(ctx, { curve: curvaAltavoz() }))
      .connect(filtro(ctx, 'peaking', 1500))
      .connect(filtro(ctx, 'lowpass', 5200))
      .connect(volumen)
      .connect(salida);
    volumen.connect(cuarto).connect(new GainNode(ctx, { gain: 0.3 })).connect(salida);
    const ruido = new AudioBufferSourceNode(ctx, { buffer: crearRuido(ctx, 3), loop: true });
    this.linea = new GainNode(ctx, { gain: 0 });
    ruido.connect(filtro(ctx, 'bandpass', 1800)).connect(this.linea).connect(salida);
    ruido.start();
  }

  // Devuelve cuántos segundos dura la frase, o 0 si no está grabada.
  decir(numero) {
    const buffer = this.frases[numero];
    if (!buffer) return 0;
    this.linea.gain.setTargetAtTime(RUIDO_LINEA, this.ctx.currentTime, 0.02);
    this.fuente = reproducir(this.ctx, buffer, this.entrada);
    return buffer.duration;
  }

  callar() {
    this.fuente?.stop();
    this.fuente = null;
    this.linea.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
  }
}

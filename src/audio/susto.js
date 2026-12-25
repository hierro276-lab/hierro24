// Gritos del ataque: el rugido golpea al instante y el alarido se queda detrás.
import { GRITO_LIBRE, GRITO_PUERTA, SUSTO } from '../config.js';
import { cargarAudio, reproducir } from './grabaciones.js';

export class Susto {
  constructor(ctx, salida) {
    this.ctx = ctx;
    this.sonando = [];
    this.buffers = {};
    // Junta los dos gritos sin que el sonido se rompa al sumarse.
    this.limitador = ctx.createDynamicsCompressor();
    this.limitador.threshold.value = -8;
    this.limitador.ratio.value = 12;
    this.limitador.attack.value = 0.001;
    this.limitador.connect(salida);
    for (const nombre of Object.keys(SUSTO)) {
      cargarAudio(ctx, `${nombre}.wav`).then((buffer) => { this.buffers[nombre] = buffer; });
    }
  }

  sonar() {
    this.callar();
    for (const [nombre, volumen] of Object.entries(SUSTO)) {
      if (!this.buffers[nombre]) continue;
      const ganancia = this.ctx.createGain();
      ganancia.gain.value = volumen;
      ganancia.connect(this.limitador);
      this.sonando.push(reproducir(this.ctx, this.buffers[nombre], ganancia));
    }
  }

  // Grita al otro lado de la puerta. Cada vez, con un tono distinto.
  gritarTrasPuerta(destino) {
    if (!this.buffers.rugido) return;
    const { volumen, velocidad: [grave, agudo], agudos } = GRITO_PUERTA;
    const metal = new BiquadFilterNode(this.ctx, { type: 'lowpass', frequency: agudos });
    metal.connect(new GainNode(this.ctx, { gain: volumen })).connect(destino);
    reproducir(this.ctx, this.buffers.rugido, metal).playbackRate.value = grave + Math.random() * (agudo - grave);
  }

  gritar(cual, destino, [grave, agudo], volumen) {
    const buffer = this.buffers[{ rugido: 'rugido', alarido: 'grito' }[cual]];
    if (!buffer) return;
    const fuerza = new GainNode(this.ctx, { gain: volumen * GRITO_LIBRE });
    fuerza.connect(destino);
    reproducir(this.ctx, buffer, fuerza).playbackRate.value = grave + Math.random() * (agudo - grave);
  }

  callar() {
    for (const fuente of this.sonando) fuente.stop();
    this.sonando = [];
  }
}

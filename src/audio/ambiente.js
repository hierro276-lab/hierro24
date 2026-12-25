// Fondo continuo del gimnasio: megafonía, ventilación, fluorescentes y un zumbido de tensión.
import { MUSICA } from '../config.js';
import { componerMusica, crearRuido } from './musicaGimnasio.js';

const SUAVIDAD = 0.35;       // segundos que tarda en acercarse a cada valor nuevo
const SEGUNDOS_ECO = 4;
const ECO = 0.9;
const FUERZA = { ventilacion: 0.05, fluorescente: 0.006, zumbido: 0.16 };

const nodo = (ctx, tipo, valores) => {
  const creado = ctx[`create${tipo}`]();
  for (const [nombre, valor] of Object.entries(valores)) {
    if (creado[nombre] instanceof AudioParam) creado[nombre].value = valor;
    else creado[nombre] = valor;
  }
  return creado;
};

export function crearSala(ctx) {
  const largo = Math.floor(ctx.sampleRate * SEGUNDOS_ECO);
  const eco = ctx.createBuffer(2, largo, ctx.sampleRate);
  for (let canal = 0; canal < 2; canal++) {
    const datos = eco.getChannelData(canal);
    for (let i = 0; i < largo; i++) datos[i] = (Math.random() * 2 - 1) * (1 - i / largo) ** 3;
  }
  return nodo(ctx, 'Convolver', { buffer: eco });
}

function oscilar(ctx, hercios, volumen, destino) {
  const oscilador = nodo(ctx, 'Oscillator', { frequency: hercios });
  const ganancia = nodo(ctx, 'Gain', { gain: volumen });
  oscilador.connect(ganancia).connect(destino);
  oscilador.start();
}

export class Ambiente {
  constructor(ctx, salida, cuerpo) {
    Object.assign(this, { ctx, cuerpo });
    this.valores = new Map();
    this.canalMusica = nodo(ctx, 'Gain', { gain: 1 });
    this.canalMusica.connect(salida);
    this.crearMegafonia();
    this.crearFondo(salida);
  }

  // Altavoces viejos al otro lado del cristal: sin graves, sin agudos y con eco de nave.
  crearMegafonia() {
    const { ctx } = this;
    this.musica = nodo(ctx, 'Gain', { gain: 0 });
    const graves = nodo(ctx, 'BiquadFilter', { type: 'highpass', frequency: 45 });
    this.agudos = nodo(ctx, 'BiquadFilter', { type: 'lowpass', frequency: 2300, Q: 0.5 });
    const sala = crearSala(ctx);
    const eco = nodo(ctx, 'Gain', { gain: ECO });
    this.musica.connect(graves).connect(this.agudos).connect(this.canalMusica);
    this.agudos.connect(sala).connect(eco).connect(this.canalMusica);
  }

  // La canción se prepara mientras se lee el primer aviso.
  async ponerCinta() {
    const buffers = await componerMusica();
    const temblor = nodo(this.ctx, 'Oscillator', { frequency: 0.43 });
    this.temblor = nodo(this.ctx, 'Gain', { gain: 0.005 });
    temblor.connect(this.temblor);
    temblor.start();
    this.capas = Object.entries(buffers).map(([nombre, buffer]) => {
      const fuente = nodo(this.ctx, 'BufferSource', { buffer, loop: true });
      const ganancia = nodo(this.ctx, 'Gain', { gain: 0 });
      this.temblor.connect(fuente.playbackRate);
      fuente.connect(ganancia).connect(this.musica);
      fuente.start();
      return { fuente, ganancia, mezcla: MUSICA.capas[nombre] };
    });
  }

  crearFondo(salida) {
    const { ctx } = this;
    this.corriente = nodo(ctx, 'Gain', { gain: 1 });
    this.corriente.connect(salida);
    const aire = nodo(ctx, 'BufferSource', { buffer: crearRuido(ctx, 7), loop: true });
    const filtro = nodo(ctx, 'BiquadFilter', { type: 'lowpass', frequency: 240 });
    aire.connect(filtro).connect(nodo(ctx, 'Gain', { gain: FUERZA.ventilacion })).connect(this.corriente);
    aire.start();
    for (const hercios of [100, 200.6]) oscilar(ctx, hercios, FUERZA.fluorescente, this.corriente);
    // Dos graves casi iguales que laten al chocar. Sube tan despacio que no se nota.
    this.zumbido = nodo(ctx, 'Gain', { gain: 0 });
    this.zumbido.connect(salida);
    for (const hercios of [49, 50.3, 73.8]) oscilar(ctx, hercios, FUERZA.zumbido, this.zumbido);
  }

  // Solo toca el audio cuando el valor ha cambiado de verdad.
  acercar(param, valor, suavidad = SUAVIDAD) {
    if (Math.abs((this.valores.get(param) ?? Infinity) - valor) < 0.004) return;
    this.valores.set(param, valor);
    param.setTargetAtTime(valor, this.ctx.currentTime, suavidad);
  }

  actualizar({ volumen, velocidad, tension, fondo, respiracion, latido }, hayCorriente) {
    this.acercar(this.musica.gain, volumen);
    this.acercar(this.corriente.gain, hayCorriente ? fondo : 0.15);
    this.acercar(this.cuerpo.respiracion.ganancia.gain, respiracion * MUSICA.respiracion, respiracion ? 2 : 0.04);
    this.acercar(this.cuerpo.latido.ganancia.gain, latido * MUSICA.latido, latido ? 0.6 : 0.1);
    this.acercar(this.cuerpo.latido.fuente.playbackRate, 1 + latido * 0.6, 1);
    this.acercar(this.zumbido.gain, tension ** 2, tension ? 2 : 0.05);
    if (!this.capas) return;
    for (const { fuente, ganancia, mezcla: [calma, miedo] } of this.capas) {
      this.acercar(fuente.playbackRate, velocidad);
      this.acercar(ganancia.gain, calma + (miedo - calma) * tension, 1.5);
    }
    this.acercar(this.temblor.gain, volumen ? 0.005 + tension * 0.014 : 0);
  }
}

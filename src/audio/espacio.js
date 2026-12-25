// Coloca cada sonido en el gimnasio: a un lado, más o menos lejos y con eco de nave.
const GRAVES_LEJOS = 700;   // de lejos y tras el cristal solo llega lo grave
const AGUDOS_CERCA = 7000;
const ECO_MAXIMO = 0.9;

export class Espacio {
  constructor(ctx, salida, sala) {
    Object.assign(this, { ctx, salida, sala });
  }

  // lado: -1 izquierda, 1 derecha. distancia en metros (0 = en la mesa).
  // retumbe: eco añadido, para lo que hace temblar el gimnasio entero.
  punto({ lado = 0, distancia = 0, retumbe = 0 }) {
    const { ctx } = this;
    const lejos = Math.min(1, distancia / 16);
    const entrada = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: AGUDOS_CERCA * (GRAVES_LEJOS / AGUDOS_CERCA) ** (lejos * 0.8), Q: 0.4 });
    const volumen = new GainNode(ctx, { gain: 1 / (1 + distancia / 7) });
    const hacia = new StereoPannerNode(ctx, { pan: lado });
    entrada.connect(volumen).connect(hacia).connect(this.salida);
    hacia.connect(new GainNode(ctx, { gain: ECO_MAXIMO * lejos + retumbe })).connect(this.sala);
    return entrada;
  }
}

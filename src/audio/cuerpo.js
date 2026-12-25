// Dos sonidos que no paran: la respiración de alguien que entrena y el latido del jugador.
const RESPIRACION = 3.4; // segundos por repetición
const LATIDO = 1;

function pintarBuffer(ctx, segundos, formula) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * segundos), ctx.sampleRate);
  const datos = buffer.getChannelData(0);
  for (let i = 0; i < datos.length; i++) datos[i] = formula(i / ctx.sampleRate);
  return buffer;
}

const campana = (t, centro, ancho) => Math.exp(-(((t - centro) / ancho) ** 2));

// Coge aire, aguanta el peso y lo suelta de golpe.
const respirar = (t) => (Math.random() * 2 - 1) * (0.45 * campana(t, 0.75, 0.32) + campana(t, 1.95, 0.22) + 0.35 * campana(t, 2.35, 0.3));
const latir = (t) => Math.sin(2 * Math.PI * 52 * t) * (campana(t, 0.1, 0.045) + 0.65 * campana(t, 0.36, 0.05));

function bucle(ctx, buffer, destino) {
  const fuente = new AudioBufferSourceNode(ctx, { buffer, loop: true });
  const ganancia = new GainNode(ctx, { gain: 0 });
  fuente.connect(ganancia).connect(destino);
  fuente.start();
  return { fuente, ganancia };
}

export class Cuerpo {
  // `sala` es el sitio desde el que suena la respiración; el latido va directo.
  constructor(ctx, salida, sala) {
    const boca = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 850, Q: 0.7 });
    boca.connect(sala);
    this.respiracion = bucle(ctx, pintarBuffer(ctx, RESPIRACION, respirar), boca);
    this.latido = bucle(ctx, pintarBuffer(ctx, LATIDO, latir), salida);
  }
}

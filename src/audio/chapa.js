// Chapa de metal grande. Se calcula una vez y luego se reproduce más grave o más aguda.
const SEGUNDOS = 3;
const MODOS = 64;          // vibraciones que suenan a la vez: una plancha tiene muchas y desordenadas
const GRAVE = 58;
const AGUDO = 6800;
let chapaComun = null;

// Suma una vibración que se apaga. Las agudas duran menos, como en el metal de verdad.
function sumarModo(datos, hercios, frecuencia) {
  const angulo = (2 * Math.PI * hercios) / frecuencia;
  const caida = Math.exp(-(1.6 + hercios / 420) / frecuencia);
  const volumen = (0.6 + Math.random() * 0.8) * (GRAVE / hercios) ** 0.32;
  const giro = 2 * Math.cos(angulo) * caida;
  const freno = caida * caida;
  let anterior = 0;
  let actual = volumen * Math.sin(angulo);
  for (let i = 0; i < datos.length; i++) {
    datos[i] += actual;
    [anterior, actual] = [actual, giro * actual - freno * anterior];
  }
}

// Al chocar, el metal raspa y se satura: sin esto suena a campana.
function rematar(datos, frecuencia) {
  let pico = 0;
  for (let i = 0; i < datos.length; i++) {
    const segundo = i / frecuencia;
    const raspa = (Math.random() * 2 - 1) * (9 * Math.exp(-segundo * 70) + 1.6 * Math.exp(-segundo * 9));
    datos[i] = Math.tanh((datos[i] + raspa) * 0.22);
    pico = Math.max(pico, Math.abs(datos[i]));
  }
  const final = frecuencia * 0.2;
  for (let i = 0; i < datos.length; i++) datos[i] *= Math.min(1, (datos.length - i) / final) / pico;
}

export function prepararChapa(ctx) {
  if (chapaComun?.sampleRate === ctx.sampleRate) return chapaComun;
  chapaComun = ctx.createBuffer(1, ctx.sampleRate * SEGUNDOS, ctx.sampleRate);
  const datos = chapaComun.getChannelData(0);
  for (let i = 0; i < MODOS; i++) {
    const hercios = GRAVE * (AGUDO / GRAVE) ** ((i + Math.random() * 0.9) / MODOS);
    sumarModo(datos, hercios, ctx.sampleRate);
  }
  rematar(datos, ctx.sampleRate);
  return chapaComun;
}

// `velocidad` menor que 1: plancha más grande y grave. `dura` corta la vibración.
export function chapa(ctx, destino, cuando, { volumen, velocidad = 1, dura = 2.5 }) {
  const fuente = new AudioBufferSourceNode(ctx, { buffer: prepararChapa(ctx), playbackRate: velocidad });
  const ganancia = new GainNode(ctx, { gain: volumen });
  ganancia.gain.setValueAtTime(volumen, cuando);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, cuando + dura);
  fuente.connect(ganancia).connect(destino);
  fuente.start(cuando);
  fuente.stop(cuando + dura);
}

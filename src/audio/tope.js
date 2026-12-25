// Último paso antes de los altavoces: lo normal pasa igual y los picos se redondean,
// para que los golpes fuertes no se rompan.
const ENTRADA = 4;   // hasta cuántas veces el máximo se admite
const LIBRE = 0.6;   // por debajo de esto no toca nada
const PUNTOS = 8193;

export function crearTope(ctx) {
  const curva = Float32Array.from({ length: PUNTOS }, (_, i) => {
    const valor = ((i / (PUNTOS - 1)) * 2 - 1) * ENTRADA;
    const fuerza = Math.abs(valor);
    if (fuerza <= LIBRE) return valor;
    const margen = 0.98 - LIBRE;
    return Math.sign(valor) * (LIBRE + margen * Math.tanh((fuerza - LIBRE) / margen));
  });
  const entrada = new GainNode(ctx, { gain: 1 / ENTRADA });
  const salida = new WaveShaperNode(ctx, { curve: curva });
  entrada.connect(salida);
  return { entrada, salida };
}

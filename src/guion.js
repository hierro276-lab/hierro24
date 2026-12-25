// Diálogos de las escenas de antes de la primera noche.
// Cada voz es un archivo de public/audio/voz/dialogos. segundos: lo que dura la grabación;
// si se cambia una, hay que cambiarlo aquí y la escena se ajusta sola.
// quien: 'izquierda' y 'derecha' son las sillas de los jugadores.
export const VOCES = {
  'cli-01': { quien: 'Cliente', texto: '¡Eh, Chipi! ¡Que ese vaso era el mío!', segundos: 2.22 },
  'cli-02': { quien: 'Cliente', texto: 'Ay, madre mía… Si supiera lo que llevaba eso…', segundos: 3.37 },
  'chi-01': { quien: 'El Chipi', texto: 'Uf… qué sed tengo, illo.', segundos: 1.79 },
  'chi-02': { quien: 'El Chipi', texto: '¡Ay! Perdona, quillo. Que me he equivocado de vaso.', segundos: 2.71 },
  'enc-01': { quien: 'Encargado', texto: '¡Buenas! El turno de noche, ¿no? Ea, adelante, adelante.', segundos: 4.1 },
  'enc-02': { quien: 'Encargado', texto: 'Ahí, en la recepción. Y de ahí no hay que moverse hasta las seis, ¿eh?', segundos: 4.61 },
  'enc-03': { quien: 'Encargado', texto: 'Vigilar las cámaras y las dos puertas. Y si aparece El Chipi… ni caso. Hoy está muy raro, desde esta tarde.', segundos: 8.11 },
  'enc-04': { quien: 'Encargado', texto: 'En la mesa hay una grabación con las normas. Ea, que yo me voy ya.', segundos: 4.31 },
  'uno-01': { quien: 'izquierda', texto: 'Sí, señor. ¿Dónde hay que ponerse?', segundos: 2.69 },
  'uno-02': { quien: 'izquierda', texto: '¿Y qué hay que hacer?', segundos: 0.83 },
  'dos-02': { quien: 'derecha', texto: '¿Y qué hay que hacer?', segundos: 1 },
  'uno-03': { quien: 'izquierda', texto: 'Illo… ¿a ti no te huele esto un poco raro?', segundos: 2.65 },
  'dos-03': { quien: 'derecha', texto: 'Huele a sudor, quillo. Esto es un gimnasio, mi arma.', segundos: 3.54 },
  'uno-04': { quien: 'izquierda', texto: 'Que no, que no… Que huele a otra cosa.', segundos: 2.58 },
};
const PREGUNTAS = ['uno-02', 'dos-02']; // la misma frase: jugando dos la dice el compañero

const dura = (voz) => VOCES[voz].segundos;

// Coloca voces y momentos uno detrás de otro. pasos: [nombre, segundos de espera antes, lo que dura si no es una voz].
function encadenar(pasos) {
  const tiempos = {};
  let t = 0;
  for (const [nombre, espera, ocupa = 0] of pasos) {
    t += espera;
    tiempos[nombre] = Number(t.toFixed(2));
    t += VOCES[nombre] ? dura(nombre) : ocupa;
  }
  return { ...tiempos, fin: Number(t.toFixed(2)) };
}

const llegada = encadenar([['enc-01', 1.9], ['uno-01', 0.35], ['enc-02', 0.3], ['pregunta', 0.45, Math.max(...PREGUNTAS.map(dura))], ['enc-03', 0.35], ['enc-04', 0.5], ['sale', 0.1, 3]]);

// Segundo de su escena en el que empieza cada cosa.
export const TIEMPOS = {
  // seVa: el cliente se marcha. solo: ya ha salido y no hay nadie más. cambia: aparece la otra cara.
  vaso: encadenar([
    ['gotas', 0.9, 2], ['chi-01', 0.7], ['llega', 0.15], ['coge', 0.45, 0.7], ['bebe', 0.1, 2.3], ['cli-01', 0], ['chi-02', 0.3], ['cli-02', 0.45], ['seVa', 0.15, 3.3], ['solo', 0, 1.5],
    ['hipo', 0, 2.3], ['raro', 0, 1.6], ['duele', 0, 1.7], ['cambia', 0, 0.35], ['mira', 0, 2.4],
  ]),
  // chipi: el segundo en el que el encargado lo nombra, más o menos a mitad de frase.
  llegada: { ...llegada, ...Object.fromEntries(PREGUNTAS.map((voz) => [voz, llegada.pregunta])), chipi: Number((llegada['enc-03'] + dura('enc-03') * 0.42).toFixed(2)) },
  charla: encadenar([['uno-03', 0.8], ['dos-03', 0.35], ['uno-04', 0.35], ['golpe', 0.05, 1.9]]),
};

// La voz que suena en ese segundo de la escena, o undefined. `dos`: jugando dos.
export function quienHabla(escena, s, dos = null) {
  return Object.keys(TIEMPOS[escena] ?? {}).find((voz) => {
    if (dos !== null && PREGUNTAS.includes(voz) && (voz === 'dos-02') !== dos) return false;
    const t = TIEMPOS[escena][voz];
    return VOCES[voz] && s >= t && s < t + dura(voz);
  });
}

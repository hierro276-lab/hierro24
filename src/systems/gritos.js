// Gritos y ruidos de El Chipi. Salen siempre de donde está de verdad.
import { NOCHES, ZONAS } from '../config.js';
import { avisar } from './ia.js';

const SONIDOS = ['rugido', 'alarido', 'bramido', 'risa', 'gemido', 'golpeaSuelo'];
const EN_PUERTA = ['gruneMetal', 'bramido', 'risa', 'aranazos'];
const entre = ([minimo, maximo], azar) => minimo + azar() * (maximo - minimo);

export function avanzarGritos(estado, segundos, azar = Math.random) {
  const { malo, asedio } = estado;
  malo.grito = (malo.grito ?? entre(NOCHES[estado.noche - 1].gritos, azar)) - segundos;
  // Callado mientras escucha, mientras corre y dentro del baño, que ya tiene sus ruidos.
  if (malo.grito > 0 || asedio.fase === 'escucha' || malo.corre || malo.zona === 'wc' || estado.sinBateria) return;
  malo.grito = entre(NOCHES[estado.noche - 1].gritos, azar);
  const { lado = null } = ZONAS[malo.zona];
  const posibles = (lado ? EN_PUERTA : SONIDOS).filter((sonido) => sonido !== malo.ultimoGrito);
  malo.ultimoGrito = posibles[Math.min(posibles.length - 1, Math.floor(azar() * posibles.length))];
  avisar(estado, 'grito', lado, { sonido: malo.ultimoGrito, zona: malo.zona });
}

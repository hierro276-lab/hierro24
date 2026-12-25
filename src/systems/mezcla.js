// Decide cómo suena la música según lo que pasa. Solo números; el audio está en src/audio.
import { BATERIA, MUSICA, RELOJ } from '../config.js';
import { hayApagon } from './averias.js';

// De 0 (tranquilo) a 1: sube con la hora, con El Chipi cerca y con poca batería.
export function tension(estado) {
  const { porHora, porCercania, porBateria } = MUSICA.tension;
  const noche = estado.segundos / (RELOJ.horas * RELOJ.segundosPorHora);
  const cercania = MUSICA.cercania[estado.malo.zona];
  const gastada = 1 - estado.bateria / BATERIA.inicial;
  return Math.min(1, noche * porHora + cercania * porCercania + gastada * porBateria);
}

// El corazón se oye con poca batería o con El Chipi en una puerta.
function latido(estado, enPuerta) {
  const agobio = 1 - estado.bateria / MUSICA.bateriaBaja;
  return Math.max(enPuerta ? 0.8 : 0, Math.min(1, Math.max(0, agobio)));
}

// Alguien respira al otro lado. Calla cuando abres las cámaras, como si te oyera.
function respiracion(estado, enPuerta) {
  if (enPuerta || estado.monitor.abierto) return 0;
  return MUSICA.cercania[estado.malo.zona];
}

const CALLADO = { fondo: 1, respiracion: 0, latido: 0 };

// La megafonía se queda sin corriente: la música se frena como una cinta.
const PARADA = { volumen: 0, velocidad: 0.02 };

// En el asedio se calla casi todo: lo único que importa es oír dónde está.
function mezclaAsedio({ asedio }, nivel) {
  const escucha = asedio.fase === 'escucha';
  return { ...PARADA, tension: nivel * 0.35, fondo: 0.15, respiracion: escucha ? 1.6 : 0, latido: escucha ? 0.7 : 0.25 };
}

// lugar: 'menu', 'opciones', 'juego' o cualquier otra pantalla (solo queda el zumbido de fondo).
export function mezclar(estado, lugar, hablando = false) {
  if (lugar === 'menu' || lugar === 'opciones') return { ...CALLADO, ...MUSICA.menu };
  const nivel = tension(estado);
  const enPuerta = MUSICA.cercania[estado.malo.zona] === 1;
  const parada = lugar !== 'juego' || estado.sinBateria || estado.ataque || estado.resultado || hayApagon(estado);
  if (estado.escape) return { ...CALLADO, ...PARADA, fondo: 0.6, tension: 0.3, latido: 0.15 };
  if (!parada && estado.asedio.fase) return mezclaAsedio(estado, nivel);
  if (parada) {
    const acabado = lugar !== 'juego' || estado.ataque || estado.resultado;
    return { ...CALLADO, ...PARADA, tension: acabado ? 0 : nivel, latido: acabado ? 0 : latido(estado, enPuerta) };
  }
  return {
    volumen: MUSICA.porNoche[estado.noche - 1] * (enPuerta ? MUSICA.enPuerta : 1) * (hablando ? MUSICA.hablando : 1),
    velocidad: 1 - nivel * MUSICA.frenado,
    tension: nivel,
    fondo: enPuerta ? MUSICA.fondoEnPuerta : 1,
    respiracion: respiracion(estado, enPuerta),
    latido: latido(estado, enPuerta),
  };
}

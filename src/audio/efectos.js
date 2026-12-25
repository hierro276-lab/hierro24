// Todos los efectos del juego, creados por código. Cada uno recibe el contexto,
// a dónde suena y en qué momento empieza.
import { PUERTAS } from '../config.js';
import { chapa } from './chapa.js';
import { hierro, soplo, tono } from './instrumentos.js';

const varia = (n, parte = 0.15) => n * (1 + (Math.random() * 2 - 1) * parte);

// Pie descalzo y pesado: golpe grave, planta que se pega y un poco de goma.
function pisada(ctx, destino, cuando, fuerza) {
  tono(ctx, destino, cuando, { volumen: 0.9 * fuerza, dura: 0.2, hercios: varia(95), hasta: 42 });
  soplo(ctx, destino, cuando, { volumen: 0.35 * fuerza, dura: 0.07, hercios: varia(900, 0.3) });
  soplo(ctx, destino, cuando + 0.09, { volumen: 0.1 * fuerza, dura: 0.09, hercios: 2300 });
}

// Alguien susurra un número: dos sílabas que no llegan a entenderse.
function susurro(ctx, destino, cuando, fuerza) {
  const silaba = (inicio, graves, agudos, dura) => {
    soplo(ctx, destino, inicio, { volumen: 2.6 * fuerza, dura, hercios: graves, q: 6, ataque: 0.05 });
    soplo(ctx, destino, inicio, { volumen: 1.8 * fuerza, dura, hercios: agudos, q: 8, ataque: 0.05 });
    tono(ctx, destino, inicio, { volumen: 0.16 * fuerza, dura, hercios: varia(82, 0.08), hasta: 70, tipo: 'sawtooth', ataque: 0.05 });
  };
  silaba(cuando, varia(620), varia(1500, 0.3), 0.26);
  silaba(cuando + 0.24, varia(430), varia(1900, 0.3), 0.34);
}

// Voz sin palabras: un zumbido grave con dos resonancias de garganta.
function lamento(ctx, destino, cuando, { dura, desde, hasta, volumen }) {
  for (const [resonancia, fuerza] of [[520, 1], [980, 0.45]]) {
    const garganta = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: resonancia, Q: 5 });
    garganta.connect(destino);
    for (const roce of [1, 1.013]) tono(ctx, garganta, cuando, { volumen: volumen * fuerza, dura, hercios: desde * roce, hasta: hasta * roce, tipo: 'sawtooth', ataque: Math.min(0.12, dura * 0.3) });
  }
}

// Algo muy pesado contra una plancha: el metal vibra y el suelo retumba.
function choque(ctx, destino, cuando, fuerza) {
  chapa(ctx, destino, cuando, { volumen: 1.5 * fuerza, velocidad: varia(0.62, 0.06), dura: 2.4 });
  chapa(ctx, destino, cuando + 0.012, { volumen: 0.7 * fuerza, velocidad: varia(1.1, 0.06), dura: 0.9 });
  tono(ctx, destino, cuando, { volumen: 1.5 * fuerza, dura: 0.7, hercios: 88, hasta: 34 });
}

// Lamas sueltas que chocan entre ellas.
function traqueteo(ctx, destino, cuando, { veces, cada, volumen }) {
  for (let i = 0; i < veces; i++) {
    chapa(ctx, destino, cuando + i * varia(cada, 0.12), { volumen: varia(volumen, 0.3), velocidad: varia(2.1, 0.2), dura: 0.12 });
  }
}

// Grito de garganta rota: varias voces desafinadas que suben, se rompen y caen.
function berrido(ctx, destino, cuando, { dura, desde, pico, volumen }) {
  for (const [resonancia, fuerza] of [[650, 1], [1250, 0.7], [2600, 0.3]]) {
    const garganta = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: resonancia, Q: 2.5 });
    garganta.connect(destino);
    for (const roce of [1, 1.03, 0.51]) {
      tono(ctx, garganta, cuando, { volumen: volumen * fuerza, dura: dura * 0.45, hercios: desde * roce, hasta: pico * roce, tipo: 'sawtooth', ataque: 0.04 });
      tono(ctx, garganta, cuando + dura * 0.3, { volumen: volumen * fuerza, dura: dura * 0.7, hercios: pico * roce, hasta: desde * 0.7 * roce, tipo: 'sawtooth', ataque: 0.05 });
    }
  }
  soplo(ctx, destino, cuando, { volumen: volumen * 0.7, dura, hercios: 1500, hasta: 700, q: 0.7, ataque: 0.05 });
}

export const EFECTOS = {
  // Viene lanzado: pisadas cada vez más seguidas y un berrido.
  carrera(ctx, destino, t) {
    let cuando = t;
    for (let i = 0; i < 16; i++) {
      pisada(ctx, destino, cuando, 0.45 + i * 0.07);
      cuando += 0.3 - i * 0.008;
    }
    berrido(ctx, destino, t + 0.15, { dura: 1.3, desde: 130, pico: varia(260, 0.1), volumen: 0.6 });
    berrido(ctx, destino, t + 2.1, { dura: 1.5, desde: 150, pico: varia(320, 0.1), volumen: 0.8 });
  },
  // Un solo golpe, con todo el cuerpo.
  embestida(ctx, destino, t) {
    choque(ctx, destino, t, 1.35);
    traqueteo(ctx, destino, t + 0.05, { veces: 10, cada: 0.05, volumen: 0.5 });
  },
  niLuz(ctx, destino, t) {
    soplo(ctx, destino, t, { volumen: 0.5, dura: 0.25, hercios: 700, hasta: 400, q: 2 });
  },
  // Gritos y ruidos de cada poco, estén donde estén
  bramido(ctx, destino, t) {
    berrido(ctx, destino, t, { dura: varia(1.5, 0.2), desde: 95, pico: varia(210, 0.2), volumen: 0.8 });
  },
  gruneMetal(ctx, destino, t) {
    berrido(ctx, destino, t, { dura: 0.9, desde: 80, pico: 120, volumen: 0.6 });
    for (let i = 0; i < 3; i++) chapa(ctx, destino, t + 0.9 + i * 0.28, { volumen: 0.5, velocidad: varia(1.4), dura: 0.3 });
  },
  golpeaSuelo(ctx, destino, t) {
    for (const espera of [0, 0.35, 0.7, 0.9, 1.1]) {
      tono(ctx, destino, t + espera, { volumen: 1.3, dura: 0.35, hercios: varia(85), hasta: 34 });
      hierro(ctx, destino, t + espera, { volumen: 0.35, dura: 0.5, hercios: varia(230) });
    }
    berrido(ctx, destino, t + 0.9, { dura: 1, desde: 110, pico: 230, volumen: 0.6 });
  },
  jadeo(ctx, destino, t) {
    for (let i = 0; i < 7; i++) soplo(ctx, destino, t + i * 0.3, { volumen: i % 2 ? 0.9 : 0.55, dura: 0.24, hercios: i % 2 ? 750 : 1300, hasta: i % 2 ? 480 : 1700, q: 1.3, ataque: 0.05 });
  },
  // Antes de la primera noche
  gota(ctx, destino, t) {
    tono(ctx, destino, t, { volumen: 0.35, dura: 0.09, hercios: varia(950, 0.1), hasta: 1900 });
  },
  hipo(ctx, destino, t) {
    tono(ctx, destino, t, { volumen: 0.5, dura: 0.1, hercios: 260, hasta: 620, tipo: 'triangle', ataque: 0.01 });
    tono(ctx, destino, t + 0.09, { volumen: 0.35, dura: 0.07, hercios: 480, hasta: 190, ataque: 0.01 });
    soplo(ctx, destino, t, { volumen: 0.3, dura: 0.08, hercios: 1500, hasta: 2600, q: 2 });
  },
  tripas(ctx, destino, t) {
    for (let i = 0; i < 7; i++) tono(ctx, destino, t + i * 0.13, { volumen: 0.45, dura: 0.17, hercios: varia(95, 0.3), hasta: varia(60, 0.3), tipo: 'sawtooth', ataque: 0.05 });
  },
  chispa(ctx, destino, t) {
    for (let i = 0; i < 5; i++) soplo(ctx, destino, t + i * 0.035, { volumen: 0.6, dura: 0.02, hercios: varia(5200, 0.3), q: 1 });
    tono(ctx, destino, t, { volumen: 0.12, dura: 0.2, hercios: 100, tipo: 'square' });
  },
  vasoRoza(ctx, destino, t) {
    for (const hercios of [2300, 3700]) tono(ctx, destino, t, { volumen: 0.14, dura: 0.25, hercios, tipo: 'triangle' });
  },
  vasoRompe(ctx, destino, t) {
    soplo(ctx, destino, t, { volumen: 0.9, dura: 0.18, hercios: 5600, q: 0.8 });
    for (let i = 0; i < 16; i++) tono(ctx, destino, t + Math.random() ** 2 * 0.6, { volumen: 0.22 * Math.random(), dura: 0.05 + Math.random() * 0.12, hercios: 2600 + Math.random() * 4600, tipo: 'triangle' });
  },
  // Salida andando
  pasoPropio(ctx, destino, t) {
    tono(ctx, destino, t, { volumen: 0.28, dura: 0.1, hercios: varia(120), hasta: 60 });
    soplo(ctx, destino, t, { volumen: 0.16, dura: 0.06, hercios: varia(1100, 0.25) });
  },
  cierres(ctx, destino, t) {
    for (const espera of [0, 0.14]) hierro(ctx, destino, t + espera, { volumen: 0.3, dura: 0.09, hercios: varia(1500, 0.05) });
  },
  notaGrave(ctx, destino, t) {
    for (const hercios of [41, 43.5, 61.7]) tono(ctx, destino, t, { volumen: 0.5, dura: 4, hercios, tipo: 'sawtooth', ataque: 1.2 });
    soplo(ctx, destino, t, { volumen: 0.35, dura: 4, hercios: 260, hasta: 180, q: 2, ataque: 1.5 });
  },
  // Escenas de la última noche
  lataAbre(ctx, destino, t) {
    hierro(ctx, destino, t, { volumen: 0.2, dura: 0.06, hercios: 2400 });
    soplo(ctx, destino, t + 0.03, { volumen: 0.9, dura: 0.6, hercios: 6000, hasta: 3500, ataque: 0.01 });
  },
  trago(ctx, destino, t) {
    for (let i = 0; i < 3; i++) {
      tono(ctx, destino, t + i * 0.32, { volumen: 0.7, dura: 0.14, hercios: 210, hasta: 95, ataque: 0.02 });
      soplo(ctx, destino, t + i * 0.32 + 0.05, { volumen: 0.5, dura: 0.09, hercios: 500, hasta: 1100, q: 5 });
    }
  },
  lataAplasta(ctx, destino, t) {
    for (let i = 0; i < 9; i++) hierro(ctx, destino, t + i * 0.022, { volumen: varia(0.3, 0.4), dura: 0.07, hercios: varia(1500, 0.4) });
    soplo(ctx, destino, t, { volumen: 1, dura: 0.2, hercios: 3200, q: 1 });
  },
  papel(ctx, destino, t) {
    for (let i = 0; i < 9; i++) soplo(ctx, destino, t + i * 0.025, { volumen: varia(1.1, 0.4), dura: 0.03, hercios: varia(4200, 0.3), q: 1.5 });
  },
  mastica(ctx, destino, t) {
    for (let i = 0; i < 5; i++) {
      soplo(ctx, destino, t + i * 0.24, { volumen: 0.9, dura: 0.1, hercios: varia(1300, 0.3), hasta: 600, q: 3 });
      soplo(ctx, destino, t + i * 0.24 + 0.08, { volumen: 0.5, dura: 0.06, hercios: varia(3000, 0.3), q: 2 });
    }
  },
  tapaAbre(ctx, destino, t) {
    hierro(ctx, destino, t, { volumen: 0.25, dura: 0.12, hercios: 900 });
    for (let i = 0; i < 6; i++) tono(ctx, destino, t + 0.05 + i * 0.05, { volumen: 0.12, dura: 0.05, hercios: 520 + i * 40, tipo: 'triangle' });
    hierro(ctx, destino, t + 0.36, { volumen: 0.35, dura: 0.2, hercios: 640 });
  },
  maderaGolpe(ctx, destino, t) {
    tono(ctx, destino, t, { volumen: 1.4, dura: 0.3, hercios: 140, hasta: 45 });
    for (let i = 0; i < 7; i++) soplo(ctx, destino, t + i * 0.018, { volumen: 0.9, dura: 0.05, hercios: varia(1000, 0.4), q: 2.5 });
  },
  cristalCruje(ctx, destino, t) {
    for (let i = 0; i < 8; i++) tono(ctx, destino, t + Math.random() * 0.25, { volumen: 0.16, dura: 0.05, hercios: varia(4200, 0.4), tipo: 'triangle' });
    soplo(ctx, destino, t, { volumen: 0.6, dura: 0.12, hercios: 6000, q: 1.5 });
  },
  cristalRompe(ctx, destino, t) {
    soplo(ctx, destino, t, { volumen: 2, dura: 0.5, hercios: 5200, hasta: 2600, q: 0.5 });
    tono(ctx, destino, t, { volumen: 1.5, dura: 0.5, hercios: 110, hasta: 36 });
    for (let i = 0; i < 38; i++) tono(ctx, destino, t + Math.random() ** 2 * 1.7, { volumen: 0.2 * Math.random(), dura: 0.05 + Math.random() * 0.22, hercios: 2200 + Math.random() * 5200, tipo: 'triangle' });
  },
  puertaCalle(ctx, destino, t) {
    hierro(ctx, destino, t, { volumen: 0.5, dura: 0.3, hercios: 330 });
    choque(ctx, destino, t + 0.28, 0.5);
  },
  // Se acerca: cada paso suena más fuerte, y el último se queda ahí.
  pasos(ctx, destino, t) {
    for (let i = 0; i < 6; i++) pisada(ctx, destino, t + i * 0.52 + Math.random() * 0.05, 0.35 + i * 0.13);
    soplo(ctx, destino, t + 3.5, { volumen: 0.16, dura: 1.3, hercios: 700, hasta: 420, q: 1.5, ataque: 0.5 });
  },
  // Tres embestidas contra la persiana, cada una más bestia. Van a la vez que el temblor.
  golpe(ctx, destino, t) {
    PUERTAS.golpes.forEach((espera, i) => {
      const fuerza = 0.8 + i * 0.2;
      choque(ctx, destino, t + espera, fuerza);
      traqueteo(ctx, destino, t + espera + 0.05, { veces: 6, cada: 0.045, volumen: 0.4 * fuerza });
    });
  },
  // Asedio de la última noche
  tablon(ctx, destino, t) {
    soplo(ctx, destino, t, { volumen: 0.5, dura: 0.12, hercios: 500, hasta: 250 });
    [0.02, 0.42, 0.8, 1.15].forEach((espera, i) => {
      tono(ctx, destino, t + espera, { volumen: 0.9, dura: 0.16, hercios: varia(190, 0.05), hasta: 85 });
      soplo(ctx, destino, t + espera, { volumen: 0.55, dura: 0.05, hercios: 1500 });
      hierro(ctx, destino, t + espera, { volumen: 0.1 + i * 0.03, dura: 0.12, hercios: 900 + i * 90 });
    });
  },
  // Flojos y sin la respiración del final: así se distinguen de los de verdad.
  pasosFalsos(ctx, destino, t) {
    for (let i = 0; i < 4; i++) pisada(ctx, destino, t + i * 0.5, 0.22);
  },
  // Se queja cada vez que la luz le da en los ojos.
  destello(ctx, destino, t) {
    soplo(ctx, destino, t, { volumen: 0.5, dura: 0.16, hercios: varia(520, 0.15), hasta: 300, q: 3 });
    tono(ctx, destino, t, { volumen: 0.22, dura: 0.16, hercios: varia(135, 0.12), hasta: 88, tipo: 'sawtooth', ataque: 0.02 });
  },
  huye(ctx, destino, t) {
    soplo(ctx, destino, t, { volumen: 0.8, dura: 0.7, hercios: 380, hasta: 210, q: 2.5, ataque: 0.05 });
    tono(ctx, destino, t, { volumen: 0.35, dura: 0.7, hercios: 105, hasta: 62, tipo: 'sawtooth', ataque: 0.05 });
    for (let i = 0; i < 7; i++) pisada(ctx, destino, t + 0.45 + i * 0.21, 0.9 - i * 0.12);
  },
  escucha(ctx, destino, t) {
    for (let i = 0; i < 3; i++) soplo(ctx, destino, t + i * 0.13, { volumen: 0.3, dura: 0.1, hercios: varia(700, 0.3), q: 3 });
    for (let i = 0; i < 3; i++) susurro(ctx, destino, t + 0.7 + i * 1.4, 0.55);
  },
  teOye(ctx, destino, t) {
    tono(ctx, destino, t, { volumen: 1, dura: 0.3, hercios: 150, hasta: 50 });
    soplo(ctx, destino, t, { volumen: 0.9, dura: 0.5, hercios: 900, hasta: 300, q: 1.5 });
  },
  seVa(ctx, destino, t) {
    soplo(ctx, destino, t, { volumen: 0.5, dura: 1.1, hercios: 620, hasta: 380, q: 1.8, ataque: 0.25 });
  },
  // Cae a plomo: las lamas corren por la guía y el cierre choca contra el suelo.
  puertaCierra(ctx, destino, t) {
    traqueteo(ctx, destino, t, { veces: 7, cada: PUERTAS.segundosCierre / 7, volumen: 0.45 });
    choque(ctx, destino, t + PUERTAS.segundosCierre, 1);
    traqueteo(ctx, destino, t + PUERTAS.segundosCierre + 0.09, { veces: 4, cada: 0.06, volumen: 0.3 });
  },
  // El pestillo salta y la persiana sube enrollándose.
  puertaAbre(ctx, destino, t) {
    chapa(ctx, destino, t, { volumen: 0.8, velocidad: varia(1.5, 0.05), dura: 0.4 });
    traqueteo(ctx, destino, t + 0.03, { veces: 9, cada: 0.035, volumen: 0.4 });
    chapa(ctx, destino, t + 0.36, { volumen: 0.9, velocidad: varia(0.85, 0.05), dura: 0.9 });
    tono(ctx, destino, t + 0.36, { volumen: 0.6, dura: 0.25, hercios: 95, hasta: 45 });
  },
  luz(ctx, destino, t) {
    soplo(ctx, destino, t, { volumen: 0.25, dura: 0.02, hercios: 3500 });
    for (const espera of [0.05, 0.11]) tono(ctx, destino, t + espera, { volumen: 0.06, dura: 0.05, hercios: 100, tipo: 'square' });
    tono(ctx, destino, t + 0.17, { volumen: 0.03, dura: 0.9, hercios: 100, tipo: 'sawtooth' });
  },
  monitorAbre(ctx, destino, t) {
    soplo(ctx, destino, t, { volumen: 0.2, dura: 0.03, hercios: 1800 });
    tono(ctx, destino, t + 0.02, { volumen: 0.04, dura: 0.35, hercios: 300, hasta: 7800 });
    soplo(ctx, destino, t + 0.03, { volumen: 0.1, dura: 0.3, hercios: 4500 });
  },
  monitorCierra(ctx, destino, t) {
    tono(ctx, destino, t, { volumen: 0.05, dura: 0.14, hercios: 5200, hasta: 180 });
    soplo(ctx, destino, t + 0.08, { volumen: 0.22, dura: 0.03, hercios: 1300 });
  },
  camara(ctx, destino, t) {
    soplo(ctx, destino, t, { volumen: 0.16, dura: 0.13, hercios: 3800, hasta: 1900 });
  },
  corte(ctx, destino, t) {
    for (let i = 0; i < 5; i++) soplo(ctx, destino, t + i * 0.09 * Math.random(), { volumen: 0.25, dura: 0.1, hercios: varia(3000, 0.5) });
    soplo(ctx, destino, t + 0.1, { volumen: 0.11, dura: 1.6, hercios: 5200, hasta: 3000 });
  },
  apagon(ctx, destino, t) {
    hierro(ctx, destino, t, { volumen: 0.35, dura: 0.3, hercios: 140 });
    tono(ctx, destino, t, { volumen: 0.25, dura: 1.6, hercios: 100, hasta: 24, tipo: 'sawtooth' });
    tono(ctx, destino, t, { volumen: 0.7, dura: 0.5, hercios: 80, hasta: 32 });
  },
  vuelveLuz(ctx, destino, t) {
    hierro(ctx, destino, t, { volumen: 0.2, dura: 0.2, hercios: 190 });
    for (const espera of [0.1, 0.22, 0.5]) tono(ctx, destino, t + espera, { volumen: 0.07, dura: 0.08, hercios: 100, tipo: 'square' });
  },
  alarma(ctx, destino, t) {
    for (let i = 0; i < 6; i++) for (const k of [0, 0.13]) tono(ctx, destino, t + i * 0.7 + k, { volumen: 0.14, dura: 0.1, hercios: 2050, tipo: 'square' });
  },

  // Entrenando
  placasFlojas(ctx, destino, t) {
    hierro(ctx, destino, t, { volumen: 0.3, dura: 0.35, hercios: varia(240, 0.06) });
  },
  chirrido(ctx, destino, t) {
    for (let k = 0; k < 5; k++) tono(ctx, destino, t + k * 0.07, { volumen: 0.22, dura: 0.08, hercios: varia(980 + k * 35, 0.03), tipo: 'triangle', ataque: 0.02 });
  },
  pisadaCinta(ctx, destino, t) {
    pisada(ctx, destino, t, 0.45);
  },
  bufido(ctx, destino, t) {
    soplo(ctx, destino, t, { volumen: 0.7, dura: 0.45, hercios: 900, hasta: 480, q: 1.2, ataque: 0.04 });
  },
  crujido(ctx, destino, t) {
    for (let k = 0; k < 6; k++) soplo(ctx, destino, t + k * 0.035 * (1 + Math.random()), { volumen: 1.3, dura: 0.02, hercios: varia(1700, 0.4), q: 4 });
  },
  cabezazo(ctx, destino, t) {
    tono(ctx, destino, t, { volumen: 1, dura: 0.22, hercios: 130, hasta: 55 });
    soplo(ctx, destino, t, { volumen: 0.3, dura: 0.05, hercios: 700 });
  },

  // Escena del pinchazo
  pinchazo(ctx, destino, t) {
    soplo(ctx, destino, t, { volumen: 1, dura: 0.05, hercios: 2600, q: 2 });
    soplo(ctx, destino, t + 0.25, { volumen: 0.5, dura: 1.3, hercios: 3200, hasta: 1500, q: 5, ataque: 0.2 });
  },
  jeringaCae(ctx, destino, t) {
    [0, 0.13, 0.21, 0.26].forEach((espera, i) => hierro(ctx, destino, t + espera, { volumen: 0.16 / (i + 1), dura: 0.12, hercios: varia(1900, 0.06) }));
  },
  latidos(ctx, destino, t) {
    for (let k = 0; k < 5; k++) for (const eco of [0, 0.13]) tono(ctx, destino, t + k * 0.32 + eco, { volumen: eco ? 0.9 : 1.4, dura: 0.16, hercios: 72, hasta: 38 });
  },

  // Dentro del baño, al otro lado de la puerta
  cisterna(ctx, destino, t) {
    hierro(ctx, destino, t, { volumen: 0.2, dura: 0.15, hercios: 420 });
    soplo(ctx, destino, t + 0.1, { volumen: 1.6, dura: 3.4, hercios: 900, hasta: 260, q: 0.6, ataque: 0.35 });
    for (let k = 0; k < 9; k++) tono(ctx, destino, t + 2.2 + k * 0.16, { volumen: 0.25, dura: 0.14, hercios: varia(190, 0.4), hasta: 90, ataque: 0.03 });
  },
  goteo(ctx, destino, t) {
    [0, 0.9, 1.7, 2.1, 2.3].forEach((espera) => tono(ctx, destino, t + espera, { volumen: 0.45, dura: 0.09, hercios: varia(900, 0.2), hasta: 1900 }));
  },
  golpesWc(ctx, destino, t) {
    [0, 0.22, 0.44, 1.3, 1.45].forEach((espera) => {
      tono(ctx, destino, t + espera, { volumen: 1, dura: 0.18, hercios: varia(150), hasta: 70 });
      soplo(ctx, destino, t + espera, { volumen: 0.5, dura: 0.05, hercios: 800 });
    });
  },
  gemido(ctx, destino, t) {
    lamento(ctx, destino, t, { dura: 2.6, desde: 92, hasta: 61, volumen: 1 });
  },
  risa(ctx, destino, t) {
    for (let k = 0; k < 9; k++) lamento(ctx, destino, t + k * (0.21 + k * 0.012), { dura: 0.17, desde: 150 - k * 7, hasta: 105 - k * 5, volumen: 1.4 });
  },
  arcada(ctx, destino, t) {
    for (const espera of [0, 0.9]) {
      lamento(ctx, destino, t + espera, { dura: 0.55, desde: 80, hasta: 130, volumen: 0.7 });
      soplo(ctx, destino, t + espera + 0.15, { volumen: 1, dura: 0.4, hercios: 420, hasta: 800, q: 2.5, ataque: 0.1 });
    }
    soplo(ctx, destino, t + 1.6, { volumen: 1.2, dura: 0.7, hercios: 1100, hasta: 350, ataque: 0.02 });
  },
  // Tararea la canción del gimnasio y se queda siempre en la misma nota.
  tararea(ctx, destino, t) {
    [[0, 0], [0.5, 3], [1, 0], [1.75, 7], [2.1, 6]].forEach(([espera, semitonos], i, notas) => {
      const hercios = 110 * 2 ** (semitonos / 12);
      lamento(ctx, destino, t + espera, { dura: i === notas.length - 1 ? 1.8 : 0.45, desde: hercios, hasta: hercios * 0.985, volumen: 1.1 });
    });
  },
  aranazos(ctx, destino, t) {
    for (let k = 0; k < 4; k++) soplo(ctx, destino, t + k * 0.55, { volumen: 1.1, dura: 0.42, hercios: 2400, hasta: 1200, q: 3, ataque: 0.08 });
  },

  // Pistas de cada zona, y también engaños
  discos(ctx, destino, t) {
    for (const espera of [0, 0.16, 0.24]) hierro(ctx, destino, t + espera, { volumen: varia(0.5), dura: 0.9, hercios: varia(310, 0.08) });
  },
  mancuerna(ctx, destino, t) {
    [0, 0.21, 0.31, 0.36].forEach((espera, i) => {
      tono(ctx, destino, t + espera, { volumen: 0.9 / (i + 1), dura: 0.22, hercios: 90, hasta: 45 });
      hierro(ctx, destino, t + espera, { volumen: 0.2 / (i + 1), dura: 0.35, hercios: 520 });
    });
  },
  placas(ctx, destino, t) {
    soplo(ctx, destino, t, { volumen: 0.14, dura: 1, hercios: 1100, hasta: 1900, q: 5, ataque: 0.4 });
    hierro(ctx, destino, t + 1.1, { volumen: 0.6, dura: 0.7, hercios: 210 });
    hierro(ctx, destino, t + 1.2, { volumen: 0.25, dura: 0.5, hercios: 225 });
  },
  puertaWc(ctx, destino, t) {
    for (let i = 0; i < 12; i++) tono(ctx, destino, t + i * 0.09 + Math.random() * 0.03, { volumen: 0.13, dura: 0.1, hercios: 330 + i * 21, hasta: 300 + i * 26, tipo: 'sawtooth', ataque: 0.02 });
    tono(ctx, destino, t + 1.35, { volumen: 0.6, dura: 0.25, hercios: 130, hasta: 60 });
  },
  cinta(ctx, destino, t) {
    tono(ctx, destino, t, { volumen: 0.32, dura: 4.5, hercios: 38, hasta: 96, tipo: 'sawtooth', ataque: 1 });
    for (let i = 0; i < 9; i++) soplo(ctx, destino, t + 1 + i * 0.36, { volumen: 0.45, dura: 0.12, hercios: 420 });
  },
  // Se paran a mitad: nunca se sabe dónde se ha quedado.
  pasosLejos(ctx, destino, t) {
    const total = 5 + Math.floor(Math.random() * 6);
    for (let i = 0; i < total; i++) pisada(ctx, destino, t + i * varia(0.62, 0.06), 0.8);
  },
  // Cuenta hasta nueve como mucho. La última no la dice nunca.
  contar(ctx, destino, t) {
    const total = 5 + Math.floor(Math.random() * 5);
    for (let i = 0; i < total; i++) susurro(ctx, destino, t + i * 1.55, 0.8 + i * 0.05);
    soplo(ctx, destino, t + total * 1.55, { volumen: 0.3, dura: 1, hercios: 500, hasta: 1300, q: 2, ataque: 0.8 });
  },
  obturador(ctx, destino, t) {
    soplo(ctx, destino, t, { volumen: 2.2, dura: 0.03, hercios: 2600 });
    soplo(ctx, destino, t + 0.07, { volumen: 1.8, dura: 0.035, hercios: 1700 });
  },

  // Sucesos sin peligro
  tele(ctx, destino, t) {
    tono(ctx, destino, t, { volumen: 0.05, dura: 0.5, hercios: 200, hasta: 9000 });
    soplo(ctx, destino, t + 0.1, { volumen: 1.1, dura: 9, hercios: 2600, q: 0.4, ataque: 0.2 });
  },
  polea(ctx, destino, t) {
    for (let i = 0; i < 4; i++) {
      for (let k = 0; k < 6; k++) tono(ctx, destino, t + i * 1.7 + k * 0.08, { volumen: 0.09, dura: 0.09, hercios: varia(1250 + k * 40, 0.03), tipo: 'triangle', ataque: 0.02 });
      hierro(ctx, destino, t + i * 1.7 + 1.45, { volumen: 0.35, dura: 0.6, hercios: 240 });
    }
  },
  pantalla(ctx, destino, t) {
    for (let i = 0; i < 4; i++) tono(ctx, destino, t + i * 0.07, { volumen: 0.05, dura: 0.05, hercios: varia(900, 0.4), tipo: 'square' });
  },
  reflejo(ctx, destino, t) {
    soplo(ctx, destino, t, { volumen: 0.9, dura: 3, hercios: 240, hasta: 520, q: 3, ataque: 2.4 });
  },
};

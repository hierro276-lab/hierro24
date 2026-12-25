// Construye cada máquina en su sitio. Las posiciones están en MAQUINAS (config.js),
// porque el malo también las necesita para usarlas.
import { MAQUINAS } from '../config.js';
import * as m from './maquinas.js';

const ZONAS_MAQUINAS = {
  maquinas: {
    jalon: m.jalon,
    jaula: (t) => m.jaula(t),
    pressPecho1: (t) => m.pressPecho(t),
    pressPecho2: (t) => m.pressPecho(t, 'metalBlanco'),
    pressPecho3: (t) => m.pressPecho(t),
    cruce: m.crucePoleas,
    cinta1: m.cinta,
    cinta2: m.cinta,
    extension1: (t) => m.extension(t),
    prensa1: (t) => m.prensa(t, 'metalBlanco'),
    banco1: (t) => m.banco(t, 'metalGris', 0.7),
    arbol: m.arbolDiscos,
    bici1: m.bici,
    bici2: m.bici,
    bici3: m.bici,
  },
  mancuernas: {
    mancuernero: (t) => m.mancuernero(t, 5.2),
    banco2: (t) => m.banco(t, 'metalNegro', 0.6),
    banco3: (t) => m.banco(t, 'metalAmarillo'),
    banco4: (t) => m.banco(t, 'metalNegro', 0.9),
    pressBanca1: (t) => m.pressBanca(t, 'metalBlanco', false),
    pressBanca2: (t) => m.pressBanca(t, 'metalAmarillo', false),
    extension2: (t) => m.extension(t, 'metalAmarillo'),
    jaulaSentadilla: (t) => m.jaula(t, 'metalBlanco', false),
  },
  pierna: {
    prensa2: (t) => m.prensa(t, 'metalAmarillo'),
    prensa3: (t) => m.prensa(t, 'metalBlanco', 1.85),
    empujeCadera: (t) => m.empujeCadera(t),
    extension3: (t) => m.extension(t, 'metalBlanco'),
  },
};

export function construirMaquinas(t) {
  for (const [zona, maquinas] of Object.entries(ZONAS_MAQUINAS)) {
    t.zona(zona);
    for (const [nombre, construir] of Object.entries(maquinas)) t.maquina(nombre, MAQUINAS[nombre], construir);
  }
  t.zona('mancuernas');
  t.mancuerna([2.8, 0.07, 20.5], 1.1, 0.5);
  t.mancuerna([2.75, 0.07, 20.85], 1.1, 0.9);
  t.mancuerna([4.1, 0.07, 23.3], 0.9, 2.1);
}

// Terror psicológico: ruidos que engañan y sucesos extraños sin peligro.
// Los engaños nunca suenan en las puertas ni cuando El Chipi está en una:
// ahí el aviso siempre es verdad.
import { JUGADOR, MIEDO, RELOJ, ZONAS } from '../config.js';
import { avisar } from './ia.js';
import { hayApagon } from './averias.js';

const entre = ([minimo, maximo], azar) => minimo + azar() * (maximo - minimo);
const elegir = (lista, azar) => lista[Math.min(lista.length - 1, Math.floor(azar() * lista.length))];

function avanzarLejanos(estado, segundos, azar) {
  const { miedo, malo } = estado;
  const { cada, sonidos } = MIEDO.lejanos[estado.noche - 1];
  miedo.lejano = (miedo.lejano ?? entre(cada, azar)) - segundos;
  if (miedo.lejano > 0 || ZONAS[malo.zona].lado) return;
  miedo.lejano = entre(cada, azar);
  miedo.ultimo = elegir(sonidos.filter((sonido) => sonido !== miedo.ultimo), azar);
  avisar(estado, 'lejano', null, { sonido: miedo.ultimo });
}

function planear(azar) {
  let quedan = MIEDO.sucesos.tipos;
  return MIEDO.sucesos.horas.map((tramo) => {
    const cual = elegir(quedan, azar);
    quedan = quedan.filter((tipo) => tipo !== cual);
    return { cual, segundo: entre(tramo, azar) * RELOJ.segundosPorHora };
  });
}

function avanzarSucesos(estado, azar) {
  const { miedo } = estado;
  miedo.sucesos ??= planear(azar);
  if (!miedo.sucesos.length || estado.segundos < miedo.sucesos[0].segundo) return;
  avisar(estado, 'suceso', null, { cual: miedo.sucesos.shift().cual });
}

export function avanzarMiedo(estado, segundos, azar = Math.random) {
  if (estado.sinBateria || hayApagon(estado)) return;
  avanzarLejanos(estado, segundos, azar);
  avanzarSucesos(estado, azar);
}

// Cómo llega un sonido desde un punto del gimnasio. El jugador mira al cristal:
// su derecha es la calle (z pequeña) y su izquierda, el fondo.
export function oirDesde(x, z, oyente = JUGADOR) {
  const distancia = Math.hypot(x - oyente.x, z - oyente.z);
  const lado = (oyente.z - z) / Math.max(distancia, 1);
  return { lado: Math.max(-0.9, Math.min(0.9, lado)), distancia };
}

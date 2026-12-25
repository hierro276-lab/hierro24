// Asedio de la última noche: a la 01:00 El Chipi tapa el ventanal y deja sin cámaras.
// Desde ahí solo queda el oído. La regla para el jugador es una: los ojos mienten,
// el sonido fuerte no. Para echarlo hay que cerrar su puerta y darle con la luz, o parpadeársela.
// A las 03:00 rompe el cristal y también puede entrar por ahí: solo lo para la luz del botón rojo.
import { ASEDIO, NOCHES, RELOJ, ZONAS } from '../config.js';
import { estaDeslumbrado } from './destellos.js';
import { ponerEscena } from './escenas.js';
import { atacar, avisar, golpear, leDaPorCorrer, moverA } from './ia.js';

const entre = ([minimo, maximo], azar) => minimo + azar() * (maximo - minimo);
const contrario = (lado) => (lado === 'izquierda' ? 'derecha' : 'izquierda');
const sortearPuerta = (azar) => (azar() < 0.5 ? 'izquierda' : 'derecha');
const sortearLado = ({ asedio }, azar) => (asedio.roto && azar() < ASEDIO.probabilidad.ventana ? 'ventana' : sortearPuerta(azar));
const ZONA = { izquierda: 'puertaIzquierda', derecha: 'puertaDerecha', ventana: 'ventana' };

export const enAsedio = (estado) => estado.asedio.fase !== null;

// De 0 (acaba de empezar) a 1 (las 06:00).
function avance(estado) {
  const inicio = NOCHES[estado.noche - 1].asedio;
  return (estado.segundos / RELOJ.segundosPorHora - inicio) / (RELOJ.horas - inicio);
}

const segunAvance = ([alEmpezar, alFinal], estado) => alEmpezar + (alFinal - alEmpezar) * Math.min(1, avance(estado));

function cambiarFase(estado, fase, queda) {
  Object.assign(estado.asedio, { fase, queda, luz: 0, truco: null });
}

// La escena enseña cómo clava los tablones y el botón rojo de la mesa.
function empezar(estado, azar) {
  moverA(estado, 'ventanal', azar);
  estado.malo.puesto = 0;
  cambiarFase(estado, 'clavando', 0);
  avisar(estado, 'asedio');
  ponerEscena(estado, 'boton');
}

// Se llega aquí cuando la escena acaba o la saltan.
function acabarDeClavar(estado, _, azar) {
  Object.assign(estado.asedio, { tablones: ASEDIO.tablones, sinCamaras: true, boton: true });
  avisar(estado, 'sinCamaras');
  alejarse(estado, azar);
}

function empezarRotura(estado, azar) {
  moverA(estado, 'ventanal', azar);
  estado.malo.puesto = 0;
  cambiarFase(estado, 'rompiendo', 0);
  ponerEscena(estado, 'rotura');
}

function acabarDeRomper(estado, _, azar) {
  estado.asedio.roto = true;
  avisar(estado, 'roto');
  alejarse(estado, azar);
}

function alejarse(estado, azar) {
  moverA(estado, 'despejada', azar);
  cambiarFase(estado, 'lejos', entre(ASEDIO.segundosLejos, azar) * segunAvance(ASEDIO.prisa, estado));
  // A mitad de camino, a veces, un aviso falso: escrito sin sonido o pasos flojos.
  if (azar() < ASEDIO.probabilidad.falso) {
    estado.asedio.truco = { cuando: estado.asedio.queda * 0.5, lado: sortearPuerta(azar), tipo: azar() < 0.5 ? 'mudo' : 'eco' };
  }
}

function esperarLejos(estado, segundos, azar) {
  const { asedio } = estado;
  if (!asedio.roto && estado.segundos >= ASEDIO.rotura * RELOJ.segundosPorHora) {
    empezarRotura(estado, azar);
    return;
  }
  asedio.queda -= segundos;
  if (asedio.truco && asedio.queda <= asedio.truco.cuando) {
    avisar(estado, asedio.truco.tipo === 'mudo' ? 'avisoMudo' : 'pasosFalsos', asedio.truco.lado);
    asedio.truco = null;
  }
  if (asedio.queda > 0) return;
  const puedeEscuchar = !asedio.roto && asedio.visitas > 0 && !asedio.acabaDeEscuchar;
  if (puedeEscuchar && azar() < ASEDIO.probabilidad.escucha) escuchar(estado, azar);
  else llegar(estado, azar, segunAvance(ASEDIO.segundosEnPuerta, estado));
}

// `lado` es donde está de verdad (y donde suena); `seVe`, lo que dicen el texto y las luces.
function llegar(estado, azar, espera) {
  const lado = sortearLado(estado, azar);
  const corre = lado !== 'ventana' && leDaPorCorrer(estado, azar);
  const miente = !corre && azar() < ASEDIO.probabilidad.cruzado;
  moverA(estado, ZONA[lado], azar, corre);
  estado.sucesos.at(-1).seVe = miente ? contrario(lado) : lado;
  cambiarFase(estado, 'puerta', 0);
  estado.malo.espera = estado.malo.corre || espera;
  estado.asedio.visitas++;
  estado.asedio.acabaDeEscuchar = false;
}

// Lo echan los parpadeos o, con la puerta cerrada, la luz seguida. Sin luz, sigue golpeando y gasta batería.
function aguantarPuerta(estado, segundos, azar) {
  const { asedio, malo, puertas, luces } = estado;
  const { lado } = ZONAS[malo.zona];
  asedio.luz = puertas[lado] && luces[lado] ? asedio.luz + segundos : 0;
  if (!malo.corre && (asedio.luz >= ASEDIO.segundosLuz || estaDeslumbrado(estado))) {
    avisar(estado, 'huye', lado);
    alejarse(estado, azar);
    return;
  }
  malo.espera -= segundos;
  if (malo.espera > 0) return;
  if (!puertas[lado]) {
    atacar(estado, lado);
    return;
  }
  malo.espera = ASEDIO.segundosEntreGolpes;
  golpear(estado, lado, ASEDIO.golpeBateria);
  if (malo.corre) alejarse(estado, azar); // la embestida es solo una
}

// Se pega a los tablones y escucha. Si tocas una puerta o una luz de pasillo, va a por ti.
// El foco del ventanal, en cambio, le da en la cara y lo echa.
const huella = ({ puertas, luces }) => JSON.stringify([puertas, luces.izquierda, luces.derecha]);

function escuchar(estado, azar) {
  moverA(estado, 'ventanal', azar);
  estado.malo.puesto = 1;
  cambiarFase(estado, 'escucha', entre(ASEDIO.segundosEscucha, azar));
  Object.assign(estado.asedio, { gracia: ASEDIO.segundosGracia, acabaDeEscuchar: true });
  avisar(estado, 'escucha');
}

function vigilarRuido(estado, segundos, azar) {
  const { asedio } = estado;
  asedio.queda -= segundos;
  asedio.gracia -= segundos;
  if (estaDeslumbrado(estado)) {
    avisar(estado, 'huye', 'ventana');
    alejarse(estado, azar);
    return;
  }
  if (asedio.gracia > 0) {
    asedio.huella = huella(estado); // da tiempo a soltar lo que se tuviera pulsado
  } else if (asedio.huella !== huella(estado)) {
    avisar(estado, 'teOye');
    llegar(estado, azar, ASEDIO.segundosSiTeOye);
  } else if (asedio.queda <= 0) {
    avisar(estado, 'seVa');
    alejarse(estado, azar);
  }
}

const FASES = { clavando: acabarDeClavar, rompiendo: acabarDeRomper, lejos: esperarLejos, puerta: aguantarPuerta, escucha: vigilarRuido };

// Devuelve true si el asedio manda sobre El Chipi en este instante.
export function avanzarAsedio(estado, segundos, azar = Math.random) {
  if (estado.sinBateria) return false;
  if (!enAsedio(estado)) {
    const inicio = NOCHES[estado.noche - 1].asedio;
    const toca = inicio !== undefined && estado.segundos >= inicio * RELOJ.segundosPorHora;
    if (!toca || ZONAS[estado.malo.zona].lado) return false; // si está en una puerta, primero acaba
    empezar(estado, azar);
    return true; // la escena va primero
  }
  FASES[estado.asedio.fase](estado, segundos, azar);
  return true;
}

// Inteligencia del malo. Solo cambia el estado; no sabe nada de Three.js.
// `azar` devuelve un número de 0 a 1, para poder controlarlo en los tests.
import { CARRERA, MALO, NOCHES, WC, ZONAS } from '../config.js';
import { costeDeGolpe, nivelMalo, segundosCarrera, segundosEnPuerta, segundosEntreIntentos } from './dificultad.js';
import { camaraCortada } from './camaras.js';
import { quitarBateria } from './bateria.js';
import { apagarLuces } from './luces.js';
import { estaDeslumbrado } from './destellos.js';

const elegir = (lista, azar) => lista[Math.floor(azar() * lista.length)];

export function avisar(estado, tipo, lado = null, datos = {}) {
  estado.sucesos.push({ tipo, lado, ...datos });
}

// ¿Lo está viendo el jugador ahora mismo por una cámara?
export function loMiran(estado) {
  const { monitor, malo } = estado;
  const { camaras, seEsconde = Infinity } = ZONAS[malo.zona].puestos[malo.puesto];
  return malo.enZona < seEsconde && monitor.abierto && !camaraCortada(estado) && camaras.includes(monitor.camara);
}

// `corriendo`: va lanzado contra una puerta y la luz no lo para.
export function moverA(estado, zona, azar = Math.random, corriendo = false) {
  const { malo } = estado;
  const desde = malo.zona;
  malo.zona = zona;
  const posibles = ZONAS[zona].puestos.map((_, i) => i).filter((i) => !ZONAS[zona].puestos[i].soloInicio);
  malo.puesto = elegir(posibles, azar);
  malo.enZona = 0;
  malo.intento = zona === 'wc' ? WC.segundosMinimos : null;
  malo.ruidoWc = zona === 'wc' ? WC.cierra + 1 : null;
  malo.mirado = 0;
  malo.destellos = [];
  malo.corre = corriendo ? segundosCarrera(estado) : 0;
  avisar(estado, 'movimiento', null, { desde, zona });
  if (!ZONAS[zona].lado) return;
  malo.espera = malo.corre || segundosEnPuerta(estado);
  avisar(estado, corriendo ? 'carrera' : 'pasos', ZONAS[zona].lado);
}

export function atacar(estado, lado) {
  estado.ataque = { lado, segundos: 0 };
  estado.monitor.abierto = false;
  apagarLuces(estado);
  avisar(estado, 'ataque', lado);
}

// Si viene corriendo da un solo golpe, y gasta menos.
export function golpear(estado, lado, coste) {
  const { corre } = estado.malo;
  avisar(estado, 'golpe', lado, corre ? { uno: true } : {});
  quitarBateria(estado, corre ? CARRERA.golpeBateria : coste);
}

// Si le parpadean la luz, huye. Al acabar la espera: puerta abierta, ataca; cerrada, golpea y se va.
function esperarEnPuerta(estado, segundos, azar) {
  const { malo } = estado;
  const { lado } = ZONAS[malo.zona];
  if (estaDeslumbrado(estado)) {
    avisar(estado, 'huye', lado);
    moverA(estado, MALO.zonaTrasGolpear, azar);
    return;
  }
  malo.espera -= segundos;
  if (malo.espera > 0) return;
  if (!estado.puertas[lado]) {
    atacar(estado, lado);
    return;
  }
  golpear(estado, lado, costeDeGolpe(estado));
  moverA(estado, MALO.zonaTrasGolpear, azar);
}

// Si lo miran demasiado tiempo seguido, corta la cámara y queda libre.
function aguantarMirada(estado, segundos) {
  const { malo, monitor } = estado;
  if (!loMiran(estado)) {
    malo.mirado = 0;
    return;
  }
  malo.mirado += segundos;
  if (!malo.espasmoHecho && malo.mirado >= MALO.segundosMirandolo - MALO.segundosEspasmo) {
    malo.espasmoHecho = true;
    avisar(estado, 'espasmo');
  }
  if (malo.mirado < MALO.segundosMirandolo) return;
  malo.mirado = 0;
  monitor.cortes[monitor.camara] = MALO.segundosCorte;
  avisar(estado, 'corte');
}

function intentarMoverse(estado, segundos, azar) {
  const { malo } = estado;
  malo.intento = Math.max(0, (malo.intento ?? segundosEntreIntentos(estado)) - segundos);
  // Si lo miran se queda quieto, pero lo intentará en cuanto dejen de mirarlo.
  if (malo.intento > 0 || loMiran(estado)) return;
  malo.intento = null;
  if (azar() * MALO.dado >= nivelMalo(estado)) return;
  const zona = elegir(ZONAS[malo.zona].destinos, azar);
  moverA(estado, zona, azar, Boolean(ZONAS[zona].lado) && leDaPorCorrer(estado, azar));
}

export const leDaPorCorrer = ({ noche }, azar) => azar() > 1 - NOCHES[noche - 1].carrera.probabilidad;

// Dentro del baño no se le ve, pero no para de hacer ruidos.
function sonarEnWc(estado, segundos, azar) {
  const { malo } = estado;
  const [minimo, maximo] = WC.cadaRuido;
  malo.ruidoWc = (malo.ruidoWc ?? maximo) - segundos;
  if (malo.ruidoWc > 0) return;
  malo.ruidoWc = minimo + azar() * (maximo - minimo);
  malo.ultimoRuido = elegir(WC.sonidos.filter((sonido) => sonido !== malo.ultimoRuido), azar);
  avisar(estado, 'wc', null, { sonido: malo.ultimoRuido });
}

// Sin batería: silbato, cajita de música, un silencio... y ataca.
function atacarAOscuras(estado, segundos, azar) {
  const { malo } = estado;
  if (malo.silbato === null) {
    const [minimo, maximo] = MALO.silbato;
    malo.silbato = minimo + azar() * (maximo - minimo);
    malo.esperaMusica = MALO.esperaMusica;
    avisar(estado, 'silbato');
  }
  malo.silbato -= segundos;
  malo.esperaMusica -= segundos;
  if (malo.musica === 'antes' && malo.esperaMusica <= 0) {
    malo.musica = 'sonando';
    avisar(estado, 'musica');
  }
  if (malo.musica === 'sonando' && malo.silbato <= MALO.silencioAntesDeAtacar) {
    malo.musica = 'cortada';
    avisar(estado, 'silencio');
  }
  if (malo.silbato <= 0) atacar(estado, elegir(['izquierda', 'derecha'], azar));
}

export function avanzarMalo(estado, segundos, azar = Math.random) {
  estado.malo.enZona += segundos;
  if (estado.sinBateria) {
    atacarAOscuras(estado, segundos, azar);
  } else if (ZONAS[estado.malo.zona].lado) {
    esperarEnPuerta(estado, segundos, azar);
  } else {
    if (estado.malo.zona === 'wc') sonarEnWc(estado, segundos, azar);
    aguantarMirada(estado, segundos);
    intentarMoverse(estado, segundos, azar);
  }
}

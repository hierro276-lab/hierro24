// Lleva al malo del estado de la partida a la escena: sitio, pose y susto.
import * as THREE from 'three';
import { EJERCICIOS, ensenarEjercicios } from './ejercicios.js';
import { Cara } from './Cara.js';
import { Forma } from './Forma.js';
import { Pinchazo, cambioDeForma } from './Pinchazo.js';
import { Furia, formaFuriosa } from './Furia.js';
import { Huida, formaFinal } from './Huida.js';
import { Ventanal } from './Ventanal.js';
import { EscenaCharla, EscenaLlegada, EscenaVaso, formaVaso } from './Prologo.js';
import { Persona } from '../world/Persona.js';
import { EscenaMaletin } from './EscenaMaletin.js';
import { pasado } from '../systems/escenas.js';
import { CARRERA, DESTELLOS, ESCAPE, ESCENA, LUZ, MALO, NOCHES, RECEPCION, RITMOS, SEGUNDOS_MIRAR_CAMARA, WC, ZONAS } from '../config.js';

const DISTANCIA_ATAQUE = 1.32;
const SOMBRAS_POR_SEGUNDO = 8;
const ALTURA_PECHO = 1.4;

const GIRO_CABEZA = 1.6; // rapidez con la que se vuelve hacia la cámara
const TIRON = 0.3;       // cuando va a tirones: segundos parado antes de cada salto

const FURIA = 3;         // si lo miras mucho rato, se pone así de rápido

// Reparte según su probabilidad.
function sortearRitmo() {
  let suerte = Math.random();
  return RITMOS.find(([, probabilidad]) => (suerte -= probabilidad) < 0)?.[0] ?? 1;
}

const giroHacia = (x, z, [mx, mz]) => Math.atan2(mx - x, mz - z);

// Cuerpo que tiene en cada escena, según los segundos que lleva. Las demás usan el de la noche.
const FORMAS = {
  vaso: formaVaso,
  pinchazo: (s) => ({ ancho: cambioDeForma(s) }),
  furia: formaFuriosa,
  huida: formaFinal,
};

const LUCES_PROLOGO = {
  vaso: [[10.4, 3.1, 1.3], [8, 1.3, 2.6], 9],
  llegada: [[8.4, 3.2, 3.2], [8.9, 1, 0.9], 13],
  charla: [[9.6, 2.7, 14.4], [11, 1.2, 15.6], 9],
};
// Luz sobre el maletín, para que se vea desde lejos.
const LUZ_MALETIN = [[ESCAPE.maletin.x + 0.5, 2.6, ESCAPE.maletin.z + 1], [ESCAPE.maletin.x, 0, ESCAPE.maletin.z], LUZ.maletin];

// Dirección en el suelo desde el jugador (`sitio`) hasta una de sus puertas.
export function direccionPuerta(lado, sitio) {
  if (lado === 'ventana') return { x: -1, z: 0 };
  const dx = RECEPCION.puerta.x - sitio.x;
  const dz = (lado === 'derecha' ? RECEPCION.z1 : RECEPCION.z2) - sitio.z;
  const largo = Math.hypot(dx, dz);
  return { x: dx / largo, z: dz / largo };
}

export class Presencia {
  constructor({ malo, escena, render, camaraJugador, camaras, pesas, maquinas, foto, lata }) {
    Object.assign(this, { malo, render, camaraJugador, camaras, pesas, maquinas });
    this.vuelto = 0;
    this.suenan = [];
    this.esqueleto = ensenarEjercicios(malo);
    this.forma = new Forma(malo.objeto);
    this.cara = new Cara(malo);
    const elenco = {
      cliente: new Persona(escena, 'cliente'), encargado: new Persona(escena, 'encargado'),
      vigilantes: [new Persona(escena, 'vigilante'), new Persona(escena, 'vigilante')],
    };
    this.escenas = {
      vaso: new EscenaVaso(malo, this.esqueleto, escena, { ...elenco, cara: this.cara }),
      llegada: new EscenaLlegada(malo, this.esqueleto, elenco),
      charla: new EscenaCharla(elenco),
      pinchazo: new Pinchazo(malo, this.esqueleto, escena),
      furia: new Furia(malo, this.esqueleto, escena, { foto, lata }),
      boton: new Ventanal(malo, this.esqueleto, 'boton'),
      rotura: new Ventanal(malo, this.esqueleto, 'rotura'),
      huida: new Huida(malo, this.esqueleto, escena),
      maletin: new EscenaMaletin(),
    };
    this.jugadores = 1; // los que salen en la foto
    this.ejercicio = null;
    this.parpadeo = 0;
    this.relojSombras = 0;
    this.sitio = null;
    this.vision = new THREE.Frustum();
    this.punto = new THREE.Vector3();
    this.luzSusto = new THREE.SpotLight('#ffd9a0', 0, 5, 0.9, 0.6, 1.2);
    escena.add(malo.objeto, this.luzSusto, this.luzSusto.target);
  }

  // Devuelve true si el cambio de sitio se ha hecho delante del jugador.
  actualizar(estado, segundos, verSiempre = false) {
    this.parpadeo = Math.max(0, this.parpadeo - segundos);
    const seNota = this.cambiarSitio(estado);
    if (estado.escena) {
      this.actuar(estado, segundos);
      return false;
    }
    if (estado.escape) {
      this.malo.objeto.visible = false; // ya se ha ido
      this.refrescarSombras(segundos);
      return false;
    }
    this.ponerForma(this.formaDeNoche(estado));
    this.malo.objeto.visible = verSiempre || this.seVe(estado);
    this.malo.verPorCamara(estado.monitor.abierto || estado.asedio.fase === 'escucha');
    if (this.malo.objeto.visible) {
      this.andarAlBano(estado);
      this.retroceder(estado);
      this.llegarCorriendo(estado);
      const antes = this.malo.actual.time;
      this.malo.actualizar(this.tiempoRaro(segundos * this.prisa(estado)));
      if (this.ejercicio) this.entrenar(antes);
      this.mirarACamara(estado, segundos);
      this.iluminarFoto(estado);
      this.refrescarSombras(segundos);
    }
    return seNota;
  }

  get camaras3D() {
    return Object.values(this.escenas).map(({ camara }) => camara);
  }

  camaraDe({ cualEscena }) {
    return this.escenas[cualEscena].camara;
  }

  seVaLaLuz({ escena, cualEscena }) {
    return Boolean(escena && this.escenas[cualEscena].sinLuz) && !this.sinParpadeo;
  }

  set sinTemblor(sin) {
    for (const escena of Object.values(this.escenas)) escena.sinTemblor = sin;
  }

  formaDeNoche({ noche }) {
    const { forma, rojo } = NOCHES[noche - 1];
    return { ancho: forma, rojo };
  }

  ponerForma({ ancho, rojo, sudor }) {
    this.forma.poner(ancho, rojo, sudor);
  }

  // Las escenas dependen solo de los segundos que llevan.
  actuar(estado, segundos) {
    const s = pasado(estado);
    this.malo.objeto.visible = !this.escenas[estado.cualEscena].sinMalo;
    this.malo.verPorCamara(false);
    this.ponerForma(FORMAS[estado.cualEscena]?.(s) ?? this.formaDeNoche(estado));
    this.suenan.push(...this.escenas[estado.cualEscena].actualizar(s));
    this.refrescarSombras(segundos);
  }

  // Mueve el peso o la máquina y apunta lo que tiene que sonar en este instante.
  entrenar(antes) {
    const { postura, segundos, suena } = EJERCICIOS[this.ejercicio];
    const ahora = this.malo.actual.time;
    this.pesas.seguir(this.malo, this.esqueleto, this.ejercicio, this.puesto.barra);
    const { piezas } = postura((ahora / segundos) % 1);
    if (piezas && this.puesto.maquina) this.maquinas.seguir(this.puesto.maquina, piezas, this.esqueleto.huesos);
    if (!suena) return;
    const [efecto, momentos] = suena;
    const pasado = (m) => (ahora >= antes ? m > antes && m <= ahora : m > antes || m <= ahora);
    if (momentos.some(pasado)) this.suenan.push(efecto);
  }

  // A veces va demasiado rápido, demasiado lento o a tirones.
  tiempoRaro(segundos) {
    if (!this.ejercicio || this.ritmo) return segundos * (this.ritmo || 1);
    this.parado = (this.parado ?? 0) + segundos;
    if (this.parado < TIRON) return 0;
    this.parado = 0;
    return TIRON;
  }

  // Camina hasta el baño y desaparece al cerrarse la puerta.
  andarAlBano({ malo }) {
    if (!this.puesto?.seEsconde) return;
    const { desde, hasta, segundos } = WC.recorrido;
    const avance = Math.min(1, malo.enZona / segundos);
    this.malo.objeto.position.x = THREE.MathUtils.lerp(desde[0], hasta[0], avance);
    this.malo.objeto.position.z = THREE.MathUtils.lerp(desde[1], hasta[1], avance);
    if (malo.enZona > this.puesto.seEsconde + 0.4) this.malo.objeto.visible = false;
  }

  // Cada destello le hace dar un paso atrás.
  retroceder({ malo, ataque }) {
    const { lado } = ZONAS[malo.zona];
    if (!lado || ataque || !this.puesto || malo.corre) return;
    if (lado === 'ventana') {
      this.malo.objeto.position.x = this.puesto.x - malo.destellos.length * DESTELLOS.retroceso;
      return;
    }
    const atras = malo.destellos.length * DESTELLOS.retroceso * (lado === 'izquierda' ? 1 : -1);
    this.malo.objeto.position.z = this.puesto.z + atras;
  }

  // Viene lanzado: se le ve cruzar por delante del ventanal justo antes de llegar.
  llegarCorriendo({ malo, ataque }) {
    if (!malo.corre || ataque || !this.puesto) return;
    const { desde, segundos, desvio } = CARRERA.recorrido;
    const avance = THREE.MathUtils.clamp((malo.enZona - malo.corre + segundos) / segundos, 0, 1);
    this.malo.objeto.position.x = THREE.MathUtils.lerp(desde, this.puesto.x, avance);
    this.malo.objeto.position.z = this.puesto.z - desvio * (1 - avance); // esquiva las máquinas
    if (!avance) this.malo.objeto.visible = false;
  }

  // Sigue entrenando, pero la cabeza se gira hacia la cámara que lo está mirando.
  mirarACamara(estado, segundos) {
    const mirando = this.ejercicio && estado.monitor.abierto && estado.malo.mirado > SEGUNDOS_MIRAR_CAMARA;
    this.vuelto = mirando ? Math.min(1, this.vuelto + segundos * GIRO_CABEZA) : 0;
    if (!this.vuelto) return;
    const { cabeza } = this.esqueleto.huesos;
    const sitio = cabeza.getWorldPosition(new THREE.Vector3());
    const hacia = this.camaras[estado.monitor.camara - 1].position.clone().sub(sitio);
    const giro = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.atan2(hacia.y, Math.hypot(hacia.x, hacia.z)), Math.atan2(hacia.x, hacia.z), 0, 'YXZ'));
    const deseado = giro.multiply(this.esqueleto.giroReposo.cabeza);
    const local = cabeza.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(deseado);
    cabeza.quaternion.slerp(local, THREE.MathUtils.smoothstep(this.vuelto, 0, 1));
  }

  // Cada noche va más rápido. Si lo miras mucho rato, se pone furioso: sabe que estás ahí.
  prisa(estado) {
    if (!this.ejercicio) return 1;
    const furioso = estado.malo.mirado > MALO.segundosMirandolo - MALO.segundosEspasmo;
    return NOCHES[estado.noche - 1].brio * (furioso ? FURIA : 1);
  }

  // El flash rebota en el espejo y lo ilumina de frente.
  iluminarFoto(estado) {
    if (estado.ataque) return;
    const { movil, destello } = this.pesas;
    const flash = this.pesas.flash * (this.sinParpadeo ? LUZ.flashSuave : 1);
    this.luzSusto.intensity = flash * LUZ.flash;
    destello.visible = flash > 0;
    if (!flash) return;
    destello.material.opacity = flash;
    destello.position.set(0.16, movil.position.y, movil.position.z);
    this.luzSusto.position.set(0.12, movil.position.y, movil.position.z);
    this.luzSusto.target.position.copy(this.malo.objeto.position).setY(ALTURA_PECHO);
  }

  // En las puertas solo lo descubre la luz del pasillo. En el ventanal roto y corriendo, se le ve.
  seVe(estado) {
    const { lado } = ZONAS[estado.malo.zona];
    if (lado === 'ventana' || estado.malo.corre) return true;
    return Boolean(estado.ataque) || !lado || estado.luces[lado];
  }

  cambiarSitio(estado) {
    const { zona, puesto } = estado.malo;
    const sitio = estado.escape && !estado.escena ? 'escape' : estado.escena ? `escena ${estado.cualEscena}` : estado.ataque ? `ataque ${estado.ataque.lado}` : `${zona} ${puesto}`;
    if (sitio === this.sitio) return false;
    const antes = this.enVistaPorCristal;
    this.sitio = sitio;
    this.ejercicio = null;
    this.pesas.descansar();
    this.maquinas.descansar();
    this.puesto = null;
    for (const escena of Object.values(this.escenas)) escena.terminar();
    this.render.shadowMap.needsUpdate = true;
    if (estado.escena) {
      this.prepararEscena(estado.cualEscena);
      return false;
    }
    if (estado.escape) {
      this.iluminar(...LUZ_MALETIN);
      return false;
    }
    if (estado.ataque) {
      this.atacar(estado.ataque.lado);
      return false;
    }
    this.luzSusto.intensity = 0;
    this.puesto = ZONAS[zona].puestos[puesto];
    this.ritmo = this.puesto.maquina ? sortearRitmo() : 1;
    this.vuelto = 0;
    const { x, y = 0, z, mira, animacion } = this.puesto;
    this.malo.colocar(x, z, giroHacia(x, z, mira));
    this.malo.objeto.position.y = y;
    const hace = estado.malo.corre ? 'esprintar' : animacion;
    if (estado.malo.corre) this.malo.colocar(x, z, Math.PI / 2);
    this.malo.poner(hace);
    if (EJERCICIOS[hace]) this.ejercicio = hace;
    this.porCristal = Boolean(ZONAS[zona].porCristal);
    return this.taparCambio(estado, antes);
  }

  // Si el jugador lo tiene delante, las luces fallan un instante y ya no está.
  taparCambio(estado, estabaALaVista) {
    if (estado.monitor.abierto) return ZONAS[estado.malo.zona].puestos[estado.malo.puesto].camaras.includes(estado.monitor.camara);
    if (this.sinParpadeo) return false;
    if (estabaALaVista || this.enVistaPorCristal) this.parpadeo = MALO.segundosParpadeo;
    return false;
  }

  get enVistaPorCristal() {
    if (!this.porCristal) return false;
    const { projectionMatrix, matrixWorldInverse } = this.camaraJugador;
    this.vision.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(projectionMatrix, matrixWorldInverse));
    this.punto.copy(this.malo.objeto.position).setY(ALTURA_PECHO);
    return this.vision.containsPoint(this.punto);
  }

  prepararEscena(cual) {
    this.porCristal = false;
    const { x, z, mira } = ESCENA.sitio;
    const escena = this.escenas[cual];
    this.malo.colocar(x, z, giroHacia(x, z, mira));
    escena.empezar({ jugadores: this.jugadores });
    if (LUCES_PROLOGO[cual]) this.iluminar(...LUCES_PROLOGO[cual]);
    else if (cual === 'maletin') this.iluminar(...LUZ_MALETIN);
    else if (cual === 'boton' || cual === 'rotura') this.iluminar([8.45, 3.1, 14.4], [7.95, 1.35, 15.4], cual === 'boton' ? LUZ.clavando : LUZ.rotura);
    else if (cual === 'huida') this.iluminar([1.2, 3.2, 3.2], [2.7, 1.2, 4.6], ESCENA.luz);
    else this.iluminar(escena.alMundo(new THREE.Vector3(1.7, 2.7, 0.9)).toArray(), [x, 1.2, z], ESCENA.luz);
  }

  // Luz alta y de lado, para que se le marque el cuerpo.
  iluminar(desde, hacia, fuerza) {
    this.luzSusto.position.set(...desde);
    this.luzSusto.target.position.set(...hacia);
    this.luzSusto.intensity = fuerza;
  }

  atacar(lado) {
    const jugador = this.camaraJugador.position;
    const d = direccionPuerta(lado, jugador);
    const x = jugador.x + d.x * DISTANCIA_ATAQUE;
    const z = jugador.z + d.z * DISTANCIA_ATAQUE;
    this.porCristal = false;
    this.malo.colocar(x, z, giroHacia(x, z, [jugador.x, jugador.z]));
    this.malo.poner('ataque');
    // Luz alta y de lado: media cara queda a oscuras.
    const [ladoX, ladoZ] = lado === 'ventana' ? [0, -0.9] : [-0.8, 0];
    this.luzSusto.position.set(jugador.x + d.x * 0.7 + ladoX, 2.8, jugador.z + d.z * 0.7 + ladoZ);
    this.luzSusto.target.position.set(jugador.x + d.x * 0.8, 1.4, jugador.z + d.z * 0.8);
    this.luzSusto.intensity = LUZ.susto;
  }

  // Vuelve a ponerlo en su pose normal.
  recolocar() {
    this.sitio = null;
  }

  refrescarSombras(segundos) {
    this.relojSombras += segundos;
    if (this.relojSombras < 1 / SOMBRAS_POR_SEGUNDO) return;
    this.relojSombras = 0;
    this.render.shadowMap.needsUpdate = true;
  }
}

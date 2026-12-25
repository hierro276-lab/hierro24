// Une la partida (datos), la escena 3D y la interfaz.
import * as THREE from 'three';
import { ASIENTOS, CAMARAS, CAMPO_VISION_CAMARAS, DEBUG, ESCAPE, ESCENAS, IMAGEN, INTERFERENCIA_SUAVE, JUGADOR, LUZ, MIEDO, NOCHES, PUERTAS, RENDIMIENTO, ZONAS } from './config.js';
import { crearEstado } from './state.js';
import { Flujo } from './Flujo.js';
import { Sonido } from './audio/Sonido.js';
import { Cambios } from './audio/Cambios.js';
import { Sucesos, retratar } from './world/Sucesos.js';
import { MENSAJE_ENCARGADO } from './textos.js';
import { puertaLlegada, puertaVaso } from './monster/Prologo.js';
import { crearFoto, crearLata } from './world/attrezzo.js';
import { pasado, ponerEscenas } from './systems/escenas.js';
import { ABRE, CORRE, FUERA } from './monster/Huida.js';
import { ladeo, tapaMaletin } from './monster/EscenaMaletin.js';
import { andar, apuntarSitio, distanciaAlMaletin, estaCerca, rumbo } from './systems/escape.js';
import { acercar, giroDeseado, mirarConRaton } from './systems/vista.js';
import { Paseo } from './ui/paseo.js';
import { VisionRaton } from './ui/visionRaton.js';
import { ventanalBoton, ventanalRotura } from './monster/Ventanal.js';
import { MaquinasVivas } from './world/MaquinasVivas.js';
import { PuertaWc } from './world/PuertaWc.js';
import { Companero } from './world/Companero.js';
import { Equipo } from './red/Equipo.js';
import { adelantar, camarasOcupadas, hacer, loQueVe } from './systems/equipo.js';
import { oirDesde } from './systems/miedo.js';
import { loMiran } from './systems/ia.js';
import { Presencia, direccionPuerta } from './monster/Presencia.js';
import { crearCamaraJugador } from './world/recepcion.js';
import { actualizarPuertas, golpearPuerta, parpadearLuz } from './world/puertas.js';
import { avanzarPartida, recogerSucesos } from './systems/partida.js';
import { textoHora } from './systems/reloj.js';
import { hayApagon } from './systems/averias.js';
import { mezclar } from './systems/mezcla.js';
import { Guardado } from './systems/guardado.js';
import { camaraCortada } from './systems/camaras.js';
import { Dibujo } from './systems/dibujo.js';
import { ControlRendimiento } from './systems/rendimiento.js';
import { conectarTeclado } from './ui/controles.js';
import { Hud } from './ui/hud.js';
import { Monitor } from './ui/monitor.js';
import { Cartel } from './ui/cartel.js';
import { Mensaje } from './ui/mensaje.js';
import { Subtitulos } from './ui/subtitulos.js';
import { RotuloEscena } from './ui/escena.js';
import { Debug } from './ui/debug.js';

function crearCamarasVigilancia() {
  return CAMARAS.map(({ posicion, mira }) => {
    const camara = new THREE.PerspectiveCamera(CAMPO_VISION_CAMARAS, 1, 0.05, 45);
    camara.position.set(...posicion);
    camara.lookAt(...mira);
    return camara;
  });
}

function seguirRaton() {
  const raton = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => {
    raton.x = (e.clientX / innerWidth) * 2 - 1;
    raton.y = (e.clientY / innerHeight) * 2 - 1;
  });
  return raton;
}

const EN_PUERTA = { izquierda: { lado: -0.85, distancia: 1.5 }, derecha: { lado: 0.85, distancia: 1.5 }, ventana: { lado: 0, distancia: 1.5 } };
const VENTANAL = { lado: 0, distancia: 2 };
const LEJOS_DE_PUERTA = { izquierda: { lado: -0.8, distancia: 9 }, derecha: { lado: 0.8, distancia: 9 } };
const MONITOR = new Set(['monitorAbre', 'monitorCierra', 'camara']);

// Gritos grabados; los demás ruidos de El Chipi están en audio/efectos.js.
const GRABADOS = { rugido: [0.75, 1.05], alarido: [0.8, 1.1] };
const UN_GOLPE = [0];
const MODO_CALLE = { vaso: 'dia', llegada: 'llegada' };

// En el susto, la cabeza se gira sola hacia la puerta.
function giroHaciaAtaque(lado, sitio) {
  const { x, z } = direccionPuerta(lado, sitio);
  const giro = THREE.MathUtils.radToDeg(Math.atan2(-x, -z)) - 90;
  return { giro, inclinacion: JUGADOR.inclinacionAtaque };
}

export class Juego {
  constructor({ render, gimnasio, malo, grafica, graficaLenta, conDebug }) {
    this.render = render;
    this.guardado = new Guardado();
    this.opciones = this.guardado.opciones;
    Object.assign(this, gimnasio); // escena, luces, reloj, puertas, apagon, pesas, pantalla, materiales
    this.estado = crearEstado();
    this.equipo = new Equipo((mensaje) => this.recibir(mensaje));
    this.companero = new Companero(this.escena);
    this.camaraJugador = crearCamaraJugador();
    this.camarasVigilancia = crearCamarasVigilancia();
    this.vista = { giro: 0, inclinacion: JUGADOR.inclinacion };
    this.raton = seguirRaton();
    this.dibujo = new Dibujo(render, this.escena, !graficaLenta);
    this.sucesos = new Sucesos({ escena: this.escena, materiales: this.materiales, pantalla: this.pantalla, retrato: retratar(render, malo) });
    this.puertaWc = new PuertaWc(this.escena, this.moviles['wc.puerta']);
    this.maquinas = new MaquinasVivas({ escena: this.escena, moviles: this.moviles, polea: this.sucesos.polea, materiales: this.materiales });
    const foto = crearFoto(render, this.companero.persona, this.materiales);
    this.presencia = new Presencia({
      foto, lata: crearLata(this.materiales),
      malo, escena: this.escena, render, camaraJugador: this.camaraJugador, camaras: this.camarasVigilancia, pesas: this.pesas, maquinas: this.maquinas,
    });
    this.sonido = new Sonido(this.opciones);
    this.cambios = new Cambios();
    this.sacudida = 0;
    this.golpes = [];
    this.rendimiento = new ControlRendimiento(RENDIMIENTO, devicePixelRatio);
    if (graficaLenta) this.rendimiento.escala = RENDIMIENTO.escalaMinima;
    this.crearInterfaz();
    if (conDebug) this.crearDebug(grafica);
    addEventListener('resize', () => this.ajustar());
    addEventListener('pagehide', () => this.equipo.salir());
    this.seguirOculto();
    this.ajustar();
    this.calentar();
    this.aplicarOpciones();
    this.prepararMenu();
    this.flujo.aviso();
  }

  crearInterfaz() {
    const acciones = {
      puerta: (lado) => this.pedir({ tipo: 'puerta', lado }),
      luz: (lado, encendida) => this.pedir({ tipo: 'luz', lado, encendida }),
      monitor: () => this.pedir({ tipo: 'monitor' }),
      camara: (numero) => this.pedir({ tipo: 'camara', numero }),
    };
    this.hud = new Hud(acciones);
    this.monitor = new Monitor(acciones);
    this.subtitulos = new Subtitulos();
    this.cartel = new Cartel();
    this.rotulo = new RotuloEscena(() => this.pedir({ tipo: 'saltar' }));
    this.mensaje = new Mensaje({ alHablar: (numero) => this.sonido.hablar(numero), alCallar: () => this.sonido.callarVoz() });
    this.flujo = new Flujo(this, this.guardado);
    const activo = () => this.flujo.jugando && this.andando;
    this.paseo = new Paseo({ alRecoger: () => this.pedir({ tipo: 'recoger' }), activo });
    this.vision = new VisionRaton(this.render.domElement, { activo, alSoltar: () => this.flujo.cursorSuelto() });
    conectarTeclado(acciones, () => this.flujo.jugando && !this.debug?.libre);
  }

  // Lo que hace este jugador. El invitado se lo pide al ordenador del anfitrión.
  pedir(accion) {
    const { equipo, estado } = this;
    if (estado.escena && accion.tipo === 'monitor') accion = { tipo: 'saltar' }; // la misma tecla
    if (accion.tipo === 'monitor' && camarasOcupadas(estado, equipo.asiento)) this.subtitulos.mostrar({ tipo: 'ocupadas' });
    if (equipo.manda) hacer(estado, equipo.asiento, accion);
    else equipo.enviar({ que: 'accion', accion });
  }

  // Mensajes del compañero.
  recibir(mensaje) {
    const { equipo, estado } = this;
    // Soltar la luz vale también en pausa; si no, se quedaría encendida al seguir.
    const suelta = mensaje.accion?.tipo === 'luz' && !mensaje.accion.encendida;
    if (mensaje.que === 'accion' && equipo.manda && (this.flujo.jugando || suelta)) hacer(estado, equipo.companero, mensaje.accion);
    if (mensaje.que === 'estado' && !equipo.manda && this.flujo.jugando) {
      Object.assign(estado, mensaje.estado);
      estado.sucesos.push(...mensaje.sucesos);
    }
    this.flujo.dos.recibir(mensaje);
  }

  // La partida tal y como la ve este jugador.
  get visto() {
    return loQueVe(this.estado, this.equipo.asiento);
  }

  sentarse() {
    const { asiento, companero } = this.equipo;
    const { x, z } = ASIENTOS[asiento] ?? JUGADOR;
    this.camaraJugador.position.set(x, JUGADOR.y, z);
    if (companero) this.companero.poner(companero);
    else this.companero.quitar();
  }

  oir(x, z) {
    return oirDesde(x, z, this.camaraJugador.position);
  }

  oirZona(zona) {
    const { x, z } = ZONAS[zona].puestos[0];
    return this.oir(x, z);
  }

  crearDebug(grafica) {
    this.debug = new Debug({
      lienzo: this.render.domElement,
      render: this.render,
      rendimiento: this.rendimiento,
      grafica,
      estado: () => this.estado,
      provocarSuceso: (cual) => this.empezarSuceso(cual),
      provocarRuido: (sonido) => this.sonarSuceso({ tipo: 'lejano', sonido }),
      cambiarNoche: () => this.flujo.jugar((this.estado.noche % NOCHES.length) + 1),
    });
  }

  // Dibuja una vez cada tipo de imagen, para que no haya tirones al jugar.
  calentar() {
    this.pesas.ensenarTodo();
    this.ventana.actualizar({ puestos: 6, roto: 0.2 });
    this.sucesos.tele.visible = this.sucesos.reflejo.visible = true;
    this.companero.todo.visible = true;
    const { pinchazo, furia, huida } = this.presencia.escenas;
    for (const pieza of [pinchazo.jeringa.objeto, furia.foto.objeto, furia.lata, huida.gotas]) pieza.visible = true;
    this.calle.poner('correr');
    this.dibujo.pintarJugador(this.camaraJugador, 0, 0);
    this.calle.poner(null);
    this.dibujo.pintarJugador(this.camaraJugador, 0, 0);
    this.dibujo.pintarMonitor(this.camarasVigilancia[0], 0, false);
    this.pesas.descansar();
    this.ventana.actualizar({});
    this.companero.quitar();
    for (const escena of [pinchazo, furia, huida]) escena.terminar();
    this.sucesos.parar();
  }

  // `repite`: al volver a intentarlo no sale otra vez la escena.
  empezar(noche, repite = false) {
    const estado = crearEstado(noche);
    const jugadores = this.equipo.activo ? 2 : 1;
    if (NOCHES[noche - 1].escena && !repite) ponerEscenas(estado, NOCHES[noche - 1].escena, jugadores);
    this.presencia.jugadores = jugadores;
    this.limpiar(estado);
    this.cartel.raiz.hidden = true;
    this.porPresentar = true;
  }

  // El cartel sale al empezar la noche de verdad, después de la escena.
  presentar() {
    if (!this.porPresentar || this.estado.escena || this.estado.siguen.length) return;
    this.porPresentar = false;
    this.cartel.mostrar(this.estado.noche);
    if (this.estado.noche === 1) this.mensaje.empezar(MENSAJE_ENCARGADO); // la grabación de la mesa
    if (this.equipo.activo) this.subtitulos.mostrar({ tipo: 'puesto', lado: this.equipo.asiento });
  }

  // Detrás del menú se ve la recepción, con El Chipi entrenando al otro lado del cristal.
  prepararMenu() {
    const estado = crearEstado(1);
    estado.malo.zona = 'maquinas';
    estado.malo.puesto = ZONAS.maquinas.puestos.findIndex(({ animacion }) => animacion === 'biceps');
    this.limpiar(estado);
    this.cartel.raiz.hidden = true;
  }

  limpiar(estado) {
    this.estado = estado;
    this.porPresentar = false;
    this.sentarse();
    this.paseo.soltar();
    this.recorrido = 0;
    this.avisadoSalida = false;
    this.cambios.reiniciar(estado);
    this.sucesos.parar();
    this.calle.poner(null);
    this.sonido.subirEfectos(false);
    this.sacudida = 0;
    this.golpes = [];
    this.sonido.callarEfectos();
    this.sonido.callar();
    this.sonido.callarSusto();
    this.mensaje.parar();
    this.subtitulos.borrar();
    this.pausar(false);
  }

  pausar(pausado) {
    this.enPausa = pausado;
    this.sonido.pausar(pausado);
  }

  aplicarOpciones() {
    const { brillo, reducirDestellos } = this.opciones;
    this.sonido.ajustar();
    this.render.domElement.style.filter = brillo === 1 ? '' : `brightness(${brillo})`;
    this.dibujo.fuerzaInterferencia = reducirDestellos ? INTERFERENCIA_SUAVE : 1;
    this.presencia.sinParpadeo = reducirDestellos;
    this.presencia.sinTemblor = this.opciones.reducirTemblor;
  }

  ajustar() {
    const aspecto = innerWidth / innerHeight;
    this.render.setPixelRatio(this.rendimiento.escala);
    this.render.setSize(innerWidth, innerHeight, false);
    this.dibujo.ajustar(aspecto);
    for (const camara of [this.camaraJugador, ...this.presencia.camaras3D, this.debug?.camara, ...this.camarasVigilancia]) {
      if (!camara) continue;
      camara.aspect = aspecto;
      camara.updateProjectionMatrix();
    }
  }

  // Un fotograma. `real` es el tiempo medido, sin recortar.
  avanzar(real) {
    const segundos = this.enPausa ? 0 : Math.min(Math.max(real, 0), 0.1);
    if (this.rendimiento.medir(real)) this.ajustar();
    this.vivir(segundos);
    this.actualizarEscena(segundos);
    this.interferirSiEsta(segundos);
    this.sonido.actualizar(mezclar(this.visto, this.flujo.lugar, this.mensaje.hablando), this.hayCorriente);
    this.hud.actualizar(this.estado, this.visto, this.equipo.asiento);
    this.monitor.actualizar(this.visto);
    this.rotulo.actualizar(this.estado, this.equipo.asiento);
    this.callarSiSalta();
    this.equipo.mandarMirada(this.andando ? { ...this.vista, ...this.sitio } : this.vista, real);
    this.pintar(segundos);
  }

  // Lo que pasa en la partida, sin dibujar nada.
  vivir(segundos) {
    const { jugando } = this.flujo;
    if (jugando) this.jugar(segundos);
    const sucesos = recogerSucesos(this.estado);
    if (jugando) this.equipo.mandarEstado(this.estado, sucesos, segundos);
    sucesos.forEach((suceso) => this.reaccionar(suceso));
    this.sonarCambios();
  }

  // Con la pestaña oculta el navegador deja de dibujar. Si se juega con otro, la partida
  // tiene que seguir para que él no se quede congelado.
  seguirOculto() {
    let antes = performance.now();
    setInterval(() => {
      const ahora = performance.now();
      let quedan = Math.min((ahora - antes) / 1000, 3);
      antes = ahora;
      if (!document.hidden || !this.equipo.activo || this.enPausa) return;
      for (; quedan > 0; quedan -= 0.1) this.vivir(Math.min(quedan, 0.1));
    }, 200);
  }

  jugar(segundos) {
    const { estado } = this;
    if (this.equipo.manda) avanzarPartida(estado, segundos);
    else adelantar(estado, segundos);
    this.presentar();
    this.mensaje.actualizar(segundos);
    if (!estado.resultado) return;
    this.subtitulos.borrar();
    this.mensaje.parar();
    this.sonido.callar();
    if (estado.resultado === 'superada') {
      this.sonido.callarEfectos();
      this.sonido.efecto('alarma');
    }
    this.flujo.terminar(estado.resultado);
  }

  // Puertas, luces y monitor suenan aunque no los haya tocado el jugador.
  sonarCambios() {
    for (const { que, lado } of this.cambios.mirar(this.visto)) {
      if (que === 'monitorCierra') this.sonido.pararPisadas();
      if (que === 'camara') this.dibujo.interferir(0.5);
      if (MONITOR.has(que) && this.estado.ataque) continue;
      this.sonido.efecto(que, EN_PUERTA[lado]);
    }
  }

  // Si la cámara lo tiene delante, la imagen falla a ratos.
  interferirSiEsta(segundos) {
    if (loMiran(this.visto) && Math.random() < segundos * 0.7) this.dibujo.interferir(0.25 + Math.random() * 0.2);
  }

  get hayCorriente() {
    return Boolean(this.estado.escena || this.estado.escape) || (!this.estado.sinBateria && !hayApagon(this.estado));
  }

  reaccionar(suceso) {
    const { tipo, lado } = suceso;
    this.subtitulos.mostrar(this.conAyuda(suceso));
    const { reducirDestellos, reducirTemblor } = this.opciones;
    this.sonarSuceso(suceso);
    if (tipo === 'golpe') this.golpes = (suceso.uno ? UN_GOLPE : PUERTAS.golpes).map((espera) => ({ espera, lado }));
    if ((tipo === 'pasos' || tipo === 'carrera') && !reducirDestellos) parpadearLuz(this.puertas[suceso.seVe ?? lado] ?? this.boton);
    if (tipo === 'avisoMudo' && !reducirDestellos) parpadearLuz(this.puertas[lado]);
    if (tipo === 'corte') this.presencia.recolocar();
    if (tipo === 'silbato') this.sonido.silbato();
    if (tipo === 'musica') this.sonido.musica(this.estado.malo.silbato);
    if (tipo === 'silencio') this.sonido.callar();
    if (tipo === 'ataque' || tipo === 'silbato') this.mensaje.parar();
    if (tipo === 'ataque') {
      this.subtitulos.borrar();
      this.sonido.callarEfectos();
      this.sonido.susto();
      if (!reducirTemblor) this.sacudida = IMAGEN.temblorSusto;
    }
  }

  // La primera noche, el aviso de los pasos recuerda qué se puede hacer.
  conAyuda(suceso) {
    if (suceso.tipo === 'esperale' && suceso.lado !== this.equipo.asiento) return { tipo: 'teEspera' };
    return suceso.tipo === 'pasos' && this.estado.noche === 1 ? { ...suceso, tipo: 'pasosAyuda' } : suceso;
  }

  // Con cada golpe tiembla la puerta, la vista y la luz del pasillo; si miras las cámaras, falla la imagen.
  darGolpes(segundos) {
    for (const golpe of this.golpes) golpe.espera -= segundos;
    const ahora = this.golpes.filter(({ espera }) => espera <= 0);
    if (!ahora.length) return;
    this.golpes = this.golpes.filter(({ espera }) => espera > 0);
    const puerta = this.puertas[ahora[0].lado];
    if (!this.opciones.reducirDestellos) parpadearLuz(puerta);
    if (this.visto.monitor.abierto) this.dibujo.interferir(0.3);
    if (this.opciones.reducirTemblor || this.estado.ataque) return;
    golpearPuerta(puerta);
    this.sacudida = IMAGEN.temblorPuerta;
  }

  sonarSuceso(suceso) {
    const { tipo, lado, zona, desde, sonido, cual } = suceso;
    const { estado } = this;
    this.sonarAsedio(suceso);
    if (['pasos', 'carrera', 'niLuz'].includes(tipo)) this.sonido.efecto(tipo, EN_PUERTA[lado]);
    if (tipo === 'golpe') this.sonido.efecto(suceso.uno ? 'embestida' : tipo, EN_PUERTA[lado]);
    if (tipo === 'grito') this.gritar(sonido, lado ? EN_PUERTA[lado] : this.oirZona(zona));
    if (tipo === 'wc') this.sonido.efecto(sonido, this.oirZona('wc'));
    if (tipo === 'movimiento' && (desde === 'wc' || zona === 'wc')) this.sonido.efecto('puertaWc', this.oirZona('wc'));
    if (tipo === 'movimiento' && ZONAS[zona].sonido) this.sonido.efecto(ZONAS[zona].sonido, this.oirZona(zona));
    if (tipo === 'lejano') this.sonido.efecto(sonido, this.oir(...MIEDO.origen[sonido]));
    if (tipo === 'corte' || (tipo === 'fallo' && camaraCortada(estado) && this.visto.monitor.abierto)) this.sonido.efecto('corte');
    if (tipo === 'apagon' || tipo === 'vuelveLuz') this.sonido.efecto(tipo);
    if (tipo === 'silbato') this.sonido.efecto('apagon');
    if (tipo === 'suceso') this.empezarSuceso(cual);
  }

  gritar(sonido, desde) {
    if (GRABADOS[sonido]) this.sonido.gritar(sonido, desde, GRABADOS[sonido]);
    else this.sonido.efecto(sonido, desde);
  }

  // Los sonidos fuertes salen del lado de verdad; los falsos, flojos y de lejos.
  sonarAsedio({ tipo, lado }) {
    if (tipo === 'asedio') this.sonido.subirEfectos(true);
    if (tipo === 'sinCamaras') this.sonido.efecto('corte');
    if (tipo === 'pasosFalsos') this.sonido.efecto(tipo, LEJOS_DE_PUERTA[lado]);
    if (tipo === 'huye' || tipo === 'destello') this.sonido.efecto(tipo, EN_PUERTA[lado]);
    if (['escucha', 'teOye', 'seVa'].includes(tipo)) this.sonido.efecto(tipo, VENTANAL);
  }

  empezarSuceso(cual) {
    const sitio = { tele: [0.5, 6.2], polea: [1.2, 9.6], reflejo: [1, 3.6] }[cual];
    this.sucesos.empezar(cual);
    this.sonido.efecto(cual, sitio ? this.oir(...sitio) : {});
  }

  actualizarEscena(segundos) {
    const { estado } = this;
    this.darGolpes(segundos);
    this.girarCabeza(segundos);
    actualizarPuertas(this.puertas, estado, segundos);
    if (this.presencia.actualizar(this.visto, segundos, this.debug?.libre)) this.dibujo.interferir();
    if (estado.escape) this.companero.andar(this.equipo.mirada, segundos);
    else this.companero.actualizar(estado, this.equipo.mirada, segundos, Boolean(estado.escena && ESCENAS[estado.cualEscena].conPersonajes));
    this.prepararSalida(segundos);
    this.sonarEntreno();
    this.puertaWc.actualizar(estado, segundos, { hayCorriente: this.hayCorriente, sinDestellos: this.opciones.reducirDestellos });
    this.moverVentanal(segundos);
    this.moverCalle();
    const ambiente = { hayCorriente: this.hayCorriente, sinDestellos: this.opciones.reducirDestellos, cortada: camaraCortada(estado) };
    if (this.sucesos.actualizar(this.visto, segundos, ambiente)) this.dibujo.interferir();
    this.apagon(!this.hayCorriente || this.presencia.seVaLaLuz(estado) || this.presencia.parpadeo > 0);
    const hora = (estado.escena && ESCENAS[estado.cualEscena].hora) || textoHora(estado);
    this.reloj.ponerHora(this.hayCorriente ? hora : '');
    this.luces.ambiente.intensity = this.luzAmbiente();
  }

  // Tablones, cristal y botón rojo, según la escena o lo que lleve la noche.
  moverVentanal(segundos) {
    const { estado } = this;
    const { asedio, luces, escena, cualEscena, noche } = estado;
    const enEscena = escena ? { boton: ventanalBoton, rotura: ventanalRotura }[cualEscena]?.(pasado(estado)) : null;
    this.ventana.actualizar(enEscena ?? { puestos: asedio.tablones, roto: asedio.roto ? Infinity : null });
    this.boton.actualizar({
      hay: NOCHES[noche - 1].asedio !== undefined,
      tapa: enEscena?.tapa ?? Number(asedio.boton),
      encendido: enEscena?.foco ?? luces.ventana,
      hayCorriente: this.hayCorriente,
    }, segundos);
  }

  // Al final sale a la calle: se abre la puerta principal y aparece el decorado de fuera.
  moverCalle() {
    const { estado } = this;
    const s = estado.escena && estado.cualEscena === 'huida' ? pasado(estado) : 0;
    if (estado.escape) this.calle.poner('salir');
    else this.calle.poner(MODO_CALLE[estado.escena && estado.cualEscena] ?? (s >= CORRE ? 'correr' : null));
    const puerta = estado.escena && { llegada: puertaLlegada, vaso: puertaVaso }[estado.cualEscena];
    const abierta = estado.escape ? 1.45 : puerta ? 1.45 * puerta(pasado(estado)) : THREE.MathUtils.smoothstep(s, ABRE, ABRE + 0.3) * 1.45;
    this.moviles['entrada.hojaIzquierda'].rotation.y = abierta;
    this.moviles['entrada.hojaDerecha'].rotation.y = -abierta;
    this.enCalle = s > FUERA;
  }

  // Lo que suena mientras entrena, desde el sitio en el que está.
  sonarEntreno() {
    const { suenan, malo } = this.presencia;
    if (this.estado.escena) this.sonarEscena(suenan);
    else if (this.flujo.jugando) for (const efecto of suenan) this.sonido.efecto(efecto, this.oir(malo.objeto.position.x, malo.objeto.position.z));
    suenan.length = 0;
  }

  // Al saltar una escena, quien estuviera hablando se calla.
  callarSiSalta() {
    const ahora = this.estado.escena ? this.estado.cualEscena : null;
    if (ahora !== this.escenaDeAntes) this.sonido.callarDialogo();
    this.escenaDeAntes = ahora;
  }

  sonarEscena(suenan) {
    for (const efecto of suenan) {
      if (efecto.startsWith('voz:')) this.sonido.decir(efecto.slice(4));
      else if (GRABADOS[efecto]) this.sonido.gritar(efecto, { lado: 0, distancia: 1 }, GRABADOS[efecto], 1.6);
      else this.sonido.efecto(efecto, { lado: 0, distancia: 1.2 });
    }
  }

  luzAmbiente() {
    if (this.debug?.luzTrabajo) return DEBUG.luzExtra;
    if (this.enCalle) return LUZ.amanecer;
    if (this.estado.escape) return LUZ.escape;
    if (this.estado.escena && this.estado.cualEscena === 'vaso') return LUZ.dia;
    if (this.estado.escena && this.estado.cualEscena === 'llegada') return LUZ.llegada;
    return LUZ.ambiente * (this.visto.monitor.abierto ? LUZ.gananciaCamaras : 1);
  }

  // En los menús el ratón solo controla el menú: la vista se queda quieta, de frente.
  dondeMirar() {
    const { ataque } = this.estado;
    if (ataque) return giroHaciaAtaque(ataque.lado, this.camaraJugador.position);
    return giroDeseado(this.flujo.jugando ? this.raton : { x: 0, y: 0 }, JUGADOR);
  }

  girarCabeza(segundos) {
    const { estado, vista, camaraJugador } = this;
    if (this.andando) {
      this.pasear(segundos);
      return;
    }
    if (this.visto.monitor.abierto) return;
    const objetivo = this.dondeMirar();
    const suavidad = estado.ataque ? JUGADOR.suavidadAtaque : JUGADOR.suavidad;
    vista.giro = acercar(vista.giro, objetivo.giro, suavidad, segundos);
    vista.inclinacion = acercar(vista.inclinacion, objetivo.inclinacion, suavidad, segundos);
    // Con giro 0 mira hacia x = 0, a través del cristal.
    camaraJugador.rotation.y = THREE.MathUtils.degToRad(90 + vista.giro);
    camaraJugador.rotation.z = 0;
    camaraJugador.rotation.x = THREE.MathUtils.degToRad(vista.inclinacion);
    this.sacudir(segundos);
  }

  get andando() {
    return Boolean(this.estado.escape) && !this.estado.escena;
  }

  get sitio() {
    const { x, z } = this.camaraJugador.position;
    return { x, z };
  }

  // Sale andando: mira con el ratón o las flechas y no atraviesa nada.
  pasear(segundos) {
    const { vista, camaraJugador, equipo, estado } = this;
    const mandos = this.flujo.jugando ? this.paseo.mandos : { avance: 0, lado: 0, gira: 0 };
    Object.assign(vista, mirarConRaton(vista, this.vision.recoger(), this.opciones.sensibilidad, ESCAPE));
    vista.giro -= mandos.gira * ESCAPE.giroTeclas * segundos;
    const antes = this.sitio;
    const { x, z } = andar(antes, vista.giro, mandos, segundos, this.suelo);
    const pasos = Math.floor(this.recorrido / ESCAPE.zancada);
    this.recorrido += Math.hypot(x - antes.x, z - antes.z);
    if (Math.floor(this.recorrido / ESCAPE.zancada) > pasos) this.sonido.efecto('pasoPropio');
    const bote = this.opciones.reducirTemblor ? 0 : Math.abs(Math.sin((this.recorrido / ESCAPE.zancada) * Math.PI)) * 0.035;
    camaraJugador.position.set(x, acercar(camaraJugador.position.y, ESCAPE.altura - bote, 8, segundos), z);
    camaraJugador.rotation.set(THREE.MathUtils.degToRad(vista.inclinacion), THREE.MathUtils.degToRad(90 + vista.giro), 0);
    if (!equipo.manda) return;
    apuntarSitio(estado, equipo.asiento, { x, z });
    if (equipo.companero && (equipo.mirada.x || equipo.mirada.z)) apuntarSitio(estado, equipo.companero, equipo.mirada);
  }

  // El maletín, quien mira desde enfrente y las indicaciones para llegar.
  prepararSalida(segundos) {
    const { estado, maletin, encapuchado } = this;
    const hay = Boolean(estado.escape);
    maletin.objeto.visible = encapuchado.objeto.visible = hay;
    const anda = this.andando && this.flujo.jugando;
    if (!anda) this.vision.soltar();
    this.paseo.actualizar(anda, { atrapado: this.vision.atrapado, metros: distanciaAlMaletin(this.sitio), rumbo: rumbo(this.sitio, this.vista.giro), cerca: estaCerca(this.sitio) });
    if (!hay) return;
    if (!this.avisadoSalida) this.subtitulos.mostrar({ tipo: 'escape' });
    if (!this.avisadoSalida) this.vision.atrapar();
    this.avisadoSalida = true;
    const s = estado.escena ? pasado(estado) : 0;
    if (s) this.subtitulos.borrar();
    maletin.abrir(tapaMaletin(s));
    this.relojSalida = (this.relojSalida ?? 0) + segundos;
    encapuchado.mirar(this.sitio, this.relojSalida);
    encapuchado.ladear(ladeo(s));
  }

  sacudir(segundos) {
    if (this.sacudida < 0.01) return;
    this.sacudida *= Math.exp(-2.2 * segundos);
    const empujon = () => THREE.MathUtils.degToRad((Math.random() * 2 - 1) * this.sacudida);
    this.camaraJugador.rotation.set(this.camaraJugador.rotation.x + empujon(), this.camaraJugador.rotation.y + empujon(), empujon());
  }

  get aberracion() {
    const susto = this.estado.ataque && !this.opciones.reducirTemblor;
    return susto ? IMAGEN.aberracionSusto : IMAGEN.aberracion;
  }

  pintar(segundos) {
    const { visto: estado, dibujo } = this;
    this.debug?.actualizar(segundos);
    if (this.debug?.libre) dibujo.pintarJugador(this.debug.camara, segundos, 0);
    else if (estado.escena) dibujo.pintarJugador(this.presencia.camaraDe(estado), segundos, IMAGEN.aberracion);
    else if (estado.monitor.abierto) dibujo.pintarMonitor(this.camarasVigilancia[estado.monitor.camara - 1], segundos, camaraCortada(estado));
    else dibujo.pintarJugador(this.camaraJugador, segundos, this.aberracion);
  }
}

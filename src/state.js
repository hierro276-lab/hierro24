// Estado de una partida. Son solo datos: lo cambian los archivos de src/systems.
import { BATERIA, MALO } from './config.js';

export function crearEstado(noche = 1) {
  return {
    noche,
    escena: 0,              // segundos que quedan de escena
    siguen: [],             // las escenas que vienen justo después
    cualEscena: null,       // la última que ha salido (ver ESCENAS)
    segundos: 0,            // tiempo jugado desde las 00:00
    bateria: BATERIA.inicial,
    sinBateria: false,
    puertas: { izquierda: false, derecha: false }, // true = cerrada
    luces: { izquierda: false, derecha: false, ventana: false }, // true = encendida. ventana: el botón rojo
    monitor: { abierto: false, camara: 1, quien: null, cortes: {} }, // quien: silla que las usa (jugando dos). cortes: segundos sin señal por cámara
    malo: {
      zona: MALO.zonaInicial,
      puesto: 0,
      intento: null,        // segundos hasta que intente moverse
      enZona: 0,            // segundos desde que llegó a esta zona
      ruidoWc: null,        // segundos hasta el próximo ruido del baño
      espera: 0,            // segundos que le quedan en la puerta
      corre: 0,             // si viene corriendo, lo que tarda en llegar
      grito: null,          // segundos hasta el próximo grito
      destellos: [],        // cuándo le ha dado cada destello de luz en la puerta
      mirado: 0,            // segundos seguidos que lo miras por cámara
      espasmoHecho: false,
      silbato: null,        // sin batería: segundos hasta el ataque
      esperaMusica: 0,      // sin batería: segundos hasta que suene la música
      musica: 'antes',      // 'antes', 'sonando' o 'cortada'
    },
    averias: {
      fallo: null,          // segundos hasta que falle una cámara (noche 2)
      apagones: null,       // momentos en los que se irá la luz (noche 3)
      apagon: 0,            // segundos que quedan de apagón
    },
    asedio: {
      fase: null,           // 'clavando', 'lejos', 'puerta', 'escucha' o 'rompiendo' (noche 3, desde la 01:00)
      queda: 0,             // segundos de esta fase
      tablones: 0,          // los que ya ha clavado
      sinCamaras: false,
      boton: false,         // ya se ha descubierto el botón rojo
      roto: false,          // ya ha roto el ventanal
      luz: 0,               // segundos seguidos que lleva dándole la luz
      visitas: 0,
      truco: null,          // aviso falso pendiente
    },
    miedo: {
      lejano: null,         // segundos hasta el próximo ruido que engaña
      ultimo: null,         // para no repetirlo
      sucesos: null,        // los dos sucesos raros de la noche
    },
    escape: null,           // salida andando, al acabar la última noche (ver systems/escape.js)
    ataque: null,           // { lado, segundos } mientras dura el susto
    sucesos: [],            // avisos para el dibujo y el sonido
    resultado: null,        // 'superada' o 'derrota'
  };
}

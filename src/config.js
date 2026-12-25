// TODOS los números ajustables del juego. Unidades: metros, segundos y grados.
// x: de la pared de espejos (0) a la contraria (12). z: de la calle (0) al fondo (25).
import { TIEMPOS } from './guion.js';

export const SALA = { ancho: 12, largo: 25, alto: 3.5 };

export const COLORES = {
  amarillo: '#E3C62B',
  led: '#2F5BFF',
  azulOscuro: '#1F2350',
  calida: '#FFD27A',
  ladrillo: '#B3AEC0',
  suelo: '#14151A',
  noche: '#070a14',
};

export const COLUMNAS = [
  { x: 2.5, z: 8 },
  { x: 8.2, z: 8 },
  { x: 2.5, z: 18 },
];
export const LADO_COLUMNA = 0.5;

export const BLOQUE_WC = { x1: 8.5, x2: 12, z1: 4, z2: 11.5, puerta: { z: 9, ancho: 0.9, alto: 2.1 } };

export const RECEPCION = {
  x1: 8.5, x2: 12, z1: 13, z2: 18,
  cristal: { z1: 13.7, z2: 17.3, y1: 1.1, y2: 2.45 },
  puerta: { x: 10.4, ancho: 1.1, alto: 2.15 }, // las dos puertas miden lo mismo
};

export const JUGADOR = {
  x: 11, y: 1.5, z: 15.5,
  campoVision: 62,
  giroMaximo: 68,       // cuánto gira a cada lado
  inclinacion: -5,      // mira un poco hacia abajo
  inclinacionMaxima: 5,
  inclinacionAtaque: 23,
  suavidadAtaque: 22,
  suavidad: 10,         // más alto = gira más rápido
};

// Jugando dos, cada silla queda junto a su puerta. Solo, el jugador está en medio (JUGADOR).
export const ASIENTOS = {
  izquierda: { x: 11, z: 16.3 },
  derecha: { x: 11, z: 14.7 },
};

// Conexión entre los dos ordenadores.
export const RED = {
  servidor: 'wss://hierro24.vercel.app/api/sala', // los dos se conectan aquí (código en `api/`)
  segundosEntrar: 10,        // espera máxima a que conteste el servidor
  intentosEntrar: 5,         // veces que se busca la sala antes de decir que no existe
  segundosReintento: 0.6,
  segundosRelevo: 200,       // Vercel corta a los 300 s: antes se cambia a una conexión nueva
  minutosEspera: 20,         // si no entra nadie, la sala caduca
  segundosSilencio: 7,       // sin noticias del otro, se da por perdido
  copiasPorSegundo: 15,
  miradasPorSegundo: 10,
};

export const CAMARAS = [
  { nombre: 'Entrada', posicion: [1, 3, 7.5], mira: [9, 1, 0.5] },
  { nombre: 'Reloj', posicion: [7.5, 3, 2], mira: [0, 1.5, 6] },
  { nombre: 'Máquinas', posicion: [7.8, 3, 8.5], mira: [3, 1, 15] },
  { nombre: 'Mancuernas', posicion: [7.5, 3, 18.5], mira: [1, 1, 24] },
  { nombre: 'Pierna', posicion: [10.4, 3, 18.3], mira: [9.9, 1, 24] },
  { nombre: 'WC', posicion: [4.5, 3, 9], mira: [8.5, 1, 9] },
];
export const CAMPO_VISION_CAMARAS = 60;

export const RELOJ = { horas: 6, segundosPorHora: 60 };

// Todo en % de batería (por segundo, salvo la inicial).
export const BATERIA = {
  inicial: 100,
  gastoFijo: 0.12,
  gastoPuerta: 0.24,
  gastoLuz: 0.24,
  gastoMonitor: 0.17,
};

export const PUERTAS = {
  segundosCierre: 0.22,
  segundosEncendido: 0.12,
  golpes: [0, 0.42, 0.95],   // en qué segundo da cada golpe El Chipi
  segundosTemblor: 0.45,
  temblor: 0.06,            // metros que se mueve la persiana
  separacionLuz: 0.75,  // metros entre la puerta y su fluorescente
};

// Encender y apagar rápido la luz de su puerta lo ahuyenta, esté abierta o cerrada.
// Cuántos destellos hacen falta lo dice cada noche (`destellos`, en NOCHES).
export const DESTELLOS = {
  plazo: 3,             // segundos que hay para darlos todos, si la noche no dice otro
  aturde: 0.6,          // tras cada uno tarda al menos esto en entrar o golpear
  retroceso: 0.12,      // metros que se echa atrás con cada uno
};

// A veces viene corriendo: la luz le da igual y solo lo para la puerta cerrada, con un solo golpe.
// Los pares son [al empezar la noche, a las 06:00].
export const CARRERA = {
  recorrido: { desde: 3.4, segundos: 1.7, desvio: 0.5 }, // se le ve cruzar desde esa x justo antes de llegar
  golpeBateria: 1,
};

// Dónde está cada máquina. giro en radianes: 0 mira hacia el fondo (z crece).
const HACIA_SALA = Math.PI / 2;      // de espaldas a la pared de espejos
const HACIA_ESPEJOS = -Math.PI / 2;
const HACIA_CALLE = Math.PI;
export const MAQUINAS = {
  jalon: { x: 1.2, z: 9.6, giro: HACIA_SALA },
  jaula: { x: 1.05, z: 11.4, giro: HACIA_SALA },
  pressPecho1: { x: 1.15, z: 13.3, giro: HACIA_SALA },
  pressPecho2: { x: 1.15, z: 16.6, giro: HACIA_SALA },
  pressPecho3: { x: 5.5, z: 15.2, giro: -0.4 },
  cruce: { x: 4.2, z: 10.9, giro: HACIA_SALA },
  cinta1: { x: 6.4, z: 9.75, giro: HACIA_ESPEJOS },
  cinta2: { x: 6.4, z: 10.85, giro: HACIA_ESPEJOS },
  extension1: { x: 5.4, z: 13.2, giro: 2.5 },
  prensa1: { x: 4.6, z: 17, giro: HACIA_ESPEJOS },
  banco1: { x: 3.3, z: 12.9, giro: 0.3 },
  arbol: { x: 6.75, z: 13.2, giro: 1.2 },
  bici1: { x: 6.85, z: 16.2, giro: HACIA_SALA + 0.12 },
  bici2: { x: 6.85, z: 17, giro: HACIA_SALA + 0.12 },
  bici3: { x: 6.85, z: 17.8, giro: HACIA_SALA + 0.12 },
  mancuernero: { x: 0.42, z: 21.4, giro: HACIA_SALA },
  banco2: { x: 1.9, z: 19.7, giro: HACIA_SALA },
  banco3: { x: 1.9, z: 21.1, giro: HACIA_SALA },
  banco4: { x: 1.9, z: 23.2, giro: HACIA_SALA },
  pressBanca1: { x: 5.2, z: 20.2, giro: HACIA_SALA + 0.05 },
  pressBanca2: { x: 5.3, z: 22.5, giro: HACIA_SALA },
  extension2: { x: 3.6, z: 24.3, giro: HACIA_CALLE },
  jaulaSentadilla: { x: 7.7, z: 24.2, giro: HACIA_CALLE },
  prensa2: { x: 11.2, z: 20.7, giro: HACIA_CALLE },
  prensa3: { x: 10.65, z: 22.65, giro: HACIA_ESPEJOS },
  empujeCadera: { x: 9.6, z: 24.1, giro: HACIA_CALLE },
  extension3: { x: 8.1, z: 20.4, giro: HACIA_SALA },
};

// Puesto del malo en una máquina. alReves: mirando hacia el otro lado.
function enMaquina(maquina, animacion, camaras, { alReves = false, ...mas } = {}) {
  const { x, z, giro } = MAQUINAS[maquina];
  const mira = giro + (alReves ? Math.PI : 0);
  return { maquina, x, z, mira: [x + Math.sin(mira), z + Math.cos(mira)], animacion, camaras, ...mas };
}

// Baño: cuando vuelve, se le ve entrar y cerrar la puerta. Luego solo se le oye.
export const WC = {
  puestoEntrar: 1,
  recorrido: { desde: [6.3, 9], hasta: [9.8, 9.05], segundos: 3.6 },
  abre: 0.7,
  cierra: 3.1,
  segundosMinimos: 14,               // lo que se queda dentro como poco
  cadaRuido: [2.5, 6],
  sonidos: ['cisterna', 'goteo', 'golpesWc', 'gemido', 'risa', 'arcada', 'tararea', 'aranazos'],
};

// Al ponerse en una máquina, a veces va a un ritmo que no es normal: [ritmo, probabilidad].
// 0 es a tirones: se para y salta.
export const RITMOS = [[1, 0.5], [2.6, 0.25], [0.6, 0.1], [0, 0.15]];
export const SEGUNDOS_MIRAR_CAMARA = 1.8; // si lo miras más que esto, gira la cabeza hacia ti

// Escenas. `segundos` es lo que duran las posturas de cada una (src/monster/escenas).
// hora: lo que marca el reloj de la pared, si no es la de la partida.
export const ESCENAS = {
  // Antes de la noche 1. Duran lo que tarden los diálogos (guion.js)
  vaso: { segundos: TIEMPOS.vaso.fin, conPersonajes: true, rotulo: '17:40 · Unas horas antes', hora: '17:40' },
  llegada: { segundos: TIEMPOS.llegada.fin, conPersonajes: true, rotulo: '23:30 · Primer día de trabajo', hora: '23:30' },
  charla: { segundos: TIEMPOS.charla.fin, conPersonajes: true, rotulo: '23:59 · Recepción', hora: '23:59', soloADos: true },
  pinchazo: { segundos: 10.12, rotulo: '23:47 · Antes de tu turno', hora: '23:47' }, // al empezar la noche 2
  furia: { segundos: 17.5, rotulo: '23:47 · Sabe quién eres', hora: '23:47' },        // al empezar la noche 3
  boton: { segundos: 10, rotulo: '01:00 · Tapa el ventanal' },
  rotura: { segundos: 7, rotulo: '03:00 · El ventanal' },
  huida: { segundos: 15.5, rotulo: '06:00 · Fin del turno', hora: '06:00' },          // al superar la noche 3
  maletin: { segundos: 13.6, rotulo: '06:00 · La salida', hora: '06:00' },            // y al recoger el maletín
};

// Después de la huida, los vigilantes salen andando. Ya no hay peligro.
export const ESCAPE = {
  velocidad: 2.3,           // metros por segundo
  radio: 0.24,              // lo que ocupa una persona
  altura: 1.62,             // de los ojos, de pie
  tope: 0.55,               // no se pasa de esta z: la calle no se pisa
  giroRaton: 0.12,          // grados por píxel, con la sensibilidad al 100 %
  giroTeclas: 105,          // grados por segundo
  inclinacionMaxima: 70,
  zancada: 0.72,            // metros por paso
  maletin: { x: 9.6, z: 0.5 },
  alcance: 1.35,
  margen: 0.4,              // de más para el que va por internet, que llega con un poco de retraso
  segundosEspera: 20,       // lo que se espera al compañero
  encapuchado: { x: 9.1, z: -16.1 },
};
export const ESCENA = {
  fundido: 0.8,                       // entra desde negro
  corte: 0.25,                       // y acaba en negro
  sitio: { x: 2.3, z: 4.6, mira: [5, 4.2] },
  luz: 14,
};

// Zonas por las que se mueve el malo.
// destinos: a dónde puede ir desde ahí.
// puestos: dónde se coloca (y sube algo si el asiento es alto), hacia qué punto [x, z] mira, con qué animación
// y qué cámaras lo ven ahí (lo comprueba un test).
// sonido: lo que se oye cuando llega.
// porCristal: el jugador puede verlo desde la recepción sin usar las cámaras.
export const ZONAS = {
  wc: {
    nombre: 'WC', destinos: ['despejada', 'maquinas'],
    puestos: [
      { x: 8.35, z: 9, mira: [4.5, 9], animacion: 'impaciente', camaras: [6], soloInicio: true },
      { x: 7.4, z: 9, mira: [10, 9], animacion: 'caminar', camaras: [6], seEsconde: WC.cierra },
    ],
  },
  despejada: {
    nombre: 'Zona despejada', destinos: ['reloj', 'maquinas', 'wc'],
    puestos: [
      { x: 4.5, z: 3.5, mira: [1, 7.5], animacion: 'boxeo', camaras: [1, 2] },
      { x: 5.4, z: 2.2, mira: [5.4, 0], animacion: 'flexiones', camaras: [1] },
      { x: 4.6, z: 4.2, mira: [6.6, 6.6], animacion: 'arana', camaras: [1, 2] },
      { x: 8.12, z: 7.55, mira: [9, 7.55], animacion: 'cabezazos', camaras: [1, 6] },
      { x: 4.3, z: 5, mira: [3, 7.5], animacion: 'bailar', camaras: [1, 2] },
    ],
  },
  reloj: {
    nombre: 'Reloj', destinos: ['despejada', 'maquinas', 'wc'],
    puestos: [
      { x: 1.4, z: 5.4, mira: [0, 5.1], animacion: 'posar', camaras: [2] },
      { x: 1.35, z: 3.6, mira: [0, 3.4], animacion: 'fotos', camaras: [1, 2] },
      { x: 1.4, z: 5.4, mira: [0, 5.1], animacion: 'fotos', camaras: [2] },
    ],
  },
  maquinas: {
    nombre: 'Máquinas', sonido: 'discos', destinos: ['reloj', 'mancuernas', 'puertaDerecha'], porCristal: true,
    puestos: [
      { x: 3.3, z: 16, mira: [7.8, 8.5], animacion: 'boxeo', camaras: [3] },
      enMaquina('jalon', 'jalon', [3], { alReves: true }),
      enMaquina('jaula', 'dominadas', [2, 3], { alReves: true }),
      enMaquina('jaula', 'murcielago', [2, 3], { alReves: true }),
      enMaquina('pressPecho1', 'pressPecho', [3]),
      enMaquina('pressPecho2', 'pressPecho', [3]),
      enMaquina('pressPecho3', 'pressPecho', []),
      enMaquina('cruce', 'cruce', [3]),
      enMaquina('cinta1', 'correr', [3, 6]),
      enMaquina('cinta2', 'correr', [3, 6], { alReves: true }),
      enMaquina('extension1', 'extension', [3]),
      enMaquina('prensa1', 'prensa', [3]),
      enMaquina('banco1', 'inclinado70', [2, 3]),
      enMaquina('bici1', 'bici', [3]),
      enMaquina('bici2', 'bici', [3]),
      enMaquina('bici3', 'bici', [3]),
      { x: 3.3, z: 16, mira: [11, 15.5], animacion: 'biceps', camaras: [3] },
    ],
  },
  mancuernas: {
    nombre: 'Mancuernas', sonido: 'mancuerna', destinos: ['maquinas', 'pierna'], porCristal: true,
    puestos: [
      { x: 3.4, z: 22, mira: [7.5, 18.5], animacion: 'flexiones', camaras: [3, 4] },
      enMaquina('banco2', 'inclinado60', [4]),
      enMaquina('banco3', 'abdominales', [4]),
      enMaquina('banco4', 'inclinado90', [3, 4]),
      enMaquina('pressBanca1', 'pressBanca', [3, 4], { barra: 'barraPress1' }),
      enMaquina('pressBanca2', 'pressBanca', [3, 4, 5], { barra: 'barraPress2' }),
      enMaquina('extension2', 'extension', [3, 4, 5]),
      { x: 3.4, z: 22, mira: [7.5, 18.5], animacion: 'biceps', camaras: [3, 4] },
    ],
  },
  pierna: {
    nombre: 'Pierna', sonido: 'placas', destinos: ['mancuernas', 'puertaIzquierda'],
    puestos: [
      { x: 9.2, z: 21.6, mira: [10.4, 18.3], animacion: 'impaciente', camaras: [5] },
      { x: 7.7, z: 22.7, mira: [10.4, 18.3], animacion: 'sentadilla', camaras: [3, 5] },
      enMaquina('prensa2', 'prensa', [5]),
      enMaquina('prensa3', 'prensaAlta', [5]),
      enMaquina('empujeCadera', 'empujeCadera', [5]),
      enMaquina('extension3', 'extension', [3, 5]),
    ],
  },
  puertaDerecha: {
    nombre: 'Puerta derecha', lado: 'derecha',
    puestos: [{ x: 10.4, z: 12.6, mira: [11, 15.5], animacion: 'impaciente', camaras: [] }],
  },
  puertaIzquierda: {
    nombre: 'Puerta izquierda', lado: 'izquierda',
    puestos: [{ x: 10.4, z: 18.4, mira: [11, 15.5], animacion: 'boxeo', camaras: [] }],
  },
  // Solo en el asedio, con el cristal ya roto. Aquí no hay puerta: solo vale la luz del botón rojo.
  ventana: {
    nombre: 'Ventana rota', lado: 'ventana', porCristal: true,
    puestos: [{ x: 8.02, z: 15.1, mira: [11, 15.4], animacion: 'asomado', camaras: [3] }],
  },
  // Solo en el asedio: pegado al cristal, primero clavando y luego escuchando.
  ventanal: {
    nombre: 'Ventanal', destinos: [], porCristal: true,
    puestos: [
      { x: 8, z: 15.7, mira: [11, 15.6], animacion: 'clavar', camaras: [3] },
      { x: 8.05, z: 15.1, mira: [11, 15.5], animacion: 'escuchar', camaras: [3] },
    ],
  },
};

// Asedio de la última noche. Los pares son [al empezar, a las 06:00] o [mínimo, máximo].
export const ASEDIO = {
  tablones: 6,
  segundosLejos: [2, 4],             // descanso entre visitas
  prisa: [1, 0.7],                   // el descanso se acorta hasta esta parte
  segundosEnPuerta: [5.4, 4.6],        // lo que tarda en entrar si está abierta
  rotura: 3,                         // hora a la que rompe el ventanal
  segundosLuz: 1,                    // luz seguida, con la puerta cerrada, para echarlo
  segundosEntreGolpes: 3,
  golpeBateria: 1.5,
  segundosEscucha: [5, 8],           // pegado a los tablones
  segundosGracia: 1.2,               // para soltar lo que tuvieras pulsado
  segundosSiTeOye: 3,
  probabilidad: { cruzado: 0.55, falso: 0.5, escucha: 0.35, ventana: 0.4 },
  volumen: 1.9,                      // los efectos suenan así de más fuertes
};

// Dónde descansan las barras que levanta. Giro en radianes.
export const BARRAS = {
  barraPress1: { x: 4.59, y: 1.07, z: 20.23, giro: Math.PI / 2 + 0.05 },
  barraPress2: { x: 4.69, y: 1.07, z: 22.5, giro: Math.PI / 2 },
  barraSentadilla: { x: 7.7, y: 1.42, z: 23.53, giro: 0 },
};

// Lo que el jugador puede cambiar en Opciones, con sus valores normales.
export const OPCIONES = {
  volumen: 0.7,
  musica: 0.7,
  brillo: 1,
  sensibilidad: 1,
  reducirDestellos: false,
  reducirTemblor: false,
};

// Con "reducir destellos", la interferencia de las cámaras se queda en esta parte.
export const INTERFERENCIA_SUAVE = 0.3;

export const SUSTO = { rugido: 1, grito: 0.8 }; // volumen de los sonidos del ataque

// Grito al golpear una puerta cerrada: el rugido, más grave y tapado por el metal.
export const GRITO_PUERTA = { volumen: 0.42, velocidad: [0.74, 0.88], agudos: 2600 };

// Volumen de los gritos que pega mientras anda por el gimnasio.
export const GRITO_LIBRE = 0.6;

// Parte del sonido que retumba por todo el gimnasio.
export const RETUMBE = { golpe: 0.3, puertaCierra: 0.15, puertaAbre: 0.08, embestida: 0.4, dialogo: 0.12, carrera: 0.15, cristalRompe: 0.3, bramido: 0.25, grito: 0.35, golpeaSuelo: 0.3 };

// Ruidos que engañan (uno cada tantos segundos, sin repetir el último) y sucesos raros.
// La noche 3 casi no para, hasta que empieza el asedio, que trae sus propios engaños.
export const MIEDO = {
  lejanos: [
    { cada: [40, 75], sonidos: ['discos', 'pasosLejos', 'cinta'] },
    { cada: [32, 60], sonidos: ['mancuerna', 'pasosLejos', 'contar', 'placas'] },
    { cada: [9, 18], sonidos: ['contar', 'pasosLejos', 'mancuerna', 'discos', 'placas'] },
  ],
  // De dónde viene cada engaño: [x, z]. Todos al otro lado del cristal.
  origen: { discos: [2, 11], pasosLejos: [6, 15.5], cinta: [6.4, 10], mancuerna: [3, 21], contar: [4, 16], placas: [2, 13] },
  // Dos por noche, uno en cada tramo de horas, y distintos.
  sucesos: { horas: [[0.6, 2.6], [3, 5.2]], tipos: ['tele', 'polea', 'pantalla', 'reflejo'] },
  segundosTele: 9,
  segundosPolea: 6.8,
  segundosPantalla: 5,
  segundosReflejo: 45,     // espera como mucho esto a que alguien mire
  segundosVisto: 1.4,      // y desaparece poco después de verlo
};

export const IMAGEN = {
  grano: 0.05,
  vineta: 0.75,
  brilloSuave: 0.35,       // bloom: resplandor de lo que más brilla
  umbralBrillo: 1.3,
  aberracion: 0.0014,      // separación de colores hacia los bordes
  aberracionSusto: 0.014,
  temblorSusto: 2.6,       // grados
  temblorGolpe: 0.35,
  temblorPuerta: 1.3,      // cada golpe de El Chipi en una puerta
};

export const MUSICA = {
  fondoEnPuerta: 0.35,               // el silencio también asusta
  respiracion: 0.5,
  latido: 0.9,
  bateriaBaja: 20,                   // % desde el que se oye el corazón
  fuerza: 1.6,                       // volumen de la megafonía frente a lo demás
  capas: { ritmo: [0.55, 0.9], piano: [0.8, 0.45], cuerdas: [0.35, 1.3] }, // volumen de cada una [en calma, con miedo]
  porNoche: [1, 0.8, 0.55],          // la noche 3 es la más silenciosa
  menu: { volumen: 0.85, velocidad: 0.9, tension: 0.35 },
  enPuerta: 0.2,                     // baja para que se oiga lo que hay fuera
  hablando: 0.3,                     // mientras habla el encargado
  frenado: 0.14,                     // cuánto se ralentiza con la tensión al máximo
  // Lo cerca que está El Chipi del jugador en cada zona, de 0 a 1.
  cercania: {
    wc: 0, despejada: 0.1, reloj: 0.15, maquinas: 0.45, mancuernas: 0.5, pierna: 0.7, ventanal: 0.9, ventana: 1, puertaDerecha: 1, puertaIzquierda: 1,
  },
  tension: { porHora: 0.4, porCercania: 0.5, porBateria: 0.2 },
};

export const MALO = {
  zonaInicial: 'wc',
  zonaTrasGolpear: 'despejada',
  dado: 20,                          // se mueve si saca su nivel o menos
  segundosEntreIntentos: [9, 5],     // [a las 00:00, a las 06:00]
  segundosEnPuerta: [8, 5],
  segundosMirandolo: 6,              // lo que aguanta que lo miren por cámara
  segundosCorte: 4,                  // lo que tarda en volver esa cámara
  golpeBateria: 3,
  silbato: [9, 20],                  // sin batería, ataca entre estos segundos
  esperaMusica: 1.8,                 // del silbato a la cajita de música
  silencioAntesDeAtacar: 1.2,        // la música se corta y, después, ataca
  segundosAtaque: 1.35,
  segundosEspasmo: 1.2,
  segundosParpadeo: 0.16,            // apagón breve que tapa sus cambios de sitio
};

// Ajustado con simulaciones: un jugador normal pierde un 30 %, un 60 % y un 90 % de las veces.
// niveles: el del malo al empezar cada hora. Entre horas sube poco a poco.
// fallos: cada cuántos segundos falla una cámara y cuánto dura.
// apagones: entre qué horas cae cada uno y cuánto dura.
// asedio: hora a la que El Chipi tapa el ventanal (ver ASEDIO).
// forma: cuánto le ha cambiado el cuerpo. brio: lo rápido que hace los ejercicios.
// destellos: los que hacen falta para ahuyentarlo de una puerta.
// plazo: segundos para darlos.
// carrera: con qué probabilidad viene corriendo a una puerta y cuánto tarda en llegar.
// gritos: cada cuántos segundos grita, desde donde esté.
// escena y final: las que salen al empezar y al superar la noche.
// Los tiempos que no ponga una noche salen de MALO.
export const NOCHES = [
  {
    forma: 0, brio: 1, escena: ['vaso', 'llegada', 'charla'], destellos: 3, carrera: { probabilidad: 0.15, segundos: [6, 5] }, gritos: [30, 55],
    niveles: [0, 13, 16, 17, 18, 19], segundosEntreIntentos: [5.5, 3.2],
  },
  {
    forma: 1, brio: 1.25, escena: ['pinchazo'], destellos: 4, carrera: { probabilidad: 0.3, segundos: [4.4, 3.6] }, gritos: [18, 36],
    niveles: [15, 17, 18, 19, 20, 20], segundosEntreIntentos: [4, 2.4], segundosEnPuerta: [4.7, 3], golpeBateria: 1.5,
    fallos: { cada: [40, 70], dura: 8 },
  },
  {
    forma: 1.3, rojo: 2, brio: 1.5, escena: ['furia'], final: 'huida', escape: true, destellos: 6, plazo: 2, carrera: { probabilidad: 0.3, segundos: [4.2, 3.6] }, gritos: [9, 20],
    niveles: [17, 20, 20, 20, 20, 20], segundosEntreIntentos: [3.4, 2.4], segundosEnPuerta: [6, 4.5],
    apagones: { horas: [[0.2, 0.45], [0.6, 0.85]], dura: 6 }, asedio: 1,
  },
];

export const LUZ = {
  exposicion: 0.92,
  niebla: 0.07,
  ambiente: 0.2,
  reflejos: 0.45,
  led: 3.8,
  tiras: 1.15,           // brillo de los tubos azules del techo
  halo: 0.28,            // y de su resplandor en el techo
  espejos: 2.8,
  calle: 75,
  patio: 34,
  foco: 80,
  pasilloCentral: 5,
  recepcion: 0.75,
  pasillo: 26,
  ventanal: 30,           // el foco del botón rojo
  clavando: 5,
  rotura: 16,
  dia: 2.1,              // ambiente de la escena del vaso, por la tarde
  sol: 7,
  llegada: 0.75,
  escape: 0.8,           // ambiente mientras salen andando
  maletin: 7,
  amanecer: 0.95,        // luz general de la calle en el final
  susto: 13,
  flash: 34,             // foto ante el espejo
  flashSuave: 0.25,      // con "reducir destellos", se queda en esta parte
  gananciaCamaras: 3,  // las cámaras de seguridad ven mejor a oscuras
};

export const RENDIMIENTO = {
  escalaMaxima: 1.25,   // resolución máxima respecto a la ventana
  escalaMinima: 0.5,
  fpsMinimo: 50,        // por debajo de esto baja la resolución
  esperaInicial: 3,     // segundos sin medir tras la carga
  tamanoSombra: 1024,
};

export const DEBUG = { velocidad: 4, velocidadRapida: 10, luzExtra: 5 };

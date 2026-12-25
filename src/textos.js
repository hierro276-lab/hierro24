// Textos de la historia: mensaje del encargado, notas y final.
// Cada frase tiene su grabación en public/audio/voz/encargado-01.wav, 02, 03...
export const MENSAJE_ENCARGADO = [
  '¿Hola? ¿Esto graba? Vale. Soy yo otra vez, el encargado. Escucha bien, que esto es importante.',
  'Tú te quedas en recepción hasta las seis, y ya está. Mueve el ratón para mirar a los lados.',
  'Con el Espacio ves las cámaras. Hay seis. Las cambias con los números del teclado.',
  'El Chipi no se va nunca. Si lo miras por la cámara, no se mueve. Pero no te quedes mirándolo, que se da cuenta.',
  'Si oyes pasos a un lado, está en esa puerta. Dale a la luz muy rápido, varias veces. La Q, la izquierda; la E, la derecha. No la soporta, y se va.',
  'También puedes cerrar. Con la A, la izquierda, y con la D, la derecha. Dará unos golpes y se irá. Luego la abres.',
  'Y si lo oyes venir corriendo, olvídate de la luz. Ahí, o cierras la puerta, o no lo cuentas.',
  'Y ojo con la batería, que todo gasta. Si se acaba, las puertas se abren solas.',
  'Y si le oyes contar repeticiones… no cuentes con él. Ea, suerte.',
];

export const NOTAS = [
  {
    titulo: 'Taquilla 24',
    texto: [
      '«El Chipi no falta nunca. Dice que le queda una serie. Lo dice todas las noches.»',
      '«Ayer me quedé contando con él. Al llegar a nueve se paró y me miró. Esperaba que yo dijera la última.»',
    ],
    aviso: 'Del encargado: esta noche alguna cámara se va a quedar sin señal. No es el cable.',
  },
  {
    titulo: 'Parte de mantenimiento',
    texto: [
      '«El contador marca consumo de 00:00 a 06:00 todas las noches desde hace once años. El gimnasio abrió hace diez.»',
      '«En su ficha pone entrenador, turno de noche. La foto cambia. La sonrisa, no.»',
    ],
    aviso: 'Del encargado: hoy habrá dos cortes de luz, pero las puertas funcionan. Y desde la 01:00 no te fíes de lo que veas ni de lo que leas. Escucha. Si está en una puerta, parpadéale la luz: seis veces en dos segundos. Y si viene corriendo, cierra. En la mesa hay un botón con tapa. No lo toques si no hace falta.',
  },
];

export const FINAL = {
  titulo: 'FIN DEL TURNO',
  texto: [
    'Debajo del dinero está tu ficha. Pone entrenador, turno de noche. La foto es tuya. No recuerdas habértela hecho.',
    'Cuando levantas la vista, en la acera de enfrente ya no hay nadie.',
    'Detrás de ti, en el cristal de la puerta, alguien sonríe demasiado. Tardas un poco en ver que solo estás tú.',
  ],
  aviso: 'Te queda una serie.',
};

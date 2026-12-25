// Avisos escritos de lo que se oye. Solo mienten en el asedio de la última noche.
const DURACION = 3500;
const TEXTOS = {
  pasos: { izquierda: 'Pasos a tu izquierda', derecha: 'Pasos a tu derecha', ventana: 'Entra por el ventanal roto. Parpadea el foco (R)' },
  carrera: { izquierda: '¡Viene corriendo por la izquierda! Cierra (A)', derecha: '¡Viene corriendo por la derecha! Cierra (D)' },
  niLuz: { izquierda: 'La luz no lo frena. ¡Cierra con A!', derecha: 'La luz no lo frena. ¡Cierra con D!' },
  escape: 'Se ha ido. Ya puedes salir por la puerta principal',
  esperale: 'Espera a tu compañero. No os vais el uno sin el otro',
  teEspera: 'Tu compañero ya está en la puerta. Te espera',
  roto: 'Ha roto el ventanal. Ahora también puede entrar por ahí: échalo con el foco (R)',
  pasosAyuda: { izquierda: 'Pasos a tu izquierda. Pulsa Q muy rápido para ahuyentarlo, o cierra con A', derecha: 'Pasos a tu derecha. Pulsa E muy rápido para ahuyentarlo, o cierra con D' },
  huye: 'No soporta la luz. Se va',
  golpe: { izquierda: 'Golpea y grita en la puerta izquierda', derecha: 'Golpea y grita en la puerta derecha' },
  silbato: 'Suena un silbato en la oscuridad',
  musica: 'Suena una cajita de música',
  apagon: 'Se va la luz',
  asedio: 'Está en el ventanal',
  sinCamaras: 'Sin cámaras. No te fíes de lo que lees: escucha. Échalo parpadeándole la luz. El botón rojo (R) alumbra el ventanal',
  avisoMudo: { izquierda: 'Pasos a tu izquierda', derecha: 'Pasos a tu derecha' },
  escucha: 'Está pegado a los tablones, escuchando. No toques puertas ni luces; el foco (R) lo echa',
  teOye: 'Te ha oído',
  puesto: { izquierda: 'Llevas la puerta izquierda (A) y su luz (Q)', derecha: 'Llevas la puerta derecha (D) y su luz (E)' },
  ocupadas: 'Tu compañero está usando las cámaras',
};

export class Subtitulos {
  constructor() {
    this.raiz = document.createElement('p');
    this.raiz.id = 'subtitulos';
    this.raiz.setAttribute('role', 'status');
    document.body.append(this.raiz);
  }

  // `seVe`: en el asedio, el texto puede decir el lado que no es.
  mostrar({ tipo, lado, seVe = lado }) {
    const texto = TEXTOS[tipo]?.[seVe] ?? TEXTOS[tipo];
    if (typeof texto !== 'string') return;
    this.raiz.textContent = `[${texto}]`;
    clearTimeout(this.espera);
    this.espera = setTimeout(() => this.borrar(), Math.max(DURACION, texto.length * 75));
  }

  borrar() {
    this.raiz.textContent = '';
  }
}

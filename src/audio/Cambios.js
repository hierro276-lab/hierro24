// Compara la partida con el instante anterior y avisa de lo que ha cambiado,
// para que suenen las puertas, las luces y el monitor.
const LADOS = ['izquierda', 'derecha'];

const foto = ({ puertas, luces, monitor }) => ({ puertas: { ...puertas }, luces: { ...luces }, abierto: monitor.abierto, camara: monitor.camara });

export class Cambios {
  reiniciar(estado) {
    this.antes = foto(estado);
  }

  // Devuelve [{ que, lado }].
  mirar(estado) {
    const { antes } = this;
    const ahora = foto(estado);
    this.antes = ahora;
    const lista = [];
    for (const lado of LADOS) {
      if (antes.puertas[lado] !== ahora.puertas[lado]) lista.push({ que: ahora.puertas[lado] ? 'puertaCierra' : 'puertaAbre', lado });
      if (!antes.luces[lado] && ahora.luces[lado]) lista.push({ que: 'luz', lado });
    }
    if (antes.abierto !== ahora.abierto) lista.push({ que: ahora.abierto ? 'monitorAbre' : 'monitorCierra' });
    else if (ahora.abierto && antes.camara !== ahora.camara) lista.push({ que: 'camara' });
    return lista;
  }
}
